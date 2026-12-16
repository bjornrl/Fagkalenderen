// Posts a text message to the admin's private Google Chat space.
// POST { "text": "..." } with the header `x-digest-secret` (checked against Vault).
// Used for notes and alerts to the person running the calendar; never the shared room.
// Secret: GOOGLE_CHAT_ADMIN_WEBHOOK.
import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "npm:@supabase/supabase-js@2"

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Bruk POST" }, 405)
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!)
  const { data: ok, error } = await db.rpc("check_digest_secret", { candidate: req.headers.get("x-digest-secret") ?? "" })
  if (error) return json({ error: "Kunne ikke sjekke tilgang" }, 500)
  if (!ok) return json({ error: "Ikke tilgang" }, 401)

  let text = ""
  try { text = String((await req.json())?.text ?? "").trim() } catch { /* empty body */ }
  if (!text) return json({ error: "Mangler text" }, 400)

  const webhook = Deno.env.get("GOOGLE_CHAT_ADMIN_WEBHOOK")?.trim()
  if (!webhook) return json({ error: "GOOGLE_CHAT_ADMIN_WEBHOOK er ikke satt" }, 500)
  const res = await fetch(webhook, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify({ text: text.slice(0, 4000) }),
  })
  if (!res.ok) return json({ error: `Google Chat svarte ${res.status}` }, 502)
  return json({ sent: true })
})
