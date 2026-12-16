import { toIso } from '../lib/dates'
import { AREAS, type EventKind, type Filters } from '../types'

const field = 'h-[46px] rounded-[5px] border border-line bg-field px-2.5 text-base'

interface Props {
  filters: Filters
  kinds: EventKind[]
  today: Date
  onChange: (patch: Partial<Filters>) => void
  query: string
  onQueryChange: (q: string) => void
}

export function FilterBar({ filters, kinds, today, onChange, query, onQueryChange }: Props) {
  return (
    <div className="my-5 flex flex-wrap gap-2">
      <input
        type="search"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Søk etter tema, arrangør eller sted"
        aria-label="Søk"
        className={`${field} flex-[1_1_220px]`}
      />
      <select
        aria-label="Periode"
        value={filters.when}
        onChange={(e) => onChange({ when: e.target.value as Filters['when'] })}
        className={field}
      >
        <option value="alle">Alle datoer</option>
        <option value="uke">Denne uka</option>
        <option value="neste">Neste uke</option>
        <option value="mnd">Denne måneden</option>
        <option value="30">Neste 30 dager</option>
        <option value="helg">Helger</option>
      </select>
      <input
        type="date"
        aria-label="Bestemt dato"
        min={toIso(today)}
        value={filters.day}
        onChange={(e) => onChange({ day: e.target.value })}
        className={field}
      />
      <select
        aria-label="Tidspunkt"
        value={filters.time}
        onChange={(e) => onChange({ time: e.target.value as Filters['time'] })}
        className={field}
      >
        <option value="">Alle tidspunkt</option>
        <option value="morgen">Morgen (før 10)</option>
        <option value="dag">Dagtid (10–16)</option>
        <option value="kveld">Kveld (etter 16)</option>
      </select>
      <select
        aria-label="Sted"
        value={filters.place}
        onChange={(e) => onChange({ place: e.target.value as Filters['place'] })}
        className={field}
      >
        <option value="">Hele Oslo</option>
        {AREAS.map((p) => (
          <option key={p}>{p}</option>
        ))}
      </select>
      <select
        aria-label="Format"
        value={filters.kind}
        onChange={(e) => onChange({ kind: e.target.value as Filters['kind'] })}
        className={field}
      >
        <option value="">Alle formater</option>
        {kinds.map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
    </div>
  )
}
