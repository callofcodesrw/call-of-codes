import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'

/**
 * The assistant that sits in the corner of every public page.
 *
 * It answers from the site's own content — the model is grounded server-side
 * in the same document /admin edits, so it cannot invent a programme. What it
 * is for is the question someone will not send a form about: "do I need to
 * know how to code", "can you sign my internship papers", "is this online".
 *
 * Three things about the design are deliberate:
 *
 *  1. It opens closed. A panel that expands itself on load is an interruption,
 *     and on a phone it covers the page someone came to read.
 *  2. The suggested questions are the site's own FAQ entries. They are the
 *     questions we already know get asked, they cost nothing to answer, and
 *     they show a visitor what this thing is for before they type.
 *  3. The transcript survives navigation (sessionStorage, this tab only), so
 *     following a suggested /programs link does not throw away the answer
 *     that sent you there. Nothing is sent anywhere or kept after the tab
 *     closes.
 */

const STORAGE_KEY = 'coc.chat'
const MAX_CHARS = 700

export default function Chat() {
  const content = useContent()
  const settings = content.settings
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState(restore)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const panelId = useId()
  const inputRef = useRef(null)
  const logRef = useRef(null)
  const launcherRef = useRef(null)
  const abortRef = useRef(null)

  const greeting = `Hi — I can answer questions about ${settings.brand}: programmes, the internship, mentoring, how to apply. What would you like to know?`
  const suggestions = (content.faqs || []).slice(0, 4).map((faq) => faq.q)

  /* Keep the transcript for this tab only. A quota error (private browsing,
     or storage disabled) must not take the widget down with it. */
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-20)))
    } catch {
      /* not worth telling anyone about */
    }
  }, [messages])

  /* Follow the newest text as it streams in. */
  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [messages, busy, open])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  /* Escape closes, and puts focus back where it came from — otherwise a
     keyboard user is left at the top of the document. */
  useEffect(() => {
    if (!open) return
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      launcherRef.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  /* A pending request must not outlive the component. */
  useEffect(() => () => abortRef.current?.abort(), [])

  const send = useCallback(
    async (text) => {
      const question = text.trim().slice(0, MAX_CHARS)
      if (!question || busy) return

      setDraft('')
      setError('')
      setBusy(true)

      // The history the server sees is the transcript *including* this
      // question — built here rather than read back from state, which has
      // not updated yet.
      const history = [...messages, { role: 'user', content: question }]
      setMessages([...history, { role: 'assistant', content: '' }])

      const controller = new AbortController()
      abortRef.current = controller

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: history }),
          signal: controller.signal,
        })

        if (!res.ok || !res.body) {
          const payload = await res.json().catch(() => null)
          throw new Error(payload?.error || 'The assistant is unavailable right now.')
        }

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let answer = ''

        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          answer += decoder.decode(value, { stream: true })
          // Replace the trailing placeholder rather than appending, so the
          // bubble grows in place instead of multiplying.
          setMessages([...history, { role: 'assistant', content: answer }])
        }

        if (!answer.trim()) {
          throw new Error('I did not manage an answer to that. The team can help at /contact.')
        }
      } catch (err) {
        if (err.name === 'AbortError') return
        setError(err.message)
        setMessages(history)
      } finally {
        abortRef.current = null
        setBusy(false)
        inputRef.current?.focus()
      }
    },
    [busy, messages],
  )

  const clear = () => {
    abortRef.current?.abort()
    setMessages([])
    setError('')
    setBusy(false)
    inputRef.current?.focus()
  }

  return (
    <div className={`chat${open ? ' is-open' : ''}`}>
      <button
        type="button"
        ref={launcherRef}
        className="chat__launcher"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((was) => !was)}
      >
        <Icon name={open ? 'X' : 'Sparkles'} size={21} />
        <span className="chat__launcher-label">{open ? 'Close' : 'Ask a question'}</span>
      </button>

      <div
        className="chat__panel"
        id={panelId}
        role="dialog"
        aria-label={`Ask ${settings.brand}`}
        hidden={!open}
      >
        <header className="chat__head">
          <div>
            <p className="chat__title">Ask {settings.brand}</p>
            <p className="chat__sub">Answers come from this site. For anything else, the team replies.</p>
          </div>
          {messages.length > 0 && (
            <button type="button" className="chat__ghost" onClick={clear}>
              <Icon name="RotateCcw" size={15} />
              <span>Clear</span>
            </button>
          )}
        </header>

        <div className="chat__log" ref={logRef} role="log" aria-live="polite" aria-atomic="false">
          <Bubble role="assistant" text={greeting} />

          {messages.map((message, index) => (
            <Bubble
              // Index is a stable identity here: the transcript only ever
              // grows at the end, and the last bubble is edited in place.
              key={index}
              role={message.role}
              text={message.content}
              pending={busy && index === messages.length - 1 && !message.content}
            />
          ))}

          {error && (
            <p className="chat__error" role="alert">
              <Icon name="AlertCircle" size={15} />
              <span>{error}</span>
            </p>
          )}

          {messages.length === 0 && (
            <div className="chat__suggestions">
              {suggestions.map((question) => (
                <button key={question} type="button" className="chat__chip" onClick={() => send(question)}>
                  {question}
                </button>
              ))}
            </div>
          )}
        </div>

        <form
          className="chat__composer"
          onSubmit={(event) => {
            event.preventDefault()
            send(draft)
          }}
        >
          <label className="sr-only" htmlFor={`${panelId}-input`}>
            Your question
          </label>
          <input
            id={`${panelId}-input`}
            ref={inputRef}
            className="chat__input"
            value={draft}
            maxLength={MAX_CHARS}
            placeholder="Ask about programmes, applying, the internship…"
            autoComplete="off"
            onChange={(event) => setDraft(event.target.value)}
            disabled={busy}
          />
          <button
            type="submit"
            className="chat__send"
            disabled={busy || !draft.trim()}
            aria-label="Send question"
          >
            <Icon name={busy ? 'Loader2' : 'ArrowRight'} size={18} className={busy ? 'spin' : ''} />
          </button>
        </form>

        <p className="chat__foot">
          An assistant, not a person. Nothing here is an offer or a decision —{' '}
          <Link to="/contact">talk to the team</Link> for those.
        </p>
      </div>
    </div>
  )
}

function Bubble({ role, text, pending }) {
  return (
    <div className={`chat__msg chat__msg--${role}`}>
      {pending ? (
        <span className="chat__typing" aria-label="Thinking">
          <i />
          <i />
          <i />
        </span>
      ) : (
        <p>{linkify(text)}</p>
      )}
    </div>
  )
}

/**
 * Turn the site paths the model is told to use — /apply, /programs/year-4 —
 * into real links. Only in-app paths from a known set of first segments are
 * matched: anything else stays as text, so a hallucinated or hostile URL can
 * never become a clickable link.
 */
const ROUTES =
  /(^|[\s(])(\/(?:apply|contact|programs|services|about|roadmap|internship|training|education|consulting|mentoring|career)(?:\/[a-z0-9-]+)?)(?=[\s.,;:!?)]|$)/gi

function linkify(text) {
  const out = []
  let cursor = 0

  for (const match of String(text).matchAll(ROUTES)) {
    const [, lead, path] = match
    const start = match.index + lead.length
    if (start > cursor) out.push(String(text).slice(cursor, start))
    out.push(
      <Link key={`${path}-${start}`} to={path.toLowerCase()}>
        {path}
      </Link>,
    )
    cursor = start + path.length
  }

  out.push(String(text).slice(cursor))
  return out
}

function restore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(saved)
      ? saved.filter((m) => m?.content && (m.role === 'user' || m.role === 'assistant'))
      : []
  } catch {
    return []
  }
}
