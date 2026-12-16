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
