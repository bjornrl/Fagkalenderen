-- Weekly re-check of upcoming events (recheck-events edge function).
alter table public.events
  add column status text not null default 'active'
    check (status in ('active', 'needs_check', 'cancelled')),
  add column last_checked_at timestamptz,
  add column check_failures integer not null default 0, -- consecutive failed fetches
  add column page_hash text,                            -- skip the model when the page is unchanged
  add column check_note text;                           -- what the last check found

create index events_recheck_idx on public.events (last_checked_at nulls first) where status <> 'cancelled';

-- Visitors never see cancelled events. Set status back to 'active' to restore one.
drop policy "Events are readable by everyone" on public.events;
create policy "Events are readable by everyone"
  on public.events for select to anon, authenticated using (status <> 'cancelled');

create function public.recheck_events() returns bigint
language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://rtxyqgtfafbftpsimdgz.supabase.co/functions/v1/recheck-events',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-digest-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'weekly_digest_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 150000
  )
$$;
revoke all on function public.recheck_events() from public, anon, authenticated;

-- Every day at 05:00 UTC; each run takes the events checked longest ago (not within 7 days).
select cron.schedule('recheck-events', '0 5 * * *', $$ select public.recheck_events() $$);

-- The rate-limit trigger function is never meant to be called through the API.
revoke execute on function public.limit_suggestions() from public, anon, authenticated;
