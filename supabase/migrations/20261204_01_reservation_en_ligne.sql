-- Réservation en ligne depuis le site (demandée par Nj le 4 déc. 2026).
-- Les clientes choisissent un créneau libre (lundis et jeudis par défaut) ;
-- le rendez-vous arrive dans le planning de Marie Eve « à confirmer ».

-- Réglages des créneaux proposés sur le site (une ligne par propriétaire).
create table public.reglages_reservation (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  actif boolean not null default true,
  jours int[] not null default '{1,4}',                       -- 1 = lundi … 7 = dimanche
  heures text[] not null default '{10:00,11:30,14:00,15:30,17:00}',
  duree_min int not null default 60 check (duree_min between 15 and 240),
  semaines int not null default 6 check (semaines between 1 and 26),
  delai_h int not null default 24 check (delai_h between 0 and 336),
  updated_at timestamptz not null default now(),
  check (jours <@ '{1,2,3,4,5,6,7}'::int[]),
  check (array_length(heures, 1) is null or array_length(heures, 1) <= 16)
);
alter table public.reglages_reservation enable row level security;
create policy "proprio_select" on public.reglages_reservation for select to authenticated using (owner = (select auth.uid()));
create policy "proprio_insert" on public.reglages_reservation for insert to authenticated with check (owner = (select auth.uid()));
create policy "proprio_update" on public.reglages_reservation for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
insert into public.reglages_reservation(owner) select user_id from public.proprietaire on conflict do nothing;

-- Statut des rendez-vous : ceux réservés sur le site attendent la confirmation de Marie Eve.
alter table public.rendez_vous
  add column statut text not null default 'confirme' check (statut in ('confirme','a_confirmer')),
  add column source text not null default 'manuel' check (source in ('manuel','site'));

-- Créneaux proposés (public) : une date et « libre ou pris », jamais de nom ni de détail.
create or replace function public.creneaux_libres()
returns table(debut timestamptz, libre boolean)
language plpgsql stable security definer set search_path = public as $$
declare r public.reglages_reservation; v_owner uuid; j date; h text; d timestamptz;
begin
  select user_id into v_owner from public.proprietaire;
  if v_owner is null then return; end if;
  select * into r from public.reglages_reservation where owner = v_owner;
  if r.owner is null then
    r.actif := true; r.jours := '{1,4}'; r.heures := '{10:00,11:30,14:00,15:30,17:00}';
    r.duree_min := 60; r.semaines := 6; r.delai_h := 24;
  end if;
  if not r.actif then return; end if;
  for j in select generate_series((now() at time zone 'Europe/Paris')::date, (now() at time zone 'Europe/Paris')::date + r.semaines * 7, interval '1 day')::date loop
    continue when not (extract(isodow from j)::int = any(r.jours));
    foreach h in array r.heures loop
      begin
        d := (j + h::time) at time zone 'Europe/Paris';
      exception when others then continue;
      end;
      continue when d < now() + make_interval(hours => r.delai_h);
      debut := d;
      libre := not exists (
        select 1 from public.rendez_vous x
        where x.owner = v_owner
          and x.debut < d + make_interval(mins => r.duree_min)
          and x.debut + make_interval(mins => x.duree_min) > d);
      return next;
    end loop;
  end loop;
end $$;
revoke all on function public.creneaux_libres() from public;
grant execute on function public.creneaux_libres() to anon, authenticated;

-- Fiche cliente retrouvée par numéro, ou créée ; remise dans « À répondre ».
create or replace function public._cliente_du_site(
  v_owner uuid, p_prenom text, p_nom text, v_tel text, p_soin text, p_message text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if v_tel <> '' then
    select id into v_id from public.clientes
      where owner = v_owner and regexp_replace(coalesce(telephone,''), '[^0-9]', '', 'g') = regexp_replace(v_tel, '[^0-9]', '', 'g')
      limit 1;
  end if;
  if v_id is not null then
    update public.clientes set statut = 'a_repondre', attend_depuis = now(),
      nom = coalesce(nom, nullif(left(trim(coalesce(p_nom,'')),80),'')),
      soin_souhaite = coalesce(nullif(left(p_soin,80),''), soin_souhaite),
      message = left(p_message, 3000), demande_notifiee = false
      where id = v_id;
  else
    insert into public.clientes(owner, prenom, nom, telephone, statut, attend_depuis, source, soin_souhaite, message, demande_notifiee)
    values (v_owner, p_prenom, nullif(left(trim(coalesce(p_nom,'')),80),''), nullif(v_tel,''), 'a_repondre', now(), 'site',
            nullif(left(p_soin,80),''), left(p_message,3000), false)
    returning id into v_id;
  end if;
  return v_id;
end $$;
revoke all on function public._cliente_du_site(uuid,text,text,text,text,text) from public, anon, authenticated;

-- Demande sans créneau (partie « mes disponibilités »), avec le nom.
-- (nouvelle_demande, utilisée par l'ancien formulaire, reste inchangée.)
create or replace function public.demande_disponibilites(
  p_prenom text, p_nom text, p_telephone text, p_soin text default null, p_message text default null)
returns boolean
language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_tel text;
begin
  select user_id into v_owner from public.proprietaire;
  if v_owner is null then return false; end if;
  p_prenom := left(trim(coalesce(p_prenom,'')), 80);
  v_tel := left(regexp_replace(coalesce(p_telephone,''), '[^0-9+]', '', 'g'), 30);
  if p_prenom = '' then return false; end if;
  if (select count(*) from public.clientes where source = 'site' and created_at > now() - interval '1 hour') >= 30 then
    return false;
  end if;
  perform public._cliente_du_site(v_owner, p_prenom, p_nom, v_tel, p_soin, p_message);
  return true;
end $$;
revoke all on function public.demande_disponibilites(text,text,text,text,text) from public;
grant execute on function public.demande_disponibilites(text,text,text,text,text) to anon, authenticated;

-- Réservation d'un créneau (public). Réponses : ok, pris, invalide, ferme, limite.
create or replace function public.reserver_creneau(
  p_prenom text, p_nom text, p_telephone text, p_debut timestamptz,
  p_soin text default null, p_modalite text default 'presentiel', p_message text default null)
returns text
language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_tel text; v_id uuid; v_duree int; v_prix int; v_msg text;
begin
  select user_id into v_owner from public.proprietaire;
  if v_owner is null then return 'ferme'; end if;
  p_prenom := left(trim(coalesce(p_prenom,'')), 80);
  v_tel := left(regexp_replace(coalesce(p_telephone,''), '[^0-9+]', '', 'g'), 30);
  if p_prenom = '' or length(regexp_replace(v_tel, '[^0-9]', '', 'g')) < 8 or p_debut is null then return 'invalide'; end if;
  if p_modalite not in ('presentiel','visio','distance') then p_modalite := 'presentiel'; end if;
  if (select count(*) from public.rendez_vous where source = 'site' and created_at > now() - interval '1 hour') >= 15 then
    return 'limite';
  end if;
  -- Un seul enregistrement à la fois : deux personnes ne peuvent pas prendre le même créneau.
  perform pg_advisory_xact_lock(hashtext('reserver_creneau'));
  if not exists (select 1 from public.creneaux_libres() c where c.debut = p_debut and c.libre) then return 'pris'; end if;
  select coalesce((select duree_min from public.reglages_reservation where owner = v_owner), 60) into v_duree;
  v_prix := case when p_soin = 'Déprogrammation de magie' then 100 else 80 end;
  v_msg := 'Réservation sur le site : ' || to_char(p_debut at time zone 'Europe/Paris', 'DD/MM/YYYY à HH24"h"MI')
    || coalesce(E'\n' || nullif(left(trim(coalesce(p_message,'')), 2500), ''), '');
  v_id := public._cliente_du_site(v_owner, p_prenom, p_nom, v_tel, p_soin, v_msg);
  insert into public.rendez_vous(owner, cliente_id, debut, duree_min, soin, modalite, prix, notes, statut, source)
  values (v_owner, v_id, p_debut, v_duree, nullif(left(p_soin,80),''), p_modalite, v_prix,
          nullif(left(trim(coalesce(p_message,'')), 2500), ''), 'a_confirmer', 'site');
  return 'ok';
end $$;
revoke all on function public.reserver_creneau(text,text,text,timestamptz,text,text,text) from public;
grant execute on function public.reserver_creneau(text,text,text,timestamptz,text,text,text) to anon, authenticated;
