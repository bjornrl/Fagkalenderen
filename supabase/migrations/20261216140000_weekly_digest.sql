-- Weekly Google Chat digest: shared secret, access check and schedule.
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- Random secret the cron job sends and the edge function checks. Never leaves the database.
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'weekly_digest_secret',
  'Shared secret for the weekly-digest edge function');

create function public.check_digest_secret(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'weekly_digest_secret' and decrypted_secret = candidate
  )
$$;
revoke all on function public.check_digest_secret(text) from public, anon, authenticated;
grant execute on function public.check_digest_secret(text) to service_role;

-- Calls the edge function. Used by the schedule; can also be run by hand.
create function public.send_weekly_digest(dry boolean default false)
returns bigint
language sql
security definer
set search_path = ''
as $$
  select net.http_post(
    url := 'https://rtxyqgtfafbftpsimdgz.supabase.co/functions/v1/weekly-digest' || case when dry then '?dry=1' else '' end,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-digest-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'weekly_digest_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 15000
  )
$$;
revoke all on function public.send_weekly_digest(boolean) from public, anon, authenticated;

-- Mondays 07:00 UTC = 08:00 Oslo in winter, 09:00 in summer.
select cron.schedule('weekly-digest', '0 7 * * 1', $$ select public.send_weekly_digest() $$);
