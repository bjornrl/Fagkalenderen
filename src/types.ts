/** Short lowercase id for a source, e.g. 'civita'. New sources come from the database. */
export type SourceKey = string

export interface Source {
  name: string
  field: string
  url: string
  channel: string
}

export const SUBJECTS = [
  'Samfunn og politikk',
  'Utenriks og sikkerhet',
  'Næringsliv og ledelse',
  'Arbeidsliv',
  'Teknologi og IT',
  'Helse og livsvitenskap',
  'Forskning og vitenskap',
  'Klima og energi',
  'Innovasjon og startup',
  'Design og brukeropplevelse',
  'Digitalisering og offentlig sektor',
] as const
export type Subject = (typeof SUBJECTS)[number]

export const AREAS = [
  'Sentrum',
  'St. Hanshaugen',
  'Gamle Oslo',
  'Majorstuen',
  'Blindern og Gaustad',
  'Grünerløkka',
  'Frogner',
  'Nydalen og Storo',
  'Skøyen',
  'Annet sted i Oslo',
  'Flere steder',
  'Digitalt',
  'Ikke oppgitt',
] as const
export type Area = (typeof AREAS)[number]

export const KINDS = [
  'Frokostmøte', 'Foredrag', 'Seminar', 'Debatt', 'Meetup', 'Workshop',
  'Kurs', 'Fagdag', 'Konferanse', 'Festival', 'Kåring',
] as const
export type EventKind = (typeof KINDS)[number]

export interface CalendarEvent {
  title: string
  source: SourceKey
  /** Defaults to the source's name. */
  organizer?: string
  /** ISO date, YYYY-MM-DD. */
  date: string
  /** Last day for multi-day events. */
  endDate?: string
  /** HH:MM; omitted when not stated. */
  start?: string
  end?: string
  /** Empty when not stated. */
  venue: string
  area: Area
  subjects: Subject[]
  kind: EventKind
  /** 0 = free, number = NOK, omitted = not stated. */
  price?: number
  membersOnly?: boolean
  /** ISO date: last day to sign up. */
  registrationDeadline?: string
  description?: string
  url: string
}

export type WhenFilter = 'alle' | 'uke' | 'neste' | 'mnd' | '30' | 'helg'
export type TimeSlot = 'morgen' | 'dag' | 'kveld'

export interface Filters {
  q: string
  when: WhenFilter
  day: string
  time: TimeSlot | ''
  place: Area | ''
  kind: EventKind | ''
  subj: Subject | ''
  free: boolean
}

export type View = 'utforsk' | 'lagret' | 'kilder' | 'foresla'
