-- Suggestions from visitors, reviewed daily by the review-suggestions edge function.
create table public.suggestions (
  id bigint generated always as identity primary key,
  url text not null unique check (url ~ '^https?://' and length(url) <= 2000),
  comment text check (length(comment) <= 1000),
  created_at timestamptz not null default now(),
  status text not null default 'pending' check (status in
    ('pending', 'accepted', 'source_added', 'rejected', 'needs_review', 'error')),
  reason text,                    -- why the bot decided as it did
  event_id bigint references public.events (id) on delete set null,
  source_key text references public.sources (key) on delete set null,
  attempts integer not null default 0,
  reviewed_at timestamptz
);
create index suggestions_pending_idx on public.suggestions (created_at) where status = 'pending';

-- Visitors may only add a link and a comment; they cannot read or change anything.
alter table public.suggestions enable row level security;
create policy "Anyone can suggest an event"
  on public.suggestions for insert to anon, authenticated with check (true);
revoke all on public.suggestions from anon, authenticated;
grant insert (url, comment) on public.suggestions to anon, authenticated;

-- Simple flood guard: at most 30 suggestions per hour in total.
create function public.limit_suggestions() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.suggestions where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'For mange forslag akkurat nå. Prøv igjen senere.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger suggestions_rate_limit before insert on public.suggestions
  for each row execute function public.limit_suggestions();

-- Calls the review function. Same shared secret as the weekly digest.
create function public.review_suggestions() returns bigint
language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://rtxyqgtfafbftpsimdgz.supabase.co/functions/v1/review-suggestions',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-digest-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'weekly_digest_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 150000
  )
$$;
revoke all on function public.review_suggestions() from public, anon, authenticated;

-- Every day at 06:00 UTC (07:00 Oslo in winter, 08:00 in summer).
select cron.schedule('review-suggestions', '0 6 * * *', $$ select public.review_suggestions() $$);
