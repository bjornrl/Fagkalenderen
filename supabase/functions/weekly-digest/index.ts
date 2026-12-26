// Weekly digest of Fagkalenderen to a Google Chat space.
//
// Called by pg_cron every Monday morning (see the weekly_digest migration).
// Requires the header `x-digest-secret`, checked against a secret in Vault.
// `?dry=1` returns the message as text without posting it.
//
// Events listed ahead of time ("Kan bli utsolgt", "Store arrangementer") are recorded in
// `digest_previews` once the message is sent, and not listed ahead of time again. They still
// appear under "Denne uka" (and "Påmeldingsfrist snart") when that time comes.
//
// Secrets: GOOGLE_CHAT_WEBHOOK (the shared space), GOOGLE_CHAT_ADMIN_WEBHOOK (failure alerts).
import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "npm:@supabase/supabase-js@2"

const SITE = "https://fagkalenderen.netlify.app"
const TZ = "Europe/Oslo"

/** Days ahead to warn about registration deadlines. */
const DEADLINE_DAYS = 14
/** Days ahead to flag events that may sell out. */
const SELLOUT_DAYS = 60
/** Days ahead to list big events worth planning for. */
const MAJOR_DAYS = 180
const MAJOR_LIMIT = 8

interface Ev {
  id: number
  title: string
  organizer: string | null
  date: string
  end_date: string | null
  start_time: string | null
  venue: string
  area: string
  kind: string
  price: number | null
  members_only: boolean
  url: string
  registration_deadline: string | null
  limited_seats: boolean
  major: boolean
  sources: { name: string } | null
}

const MONTHS = ["jan.", "feb.", "mars", "april", "mai", "juni", "juli", "aug.", "sep.", "okt.", "nov.", "des."]
const WEEKDAYS = ["søn.", "man.", "tir.", "ons.", "tor.", "fre.", "lør."]

// ---- dates as YYYY-MM-DD strings in Oslo time ----
const osloToday = () => new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(new Date())
const toDate = (s: string) => new Date(s + "T12:00:00Z")
const iso = (d: Date) => d.toISOString().slice(0, 10)
const addDays = (s: string, n: number) => { const d = toDate(s); d.setUTCDate(d.getUTCDate() + n); return iso(d) }
const dayLabel = (s: string) => { const d = toDate(s); return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()}. ${MONTHS[d.getUTCMonth()]}` }
const shortDate = (s: string) => { const d = toDate(s); return `${d.getUTCDate()}. ${MONTHS[d.getUTCMonth()]}` }
function isoWeek(s: string) {
  const d = toDate(s)
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7))
  const jan1 = Date.UTC(d.getUTCFullYear(), 0, 1)
  return Math.ceil(((d.getTime() - jan1) / 86400000 + 1) / 7)
}

// ---- Google Chat text formatting ----
const clean = (s: string) => s.replace(/[<>|]/g, " ").replace(/\s+/g, " ").trim()
const link = (e: Ev) => `<${e.url}|${clean(e.title)}>`
const who = (e: Ev) => e.organizer ?? e.sources?.name ?? ""
const when = (e: Ev) =>
  dayLabel(e.date) + (e.end_date ? `–${shortDate(e.end_date)}` : "") + (e.start_time ? ` kl. ${e.start_time.slice(0, 5)}` : "")
const extras = (e: Ev) =>
  [e.price === 0 ? "gratis" : e.price ? `kr ${e.price}` : "", e.members_only ? "kun medlemmer" : ""].filter(Boolean).join(", ")

function line(e: Ev, prefix = when(e)) {
  const x = extras(e)
  return `• ${prefix} – ${link(e)}\n   ${clean(who(e))}${e.area && e.area !== "Ikke oppgitt" ? ` · ${e.area}` : ""}${x ? ` · ${x}` : ""}`
}

interface Digest {
  text: string
  /** Events listed ahead of time in this message, to record once it is sent. */
  previews: { event_id: number; section: "sellout" | "major" }[]
}

/** `previewed`: ids of events already listed ahead of time in an earlier digest. */
function buildMessage(events: Ev[], today: string, previewed: Set<number>): Digest {
  const dow = (toDate(today).getUTCDay() + 6) % 7
  const sunday = addDays(today, 6 - dow)
  const start = (e: Ev) => e.date
  const last = (e: Ev) => e.end_date ?? e.date
  const byDate = (a: Ev, b: Ev) => (a.date + (a.start_time ?? "99")).localeCompare(b.date + (b.start_time ?? "99"))

  const thisWeek = events.filter((e) => start(e) <= sunday && last(e) >= today).sort(byDate)

  const deadlines = events
    .filter((e) => e.registration_deadline && e.registration_deadline >= today && e.registration_deadline <= addDays(today, DEADLINE_DAYS))
    .sort((a, b) => a.registration_deadline!.localeCompare(b.registration_deadline!))
  const shown = new Set(deadlines.map((e) => e.url))

  const sellout = events
    .filter((e) => e.limited_seats && start(e) > sunday && start(e) <= addDays(today, SELLOUT_DAYS) && !shown.has(e.url) && !previewed.has(e.id))
    .sort(byDate)
  sellout.forEach((e) => shown.add(e.url))

  const major = events
    .filter((e) => e.major && start(e) > sunday && start(e) <= addDays(today, MAJOR_DAYS) && !shown.has(e.url) && !previewed.has(e.id))
    .sort(byDate)
    .slice(0, MAJOR_LIMIT)

  const parts = [`*Fagkalenderen – uke ${isoWeek(today)}*`]

  parts.push(
    thisWeek.length
      ? `*Denne uka*\n${thisWeek.map((e) => line(e)).join("\n")}`
      : "*Denne uka*\n_Ingen arrangementer i kalenderen denne uka._",
  )
  if (deadlines.length)
    parts.push(`*⏰ Påmeldingsfrist snart*\n${deadlines.map((e) => line(e, `frist ${dayLabel(e.registration_deadline!)} (arr. ${shortDate(e.date)})`)).join("\n")}`)
  if (sellout.length)
    parts.push(`*🎟️ Kan bli utsolgt – meld deg på tidlig*\n${sellout.map((e) => line(e)).join("\n")}`)
  if (major.length)
    parts.push(`*📅 Store arrangementer å planlegge for*\n${major.map((e) => line(e)).join("\n")}`)

  parts.push(`<${SITE}|Se hele kalenderen>`)
  return {
    text: parts.join("\n\n"),
    previews: [
      ...sellout.map((e) => ({ event_id: e.id, section: "sellout" as const })),
      ...major.map((e) => ({ event_id: e.id, section: "major" as const })),
    ],
  }
}

/** Shape of the webhook URL for error messages, without the key or token values. */
function describeWebhook(raw: string) {
  const v = raw.trim()
  const notes: string[] = []
  if (v !== raw) notes.push("har mellomrom/linjeskift i start eller slutt")
  if (/^["']|["']$/.test(v)) notes.push("har anførselstegn")
  try {
    const u = new URL(v)
    const path = u.pathname.replace(/\/spaces\/[^/]+/, "/spaces/<id>")
    const params = [...u.searchParams.keys()].join(",") || "ingen"
    return { protocol: u.protocol, host: u.host, path, params, length: v.length, notes }
  } catch {
    return { invalid: "ikke en gyldig URL", length: v.length, notes }
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })

const FUNCTION_NAME = "weekly-digest"

/** Hides anything that looks like a key, token or webhook address. */
const redact = (t: string) =>
  t.replace(/sk-ant-[\w-]+/g, "[skjult]")
    .replace(/https?:\/\/chat\.googleapis\.com\S*/g, "[webhook]")
    .replace(/([?&](key|token)=)[^&\s]+/gi, "$1[skjult]")

/** Short alert to the admin's private Google Chat space. Returns true if it was delivered. */
async function alertAdmin(problem: string): Promise<boolean> {
  const webhook = Deno.env.get("GOOGLE_CHAT_ADMIN_WEBHOOK")?.trim()
  if (!webhook) return false
  try {
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=UTF-8" },
      body: JSON.stringify({ text: `⚠️ *Fagkalenderen – ${FUNCTION_NAME} feilet*\n${redact(problem).slice(0, 500)}` }),
      signal: AbortSignal.timeout(10_000),
    })
    await res.body?.cancel()
    return res.ok
  } catch {
    return false
  }
}

/** Error response that also alerts the admin; `alerted` tells the hourly health check it was handled. */
async function fail(message: string, status = 500) {
  const alerted = await alertAdmin(message)
  return json({ alerted, error: message }, status)
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Bruk POST" }, 405)

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!)

  const given = req.headers.get("x-digest-secret") ?? ""
  const { data: ok, error: authErr } = await db.rpc("check_digest_secret", { candidate: given })
  if (authErr) return await fail("Kunne ikke sjekke tilgang")
  if (!ok) return json({ error: "Ikke tilgang" }, 401)

  const today = osloToday()
  const { data, error } = await db
    .from("events")
    .select("id, title, organizer, date, end_date, start_time, venue, area, kind, price, members_only, url, registration_deadline, limited_seats, major, sources(name)")
    .or(`date.gte.${today},end_date.gte.${today}`)
    .neq("status", "cancelled")
  if (error) return await fail(`Kunne ikke hente arrangementer: ${error.message}`)

  const { data: prev, error: prevErr } = await db.from("digest_previews").select("event_id")
  if (prevErr) return await fail(`Kunne ikke hente tidligere varslede arrangementer: ${prevErr.message}`)
  const previewed = new Set((prev ?? []).map((r) => r.event_id as number))

  const { text, previews } = buildMessage(data as unknown as Ev[], today, previewed)
  if (new URL(req.url).searchParams.get("dry") === "1") return json({ text, previews })

  const webhook = Deno.env.get("GOOGLE_CHAT_WEBHOOK")
  if (!webhook) return await fail("GOOGLE_CHAT_WEBHOOK er ikke satt")

  let res: Response
  try {
    res = await fetch(webhook.trim(), {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=UTF-8" },
      body: JSON.stringify({ text }),
      redirect: "manual",
    })
  } catch {
    return await fail("Kunne ikke nå Google Chat (fellesrommet).", 502)
  }
  if (!res.ok) {
    // Redirect bodies and Location can echo the URL, so only report their host.
    const location = res.headers.get("location")
    const alerted = await alertAdmin(`Ukesoversikten ble ikke sendt: Google Chat (fellesrommet) svarte ${res.status}.`)
    return json({
      alerted,
      error: `Google Chat svarte ${res.status}`,
      webhook: describeWebhook(webhook),
      redirectsTo: location ? new URL(location, webhook.trim()).host : undefined,
      body: res.status >= 400 ? (await res.text()).slice(0, 300) : undefined,
    }, 502)
  }
  // Record what was listed ahead of time so it isn't repeated next week.
  if (previews.length) {
    const { error: recErr } = await db.from("digest_previews").upsert(previews, { onConflict: "event_id", ignoreDuplicates: true })
    if (recErr) {
      const alerted = await alertAdmin(`Ukesoversikten ble sendt, men kunne ikke lagre hvilke arrangementer som ble varslet: ${recErr.message}. De kan komme igjen neste uke.`)
      return json({ sent: true, alerted, error: `Kunne ikke lagre varslede arrangementer: ${recErr.message}` }, 500)
    }
  }
  return json({ sent: true, previewed: previews.length })
})
