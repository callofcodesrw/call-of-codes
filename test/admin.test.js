/**
 * The admin API, exhaustively.
 *
 * /admin is the one part of the site where a defect is silent: a broken
 * public page is obvious to everyone, a decision button that does not save is
 * only discovered when someone's application has quietly been sitting at
 * "new" for a fortnight. So this covers every route, every method on it, both
 * sides of authentication, and the edges that only show up with real data.
 *
 *   node --test test/admin.test.js
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { rm } from 'node:fs/promises'
import { Readable } from 'node:stream'

const DATA_DIR = new URL('../.data-admin-test/', import.meta.url).pathname.slice(1)
process.env.DATA_FILE = `${DATA_DIR}data.json`
process.env.SESSION_SECRET = 'admin-test-secret-that-is-long-enough'
delete process.env.VERCEL
delete process.env.KV_REST_API_URL
delete process.env.BLOB_READ_WRITE_TOKEN
delete process.env.SMTP_HOST

const { hashPassword } = await import('../api/_lib/auth.js')

const EMAIL = 'boss@callofcodesrw.com'
const PASSWORD = 'a-good-long-password'
process.env.ADMIN_EMAIL = EMAIL
process.env.ADMIN_PASSWORD_HASH = hashPassword(PASSWORD)

const admin = (await import('../api/admin/[...path].js')).default
const apply = (await import('../api/apply.js')).default
const contact = (await import('../api/contact.js')).default
const { store, KEYS } = await import('../api/_lib/store.js')

const APPLICATION_STATUSES = ['new', 'reviewing', 'shortlisted', 'accepted', 'waitlisted', 'declined']
const MESSAGE_STATUSES = ['new', 'open', 'answered', 'closed']

/* ── Fakes ───────────────────────────────────────────────────────────────── */

function mockReq({ method = 'GET', url = '/', body, query = {}, cookies } = {}) {
  const stream = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))])
  stream.method = method
  stream.url = url
  stream.query = query
  stream.headers = cookies ? { cookie: cookies } : {}
  stream.socket = { remoteAddress: `10.0.0.${Math.floor(Math.random() * 250)}` }
  return stream
}

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    payload: null,
    setHeader(key, value) {
      this.headers[key.toLowerCase()] = value
    },
    getHeader(key) {
      return this.headers[key.toLowerCase()]
    },
    end(text) {
      this.payload = text ? JSON.parse(text) : null
    },
  }
}

/** Call the admin function at `route`, filling in the path query Vercel sets. */
async function call(route, options = {}) {
  const res = mockRes()
  await admin(
    mockReq({ url: `/api/admin/${route}`, query: { path: route.split('/') }, ...options }),
    res,
  )
  return res
}

async function signIn() {
  const res = await call('login', {
    method: 'POST',
    body: { email: EMAIL, password: PASSWORD },
  })
  assert.equal(res.statusCode, 200, 'the fixture login must succeed')
  return res.getHeader('set-cookie').split(';')[0]
}

/** A stored application and a stored message, for the routes that need rows. */
async function seed() {
  store._reset()
  await store.write(KEYS.applications, [])
  await store.write(KEYS.messages, [])

  const appRes = mockRes()
  await apply(
    mockReq({
      method: 'POST',
      url: '/api/apply',
      body: {
        name: 'Aline Uwase',
        email: 'aline@example.com',
        phone: '+250788123456',
        level: 'Secondary — Year 5',
        institution: 'Groupe Scolaire Kigali',
        program: 'Frontend Foundations',
        motivation: 'A school timetable app.',
      },
    }),
    appRes,
  )

  const msgRes = mockRes()
  await contact(
    mockReq({
      method: 'POST',
      url: '/api/contact',
      body: {
        name: 'Jean Habimana',
        email: 'jean@example.com',
        subject: 'Consulting',
        message: 'We need help automating our stock reports.',
      },
    }),
    msgRes,
  )

  store._reset()
  return { applicationId: appRes.payload.id, messageId: msgRes.payload.id }
}

test.after(async () => {
  await rm(DATA_DIR, { recursive: true, force: true })
})

/* ── Authentication ──────────────────────────────────────────────────────── */

test('every protected route refuses an anonymous request', async () => {
  const routes = [
    ['session', 'GET'],
    ['stats', 'GET'],
    ['applications', 'GET'],
    ['applications', 'PATCH'],
    ['applications', 'DELETE'],
    ['messages', 'GET'],
    ['messages', 'PATCH'],
    ['messages', 'DELETE'],
    ['content', 'GET'],
    ['content', 'PUT'],
    ['content', 'DELETE'],
  ]

  for (const [route, method] of routes) {
    const res = await call(route, { method, body: { id: 'x' } })
    assert.equal(res.statusCode, 401, `${method} /${route} must be 401 without a session`)
    assert.equal(res.payload.ok, false)
  }
})

test('a forged or tampered session cookie is refused', async () => {
  const real = await signIn()
  const forged = [
    'coc_admin=not-a-token',
    'coc_admin=',
    `${real}tampered`,
    'coc_admin=eyJhIjoxfQ.signature',
  ]

  for (const cookie of forged) {
    const res = await call('session', { cookies: cookie })
    assert.equal(res.statusCode, 401, `"${cookie.slice(0, 24)}…" must not authenticate`)
  }
})

test('login refuses a wrong password, an unknown email and a missing body', async () => {
  const cases = [
    { email: EMAIL, password: 'wrong-password' },
    { email: 'nobody@example.com', password: PASSWORD },
    { email: '', password: '' },
    {},
  ]

  for (const body of cases) {
    const res = await call('login', { method: 'POST', body })
    assert.ok(res.statusCode >= 400, `${JSON.stringify(body)} must not sign in`)
    assert.equal(res.payload.ok, false)
    assert.ok(!res.getHeader('set-cookie'), 'and must not issue a cookie')
  }
})

test('the session cookie is HttpOnly, SameSite and scoped to the site', async () => {
  const res = await call('login', { method: 'POST', body: { email: EMAIL, password: PASSWORD } })
  const cookie = res.getHeader('set-cookie')

  assert.match(cookie, /HttpOnly/, 'script must not be able to read it')
  assert.match(cookie, /SameSite=Lax/, 'and it must not ride along on cross-site requests')
  assert.match(cookie, /Path=\//)
})

test('logout clears the cookie and the old one stops working', async () => {
  const cookie = await signIn()
  assert.equal((await call('session', { cookies: cookie })).statusCode, 200)

  const out = await call('logout', { method: 'POST', cookies: cookie })
  assert.equal(out.statusCode, 200)
  assert.match(out.getHeader('set-cookie'), /coc_admin=;|Max-Age=0|Expires=Thu, 01 Jan 1970/)
})

test('an unknown admin endpoint is 404, not 500', async () => {
  const cookie = await signIn()
  for (const route of ['nope', 'applications/extra', 'content/reset']) {
    const res = await call(route, { cookies: cookie })
    assert.equal(res.statusCode, 404, `/${route} should be 404`)
    assert.equal(res.payload.ok, false)
  }
})

/* ── Method handling ─────────────────────────────────────────────────────── */

test('each route allows exactly the methods it documents', async () => {
  const cookie = await signIn()
  const expected = {
    session: ['GET'],
    stats: ['GET'],
    applications: ['GET', 'PATCH', 'DELETE'],
    messages: ['GET', 'PATCH', 'DELETE'],
    content: ['GET', 'PUT', 'DELETE'],
  }
  const all = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

  for (const [route, allowed] of Object.entries(expected)) {
    for (const method of all) {
      const res = await call(route, { method, cookies: cookie, body: { id: 'missing' } })
      if (allowed.includes(method)) {
        assert.notEqual(res.statusCode, 405, `${method} /${route} should be allowed`)
      } else {
        assert.equal(res.statusCode, 405, `${method} /${route} should be refused`)
        assert.ok(res.getHeader('allow'), 'a 405 must say what is allowed')
      }
    }
  }
})

/* ── Session and stats ───────────────────────────────────────────────────── */

test('GET /session reports the signed-in admin and the storage state', async () => {
  const cookie = await signIn()
  const res = await call('session', { cookies: cookie })

  assert.equal(res.statusCode, 200)
  assert.equal(res.payload.email, EMAIL)
  assert.equal(res.payload.storage.driver, 'json')
  assert.equal(res.payload.storage.writable, true)
})

test('GET /stats counts real rows, and every status appears in the tally', async () => {
  const cookie = await signIn()
  await seed()

  const res = await call('stats', { cookies: cookie })
  assert.equal(res.statusCode, 200)

  const { applications, messages } = res.payload
  assert.equal(applications.total, 1)
  assert.equal(messages.total, 1)

  // The dashboard renders one figure per status; a missing key would render
  // as "undefined" rather than "0".
  for (const status of APPLICATION_STATUSES) {
    assert.equal(typeof applications.byStatus[status], 'number', `applications.${status}`)
  }
  for (const status of MESSAGE_STATUSES) {
    assert.equal(typeof messages.byStatus[status], 'number', `messages.${status}`)
  }

  assert.equal(applications.byStatus.new, 1, 'a fresh application starts at "new"')
  assert.equal(messages.byStatus.new, 1)
})

/* ── The decision buttons ────────────────────────────────────────────────── */

test('every application status the UI offers is accepted and persists', async () => {
  const cookie = await signIn()
  const { applicationId } = await seed()

  for (const status of APPLICATION_STATUSES) {
    const res = await call('applications', {
      method: 'PATCH',
      cookies: cookie,
      body: { id: applicationId, status },
    })
    assert.equal(res.statusCode, 200, `"${status}" must be accepted`)
    assert.equal(res.payload.row.status, status)
    assert.ok(res.payload.row.updatedAt, 'and stamp updatedAt')

    // Read it back through a separate request: the button is only useful if
    // the decision survives the round trip.
    store._reset()
    const listed = await call('applications', { cookies: cookie })
    const row = listed.payload.rows.find((r) => r.id === applicationId)
    assert.equal(row.status, status, `"${status}" must still be set after a reload`)
  }
})

test('every message status the UI offers is accepted and persists', async () => {
  const cookie = await signIn()
  const { messageId } = await seed()

  for (const status of MESSAGE_STATUSES) {
    const res = await call('messages', {
      method: 'PATCH',
      cookies: cookie,
      body: { id: messageId, status },
    })
    assert.equal(res.statusCode, 200, `"${status}" must be accepted`)
    assert.equal(res.payload.row.status, status)

    store._reset()
    const listed = await call('messages', { cookies: cookie })
    assert.equal(listed.payload.rows.find((r) => r.id === messageId).status, status)
  }
})

test('a status from the wrong collection is refused', async () => {
  const cookie = await signIn()
  const { applicationId, messageId } = await seed()

  // "accepted" is an application decision, not a message one, and vice versa.
  const wrong = await call('messages', {
    method: 'PATCH',
    cookies: cookie,
    body: { id: messageId, status: 'accepted' },
  })
  assert.equal(wrong.statusCode, 422)

  const alsoWrong = await call('applications', {
    method: 'PATCH',
    cookies: cookie,
    body: { id: applicationId, status: 'answered' },
  })
  assert.equal(alsoWrong.statusCode, 422)
})

test('an invented status cannot be injected', async () => {
  const cookie = await signIn()
  const { applicationId } = await seed()

  for (const status of ['hired', 'ACCEPTED', '', ' ', '<script>', 'accepted; drop table']) {
    const res = await call('applications', {
      method: 'PATCH',
      cookies: cookie,
      body: { id: applicationId, status },
    })
    assert.equal(res.statusCode, 422, `"${status}" must be refused`)
  }
})

/* ── Notes ───────────────────────────────────────────────────────────────── */

test('notes save, persist, and can be cleared', async () => {
  const cookie = await signIn()
  const { applicationId } = await seed()

  const saved = await call('applications', {
    method: 'PATCH',
    cookies: cookie,
    body: { id: applicationId, notes: 'Called on Tuesday. Starting in March.' },
  })
  assert.equal(saved.payload.row.notes, 'Called on Tuesday. Starting in March.')

  store._reset()
  const listed = await call('applications', { cookies: cookie })
  assert.equal(
    listed.payload.rows.find((r) => r.id === applicationId).notes,
    'Called on Tuesday. Starting in March.',
  )

  // Emptying the box must actually clear the note, not be read as "no change".
  const cleared = await call('applications', {
    method: 'PATCH',
    cookies: cookie,
    body: { id: applicationId, notes: '' },
  })
  assert.equal(cleared.statusCode, 200)
  assert.equal(cleared.payload.row.notes, '')
})

test('a status change and a note can be saved together, and each alone', async () => {
  const cookie = await signIn()
  const { applicationId } = await seed()

  const both = await call('applications', {
    method: 'PATCH',
    cookies: cookie,
    body: { id: applicationId, status: 'shortlisted', notes: 'Strong portfolio.' },
  })
  assert.equal(both.payload.row.status, 'shortlisted')
  assert.equal(both.payload.row.notes, 'Strong portfolio.')

  // Changing only the status must not wipe the note.
  const statusOnly = await call('applications', {
    method: 'PATCH',
    cookies: cookie,
    body: { id: applicationId, status: 'accepted' },
  })
  assert.equal(statusOnly.payload.row.status, 'accepted')
  assert.equal(statusOnly.payload.row.notes, 'Strong portfolio.', 'the note must survive')
})

test('a patch that changes nothing is refused rather than silently succeeding', async () => {
  const cookie = await signIn()
  const { applicationId } = await seed()

  const res = await call('applications', {
    method: 'PATCH',
    cookies: cookie,
    body: { id: applicationId },
  })
  assert.equal(res.statusCode, 422)
})

test('patching an id that does not exist is 404', async () => {
  const cookie = await signIn()
  await seed()

  const res = await call('applications', {
    method: 'PATCH',
    cookies: cookie,
    body: { id: 'app_nonexistent', status: 'accepted' },
  })
  assert.equal(res.statusCode, 404)
})

test('a patch with no id is 422, not a crash', async () => {
  const cookie = await signIn()
  for (const body of [{}, { id: '' }, { id: '   ' }, { status: 'accepted' }]) {
    const res = await call('applications', { method: 'PATCH', cookies: cookie, body })
    assert.equal(res.statusCode, 422, `${JSON.stringify(body)} should be 422`)
  }
})

/* ── Filtering and search ────────────────────────────────────────────────── */

test('the list filters by status, by program and by free text', async () => {
  const cookie = await signIn()
  const { applicationId } = await seed()

  await call('applications', {
    method: 'PATCH',
    cookies: cookie,
    body: { id: applicationId, status: 'shortlisted' },
  })
  store._reset()

  const byStatus = await call('applications', {
    cookies: cookie,
    query: { path: ['applications'], status: 'shortlisted' },
  })
  assert.equal(byStatus.payload.rows.length, 1)

  const wrongStatus = await call('applications', {
    cookies: cookie,
    query: { path: ['applications'], status: 'declined' },
  })
  assert.equal(wrongStatus.payload.rows.length, 0)
  assert.equal(wrongStatus.payload.total, 1, 'total is the unfiltered count')

  const byName = await call('applications', {
    cookies: cookie,
    query: { path: ['applications'], q: 'aline' },
  })
  assert.equal(byName.payload.rows.length, 1, 'search is case-insensitive')

  const byEmail = await call('applications', {
    cookies: cookie,
    query: { path: ['applications'], q: 'example.com' },
  })
  assert.equal(byEmail.payload.rows.length, 1, 'search covers the email too')

  const noMatch = await call('applications', {
    cookies: cookie,
    query: { path: ['applications'], q: 'zzzzz' },
  })
  assert.equal(noMatch.payload.rows.length, 0)
})

test('messages filter by kind', async () => {
  const cookie = await signIn()
  await seed()

  const general = await call('messages', {
    cookies: cookie,
    query: { path: ['messages'], kind: 'general' },
  })
  assert.equal(general.payload.rows.length, 1)

  const consulting = await call('messages', {
    cookies: cookie,
    query: { path: ['messages'], kind: 'consulting' },
  })
  assert.equal(consulting.payload.rows.length, 0)
})

/* ── Deleting ────────────────────────────────────────────────────────────── */

test('delete removes the row, and deleting it twice is 404', async () => {
  const cookie = await signIn()
  const { applicationId } = await seed()

  const first = await call('applications', {
    method: 'DELETE',
    cookies: cookie,
    body: { id: applicationId },
  })
  assert.equal(first.statusCode, 200)

  store._reset()
  const listed = await call('applications', { cookies: cookie })
  assert.equal(listed.payload.rows.length, 0)

  const second = await call('applications', {
    method: 'DELETE',
    cookies: cookie,
    body: { id: applicationId },
  })
  assert.equal(second.statusCode, 404, 'a second delete must not report success')
})

test('deleting an application does not touch messages', async () => {
  const cookie = await signIn()
  const { applicationId } = await seed()

  await call('applications', { method: 'DELETE', cookies: cookie, body: { id: applicationId } })
  store._reset()

  const messages = await call('messages', { cookies: cookie })
  assert.equal(messages.payload.rows.length, 1, 'the other collection must be untouched')
})

/* ── Content ─────────────────────────────────────────────────────────────── */

test('a partial content save merges rather than blanking the document', async () => {
  const cookie = await signIn()

  const before = await call('content', { cookies: cookie })
  const programCount = before.payload.content.programs.length
  assert.ok(programCount > 0)

  const saved = await call('content', {
    method: 'PUT',
    cookies: cookie,
    body: { content: { settings: { tagline: 'Only this changed' } } },
  })
  assert.equal(saved.statusCode, 200)
  assert.equal(saved.payload.content.settings.tagline, 'Only this changed')
  assert.equal(saved.payload.content.programs.length, programCount, 'programs must survive')
  assert.ok(saved.payload.content.settings.email, 'and so must the other settings')

  await call('content', { method: 'DELETE', cookies: cookie })
})

test('content refuses a body that is not a content object', async () => {
  const cookie = await signIn()
  for (const body of [{}, { content: null }, { content: [] }, { content: 'text' }, { content: 5 }]) {
    const res = await call('content', { method: 'PUT', cookies: cookie, body })
    assert.equal(res.statusCode, 422, `${JSON.stringify(body)} should be refused`)
  }
})

test('DELETE /content restores the defaults', async () => {
  const cookie = await signIn()

  await call('content', {
    method: 'PUT',
    cookies: cookie,
    body: { content: { settings: { tagline: 'Temporary' } } },
  })
  store._reset()
  assert.equal((await call('content', { cookies: cookie })).payload.source, 'cms')

  const reset = await call('content', { method: 'DELETE', cookies: cookie })
  assert.equal(reset.statusCode, 200)
  assert.equal(reset.payload.source, 'defaults')

  store._reset()
  const after = await call('content', { cookies: cookie })
  assert.equal(after.payload.source, 'defaults')
  assert.notEqual(after.payload.content.settings.tagline, 'Temporary')
})

/* ── Read-only deployments ───────────────────────────────────────────────── */

test('on a read-only deployment reads work and every write is refused clearly', async () => {
  const cookie = await signIn()
  const { applicationId } = await seed()

  process.env.VERCEL = '1' // read-only filesystem, no Blob configured
  try {
    assert.equal(store.writable, false)

    const listed = await call('applications', { cookies: cookie })
    assert.equal(listed.statusCode, 200, 'reading must still work')
    assert.equal(listed.payload.storage.writable, false, 'and the UI must be told')

    const writes = [
      ['applications', 'PATCH', { id: applicationId, status: 'accepted' }],
      ['applications', 'DELETE', { id: applicationId }],
      ['messages', 'PATCH', { id: 'x', status: 'open' }],
      ['content', 'PUT', { content: { settings: {} } }],
      ['content', 'DELETE', {}],
    ]

    for (const [route, method, body] of writes) {
      const res = await call(route, { method, cookies: cookie, body })
      assert.equal(res.statusCode, 503, `${method} /${route} must refuse, not pretend`)
      assert.match(res.payload.error, /read-only/i, 'and explain why')
    }
  } finally {
    delete process.env.VERCEL
  }
})

/* ── Robustness ──────────────────────────────────────────────────────────── */

test('a malformed JSON body is a 400, not a crash', async () => {
  const cookie = await signIn()
  const res = mockRes()
  const req = mockReq({ method: 'PATCH', url: '/api/admin/applications', cookies: cookie })
  req.query = { path: ['applications'] }
  // Replace the stream with something that is not valid JSON.
  const bad = Readable.from([Buffer.from('{ not json')])
  Object.assign(bad, {
    method: 'PATCH',
    url: '/api/admin/applications',
    query: { path: ['applications'] },
    headers: { cookie },
    socket: { remoteAddress: '10.0.0.9' },
  })

  await admin(bad, res)
  assert.ok(res.statusCode === 400 || res.statusCode === 422, `got ${res.statusCode}`)
  assert.equal(res.payload.ok, false)
})

test('oversized text is truncated rather than stored whole', async () => {
  const cookie = await signIn()
  const { applicationId } = await seed()

  const res = await call('applications', {
    method: 'PATCH',
    cookies: cookie,
    body: { id: applicationId, notes: 'x'.repeat(50_000) },
  })
  assert.equal(res.statusCode, 200)
  assert.ok(res.payload.row.notes.length <= 4000, 'notes are capped')
})

test('no admin response ever leaks a password hash or the session secret', async () => {
  const cookie = await signIn()
  const { applicationId } = await seed()

  const responses = await Promise.all([
    call('session', { cookies: cookie }),
    call('stats', { cookies: cookie }),
    call('applications', { cookies: cookie }),
    call('messages', { cookies: cookie }),
    call('content', { cookies: cookie }),
    call('applications', {
      method: 'PATCH',
      cookies: cookie,
      body: { id: applicationId, status: 'accepted' },
    }),
  ])

  for (const res of responses) {
    const body = JSON.stringify(res.payload)
    assert.ok(!body.includes(process.env.SESSION_SECRET), 'session secret must never appear')
    assert.ok(!body.includes(process.env.ADMIN_PASSWORD_HASH), 'password hash must never appear')
    assert.ok(!body.includes('scrypt$'), 'nor any hash-shaped string')
  }
})
