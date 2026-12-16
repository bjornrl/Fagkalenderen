import { EVENTS } from './events'
import { SOURCES } from './sources'
import type { CalendarEvent, Source, SourceKey } from '../types'

export type ResolvedEvent = CalendarEvent & { organizer: string }
export type SourceMap = Record<SourceKey, Source>

/** Fill in each event's organizer from its source. */
export function resolveEvents(events: CalendarEvent[], sources: SourceMap): ResolvedEvent[] {
  return events.map((e) => ({ ...e, organizer: e.organizer ?? sources[e.source]?.name ?? '' }))
}

export const kindsOf = (events: CalendarEvent[]) =>
  [...new Set(events.map((e) => e.kind))].sort((a, b) => a.localeCompare(b, 'nb'))

/** Bundled copy of the data, used when Supabase is not configured or unreachable. */
export const LOCAL_SOURCES: SourceMap = SOURCES
export const LOCAL_EVENTS: ResolvedEvent[] = resolveEvents(EVENTS, SOURCES)
