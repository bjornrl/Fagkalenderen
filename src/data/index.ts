import { EVENTS } from './events'
import { SOURCES } from './sources'
import type { CalendarEvent } from '../types'

export { SOURCES }

export type ResolvedEvent = CalendarEvent & { organizer: string }

/** Events with the organizer filled in from their source. */
export const ALL_EVENTS: ResolvedEvent[] = EVENTS.map((e) => ({
  ...e,
  organizer: e.organizer ?? SOURCES[e.source].name,
}))

export const KINDS = [...new Set(ALL_EVENTS.map((e) => e.kind))].sort((a, b) => a.localeCompare(b, 'nb'))
