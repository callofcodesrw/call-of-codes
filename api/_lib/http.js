/**
 * The small amount of plumbing every function needs: JSON in, JSON out,
 * method guards, a best-effort rate limit and input sanitising.
 */

export function json(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

export function fail(res, status, message, extra = {}) {
  return json(res, status, { ok: false, error: message, ...extra })
}

/** Reject anything that is not one of `methods`; returns false if it handled. */
export function allow(req, res, methods) {
  if (methods.includes(req.method)) return true
  res.setHeader('Allow', methods.join(', '))
  fail(res, 405, 'Method not allowed')
  return false
}

/**
 * Vercel parses JSON bodies for us, but the same handlers run under `vercel
 * dev`, under a plain node server and in tests — so read the stream when the
 * body has not already been parsed.
 */
export async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string') return safeParse(req.body)

  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    // A marketing site never receives a megabyte of form data.
    if (size > 256 * 1024) throw new HttpError(413, 'Payload too large')
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  if (!chunks.length) return {}
  return safeParse(Buffer.concat(chunks).toString('utf8'))
}

function safeParse(text) {
  try {
    return JSON.parse(text)
  } catch {
    throw new HttpError(400, 'Invalid JSON body')
  }
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

/** Wrap a handler so a thrown HttpError becomes a clean response. */
export function handler(fn) {
  return async (req, res) => {
    try {
      await fn(req, res)
    } catch (err) {
      // An HttpError is a message we chose to send; anything else is a bug,
      // and its message could name a file path, a query or a credential. So
      // the distinction is deliberate-vs-unexpected, not 4xx-vs-5xx: a
      // deliberate 503 ("this deployment is read-only, here is the fix") is
      // exactly the text the caller needs, and scrubbing it left the admin
      // staring at "something went wrong" with nothing to act on.
      const deliberate = err instanceof HttpError
      const status = deliberate ? err.status : 500
      if (status >= 500) console.error('[api]', req.url, err?.message)
      fail(res, status, deliberate ? err.message : 'Something went wrong on our side.')
    }
  }
}

/* ── Input hygiene ───────────────────────────────────────────────────────── */

/** Trim, cap and strip control characters. Everything from a form goes through
 *  this before it is stored or put in an email. */
export function clean(value, max = 2000) {
  if (value === undefined || value === null) return ''
  return String(value)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/gu, '')
    .trim()
    .slice(0, max)
}

export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
}

/**
 * A phone number we could actually dial or message.
 *
 * Deliberately permissive about shape — people write 0788 123 456,
 * +250 788 123 456 and (250) 788-123-456 and all three are the same number.
 * What it checks is that enough digits are there: 7 is the shortest national
 * number in use, 15 is the E.164 maximum.
 */
export function isPhone(value) {
  if (!/^[+()\-.\s\d]+$/.test(value)) return false
  const digits = value.replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15
}

/** Escape for interpolation into the HTML half of an email. */
export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/* ── Rate limiting ───────────────────────────────────────────────────────── */

const buckets = new Map()

/**
 * Best-effort, per-instance limiting. Serverless spreads requests across
 * instances so this is a speed bump, not a wall — enough to stop a script
 * hammering the contact form, and it costs nothing.
 */
export function rateLimit(req, { key = 'default', limit = 8, windowMs = 60_000 } = {}) {
  const id = `${key}:${clientIp(req)}`
  const now = Date.now()
  const hits = (buckets.get(id) || []).filter((t) => now - t < windowMs)
  hits.push(now)
  buckets.set(id, hits)

  // Keep the map from growing without bound on a long-lived instance.
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k)
  }

  if (hits.length > limit) throw new HttpError(429, 'Too many requests. Please try again shortly.')
}

export function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded) return forwarded.split(',')[0].trim()
  return req.socket?.remoteAddress || 'unknown'
}
