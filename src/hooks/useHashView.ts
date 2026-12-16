import { useEffect, useSyncExternalStore } from 'react'
import type { View } from '../types'

function readView(): View {
  const h = location.hash.slice(1)
  return h === 'lagret' || h === 'kilder' || h === 'foresla' ? h : 'utforsk'
}

function subscribe(cb: () => void) {
  addEventListener('hashchange', cb)
  return () => removeEventListener('hashchange', cb)
}

/** Current view from the URL hash (#utforsk, #lagret, #kilder). */
export function useHashView(): View {
  const view = useSyncExternalStore(subscribe, readView)
  useEffect(() => {
    scrollTo(0, 0)
  }, [view])
  return view
}
