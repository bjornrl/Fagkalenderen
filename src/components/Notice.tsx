import type { ReactNode } from 'react'

export function Notice({ children }: { children: ReactNode }) {
  return <div className="my-[18px] rounded-[5px] bg-note px-3.5 py-3 text-sm">{children}</div>
}
