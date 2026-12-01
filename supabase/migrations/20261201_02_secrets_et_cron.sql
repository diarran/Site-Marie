-- Les secrets eux-mêmes ont été créés à part avec vault.create_secret
-- ('vapid_prive', 'vapid_public', 'cron_secret') et ne figurent pas ici.
create or replace function public.lire_secrets() returns json
language sql security definer set search_path = public, vault as $$
  select json_object_agg(name, decrypted_secret) from vault.decrypted_secrets
  where name in ('vapid_prive','vapid_public','cron_secret');
$$;
revoke all on function public.lire_secrets() from public, anon, authenticated;
grant execute on function public.lire_secrets() to service_role;

create or replace function public.cle_push() returns text
language sql security definer set search_path = public, vault as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'vapid_public';
$$;
revoke all on function public.cle_push() from public, anon;
grant execute on function public.cle_push() to authenticated;

select cron.schedule('rappels-espace', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://wtzyrdeqndeyydudbilw.supabase.co/functions/v1/rappels',
    headers := jsonb_build_object('Content-Type','application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
$$);
