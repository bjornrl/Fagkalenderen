-- Failure alerts to the admin's private Google Chat space.
--
-- Each scheduled call to an edge function records its pg_net request id in job_requests.
-- check_health() runs every hour and reports, once each:
--   - failed cron runs of the calendar's jobs
--   - function calls that failed: no answer, timeout, network error or HTTP status >= 300
--     (pg_net keeps responses for about 6 hours, so this must run more often than that)
-- Functions that already alerted the admin themselves answer with "alerted": true and are skipped.

create table public.job_requests (
  id bigint primary key,           -- pg_net request id
  job text not null,
  created_at timestamptz not null default now()
);
create table public.alerts_sent (
  source text not null,            -- 'cron' or 'http'
  ref text not null,
  sent_at timestamptz not null default now(),
  primary key (source, ref)
);
alter table public.job_requests enable row level security;
alter table public.alerts_sent enable row level security;
revoke all on public.job_requests, public.alerts_sent from anon, authenticated;

create function public.track_request(job text, request_id bigint) returns bigint
language sql security definer set search_path = '' as $$
  insert into public.job_requests (id, job) values (request_id, job) returning id
$$;
revoke all on function public.track_request(text, bigint) from public, anon, authenticated;

create or replace function public.send_weekly_digest(dry boolean default false) returns bigint
language sql security definer set search_path = '' as $$
  select public.track_request(
    case when dry then 'weekly-digest (prøvekjøring)' else 'weekly-digest' end,
    net.http_post(
      url := 'https://rtxyqgtfafbftpsimdgz.supabase.co/functions/v1/weekly-digest' || case when dry then '?dry=1' else '' end,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-digest-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'weekly_digest_secret')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 15000
    )
  )
$$;

create or replace function public.review_suggestions() returns bigint
language sql security definer set search_path = '' as $$
  select public.track_request('review-suggestions', net.http_post(
    url := 'https://rtxyqgtfafbftpsimdgz.supabase.co/functions/v1/review-suggestions',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-digest-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'weekly_digest_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 150000
  ))
$$;

create or replace function public.recheck_events() returns bigint
language sql security definer set search_path = '' as $$
  select public.track_request('recheck-events', net.http_post(
    url := 'https://rtxyqgtfafbftpsimdgz.supabase.co/functions/v1/recheck-events',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-digest-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'weekly_digest_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 150000
  ))
$$;

create function public.check_health() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  key text;
  what text;
  lines text[] := '{}';
begin
  -- Failed cron runs. The health check's own failures are reported at most once a day.
  for r in
    select d.runid, j.jobname, d.start_time, left(coalesce(d.return_message, ''), 200) as msg
    from cron.job_run_details d join cron.job j on j.jobid = d.jobid
    where d.status = 'failed'
      and d.start_time > now() - interval '2 days'
      and j.jobname in ('weekly-digest', 'review-suggestions', 'recheck-events', 'health-check')
    order by d.start_time
  loop
    key := case when r.jobname = 'health-check'
      then 'health-check:' || to_char(r.start_time at time zone 'Europe/Oslo', 'YYYY-MM-DD')
      else r.runid::text end;
    insert into public.alerts_sent (source, ref) values ('cron', key) on conflict do nothing;
    if found then
      lines := lines || format('• Planlagt jobb *%s* feilet %s: %s', r.jobname,
        to_char(r.start_time at time zone 'Europe/Oslo', 'DD.MM. HH24:MI'), r.msg);
    end if;
  end loop;

  -- Function calls that failed. Waits 10 minutes so slow calls can finish.
  for r in
    select q.id, q.job, q.created_at, s.id as response_id, s.status_code, s.timed_out,
           left(s.error_msg, 200) as err, left(s.content, 200) as body
    from public.job_requests q
    left join net._http_response s on s.id = q.id
    where q.created_at > now() - interval '5 hours'
      and q.created_at < now() - interval '10 minutes'
      and (s.id is null or s.status_code is null or s.status_code >= 300
           or s.error_msg is not null or coalesce(s.timed_out, false))
    order by q.created_at
  loop
    -- The function already told the admin.
    if r.body ~ '"alerted"\s*:\s*true' then continue; end if;
    insert into public.alerts_sent (source, ref) values ('http', r.id::text) on conflict do nothing;
    if not found then continue; end if;
    what := case
      when r.response_id is null then 'fikk ikke svar'
      when coalesce(r.timed_out, false) then 'brukte for lang tid (tidsavbrudd)'
      when r.err is not null then 'nettverksfeil: ' || r.err
      else format('svarte %s: %s', r.status_code, coalesce(r.body, ''))
    end;
    lines := lines || format('• Kall til *%s* %s feilet – %s', r.job,
      to_char(r.created_at at time zone 'Europe/Oslo', 'DD.MM. HH24:MI'), what);
  end loop;

  delete from public.job_requests where created_at < now() - interval '30 days';
  delete from public.alerts_sent where sent_at < now() - interval '30 days';

  if cardinality(lines) > 0 then
    perform public.notify_admin(
      '⚠️ *Fagkalenderen – noe feilet*' || E'\n\n' || array_to_string(lines, E'\n') ||
      E'\n\nSe Edge Functions → Logs i Supabase for detaljer.'
    );
  end if;
  return cardinality(lines);
end
$$;
revoke all on function public.check_health() from public, anon, authenticated;

-- Every hour at :15 (jobs run on the hour).
select cron.schedule('health-check', '15 * * * *', $$ select public.check_health() $$);
