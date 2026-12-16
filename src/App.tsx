import { useMemo, useState } from 'react'
import { EventList } from './components/EventList'
import { FilterBar } from './components/FilterBar'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Notice } from './components/Notice'
import { PageIntro } from './components/PageIntro'
import { SourcesView } from './components/SourcesView'
import { SubjectPills } from './components/SubjectPills'
import { SuggestView } from './components/SuggestView'
import { kindsOf } from './data'
import { MONTHS, parseDate, startOfToday } from './lib/dates'
import { matches, sortKey } from './lib/filters'
import { useFilters } from './hooks/useFilters'
import { useHashView } from './hooks/useHashView'
import { useCalendarData } from './hooks/useCalendarData'
import { useSaved } from './hooks/useSaved'

const span = (iso: string) => {
  const d = parseDate(iso)
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

export default function App() {
  const view = useHashView()
  const today = useMemo(startOfToday, [])
  const { events, sources } = useCalendarData()
  const { saved, toggle } = useSaved()
  const { filters, update, reset } = useFilters()
  const [query, setQuery] = useState('')

  // Search text is kept raw for the input, trimmed for matching.
  const active = useMemo(() => ({ ...filters, q: query.trim() }), [filters, query])

  const upcoming = useMemo(
    () => events.filter((e) => parseDate(e.endDate ?? e.date) >= today),
    [events, today],
  )
  const kinds = useMemo(() => kindsOf(events), [events])
  const savedUpcoming = upcoming.filter((e) => saved.has(e.url))
  const base = view === 'lagret' ? savedUpcoming : upcoming
  const rows = base.filter((e) => matches(e, active, today)).sort((a, b) => sortKey(a).localeCompare(sortKey(b)))

  const handleReset = () => {
    reset()
    setQuery('')
  }

  return (
    <>
      <Header view={view} savedCount={savedUpcoming.length} />
      <main className="page-x min-h-[75vh] py-6">
        {view === 'kilder' ? (
          <SourcesView events={upcoming} sources={sources} />
        ) : view === 'foresla' ? (
          <SuggestView />
        ) : (
          <section>
            {view === 'lagret' ? (
              <PageIntro
                title="Din fagkalender."
                intro="Arrangementene du har lagret, lagret i denne nettleseren."
              />
            ) : (
              <PageIntro
                title={<>Hva skjer<br />i fagbyen?</>}
                intro="Oppdag faglige arrangementer, nye perspektiver og mennesker som er opptatt av det samme som deg."
              />
            )}
            <FilterBar filters={filters} kinds={kinds} today={today} onChange={update} query={query} onQueryChange={setQuery} />
            <SubjectPills events={base} filters={active} today={today} onChange={update} onReset={handleReset} />
            <Notice>
              Alle arrangementene er ekte, hentet for hånd fra arrangørenes egne sider 16. desember 2026. Der
              arrangøren ikke har oppgitt tid, sted eller pris, står det «ikke oppgitt».
            </Notice>
            <div className="flex flex-wrap justify-between gap-3 text-sm text-mute">
              <span>
                {rows.length} {rows.length === 1 ? 'arrangement' : 'arrangementer'}
              </span>
              <span>{rows.length > 0 && `${span(rows[0].date)} – ${span(rows[rows.length - 1].date)}`}</span>
            </div>
            <EventList
              events={rows}
              today={today}
              saved={saved}
              onToggleSave={toggle}
              emptyMessage={
                view === 'lagret' && saved.size === 0
                  ? 'Du har ikke lagret noe ennå. Trykk på stjernen ved et arrangement for å lagre det her.'
                  : 'Ingen arrangementer matcher valgene dine.'
              }
            />
          </section>
        )}
      </main>
      <Footer />
    </>
  )
}
