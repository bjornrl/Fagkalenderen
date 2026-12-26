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
- Arrangementer under «Kan bli utsolgt» og «Store arrangementer» varsles bare én gang. Hvilke som er varslet,
  ligger i tabellen `digest_previews`. Etterpå kommer de bare igjen under «Denne uka» (og «Påmeldingsfrist snart»).
  Slett raden for et arrangement for å varsle det på nytt, f.eks. etter at datoen er flyttet.

## Nye arrangementer fra en søkeagent

`docs/agent-instruksjoner.md` er instruksjonene til en agent (f.eks. ChatGPT) som leter etter
arrangementer i Oslo og leverer dem som JSON. Lagre svaret som en fil og kjør:

```sh
npm run import -- funn.json
```

Skriptet sjekker datoer, tider, bydeler, fagområder, formater og kilder, hopper over passerte
arrangementer og skriver en SQL-fil i `supabase/imports/`. Kjør den i Supabase SQL-editoren.
Eksisterende kilder og arrangementer (samme lenke) endres ikke.

## Forslag fra besøkende

Siden `#foresla` lar hvem som helst sende inn en lenke (og en valgfri kommentar) til tabellen `suggestions`.
Besøkende kan bare legge til rader, ikke lese eller endre dem, og det er en grense på 30 forslag i timen.

Edge-funksjonen `supabase/functions/review-suggestions` kjører hver dag kl. 06:00 UTC. For hvert forslag
henter den siden og ber Claude (Opus 5.5) vurdere om det er et faglig arrangement i Oslo, en arrangørs
arrangementsoversikt, eller ikke relevant. Arrangementer legges inn når vurderingen er sikker og alle felt
består de samme sjekkene som importskriptet; nye arrangører legges til som kilder. Usikre forslag får status
`needs_review` og kan behandles for hånd. En oppsummering sendes bare til et privat Google Chat-rom
(hemmeligheten `GOOGLE_CHAT_ADMIN_WEBHOOK`), aldri til fellesrommet. Uten den sendes ingen oppsummering.

- Krever Edge Function-hemmeligheten `ANTHROPIC_API_KEY` i Supabase.
- Kjør for hånd: `select public.review_suggestions();` i SQL-editoren.

## Kontroll av arrangementer

Edge-funksjonen `recheck-events` kjører hver dag kl. 06 og sjekker hvert kommende arrangement omtrent én gang i uka
mot arrangørens side. Er siden uendret siden sist, brukes ikke Claude. Ellers vurderer Claude om noe er endret.

- ✏️ **Endret** (dato, tid, sted eller frist motsier det som er lagret) og ❓ **finnes ikke lenger**: `status = needs_check`.
- 🔗 **Lenken virker ikke** to ganger på rad: `status = needs_check`.
- ❌ **Avlyst**: `status = cancelled`. Avlyste arrangementer vises ikke på siden eller i ukesoversikten.
- ➕ **Mer info på siden** (f.eks. starttid som mangler hos oss): bare en melding, arrangementet er uendret.

Ingenting rettes automatisk. Funnene sendes til det private rommet (`GOOGLE_CHAT_ADMIN_WEBHOOK`).
Rett feltene i tabellen `events` og sett `status` til `active`. Kjør en kontroll for hånd med `select public.recheck_events();`.

Send deg selv en melding fra SQL-editoren med `select public.notify_admin('tekst');`.

## Varsler ved feil

Når noe feiler, kommer det en melding i det private rommet (`GOOGLE_CHAT_ADMIN_WEBHOOK`). Ellers er det stille.

- **Funksjonene selv** (`weekly-digest`, `review-suggestions`, `recheck-events`) varsler med feilmeldingen når de feiler,
  f.eks. manglende hemmelighet, databasefeil eller at Google Chat ikke tar imot ukesoversikten.
- **Helsesjekken** `check_health()` kjører hver time (kl. xx:15). Den varsler om planlagte jobber som feilet,
  og om kall til funksjonene som ikke fikk svar, fikk tidsavbrudd eller svarte med feil. Hvert kall logges i `job_requests`.
- Hver feil varsles bare én gang (`alerts_sent`). Feil som funksjonen allerede har varslet om, hoppes over.

Begrensninger: Er selve det private rommets webhook ødelagt, kommer ingen varsler. pg_net sparer svar i om lag 6 timer,
så feil fra perioder der helsesjekken selv ikke har kjørt på over 5 timer, blir ikke fanget opp.
Kjør sjekken for hånd med `select public.check_health();`.
