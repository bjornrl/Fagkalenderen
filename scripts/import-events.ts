// Checks a JSON file of found events (see docs/agent-instruksjoner.md) and
// writes SQL that adds them to Supabase without touching existing rows.
//
//   npm run import -- funn.json
//
// Then run the SQL file it writes in the Supabase SQL editor.
import { readFileSync, writeFileSync } from 'node:fs'
import { AREAS, KINDS, SUBJECTS } from '../src/types.ts'
import { SOURCES } from '../src/data/sources.ts'

interface InSource { key: string; name: string; field: string; url: string; channel: string }
interface InEvent {
  title: string; source: string; organizer?: string | null
  date: string; end_date?: string | null; start_time?: string | null; end_time?: string | null
  venue?: string | null; area: string; subjects: string[]; kind: string
  price?: number | null; members_only?: boolean; registration_deadline?: string | null
  limited_seats?: boolean; major?: boolean; description?: string | null; url: string
}

const file = process.argv[2]
if (!file) { console.error('Bruk: npm run import -- <fil.json>'); process.exit(1) }
const input = JSON.parse(readFileSync(file, 'utf8')) as { sources?: InSource[]; events?: InEvent[] }

const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^\d{2}:\d{2}$/
const KEY = /^[a-z0-9-]{2,30}$/
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo' }).format(new Date())
const isUrl = (s: unknown) => typeof s === 'string' && /^https?:\/\/\S+$/.test(s)
const nonEmpty = (s: unknown) => typeof s === 'string' && s.trim().length > 0

const problems: string[] = []
const skipped: string[] = []

const sources = (input.sources ?? []).filter((s, i) => {
  const errs: string[] = []
  if (!KEY.test(s.key ?? '')) errs.push(`key «${s.key}» må være små bokstaver/tall/bindestrek`)
  for (const f of ['name', 'field', 'channel'] as const) if (!nonEmpty(s[f])) errs.push(`mangler ${f}`)
  if (!isUrl(s.url)) errs.push('url er ikke en lenke')
  if (errs.length) problems.push(`Kilde ${i + 1} (${s.name ?? s.key}): ${errs.join('; ')}`)
  return !errs.length
})
const knownKeys = new Set([...Object.keys(SOURCES), ...sources.map((s) => s.key)])

const seen = new Set<string>()
const events = (input.events ?? []).filter((e, i) => {
  const label = `Arrangement ${i + 1} (${e.title ?? 'uten tittel'})`
  const errs: string[] = []
  if (!nonEmpty(e.title)) errs.push('mangler title')
  if (!DATE.test(e.date ?? '')) errs.push(`date «${e.date}» må være ÅÅÅÅ-MM-DD`)
  if (e.end_date && (!DATE.test(e.end_date) || e.end_date < e.date)) errs.push(`end_date «${e.end_date}» er ugyldig`)
  for (const f of ['start_time', 'end_time'] as const)
    if (e[f] && !TIME.test(e[f]!)) errs.push(`${f} «${e[f]}» må være TT:MM`)
  if (e.registration_deadline && !DATE.test(e.registration_deadline)) errs.push('registration_deadline må være ÅÅÅÅ-MM-DD')
  if (!(AREAS as readonly string[]).includes(e.area)) errs.push(`area «${e.area}» er ikke en av: ${AREAS.join(', ')}`)
  if (!Array.isArray(e.subjects) || !e.subjects.length) errs.push('mangler subjects')
  else for (const s of e.subjects) if (!(SUBJECTS as readonly string[]).includes(s)) errs.push(`ukjent fagområde «${s}»`)
  if (!(KINDS as readonly string[]).includes(e.kind)) errs.push(`kind «${e.kind}» er ikke en av: ${KINDS.join(', ')}`)
  if (e.price != null && (!Number.isInteger(e.price) || e.price < 0)) errs.push('price må være et heltall ≥ 0 eller null')
  if (!isUrl(e.url)) errs.push('url er ikke en lenke')
  if (!knownKeys.has(e.source)) errs.push(`ukjent kilde «${e.source}»: legg den til under sources`)
  if (errs.length) { problems.push(`${label}: ${errs.join('; ')}`); return false }

  if ((e.end_date ?? e.date) < today) { skipped.push(`${label}: allerede passert`); return false }
  if (seen.has(e.url)) { skipped.push(`${label}: samme lenke to ganger i fila`); return false }
  seen.add(e.url)
  return true
})

const lit = (v: string | number | boolean | null | undefined): string =>
  v === undefined || v === null || v === '' ? 'null'
  : typeof v === 'string' ? `'${v.replaceAll("'", "''")}'`
  : String(v)

let sql = `-- Import fra ${file}, laget ${new Date().toISOString()}\n-- Eksisterende kilder og arrangementer (samme url) blir ikke endret.\nbegin;\n\n`
if (sources.length) {
  sql += 'insert into public.sources (key, name, field, url, channel) values\n'
  sql += sources.map((s) => `  (${[s.key, s.name, s.field, s.url, s.channel].map(lit).join(', ')})`).join(',\n')
  sql += '\non conflict (key) do nothing;\n\n'
}
if (events.length) {
  sql += 'insert into public.events (title, source_key, organizer, date, end_date, start_time, end_time, venue, area, subjects, kind, price, members_only, registration_deadline, limited_seats, major, description, url) values\n'
  sql += events.map((e) => '  (' + [
    lit(e.title.trim()), lit(e.source), lit(e.organizer), lit(e.date), lit(e.end_date), lit(e.start_time), lit(e.end_time),
    lit(e.venue ?? '') === 'null' ? "''" : lit(e.venue), lit(e.area), `array[${e.subjects.map(lit).join(', ')}]`, lit(e.kind),
    lit(e.price), lit(e.members_only ?? false), lit(e.registration_deadline), lit(e.limited_seats ?? false), lit(e.major ?? false),
    lit(e.description), lit(e.url),
  ].join(', ') + ')').join(',\n')
  sql += '\non conflict (url) do nothing;\n\n'
}
sql += 'commit;\n'

const out = `supabase/imports/${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.sql`
writeFileSync(out, sql)

console.log(`${sources.length} kilder og ${events.length} arrangementer klare → ${out}`)
if (skipped.length) console.log(`\nHoppet over (${skipped.length}):\n- ${skipped.join('\n- ')}`)
if (problems.length) {
  console.log(`\nAvvist (${problems.length}) – rett i JSON-fila og kjør på nytt:\n- ${problems.join('\n- ')}`)
  process.exitCode = 1
}
