create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Propriétaire unique de l'espace (Marie Eve). Le premier compte créé le devient ;
-- toute autre inscription est refusée.
create table public.proprietaire (
  id boolean primary key default true check (id),
  user_id uuid not null references auth.users(id) on delete cascade
);
alter table public.proprietaire enable row level security;

create or replace function public.verrou_inscription() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.proprietaire) then
    raise exception 'Inscriptions fermées';
  end if;
  insert into public.proprietaire(id, user_id) values (true, new.id);
  return new;
end $$;
create trigger verrou_inscription after insert on auth.users
  for each row execute function public.verrou_inscription();

create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  prenom text not null check (char_length(prenom) between 1 and 80),
  nom text check (char_length(nom) <= 80),
  telephone text check (char_length(telephone) <= 30),
  notes text check (char_length(notes) <= 5000),
  statut text not null default 'ok' check (statut in ('a_repondre','attente','ok')),
  attend_depuis timestamptz,
  source text not null default 'manuel' check (source in ('manuel','site')),
  soin_souhaite text check (char_length(soin_souhaite) <= 80),
  message text check (char_length(message) <= 3000),
  alerte_envoyee boolean not null default false,
  demande_notifiee boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.clientes(owner, statut, attend_depuis);

create table public.rendez_vous (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cliente_id uuid references public.clientes(id) on delete set null,
  nom_libre text check (char_length(nom_libre) <= 120),
  debut timestamptz not null,
  duree_min int not null default 60 check (duree_min between 5 and 600),
  soin text check (char_length(soin) <= 80),
  modalite text not null default 'presentiel' check (modalite in ('presentiel','visio','distance')),
  prix int check (prix between 0 and 10000),
  notes text check (char_length(notes) <= 3000),
  rappel_veille_notifie boolean not null default false,
  rappel_heure_notifie boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.rendez_vous(owner, debut);

create table public.modeles (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titre text not null check (char_length(titre) between 1 and 80),
  texte text not null check (char_length(texte) between 1 and 3000),
  ordre int not null default 0,
  created_at timestamptz not null default now()
);

create table public.push_abonnements (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create table public.envois (cle text primary key, at timestamptz not null default now());
alter table public.envois enable row level security;

-- Sécurité : chaque ligne n'est visible et modifiable que par son propriétaire.
do $$
declare t text;
begin
  foreach t in array array['clientes','rendez_vous','modeles','push_abonnements'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "proprio_select" on public.%I for select to authenticated using (owner = (select auth.uid()))', t);
    execute format('create policy "proprio_insert" on public.%I for insert to authenticated with check (owner = (select auth.uid()))', t);
    execute format('create policy "proprio_update" on public.%I for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()))', t);
    execute format('create policy "proprio_delete" on public.%I for delete to authenticated using (owner = (select auth.uid()))', t);
  end loop;
end $$;

create or replace function public.clientes_maj() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  if new.statut is distinct from old.statut then
    new.alerte_envoyee := false;
    if new.statut = 'a_repondre' and new.attend_depuis is null then new.attend_depuis := now(); end if;
    if new.statut <> 'a_repondre' then new.attend_depuis := null; end if;
  end if;
  return new;
end $$;
create trigger clientes_maj before update on public.clientes for each row execute function public.clientes_maj();

create or replace function public.rdv_maj() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.debut is distinct from old.debut then
    new.rappel_veille_notifie := false;
    new.rappel_heure_notifie := false;
  end if;
  return new;
end $$;
create trigger rdv_maj before update on public.rendez_vous for each row execute function public.rdv_maj();

-- Demande envoyée depuis le formulaire du site (seule action ouverte au public).
create or replace function public.nouvelle_demande(
  p_prenom text, p_telephone text, p_soin text default null, p_message text default null)
returns boolean
language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_tel text; v_id uuid;
begin
  select user_id into v_owner from public.proprietaire;
  if v_owner is null then return false; end if;
  p_prenom := left(trim(coalesce(p_prenom,'')), 80);
  v_tel := left(regexp_replace(coalesce(p_telephone,''), '[^0-9+]', '', 'g'), 30);
  if p_prenom = '' then return false; end if;
  if (select count(*) from public.clientes where source = 'site' and created_at > now() - interval '1 hour') >= 30 then
    return false;
  end if;
  if v_tel <> '' then
    select id into v_id from public.clientes
      where owner = v_owner and regexp_replace(coalesce(telephone,''), '[^0-9]', '', 'g') = regexp_replace(v_tel, '[^0-9]', '', 'g')
      limit 1;
  end if;
  if v_id is not null then
    update public.clientes set statut = 'a_repondre', attend_depuis = now(),
      soin_souhaite = coalesce(nullif(left(p_soin,80),''), soin_souhaite),
      message = left(p_message, 3000), demande_notifiee = false
      where id = v_id;
  else
    insert into public.clientes(owner, prenom, telephone, statut, attend_depuis, source, soin_souhaite, message, demande_notifiee)
    values (v_owner, p_prenom, nullif(v_tel,''), 'a_repondre', now(), 'site', nullif(left(p_soin,80),''), left(p_message,3000), false);
  end if;
  return true;
end $$;
revoke all on function public.nouvelle_demande(text,text,text,text) from public;
grant execute on function public.nouvelle_demande(text,text,text,text) to anon, authenticated;
revoke all on function public.verrou_inscription() from public, anon, authenticated;
