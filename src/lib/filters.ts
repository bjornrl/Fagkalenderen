import type { CalendarEvent, Filters, TimeSlot, WhenFilter } from '../types'
import { addDays, parseDate } from './dates'

export const DEFAULT_FILTERS: Filters = {
  q: '',
  when: 'alle',
  day: '',
  time: '',
  place: '',
  kind: '',
  subj: '',
  free: false,
}

export function timeSlot(start?: string): TimeSlot | '' {
  if (!start) return ''
  const h = Number(start.slice(0, 2))
  return h < 10 ? 'morgen' : h < 16 ? 'dag' : 'kveld'
}

function dateWindow(when: WhenFilter, today: Date): [Date | null, Date | null] {
  const dow = (today.getDay() + 6) % 7
  const monday = addDays(today, -dow)
  switch (when) {
    case 'uke': return [today, addDays(monday, 6)]
    case 'neste': return [addDays(monday, 7), addDays(monday, 13)]
    case 'mnd': return [today, new Date(today.getFullYear(), today.getMonth() + 1, 0)]
    case '30': return [today, addDays(today, 30)]
    default: return [null, null]
  }
}

/**
 * Whether an event matches the filters. `skip` ignores one filter,
 * used to compute pill counts for that filter's options.
 */
export function matches(e: CalendarEvent, f: Filters, today: Date, skip?: 'subj' | 'free'): boolean {
  const a = parseDate(e.date)
  const b = parseDate(e.endDate ?? e.date)

  if (f.day) {
    const d = parseDate(f.day)
    if (d < a || d > b) return false
  }
  const [from, to] = dateWindow(f.when, today)
  if (from && b < from) return false
  if (to && a > to) return false
  if (f.when === 'helg') {
    let weekend = false
    for (let d = a; d <= b; d = addDays(d, 1)) {
      if (d.getDay() % 6 === 0) { weekend = true; break }
    }
    if (!weekend) return false
  }
  if (f.time && timeSlot(e.start) !== f.time) return false
  if (f.place && e.area !== f.place) return false
  if (f.kind && e.kind !== f.kind) return false
  if (skip !== 'subj' && f.subj && !e.subjects.includes(f.subj)) return false
  if (skip !== 'free' && f.free && e.price !== 0) return false
  if (f.q) {
    const q = f.q.toLowerCase()
    const hay = [e.title, e.organizer, e.venue, e.description, e.area, e.kind, ...e.subjects]
      .join(' ')
      .toLowerCase()
    if (!hay.includes(q)) return false
  }
  return true
}

export const sortKey = (e: CalendarEvent) => e.date + (e.start ?? '99')

export function priceLabel(e: CalendarEvent): string {
  if (e.price === 0) return 'Gratis'
  if (e.price) return `Kr ${e.price}`
  return 'Pris ikke oppgitt'
}
