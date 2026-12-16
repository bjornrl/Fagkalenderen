import type { ResolvedEvent } from '../data'
import { MONTHS, WEEKDAYS, parseDate } from '../lib/dates'
import { priceLabel } from '../lib/filters'

interface Props {
  event: ResolvedEvent
  /** The day shown: the event's start, or today for ongoing multi-day events. */
  shownDate: Date
  isToday: boolean
  saved: boolean
  onToggleSave: (url: string) => void
}

export function EventCard({ event: e, shownDate: d, isToday, saved, onToggleSave }: Props) {
  const time = e.start ? e.start + (e.end ? `–${e.end}` : '') : 'Tid ikke oppgitt'
  const until = e.endDate
    ? ` · til ${parseDate(e.endDate).getDate()}. ${MONTHS[parseDate(e.endDate).getMonth()]}`
    : ''

  return (
    <article className="grid grid-cols-[72px_minmax(0,1fr)_44px] gap-4 border-b border-line py-[22px] max-[520px]:grid-cols-[54px_minmax(0,1fr)_40px] max-[520px]:gap-2.5">
      <div>
        <div className={`text-[34px] leading-none font-extrabold tracking-[-1px] ${isToday ? 'text-dot' : ''}`}>
          {d.getDate()}
        </div>
        <div className="mt-1 text-[13px] leading-normal text-mute">
          {isToday ? 'i dag' : `${WEEKDAYS[d.getDay()]}. ${MONTHS[d.getMonth()].slice(0, 3)}`}
        </div>
      </div>

      <div>
        {[e.subjects[0], e.kind].map((t) => (
          <span key={t} className="mr-[5px] mb-1 inline-block rounded-[3px] bg-soft px-2 py-1 text-[13px]">
            {t}
          </span>
        ))}
        <h3 className="my-1.5 text-[clamp(19px,2.4vw,22px)] leading-[1.2] font-bold tracking-[-.5px]">{e.title}</h3>
        <div className="text-sm text-mute">
          <b className="text-ink">{e.organizer}</b> · {e.venue || 'Sted ikke oppgitt'}
          <br />
          {time}
          {until} · {priceLabel(e)}
          {e.membersOnly && ' · Kun for medlemmer'}
          {e.registrationDeadline && (
            <>
              <br />
              <b className="text-ink">
                Påmeldingsfrist {parseDate(e.registrationDeadline).getDate()}.{' '}
                {MONTHS[parseDate(e.registrationDeadline).getMonth()]}
              </b>
            </>
          )}
        </div>
        {e.description && <p className="mt-2 mb-1.5 max-w-[64ch] text-[15px]">{e.description}</p>}
        <a href={e.url} target="_blank" rel="noopener" className="text-sm text-green underline">
          Se arrangementet hos arrangøren ↗
        </a>
      </div>

      <button
        type="button"
        onClick={() => onToggleSave(e.url)}
        aria-label={saved ? 'Fjern fra lagret' : 'Lagre arrangement'}
        aria-pressed={saved}
        className="size-11 self-start border-0 bg-transparent p-0 text-[28px] leading-none text-green"
      >
        {saved ? '★' : '☆'}
      </button>
    </article>
  )
}
