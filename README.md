# Fagkalenderen

En oversikt over faglige arrangementer i Oslo. React + TypeScript + Tailwind CSS v4, bygget med Vite.

```sh
npm install
npm run dev        # utviklingsserver
npm run build      # typesjekk + produksjonsbygg til dist/
npm run preview    # forhåndsvis bygget
```

## Struktur

- `src/data/events.ts` – arrangementene (legg til nye her)
- `src/data/sources.ts` – kildene/arrangørene
- `src/types.ts` – typer, fagområder og bydeler
- `src/lib/filters.ts` – filtrering, tidspunkt og pris
- `src/hooks/` – hash-ruting (`#utforsk`, `#lagret`, `#kilder`), filtre og lagrede arrangementer (localStorage)
- `src/components/` – UI-komponentene
- `src/index.css` – fargetema (lys/mørk via `light-dark()`) koblet til Tailwind

`Fagkalenderen.html` er den opprinnelige én-fils-versjonen.

## Supabase

Arrangementer og kilder hentes fra Supabase-prosjektet `fagkalenderen` (eu-north-1) når
`VITE_SUPABASE_URL` og `VITE_SUPABASE_PUBLISHABLE_KEY` er satt (se `.env.example`; lokalt i `.env.local`,
i produksjon som miljøvariabler i Netlify). Uten dem, eller hvis Supabase ikke svarer, brukes dataene i `src/data/`.

- Skjema: `supabase/migrations/`
- Startdata: `supabase/seed.sql` (lages med `npm run seed` fra `src/data/`)
- Tabellene kan leses av alle; endringer gjøres i Supabase-dashbordet.

## Ukesoversikt i Google Chat

Edge-funksjonen `supabase/functions/weekly-digest` sender hver mandag kl. 07:00 UTC en oversikt til
Google Chat: ukas arrangementer, påmeldingsfrister de neste 14 dagene, arrangementer merket
`limited_seats` (kan bli utsolgt) og store arrangementer (`major`) de neste seks månedene.

- Webhook-adressen ligger som Edge Function-hemmeligheten `GOOGLE_CHAT_WEBHOOK` i Supabase.
- Send for hånd: `select public.send_weekly_digest();` i SQL-editoren.
  Med `dry => true` lages meldingen uten å sendes (svaret ligger i `net._http_response`).
