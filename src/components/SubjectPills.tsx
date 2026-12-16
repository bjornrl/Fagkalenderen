import type { ResolvedEvent } from '../data'
import { matches } from '../lib/filters'
import { SUBJECTS, type Filters, type Subject } from '../types'

const pill =
  'min-h-10 rounded-[20px] border border-line bg-transparent px-3.5 py-1.5 ' +
  'aria-pressed:border-green aria-pressed:bg-green aria-pressed:text-on-green'

interface Props {
  events: ResolvedEvent[]
  filters: Filters
  today: Date
  onChange: (patch: Partial<Filters>) => void
  onReset: () => void
}

function Count({ n }: { n: number }) {
  return <small className="ml-[5px] text-[13px] opacity-70">{n}</small>
}

export function SubjectPills({ events, filters, today, onChange, onReset }: Props) {
  const bySubject = events.filter((e) => matches(e, filters, today, 'subj'))
  const freeCount = events.filter((e) => matches(e, filters, today, 'free') && e.price === 0).length
  const options: [Subject | '', string][] = [['', 'Alle'], ...SUBJECTS.map((s): [Subject, string] => [s, s])]

  return (
    <div className="my-5 flex flex-wrap gap-2">
      {options.map(([value, label]) => (
        <button
          key={label}
          type="button"
          className={pill}
          aria-pressed={filters.subj === value}
          onClick={() => onChange({ subj: value })}
        >
          {label}
          <Count n={value ? bySubject.filter((e) => e.subjects.includes(value)).length : bySubject.length} />
        </button>
      ))}
      <button type="button" className={pill} aria-pressed={filters.free} onClick={() => onChange({ free: !filters.free })}>
        Gratis
        <Count n={freeCount} />
      </button>
      <button type="button" className={pill} onClick={onReset}>
        Nullstill
      </button>
    </div>
  )
}
