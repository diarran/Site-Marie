-- Jours off et planning de la semaine (demandés par Nj le 4 déc. 2026).
-- Marie Eve ne travaille pas le dimanche ; elle peut fermer d'autres jours
-- chaque semaine (repos) ou des dates précises (congés). Ces jours ne sont
-- ni réservables ni proposés aux clients. Le site montre toute la semaine
-- (lundi à samedi) : créneaux libres ou pris, seuls les jours réservables
-- (lundi et jeudi par défaut) sont cliquables.

alter table public.reglages_reservation
  add column repos int[] not null default '{7}',          -- jours fermés chaque semaine (7 = dimanche)
  add column dates_off date[] not null default '{}',      -- congés, dates précises
  add constraint reglages_repos_valides check (repos <@ '{1,2,3,4,5,6,7}'::int[]),
  add constraint reglages_dates_off_max check (coalesce(array_length(dates_off, 1), 0) <= 400);

-- Réglages en vigueur (valeurs par défaut si Marie Eve n'a rien enregistré).
create or replace function public._reglages_resa(v_owner uuid)
returns public.reglages_reservation
language plpgsql stable security definer set search_path = public as $$
declare r public.reglages_reservation;
begin
  select * into r from public.reglages_reservation where owner = v_owner;
  if r.owner is null then
    r.owner := v_owner; r.actif := true; r.jours := '{1,4}'; r.heures := '{10:00,11:30,14:00,15:30,17:00}';
    r.duree_min := 60; r.semaines := 6; r.delai_h := 24; r.repos := '{7}'; r.dates_off := '{}';
  end if;
  if not (7 = any(r.repos)) then r.repos := r.repos || 7; end if;   -- jamais le dimanche
  return r;
end $$;
revoke all on function public._reglages_resa(uuid) from public, anon, authenticated;

-- Planning public de la semaine : jamais de nom ni de détail.
--   ferme   : jour off (motif 'repos' chaque semaine, ou 'conge') ; une seule ligne, sans heure
--   libre   : le créneau ne chevauche aucun rendez-vous
--   reservable : jour ouvert à la réservation directe en ligne (lundi et jeudi par défaut)
create or replace function public.planning_semaine()
returns table(jour date, debut timestamptz, libre boolean, reservable boolean, ferme boolean, motif text)
language plpgsql stable security definer set search_path = public as $$
declare r public.reglages_reservation; v_owner uuid; j date; h text; d timestamptz; dow int;
begin
  select user_id into v_owner from public.proprietaire;
  if v_owner is null then return; end if;
  r := public._reglages_resa(v_owner);
  if not r.actif then return; end if;
  for j in select generate_series((now() at time zone 'Europe/Paris')::date, (now() at time zone 'Europe/Paris')::date + r.semaines * 7, interval '1 day')::date loop
    dow := extract(isodow from j)::int;
    continue when dow = 7;
    jour := j; debut := null; libre := false; reservable := false;
    if dow = any(r.repos) or j = any(r.dates_off) then
      ferme := true; motif := case when dow = any(r.repos) then 'repos' else 'conge' end;
      return next; continue;
    end if;
    ferme := false; motif := null;
    foreach h in array r.heures loop
      begin
        d := (j + h::time) at time zone 'Europe/Paris';
      exception when others then continue;
      end;
      continue when d < now() + make_interval(hours => r.delai_h);
      debut := d;
      reservable := dow = any(r.jours);
      libre := not exists (
        select 1 from public.rendez_vous x
        where x.owner = v_owner
          and x.debut < d + make_interval(mins => r.duree_min)
          and x.debut + make_interval(mins => x.duree_min) > d);
      return next;
    end loop;
  end loop;
end $$;
revoke all on function public.planning_semaine() from public;
grant execute on function public.planning_semaine() to anon, authenticated;

-- Créneaux réservables : uniquement les jours de réservation directe, hors jours off.
-- (Utilisée par reserver_creneau ; même signature qu'avant.)
create or replace function public.creneaux_libres()
returns table(debut timestamptz, libre boolean)
language sql stable security definer set search_path = public as $$
  select p.debut, p.libre from public.planning_semaine() p
  where p.reservable and not p.ferme and p.debut is not null;
$$;
revoke all on function public.creneaux_libres() from public;
grant execute on function public.creneaux_libres() to anon, authenticated;
