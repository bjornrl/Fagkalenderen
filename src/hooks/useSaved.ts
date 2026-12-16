import { useCallback, useState } from 'react'
import { load, store } from '../lib/storage'

const KEY = 'fk-saved'

/** Saved event URLs, persisted in localStorage. */
export function useSaved() {
  const [saved, setSaved] = useState<Set<string>>(() => new Set(load<string[]>(KEY, [])))

  const toggle = useCallback((url: string) => {
    setSaved((prev) => {
      const next = new Set(prev)
      if (next.has(url)) next.delete(url)
      else next.add(url)
      store(KEY, [...next])
      return next
    })
  }, [])

  return { saved, toggle }
}
