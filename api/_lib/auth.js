/**
 * Admin authentication.
 *
 * There is no user table: administrators are configured in the environment,
 * which is the right size for a team of four and keeps credentials out of the
 * repository entirely. Passwords are stored as scrypt hashes — generate one
 * with `npm run hash-password`.
 *
 * A session is an HMAC-signed token in an HttpOnly cookie. It is verified on
 * every admin request; hiding the nav link is not security and is not what
 * protects /admin here.
 */

import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { HttpError } from './http.js'

const COOKIE = 'coc_admin'
const MAX_AGE_SECONDS = 12 * 60 * 60

/* ── Passwords ───────────────────────────────────────────────────────────── */

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 }

export function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const key = scryptSync(password, salt, SCRYPT.keylen, SCRYPT).toString('hex')
  return `scrypt$${salt}$${key}`
}

export function verifyPassword(password, stored) {
  const [scheme, salt, key] = String(stored || '').split('$')
  if (scheme !== 'scrypt' || !salt || !key) return false
  const candidate = scryptSync(password, salt, SCRYPT.keylen, SCRYPT)
  const expected = Buffer.from(key, 'hex')
  if (candidate.length !== expected.length) return false
  return timingSafeEqual(candidate, expected)
}

/**
 * Accounts come from ADMIN_ACCOUNTS as `email|scrypt$salt$hash` pairs
 * separated by commas or newlines. ADMIN_EMAIL + ADMIN_PASSWORD_HASH is
 * accepted as a single-administrator shorthand.
 */
export function accounts() {
  const raw = process.env.ADMIN_ACCOUNTS || ''
  const list = raw
    .split(/[,\n]/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const at = entry.indexOf('|')
      if (at === -1) return null
      return { email: entry.slice(0, at).trim().toLowerCase(), hash: entry.slice(at + 1).trim() }
    })
    .filter((account) => account && account.email && account.hash)

  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD_HASH) {
    list.push({
      email: process.env.ADMIN_EMAIL.trim().toLowerCase(),
      hash: process.env.ADMIN_PASSWORD_HASH.trim(),
    })
  }
  return list
}

export function authenticate(email, password) {
  const found = accounts().find((account) => account.email === String(email || '').trim().toLowerCase())
  // Hash regardless of whether the address matched, so a wrong address and a
  // wrong password take the same amount of time to reject.
  const ok = verifyPassword(password, found?.hash || hashPassword('placeholder'))
  return found && ok ? { email: found.email } : null
}

/* ── Sessions ────────────────────────────────────────────────────────────── */

function secret() {
  const value = process.env.SESSION_SECRET
  if (!value || value.length < 16) {
    throw new HttpError(503, 'Admin sign-in is not configured on this deployment.')
  }
  return value
}

export function signSession(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const mac = createHmac('sha256', secret()).update(body).digest('base64url')
  return `${body}.${mac}`
}

export function readSession(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null
  const [body, mac] = token.split('.')
  let expected
  try {
    expected = createHmac('sha256', secret()).update(body).digest('base64url')
  } catch {
    return null
  }
  const a = Buffer.from(mac || '')
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
    if (!payload.exp || payload.exp < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

export function setSessionCookie(res, email) {
  const token = signSession({ email, exp: Date.now() + MAX_AGE_SECONDS * 1000 })
  res.setHeader('Set-Cookie', cookie(token, MAX_AGE_SECONDS))
  return token
}

export function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', cookie('', 0))
}

function cookie(value, maxAge) {
  const parts = [
    `${COOKIE}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ]
  // Secure would make the cookie unusable over plain http://localhost.
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') parts.push('Secure')
  return parts.join('; ')
}

export function parseCookies(req) {
  const header = req.headers?.cookie
  if (!header) return {}
  return Object.fromEntries(
    header.split(';').map((pair) => {
      const at = pair.indexOf('=')
      return at === -1
        ? [pair.trim(), '']
        : [pair.slice(0, at).trim(), decodeURIComponent(pair.slice(at + 1).trim())]
    }),
  )
}

/** Throws 401 unless the request carries a valid admin session. */
export function requireAdmin(req) {
  const session = readSession(parseCookies(req)[COOKIE])
  if (!session) throw new HttpError(401, 'Not signed in.')
  return session
}

export const SESSION_COOKIE = COOKIE
