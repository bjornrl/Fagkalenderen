-- Fields used by the weekly Google Chat digest.
alter table public.events
  add column registration_deadline date,          -- last day to sign up, if stated
  add column limited_seats boolean not null default false, -- may sell out: set by hand
  add column major boolean not null default false; -- big event worth planning ahead for

-- Big formats start out as major; adjust per event in the dashboard.
update public.events set major = true where kind in ('Konferanse', 'Festival', 'Fagdag');

-- Deadlines stated in the organisers' own descriptions.
update public.events set registration_deadline = '2027-03-07'
  where url = 'https://www.abelia.no/arrangementer/2027/kvartal-1/N50FTK2027livestream08032027/';
update public.events set registration_deadline = '2027-04-01'
  where url = 'https://www.abelia.no/arrangementer/2027/kvartal-1/lonnskonferansen-2027/';

create index events_registration_deadline_idx on public.events (registration_deadline)
  where registration_deadline is not null;
