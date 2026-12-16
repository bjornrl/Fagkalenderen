import type { Source, SourceKey } from '../types'

export const SOURCES: Record<SourceKey, Source> = {
  civita: { name: "Civita", field: "Samfunn og politikk", url: "https://civita.no/arrangementer", channel: "Egen møtekalender" },
  nupi: { name: "NUPI", field: "Utenriks og sikkerhet", url: "https://www.nupi.no/arrangementer", channel: "Egen arrangementsside" },
  fafo: { name: "Fafo", field: "Arbeidsliv", url: "https://www.fafo.no/arrangementer", channel: "Egen arrangementsside" },
  poly: { name: "Polyteknisk Forening", field: "Teknologi og samfunn", url: "https://www.polyteknisk.no/", channel: "Eget møteprogram" },
  abelia: { name: "Abelia", field: "Næringsliv og teknologi", url: "https://www.abelia.no/arrangementer/", channel: "Egen arrangementsside" },
  nho: { name: "NHO", field: "Næringsliv", url: "https://www.arskonferansen.no/", channel: "Konferanseside" },
  data: { name: "Dataforeningen", field: "Teknologi og IT", url: "https://www.dataforeningen.no/arrangementer", channel: "Egen arrangementsside" },
  oms: { name: "Oslo Militære Samfund", field: "Forsvar og sikkerhet", url: "https://www.oslomilsamfund.no/", channel: "Eget foredragsprogram" },
  lit: { name: "Litteraturhuset", field: "Samfunn, vitenskap og idéer", url: "https://litteraturhuset.ticketco.events/", channel: "Billettside (Ticketco)" },
  park: { name: "Forskningsparken", field: "Innovasjon og helse", url: "https://www.forskningsparken.no/arrangementer", channel: "Felles kalender for leietakere" },
  uio: { name: "Universitetet i Oslo", field: "Forskning", url: "https://www.uio.no/", channel: "Egne arrangementssider" },
  java: { name: "javaBin", field: "Teknologi og IT", url: "https://www.meetup.com/javabin/", channel: "Meetup" },
}
