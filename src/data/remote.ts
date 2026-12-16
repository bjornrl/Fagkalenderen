import { supabase } from '../lib/supabase'
import type { Area, CalendarEvent, EventKind, SourceKey, Subject } from '../types'
import { resolveEvents, type ResolvedEvent, type SourceMap } from '.'

interface SourceRow { key: string; name: string; field: string; url: string; channel: string }
interface EventRow {
  title: string
  source_key: string
  organizer: string | null
  date: string
  end_date: string | null
  start_time: string | null
  end_time: string | null
  venue: string
  area: string
  subjects: string[]
  kind: string
  price: number | null
  members_only: boolean
  registration_deadline: string | null
  description: string | null
  url: string
}

/** "08:30:00" -> "08:30" */
const hhmm = (t: string | null) => (t ? t.slice(0, 5) : undefined)

function toEvent(r: EventRow): CalendarEvent {
  return {
    title: r.title,
    source: r.source_key as SourceKey,
    organizer: r.organizer ?? undefined,
    date: r.date,
    endDate: r.end_date ?? undefined,
    start: hhmm(r.start_time),
    end: hhmm(r.end_time),
    venue: r.venue,
    area: r.area as Area,
    subjects: r.subjects as Subject[],
    kind: r.kind as EventKind,
    price: r.price ?? undefined,
    membersOnly: r.members_only,
    registrationDeadline: r.registration_deadline ?? undefined,
    description: r.description ?? undefined,
    url: r.url,
  }
}

/** Load sources and events from Supabase. Returns null when Supabase is not configured. */
export async function fetchCalendar(): Promise<{ sources: SourceMap; events: ResolvedEvent[] } | null> {
  if (!supabase) return null
  const [s, e] = await Promise.all([
    supabase.from('sources').select('key, name, field, url, channel'),
    supabase
      .from('events')
      .select('title, source_key, organizer, date, end_date, start_time, end_time, venue, area, subjects, kind, price, members_only, registration_deadline, description, url')
      .order('date'),
  ])
  if (s.error) throw s.error
  if (e.error) throw e.error

  const sources = Object.fromEntries(
    (s.data as SourceRow[]).map(({ key, ...rest }) => [key, rest]),
  ) as SourceMap
  return { sources, events: resolveEvents((e.data as EventRow[]).map(toEvent), sources) }
}
