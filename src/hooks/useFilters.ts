import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_FILTERS } from '../lib/filters'
import { load, store } from '../lib/storage'
import type { Filters } from '../types'

const KEY = 'fk-f'

/** Filter state; everything except the search text is remembered between visits. */
export function useFilters() {
  const [filters, setFilters] = useState<Filters>(() => ({
    ...DEFAULT_FILTERS,
    ...load<Partial<Filters>>(KEY, {}),
    q: '',
  }))

  useEffect(() => {
    const { q: _q, ...keep } = filters
    store(KEY, keep)
  }, [filters])

  const update = useCallback((patch: Partial<Filters>) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch }
      // A specific date and a period are mutually exclusive.
      if (patch.day) next.when = 'alle'
      if (patch.when !== undefined) next.day = ''
      return next
    })
  }, [])

  const reset = useCallback(() => setFilters(DEFAULT_FILTERS), [])

  return { filters, update, reset }
}
