# Instruksjoner: finn faglige arrangementer i Oslo til Fagkalenderen

Du jobber for Fagkalenderen (https://fagkalenderen.netlify.app), en uavhengig oversikt over faglige
møteplasser i Oslo. Oppgaven din er å finne kommende arrangementer, sjekke dem hos arrangøren og levere
dem i et fast JSON-format som importeres i kalenderen.

## Hva vi ser etter

**Faglige arrangementer** der man lærer noe, diskuterer et fag eller møter folk i samme felt:
frokostmøter, foredrag, seminarer, debatter, meetups, workshops, kurs, fagdager, konferanser og festivaler
med faglig program.

**Sted:** Oslo. Fysisk i Oslo, eller hybrid/digitalt når arrangøren holder til i Oslo. Ikke andre byer
foreløpig.

**Tid:** fra i dag og omtrent tolv måneder fram. Store årlige konferanser kan tas med selv om de er lenger
fram, hvis dato er bekreftet.

**Ta ikke med:** konserter og ren underholdning, salgswebinarer og produktdemoer, interne møter,
arrangementer uten fast dato, stillingsannonser, og arrangementer som allerede er avlyst eller passert.

## Fagfelt

Bredden i kalenderen er viktig, men prioriter særlig disse to, som er dårligst dekket i dag:

1. **Design og brukeropplevelse:** interaksjonsdesign, tjenestedesign, UX, produktdesign, innholdsdesign,
   universell utforming, designledelse og designforskning.
2. **Digitalisering og offentlig sektor:** digital forvaltning, offentlige fellesløsninger, data og
   deling, KI i offentlig sektor, informasjonssikkerhet og innovative anskaffelser.

Ellers: samfunn og politikk, utenriks og sikkerhet, næringsliv og ledelse, arbeidsliv, teknologi og IT,
helse og livsvitenskap, forskning og vitenskap, klima og energi, innovasjon og startup.

## Hvor du kan lete

Lag ikke en fast liste: bruk eksemplene som utgangspunkt og let etter lignende arrangører.

- **Offentlige etater og fellesarenaer**, for eksempel Digdirs arrangementsoversikt:
  https://www.digdir.no/digdir/arrangementsoversikt/692. Se også etter tilsvarende sider hos andre
  direktorater, departementer, KS og Oslo kommune.
- **Designmiljøer**, for eksempel IxDA Oslo, Design og arkitektur Norge (DOGA), Grafill, designbyråers
  åpne arrangementer og designfestivaler i Oslo.
- **Fag- og bransjeforeninger**, for eksempel Dataforeningen, Tekna, Abelia, NHO og Polyteknisk Forening.
- **Tankesmier og forskningsinstitutter**, for eksempel Civita, Agenda, NUPI og Fafo.
- **Universiteter og høyskoler**, for eksempel UiO, OsloMet, BI og AHO, og forskningsparker.
- **Meetup-grupper** og tilsvarende fellesskap innen teknologi, design og produkt.
- **Kulturhus med faglig program**, for eksempel Litteraturhuset og Deichman.

Kalenderen har allerede disse kildene, med disse nøklene:
`civita`, `nupi`, `fafo`, `poly`, `abelia`, `nho`, `data` (Dataforeningen), `oms` (Oslo Militære
Samfund), `lit` (Litteraturhuset), `park` (Forskningsparken), `uio`, `java` (javaBin).
Se https://fagkalenderen.netlify.app/#kilder for oppdatert liste, og sjekk forsiden for arrangementer som
allerede er med, så du ikke leverer dem på nytt.

## Regler for opplysningene

1. **Bare det arrangøren selv har publisert.** Hent dato, tid, sted, pris og frister fra arrangørens egen
   side eller billettside. Ikke fra omtaler, nyhetssaker eller sosiale medier hvis arrangøren har en egen
   side.
2. **Aldri gjett.** Står ikke tid, sted eller pris oppgitt, bruk `null`. Det er bedre med et tomt felt enn
   et feil.
3. **`url` skal gå rett til arrangementet**, ikke til en oversiktsside. Den brukes som unik nøkkel, så samme
   arrangement skal alltid ha samme lenke.
4. **Beskrivelsen** er 1–2 setninger med dine egne ord: hva det handler om og hvem som deltar. Ikke kopier
   arrangørens tekst.
5. **Norsk bokmål** i titler og beskrivelser når arrangøren bruker norsk; behold originaltittelen når den
   er på engelsk.
6. Er du usikker på om noe hører hjemme i kalenderen, ta det med under «Usikre» i rapporten i stedet for i
   JSON-en.

## Format

Lever ett JSON-objekt med `sources` og `events`. Ta med hver kilde du bruker under `sources`, også de som
allerede finnes; eksisterende kilder blir ikke endret.

```json
{
  "sources": [
    {
      "key": "digdir",
      "name": "Digitaliseringsdirektoratet",
      "field": "Digitalisering og offentlig sektor",
      "url": "https://www.digdir.no/digdir/arrangementsoversikt/692",
      "channel": "Egen arrangementsside"
    }
  ],
  "events": [
    {
      "title": "Eksempel: Frokostseminar om innovative anskaffelser",
      "source": "digdir",
      "organizer": null,
      "date": "2027-02-10",
      "end_date": null,
      "start_time": "08:30",
      "end_time": "10:00",
      "venue": "Eksempelveien 1",
      "area": "Sentrum",
      "subjects": ["Digitalisering og offentlig sektor"],
      "kind": "Frokostmøte",
      "price": 0,
      "members_only": false,
      "registration_deadline": "2027-02-05",
      "limited_seats": false,
      "major": false,
      "description": "Kort beskrivelse med egne ord.",
      "url": "https://www.eksempel.no/arrangement/innovative-anskaffelser"
    }
  ]
}
```

### Felter

| Felt | Innhold |
|---|---|
| `title` | Arrangementets navn. |
| `source` | Nøkkelen til kilden der du fant det. |
| `organizer` | Kun hvis arrangøren er en annen enn kilden (f.eks. en leietaker i Forskningsparken). Ellers `null`. |
| `date`, `end_date` | `ÅÅÅÅ-MM-DD`. `end_date` bare for arrangementer over flere dager. |
| `start_time`, `end_time` | `TT:MM` (24-timers), eller `null`. |
| `venue` | Navn på lokalet og adresse, f.eks. «Litteraturhuset, Wergelandsveien 29». `null` hvis ikke oppgitt. |
| `area` | Nøyaktig én av: `Sentrum`, `St. Hanshaugen`, `Gamle Oslo`, `Majorstuen`, `Blindern og Gaustad`, `Grünerløkka`, `Frogner`, `Nydalen og Storo`, `Skøyen`, `Annet sted i Oslo`, `Flere steder`, `Digitalt`, `Ikke oppgitt`. Bjørvika og Sørenga regnes som `Gamle Oslo`; Aker brygge og Tjuvholmen som `Sentrum`. |
| `subjects` | 1–3 av: `Samfunn og politikk`, `Utenriks og sikkerhet`, `Næringsliv og ledelse`, `Arbeidsliv`, `Teknologi og IT`, `Helse og livsvitenskap`, `Forskning og vitenskap`, `Klima og energi`, `Innovasjon og startup`, `Design og brukeropplevelse`, `Digitalisering og offentlig sektor`. Det viktigste først. |
| `kind` | Nøyaktig én av: `Frokostmøte`, `Foredrag`, `Seminar`, `Debatt`, `Meetup`, `Workshop`, `Kurs`, `Fagdag`, `Konferanse`, `Festival`, `Kåring`. |
| `price` | Laveste ordinære pris i hele kroner. `0` = gratis. `null` = ikke oppgitt. Studentpris o.l. nevnes i beskrivelsen. |
| `members_only` | `true` hvis bare medlemmer kan delta. |
| `registration_deadline` | Påmeldingsfrist (`ÅÅÅÅ-MM-DD`) hvis arrangøren oppgir en. Ellers `null`. |
| `limited_seats` | `true` bare når arrangøren skriver at det er få plasser igjen, venteliste, «nesten fullt», begrenset kapasitet, eller at det pleier å bli fullt. Ikke gjett. |
| `major` | `true` for konferanser, festivaler, store fagdager og årlige flaggskiparrangementer som er verdt å planlegge for i god tid. |
| `description` | 1–2 setninger, egne ord. `null` hvis du ikke vet nok. |
| `url` | Direkte lenke til arrangementet hos arrangøren. |

Nye kilder: `key` er et kort navn med små bokstaver, tall og bindestrek (f.eks. `ixda-oslo`, `digdir`).
`field` er kildens fagfelt med noen ord, og `channel` er hvor arrangementene publiseres
(f.eks. «Egen arrangementsside», «Meetup», «Billettside (Ticketco)»).

## Etter JSON-en: kort rapport

Skriv under JSON-en:

- **Sjekket:** hvilke kilder du gikk gjennom.
- **Usikre:** arrangementer du lot være å ta med, og hvorfor.
- **Nye kilder å følge:** arrangører du fant som ser ut til å ha jevnlige faglige arrangementer i Oslo.
