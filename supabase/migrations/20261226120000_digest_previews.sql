-- Events already announced ahead of time in the weekly digest ("Kan bli utsolgt" / "Store arrangementer").
-- Such an event is not listed ahead of time again; it comes back only under "Denne uka".
create table public.digest_previews (
  event_id bigint primary key references public.events (id) on delete cascade,
  section text not null check (section in ('sellout', 'major')),
  sent_on date not null default (now() at time zone 'Europe/Oslo')::date
);

-- Only the edge function (service role) reads and writes this table.
alter table public.digest_previews enable row level security;
