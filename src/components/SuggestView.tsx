import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { Notice } from './Notice'
import { PageIntro } from './PageIntro'

type State = 'idle' | 'sending' | 'sent' | 'duplicate' | 'error'

const field = 'w-full rounded-[5px] border border-line bg-field px-2.5 text-base'

export function SuggestView() {
  const [url, setUrl] = useState('')
  const [comment, setComment] = useState('')
  const [trap, setTrap] = useState('') // honeypot: hidden from people, filled by bots
  const [state, setState] = useState<State>('idle')
  const [message, setMessage] = useState('')

  async function submit(ev: FormEvent) {
    ev.preventDefault()
    if (trap) { setState('sent'); return }
    if (!supabase) {
      setState('error')
      setMessage('Innsending er ikke tilgjengelig akkurat nå.')
      return
    }
    setState('sending')
    const { error } = await supabase
      .from('suggestions')
      .insert({ url: url.trim(), comment: comment.trim() || null })
    if (!error) {
      setState('sent')
    } else if (error.code === '23505') {
      setState('duplicate')
    } else {
      setState('error')
      setMessage(error.code === 'P0001' ? error.message : 'Noe gikk galt. Sjekk lenken og prøv igjen.')
    }
  }

  function reset() {
    setUrl('')
    setComment('')
    setState('idle')
  }

  return (
    <section>
      <PageIntro
        title="Foreslå et arrangement."
        intro="Vet du om et faglig arrangement i Oslo som mangler? Send oss lenken, så vurderer vi det."
      />
      <Notice>
        Forslagene gås gjennom automatisk én gang i døgnet. Arrangementer som er faglige, i Oslo og har en
        fungerende lenke til arrangøren, legges inn i kalenderen. Lenker til en arrangørs arrangementsoversikt
        legges til blant kildene vi følger.
      </Notice>

      {state === 'sent' || state === 'duplicate' ? (
        <div className="py-6">
          <p className="m-0 text-xl font-bold">
            {state === 'sent' ? 'Takk for forslaget!' : 'Denne lenken er allerede foreslått.'}
          </p>
          <p className="mt-2 text-mute">
            {state === 'sent'
              ? 'Vi ser på det i løpet av det neste døgnet.'
              : 'Den blir vurdert, eller er allerede vurdert.'}
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-4 min-h-10 rounded-[20px] border border-line bg-transparent px-3.5 py-1.5"
          >
            Foreslå et til
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="flex max-w-[640px] flex-col gap-4 py-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-bold">Lenke til arrangementet</span>
            <input
              type="url"
              required
              maxLength={2000}
              placeholder="https://"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className={`${field} h-[46px]`}
            />
            <span className="text-[13px] text-mute">
              Helst arrangørens egen side for arrangementet, eller en oversikt over arrangørens arrangementer.
            </span>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-bold">
              Kommentar <span className="font-normal text-mute">(valgfritt)</span>
            </span>
            <textarea
              rows={3}
              maxLength={1000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className={`${field} py-2`}
            />
            <span className="text-[13px] text-mute">Ikke skriv personopplysninger her.</span>
          </label>
          {/* Honeypot. Named so browser autofill leaves it alone (autofill fills "website", "url" etc.). */}
          <input
            type="text"
            name="fk-hp-7"
            tabIndex={-1}
            autoComplete="new-password"
            data-lpignore="true"
            data-1p-ignore="true"
            aria-hidden="true"
            value={trap}
            onChange={(e) => setTrap(e.target.value)}
            className="absolute -left-[9999px] h-px w-px opacity-0"
          />
          {state === 'error' && <p className="m-0 text-sm font-bold text-ink">{message}</p>}
          <div>
            <button
              type="submit"
              disabled={state === 'sending'}
              className="min-h-[46px] rounded-[5px] border-0 bg-green px-5 font-bold text-on-green disabled:opacity-60"
            >
              {state === 'sending' ? 'Sender …' : 'Send forslag'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
