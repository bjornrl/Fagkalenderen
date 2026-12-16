import type { View } from '../types'

const LINKS: { view: View; label: string }[] = [
  { view: 'utforsk', label: 'Utforsk' },
  { view: 'lagret', label: 'Lagret' },
  { view: 'kilder', label: 'Kilder' },
  { view: 'foresla', label: 'Foreslå' },
]

interface Props {
  view: View
  savedCount: number
}

export function Header({ view, savedCount }: Props) {
  return (
    <header className="page-x flex flex-wrap items-center justify-between gap-3 border-b border-line py-6">
      <a href="#utforsk" className="text-2xl font-black tracking-[-1.5px] text-inherit no-underline">
        fagkalenderen<span className="text-dot">.</span>
      </a>
      <nav className="flex gap-[18px]">
        {LINKS.map(({ view: v, label }) => {
          const active = v === view
          return (
            <a
              key={v}
              href={`#${v}`}
              aria-current={active ? 'page' : undefined}
              className={`border-b-2 py-2.5 text-inherit no-underline ${
                active ? 'border-current font-bold' : 'border-transparent'
              }`}
            >
              {label}
              {v === 'lagret' && ` (${savedCount})`}
            </a>
          )
        })}
      </nav>
    </header>
  )
}
