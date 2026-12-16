import type { ResolvedEvent, SourceMap } from '../data'
import type { SourceKey } from '../types'
import { Notice } from './Notice'
import { PageIntro } from './PageIntro'

export function SourcesView({ events, sources }: { events: ResolvedEvent[]; sources: SourceMap }) {
  const counts: Partial<Record<SourceKey, number>> = {}
  for (const e of events) counts[e.source] = (counts[e.source] ?? 0) + 1
  const keys = (Object.keys(sources) as SourceKey[]).sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0))

  return (
    <section>
      <PageIntro title="Bak kalenderen." intro="Kildene vi bygger arrangementsoversikten på." />
      <Notice>
        {keys.length} kilder i bruk, av 163 kartlagte arrangører. Automatisk innhenting er ikke aktivert ennå:
        alt er lagt inn for hånd.
      </Notice>
      {keys.map((k) => {
        const s = sources[k]
        return (
          <div key={k} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-line py-[18px]">
            <div>
              <strong>{s.name}</strong>
              <div className="text-sm text-mute">
                {s.field} · {s.channel} · hentet for hånd
              </div>
              <a href={s.url} target="_blank" rel="noopener" className="text-sm text-green underline">
                Åpne kilde ↗
              </a>
            </div>
            <div className="text-right text-[30px] leading-none font-extrabold tracking-[-1px]">
              {counts[k] ?? 0}
              <small className="block text-xs font-normal tracking-normal text-mute">arr.</small>
            </div>
          </div>
        )
      })}
    </section>
  )
}
