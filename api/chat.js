/**
 * POST /api/chat — the FAQ assistant on the site.
 *
 * ── Why this endpoint exists at all ──────────────────────────────────────
 * The browser never talks to OpenRouter. It talks to us, and we hold the key.
 * A key in client-side JavaScript is a public key: anyone can read the bundle
 * and spend the balance. Everything that protects the account lives here —
 * the credential, the rate limit, the model choice, the length caps and the
 * system prompt the visitor cannot see or overwrite.
 *
 * ── What it answers with ─────────────────────────────────────────────────
 * The model is grounded in the site's own content document, read live from
 * the store, so an edit in /admin changes what the bot says. It is told to
 * refuse rather than guess about prices, dates and job outcomes, because a
 * wrong answer here is a promise the team then has to keep.
 *
 * ── Shape of the response ────────────────────────────────────────────────
 * The answer streams back as plain UTF-8 text, so the first words appear in
 * about a second instead of the whole reply arriving after three. Any failure
 * *before* the first byte is a normal JSON error; once bytes are on the wire
 * we are committed to a 200 and the client keeps whatever arrived.
 */

import { mergeContent } from '../content/defaults.js'
import { KEYS, store } from './_lib/store.js'
import { allow, clean, handler, json, rateLimit, readJson } from './_lib/http.js'
import { systemPrompt } from './_lib/brief.js'

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions'

/**
 * The default is a small, fast, well-grounded model — this is retrieval and
 * paraphrase, not reasoning, and a visitor waiting on a chat bubble notices
 * latency far more than eloquence. Overridable per deployment; the fallback
 * is only reached if the first provider is down.
 */
const MODELS = (process.env.OPENROUTER_MODEL || 'google/gemini-2.5-flash-lite')
  .split(',')
  .map((name) => name.trim())
  .filter(Boolean)
const FALLBACK_MODEL = 'mistralai/mistral-small-24b-instruct-2501'

/** Caps. Each one is a spending limit as much as a quality control. */
const MAX_TURNS = 10 // conversation turns sent as history
const MAX_CHARS = 700 // per message
const MAX_TOKENS = 320 // per answer — a chat bubble, not an essay
const TIMEOUT_MS = 25_000

/** The content document, cached briefly: every turn needs it and it changes
 *  only when someone saves in /admin. */
let briefCache = { prompt: null, stamp: 0 }
const BRIEF_MS = 60_000

export default handler(async (req, res) => {
  if (!allow(req, res, ['POST'])) return

  // Generous enough for a real conversation, tight enough that a script
  // cannot run up a bill. Chat is the only endpoint here that costs money.
  rateLimit(req, { key: 'chat', limit: 24, windowMs: 10 * 60_000 })

  if (!process.env.OPENROUTER_API_KEY) {
    return json(res, 503, {
      ok: false,
      error: 'The assistant is not switched on for this deployment.',
    })
  }

  const body = await readJson(req)
  const messages = sanitise(body.messages)
  if (!messages.length) {
    return json(res, 422, { ok: false, error: 'Ask me something and I will do my best.' })
  }

  const answer = await ask(messages)
  if (!answer.ok) return json(res, answer.status, { ok: false, error: answer.error })

  res.statusCode = 200
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  // Proxies that buffer would defeat the point of streaming at all.
  res.setHeader('X-Accel-Buffering', 'no')

  for await (const chunk of answer.stream) res.write(chunk)
  res.end()
})

/**
 * Keep only what a chat turn may contain. The client sends its own history
 * back, so this is untrusted input that decides what the model reads: a
 * `role` outside the two we expect, or a 40kB "message", must not survive.
 */
function sanitise(input) {
  if (!Array.isArray(input)) return []
  return input
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: clean(m.content, MAX_CHARS) }))
    .filter((m) => m.content)
    .slice(-MAX_TURNS)
}

async function prompt() {
  if (briefCache.prompt && Date.now() - briefCache.stamp < BRIEF_MS) return briefCache.prompt
  const stored = await store.read(KEYS.content, null)
  briefCache = { prompt: systemPrompt(mergeContent(stored)), stamp: Date.now() }
  return briefCache.prompt
}

/** Try each model in turn; return a token stream, or a reason we could not. */
async function ask(messages) {
  const system = await prompt()
  const candidates = [...MODELS, FALLBACK_MODEL]
  let last = null

  for (const model of candidates) {
    const attempt = await call(model, system, messages)
    if (attempt.ok) return attempt
    last = attempt
    // A bad request is our fault and will fail identically on every model;
    // only a provider-side problem is worth trying the next one for.
    if (attempt.status < 500 && attempt.status !== 429) break
  }

  return last
}

async function call(model, system, messages) {
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS)

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      signal: abort.signal,
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        // OpenRouter attributes usage to the site rather than to a bare key,
        // which is what makes the dashboard readable later.
        'HTTP-Referer': 'https://www.callofcodesrw.com',
        'X-Title': 'Call of Codes',
      },
      body: JSON.stringify({
        model,
        stream: true,
        temperature: 0.3,
        max_tokens: MAX_TOKENS,
        messages: [{ role: 'system', content: system }, ...messages],
      }),
    })

    if (!res.ok || !res.body) {
      const detail = await res.text().catch(() => '')
      // The status and model are useful in the log; the visitor's question is
      // not ours to keep, so it never appears here.
      console.error('[chat]', model, res.status, detail.slice(0, 200))
      clearTimeout(timer)
      return { ok: false, status: res.status, error: message(res.status) }
    }

    return { ok: true, stream: tokens(res.body, timer) }
  } catch (err) {
    clearTimeout(timer)
    const timedOut = err?.name === 'AbortError'
    console.error('[chat]', model, timedOut ? 'timeout' : err?.message)
    return {
      ok: false,
      status: 504,
      error: timedOut
        ? 'That took too long. Try asking again, or message the team at /contact.'
        : 'The assistant is unavailable right now. The team is reachable at /contact.',
    }
  }
}

function message(status) {
  if (status === 401 || status === 403) return 'The assistant is not configured correctly. Please use /contact.'
  if (status === 402) return 'The assistant is out of credit for now. The team is reachable at /contact.'
  if (status === 429) return 'A lot of people are asking at once. Give it a moment and try again.'
  return 'The assistant is unavailable right now. The team is reachable at /contact.'
}

/**
 * OpenRouter speaks server-sent events: `data: {json}` lines, `data: [DONE]`
 * at the end, and periodic `: comment` keep-alives. Unwrap it to bare text so
 * the browser can append what arrives without parsing anything.
 *
 * SSE frames are not guaranteed to align with network chunks, so a partial
 * line is held back until its newline arrives.
 */
async function* tokens(body, timer) {
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    for await (const chunk of body) {
      buffer += decoder.decode(chunk, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.startsWith('data:')) continue
        const payload = line.slice(5).trim()
        if (!payload || payload === '[DONE]') continue
        try {
          const text = JSON.parse(payload).choices?.[0]?.delta?.content
          if (text) yield text
        } catch {
          // A frame we cannot parse costs a token, not the answer.
        }
      }
    }
  } finally {
    clearTimeout(timer)
  }
}
