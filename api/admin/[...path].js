/**
 * Everything under /api/admin/*, in one function.
 *
 * Vercel bills and limits by function, and these routes share auth, the store
 * and their error handling — splitting them into eight files would buy nothing
 * but eight cold starts.
 *
 *   POST   /api/admin/login          { email, password }
 *   POST   /api/admin/logout
 *   GET    /api/admin/session        who am I, and is storage configured
 *   GET    /api/admin/stats          dashboard figures, computed from real rows
 *   GET    /api/admin/applications   ?status=&program=&q=
 *   PATCH  /api/admin/applications   { id, status?, notes? }
 *   DELETE /api/admin/applications   { id }
 *   GET    /api/admin/messages       ?kind=&status=&q=
 *   PATCH  /api/admin/messages       { id, status?, notes? }
 *   DELETE /api/admin/messages       { id }
 *   GET    /api/admin/content        the editable content document
 *   PUT    /api/admin/content        { content } — replaces the stored copy
 *   DELETE /api/admin/content        drop the stored copy, fall back to defaults
 *
 * Every route is one segment past this directory, deliberately: Vercel routes
 * a single segment to a [...path] catch-all and 404s anything deeper, so a
 * nested path would pass the tests and fail in production.
 */

import { defaults, mergeContent } from '../../content/defaults.js'
import { KEYS, store } from '../_lib/store.js'
import {
  authenticate,
  clearSessionCookie,
  requireAdmin,
  setSessionCookie,
} from '../_lib/auth.js'
import { allow, clean, handler, HttpError, json, rateLimit, readJson } from '../_lib/http.js'

const APPLICATION_STATUSES = ['new', 'reviewing', 'shortlisted', 'accepted', 'waitlisted', 'declined']
const MESSAGE_STATUSES = ['new', 'open', 'answered', 'closed']

// Said once, so every write path refuses with the same explanation.
const READ_ONLY =
  'This deployment has a read-only filesystem, so data/data.json cannot be written here. ' +
  'Connect a Vercel Blob store to the project (Storage → Blob → Connect) and redeploy: ' +
  'Vercel sets BLOB_READ_WRITE_TOKEN for you and this becomes writable.'

export default handler(async (req, res) => {
  const segments = routeOf(req)
  const route = segments.join('/')

  if (route === 'login') return login(req, res)
  if (route === 'logout') return logout(req, res)

  // Everything past this point requires a valid session cookie.
  const session = requireAdmin(req)

  switch (route) {
    case 'session': {
      if (!allow(req, res, ['GET'])) return
      return json(res, 200, {
        ok: true,
        email: session.email,
        storage: { configured: store.configured, writable: store.writable, driver: store.driver },
      })
    }
    case 'stats':
      return stats(req, res)
    case 'applications':
      return collection(req, res, KEYS.applications, APPLICATION_STATUSES)
    case 'messages':
      return collection(req, res, KEYS.messages, MESSAGE_STATUSES)
    case 'content':
      return content(req, res)
    case 'storage-check':
      return storageCheck(req, res)
    default:
      throw new HttpError(404, 'No such admin endpoint.')
  }
})

/** Works both on Vercel (req.query.path) and from a plain URL. */
function routeOf(req) {
  const fromQuery = req.query?.path
  if (Array.isArray(fromQuery)) return fromQuery
  if (typeof fromQuery === 'string') return [fromQuery]
  const url = new URL(req.url, 'http://localhost')
  return url.pathname.replace(/^\/api\/admin\/?/, '').split('/').filter(Boolean)
}

function query(req, key) {
  if (req.query && key in req.query) return String(req.query[key] ?? '')
  return new URL(req.url, 'http://localhost').searchParams.get(key) || ''
}

/* ── Auth ────────────────────────────────────────────────────────────────── */

async function login(req, res) {
  if (!allow(req, res, ['POST'])) return
  // Slow enough to make guessing pointless, generous enough for a typo.
  rateLimit(req, { key: 'admin-login', limit: 6, windowMs: 15 * 60_000 })

  const body = await readJson(req)
  const account = authenticate(clean(body.email, 160), String(body.password || ''))
  if (!account) throw new HttpError(401, 'Those credentials were not recognised.')

  setSessionCookie(res, account.email)
  return json(res, 200, {
    ok: true,
    email: account.email,
    storage: { configured: store.configured, writable: store.writable, driver: store.driver },
  })
}

async function logout(req, res) {
  if (!allow(req, res, ['POST'])) return
  clearSessionCookie(res)
  return json(res, 200, { ok: true })
}

/* ── Dashboard ───────────────────────────────────────────────────────────── */

/** Write a test record and read it back, so a broken store shows its real error. */
async function storageCheck(req, res) {
  if (!allow(req, res, ['POST'])) return
  const result = await store.check()
  return json(res, 200, { ok: true, check: result, writable: store.writable })
}

async function stats(req, res) {
  if (!allow(req, res, ['GET'])) return

  const [applications, messages, stored] = await Promise.all([
    store.read(KEYS.applications, []),
    store.read(KEYS.messages, []),
    store.read(KEYS.content, null),
  ])

  const apps = applications || []
  const msgs = messages || []
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
  const since = (rows) => rows.filter((row) => Date.parse(row.createdAt) >= weekAgo).length

  return json(res, 200, {
    ok: true,
    storage: { configured: store.configured, writable: store.writable, driver: store.driver },
    applications: {
      total: apps.length,
      thisWeek: since(apps),
      byStatus: tally(apps, 'status', APPLICATION_STATUSES),
      byProgram: tally(apps, 'program'),
      recent: apps.slice(0, 6),
    },
    messages: {
      total: msgs.length,
      thisWeek: since(msgs),
      byKind: tally(msgs, 'kind'),
      byStatus: tally(msgs, 'status', MESSAGE_STATUSES),
      recent: msgs.slice(0, 6),
    },
    content: {
      source: stored ? 'cms' : 'defaults',
      updatedAt: stored?.updatedAt || null,
      programs: (mergeContent(stored).programs || []).length,
      services: (mergeContent(stored).serviceGroups || []).reduce(
        (sum, group) => sum + (group.services?.length || 0),
        0,
      ),
      team: (mergeContent(stored).about?.team || []).length,
    },
  })
}

function tally(rows, field, order) {
  const counts = {}
  for (const row of rows) {
    const key = row[field] || 'unknown'
    counts[key] = (counts[key] || 0) + 1
  }
  if (!order) return counts
  // Keep a known order and always show the empty states — a status with zero
  // rows is information, not something to hide.
  return Object.fromEntries(order.map((key) => [key, counts[key] || 0]))
}

/* ── Applications & messages ─────────────────────────────────────────────── */

async function collection(req, res, key, statuses) {
  if (!allow(req, res, ['GET', 'PATCH', 'DELETE'])) return

  if (req.method === 'GET') {
    const rows = (await store.read(key, [])) || []
    const status = query(req, 'status')
    const kind = query(req, 'kind')
    const program = query(req, 'program')
    const term = query(req, 'q').toLowerCase()

    const filtered = rows.filter((row) => {
      if (status && row.status !== status) return false
      if (kind && row.kind !== kind) return false
      if (program && row.program !== program) return false
      if (term) {
        const haystack = [row.name, row.email, row.institution, row.organisation, row.program, row.subject, row.message, row.motivation]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(term)) return false
      }
      return true
    })

    return json(res, 200, {
      ok: true,
      rows: filtered,
      total: rows.length,
      storage: { configured: store.configured, writable: store.writable, driver: store.driver },
    })
  }

  if (!store.writable) throw new HttpError(503, READ_ONLY)
  const body = await readJson(req)
  const id = clean(body.id, 60)
  if (!id) throw new HttpError(422, 'Which record?')

  if (req.method === 'DELETE') {
    const removed = await store.remove(key, id)
    if (!removed) throw new HttpError(404, 'That record is already gone.')
    return json(res, 200, { ok: true, id })
  }

  const changes = {}
  if (body.status !== undefined) {
    const status = clean(body.status, 40)
    if (!statuses.includes(status)) throw new HttpError(422, `Unknown status "${status}".`)
    changes.status = status
  }
  if (body.notes !== undefined) changes.notes = clean(body.notes, 4000)
  if (!Object.keys(changes).length) throw new HttpError(422, 'Nothing to change.')

  const row = await store.patch(key, id, changes)
  if (!row) throw new HttpError(404, 'No record with that id.')
  return json(res, 200, { ok: true, row })
}

/* ── Content ─────────────────────────────────────────────────────────────── */

/**
 * GET reads the document, PUT saves it, DELETE restores the defaults.
 *
 * The reset used to live at /api/admin/content/reset, which 404s on Vercel:
 * the platform routes one path segment past the function's own directory to
 * a [...path] catch-all, not two. Anything deeper has to be a method on an
 * existing endpoint rather than a nested path.
 */
async function content(req, res) {
  if (!allow(req, res, ['GET', 'PUT', 'DELETE'])) return

  if (req.method === 'GET') {
    const stored = await store.read(KEYS.content, null)
    return json(res, 200, {
      ok: true,
      content: mergeContent(stored),
      source: stored ? 'cms' : 'defaults',
      storage: { configured: store.configured, writable: store.writable, driver: store.driver },
    })
  }

  if (!store.writable) throw new HttpError(503, READ_ONLY)

  if (req.method === 'DELETE') {
    await store.write(KEYS.content, null)
    return json(res, 200, { ok: true, content: defaults, source: 'defaults' })
  }

  const body = await readJson(req)
  if (!body.content || typeof body.content !== 'object' || Array.isArray(body.content)) {
    throw new HttpError(422, 'Expected a content object.')
  }

  // Merge over the defaults before storing so a saved document is always
  // complete — a later code change that adds a field will not blank it.
  const next = mergeContent(body.content)
  next.updatedAt = new Date().toISOString()
  await store.write(KEYS.content, next)
  return json(res, 200, { ok: true, content: next, source: 'cms' })
}

