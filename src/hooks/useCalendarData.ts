import { useEffect, useState } from 'react'
import { LOCAL_EVENTS, LOCAL_SOURCES, type ResolvedEvent, type SourceMap } from '../data'
import { fetchCalendar } from '../data/remote'

export type DataOrigin = 'local' | 'loading' | 'supabase' | 'fallback'

/**
 * Events and sources from Supabase, starting from the bundled data so the
 * page renders immediately. Falls back to the bundled data on error.
 */
export function useCalendarData() {
  const [state, setState] = useState<{ sources: SourceMap; events: ResolvedEvent[]; origin: DataOrigin }>({
    sources: LOCAL_SOURCES,
    events: LOCAL_EVENTS,
    origin: 'loading',
  })

  useEffect(() => {
    let cancelled = false
    fetchCalendar()
      .then((remote) => {
        if (cancelled) return
        setState((prev) => (remote ? { ...remote, origin: 'supabase' } : { ...prev, origin: 'local' }))
      })
      .catch((err: unknown) => {
        console.error('Kunne ikke hente fra Supabase, bruker innebygde data.', err)
        if (!cancelled) setState((prev) => ({ ...prev, origin: 'fallback' }))
      })
    return () => {
      cancelled = true
    }
  }, [])

  return state
}
