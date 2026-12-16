-- Sources: the organisations whose event pages the calendar is built from.
create table public.sources (
  key text primary key,
  name text not null,
  field text not null,
  url text not null,
  channel text not null
);

-- Events. Times are local Oslo time; null means "not stated".
create table public.events (
  id bigint generated always as identity primary key,
  title text not null,
  source_key text not null references public.sources (key) on update cascade,
  organizer text,                 -- null = use the source's name
  date date not null,
  end_date date,                  -- last day for multi-day events
  start_time time,
  end_time time,
  venue text not null default '', -- '' = not stated
  area text not null check (area in (
    'Sentrum', 'St. Hanshaugen', 'Gamle Oslo', 'Majorstuen',
    'Blindern og Gaustad', 'Flere steder', 'Digitalt', 'Ikke oppgitt'
  )),
  subjects text[] not null check (cardinality(subjects) > 0),
  kind text not null,
  price integer check (price >= 0), -- 0 = free, null = not stated
  members_only boolean not null default false,
  description text,
  url text not null unique,
  created_at timestamptz not null default now(),
  constraint end_after_start check (end_date is null or end_date >= date)
);

create index events_date_idx on public.events (date);
create index events_source_key_idx on public.events (source_key);

-- The calendar is public read-only; writes go through the dashboard or service role.
alter table public.sources enable row level security;
alter table public.events enable row level security;

create policy "Sources are readable by everyone"
  on public.sources for select to anon, authenticated using (true);

create policy "Events are readable by everyone"
  on public.events for select to anon, authenticated using (true);
