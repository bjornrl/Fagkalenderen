import { Fragment } from 'react'
import type { ResolvedEvent } from '../data'
import { monthLabel, parseDate } from '../lib/dates'
import { EventCard } from './EventCard'

interface Props {
  events: ResolvedEvent[]
  today: Date
  saved: Set<string>
  onToggleSave: (url: string) => void
  emptyMessage: string
}

export function EventList({ events, today, saved, onToggleSave, emptyMessage }: Props) {
  if (!events.length) return <p className="py-10 text-mute">{emptyMessage}</p>

  let lastMonth = ''
  return (
    <div>
      {events.map((e) => {
        const start = parseDate(e.date)
        const shown = start < today ? today : start
        const month = monthLabel(shown)
        const heading = month !== lastMonth
        lastMonth = month
        return (
          <Fragment key={e.url}>
            {heading && (
              <div className="mt-7 border-b-2 border-ink pb-2 text-sm font-bold capitalize">{month}</div>
            )}
            <EventCard
              event={e}
              shownDate={shown}
              isToday={+shown === +today}
              saved={saved.has(e.url)}
              onToggleSave={onToggleSave}
            />
          </Fragment>
        )
      })}
    </div>
  )
}
