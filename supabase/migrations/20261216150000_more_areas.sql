-- More parts of Oslo, so events found outside the centre fit.
alter table public.events drop constraint events_area_check;
alter table public.events add constraint events_area_check check (area in (
  'Sentrum', 'St. Hanshaugen', 'Gamle Oslo', 'Majorstuen', 'Blindern og Gaustad',
  'Grünerløkka', 'Frogner', 'Nydalen og Storo', 'Skøyen', 'Annet sted i Oslo',
  'Flere steder', 'Digitalt', 'Ikke oppgitt'
));
