/**
 * API tests.
 *
 * The handlers are plain (req, res) functions, so they are exercised directly
 * with fakes rather than over HTTP — no server, no port, and it runs the same
 * on a laptop and in CI.
 *
 *   npm test
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { rm } from 'node:fs/promises'
import { Readable } from 'node:stream'

// Configure the environment before anything reads it at import time.
const DATA_DIR = new URL('../.data-test/', import.meta.url).pathname.slice(1)
process.env.DATA_FILE = `${DATA_DIR}data.json`
process.env.SESSION_SECRET = 'test-secret-that-is-long-enough'
delete process.env.VERCEL
delete process.env.KV_REST_API_URL
delete process.env.BLOB_READ_WRITE_TOKEN
delete process.env.SMTP_HOST

const { hashPassword, verifyPassword, readSession, signSession } = await import('../api/_lib/auth.js')

process.env.ADMIN_EMAIL = 'boss@callofcodesrw.com'
process.env.ADMIN_PASSWORD_HASH = hashPassword('a-good-long-password')

const apply = (await import('../api/apply.js')).default
const contact = (await import('../api/contact.js')).default
const content = (await import('../api/content.js')).default
const admin = (await import('../api/admin/[...path].js')).default

/* ── Fakes ───────────────────────────────────────────────────────────────── */

function mockReq({ method = 'GET', url = '/', body, query = {}, cookies } = {}) {
  // A real request stream yields Buffers, so the fake must too.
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

async function call(handler, options) {
  const res = mockRes()
  await handler(mockReq(options), res)
  return res
}

test.after(async () => {
  await rm(DATA_DIR, { recursive: true, force: true })
})

test('the store writes to data.json and is read-only on Vercel', async () => {
  const { store } = await import('../api/_lib/store.js')
  assert.equal(store.driver, 'json')
  assert.equal(store.writable, true, 'writable off Vercel')

  process.env.VERCEL = '1'
  assert.equal(store.writable, false, 'a Vercel filesystem cannot be written')
  delete process.env.VERCEL
})

test('a Blob token selects the blob driver, which is writable on Vercel', async () => {
  // The driver is read from the environment on use, so this needs no module
  // reload — and no network, since nothing is read or written here.
  const { store } = await import('../api/_lib/store.js')

  process.env.BLOB_READ_WRITE_TOKEN = 'vercel_blob_rw_TESTSTORE_test'
  process.env.VERCEL = '1'
  try {
    assert.equal(store.driver, 'blob')
    assert.equal(store.writable, true, 'Blob is a real read-write store in production')
  } finally {
    delete process.env.BLOB_READ_WRITE_TOKEN
    delete process.env.VERCEL
  }

  assert.equal(store.driver, 'json', 'and it falls back once the token is gone')
})

test('patch and remove leave a list alone when the id is unknown', async () => {
  const { store, KEYS } = await import('../api/_lib/store.js')
  store._reset()

  await store.write(KEYS.messages, [{ id: 'm_1', status: 'new' }])
  assert.equal(await store.patch(KEYS.messages, 'nope', { status: 'read' }), null)
  assert.equal(await store.remove(KEYS.messages, 'nope'), false)

  const patched = await store.patch(KEYS.messages, 'm_1', { status: 'read' })
  assert.equal(patched.status, 'read')
  assert.ok(patched.updatedAt, 'a patch stamps updatedAt')

  assert.equal(await store.remove(KEYS.messages, 'm_1'), true)
  assert.deepEqual(await store.read(KEYS.messages, []), [])
})

/* ── Passwords and sessions ──────────────────────────────────────────────── */

test('a password verifies against its own hash and nothing else', () => {
  const hash = hashPassword('correct horse battery staple')
  assert.equal(verifyPassword('correct horse battery staple', hash), true)
  assert.equal(verifyPassword('correct horse battery stapl', hash), false)
  assert.equal(verifyPassword('', hash), false)
  // Two hashes of the same password differ: the salt is doing its job.
  assert.notEqual(hash, hashPassword('correct horse battery staple'))
})

test('a tampered session token is rejected', () => {
  const token = signSession({ email: 'a@b.c', exp: Date.now() + 60_000 })
  assert.equal(readSession(token).email, 'a@b.c')

  const [body, mac] = token.split('.')
  assert.equal(readSession(`${body}x.${mac}`), null, 'payload edit must fail')
  assert.equal(readSession(`${body}.${mac.slice(0, -1)}a`), null, 'signature edit must fail')
})

test('an expired session is rejected', () => {
  assert.equal(readSession(signSession({ email: 'a@b.c', exp: Date.now() - 1 })), null)
})

/* ── Public endpoints ────────────────────────────────────────────────────── */

test('GET /api/content serves the full document', async () => {
  const res = await call(content, { method: 'GET', url: '/api/content' })
  assert.equal(res.statusCode, 200)
  assert.equal(res.payload.ok, true)
  assert.ok(res.payload.content.programs.length > 0)
  assert.equal(res.payload.content.settings.brand, 'Call of Codes')
})

/** A complete, valid application. Tests vary one field off this. */
const GOOD_APPLICATION = {
  name: 'Aline Uwase',
  email: 'aline@example.com',
  phone: '+250 788 123 456',
  level: 'Secondary — Year 5',
  institution: 'Groupe Scolaire Kigali',
  program: 'Frontend Foundations',
  motivation: 'I want to build a school timetable app.',
}

test('POST /api/apply stores a valid application', async () => {
  const res = await call(apply, { method: 'POST', url: '/api/apply', body: GOOD_APPLICATION })

  assert.equal(res.statusCode, 201)
  assert.equal(res.payload.ok, true)
  assert.equal(res.payload.stored, true)
  assert.match(res.payload.id, /^app_/)
})

test('every required field is enforced on the server', async () => {
  // The browser validates first, but the browser is not the only thing that
  // can POST here: each of these must be refused by the API itself.
  const required = ['name', 'email', 'phone', 'level', 'institution', 'program']

  for (const field of required) {
    const body = { ...GOOD_APPLICATION, [field]: '' }
    const res = await call(apply, { method: 'POST', url: '/api/apply', body })
    assert.equal(res.statusCode, 422, `missing ${field} should be refused`)
    assert.equal(res.payload.ok, false)
    assert.equal(res.payload.field, field, `the error should name "${field}"`)
    assert.ok(res.payload.error.length > 10, 'and say something a person can act on')
  }
})

test('a phone number has to be dialable', async () => {
  const bad = ['abc', '12', '+250', '78812345678901234567', 'call me']
  for (const phone of bad) {
    const res = await call(apply, {
      method: 'POST',
      url: '/api/apply',
      body: { ...GOOD_APPLICATION, phone },
    })
    assert.equal(res.statusCode, 422, `"${phone}" should be refused`)
    assert.equal(res.payload.field, 'phone')
  }

  // The same number, written the several ways people actually write it.
  const good = ['+250788123456', '0788123456', '+250 788 123 456', '(250) 788-123-456']
  for (const phone of good) {
    const res = await call(apply, {
      method: 'POST',
      url: '/api/apply',
      body: { ...GOOD_APPLICATION, phone },
    })
    assert.equal(res.statusCode, 201, `"${phone}" should be accepted`)
  }
})

test('POST /api/apply rejects a bad email and a missing program', async () => {
  const bad = await call(apply, {
    method: 'POST',
    url: '/api/apply',
    body: { ...GOOD_APPLICATION, email: 'not-an-email' },
  })
  assert.equal(bad.statusCode, 422)
  assert.equal(bad.payload.field, 'email')

  const noProgram = await call(apply, {
    method: 'POST',
    url: '/api/apply',
    body: { ...GOOD_APPLICATION, program: '' },
  })
  assert.equal(noProgram.statusCode, 422)
  assert.equal(noProgram.payload.field, 'program')
})

test('the honeypot swallows a bot without storing anything', async () => {
  const res = await call(apply, {
    method: 'POST',
    url: '/api/apply',
    body: { name: 'Bot', email: 'bot@example.com', program: 'X', company: 'Spam Inc' },
  })
  assert.equal(res.statusCode, 201)
  assert.equal(res.payload.id, 'received', 'must not create a real record')
})

test('POST /api/contact stores a consulting request', async () => {
  const res = await call(contact, {
    method: 'POST',
    url: '/api/contact',
    body: {
      name: 'Jean Rukundo',
      email: 'jean@example.com',
      kind: 'consulting',
      message: 'We need to automate our stock reporting.',
    },
  })
  assert.equal(res.statusCode, 201)
  assert.equal(res.payload.stored, true)
})

test('GET on a POST-only endpoint is refused', async () => {
  const res = await call(apply, { method: 'GET', url: '/api/apply' })
  assert.equal(res.statusCode, 405)
})

/* ── Admin ───────────────────────────────────────────────────────────────── */

test('admin endpoints refuse an unauthenticated request', async () => {
  for (const path of ['stats', 'applications', 'messages', 'content']) {
    const res = await call(admin, { method: 'GET', url: `/api/admin/${path}`, query: { path: [path] } })
    assert.equal(res.statusCode, 401, `${path} must be protected`)
  }
})

test('a wrong password does not sign anyone in', async () => {
  const res = await call(admin, {
    method: 'POST',
    url: '/api/admin/login',
    query: { path: ['login'] },
    body: { email: 'boss@callofcodesrw.com', password: 'wrong' },
  })
  assert.equal(res.statusCode, 401)
  assert.equal(res.getHeader('set-cookie'), undefined)
})

test('a correct password issues an HttpOnly session cookie', async () => {
  const res = await call(admin, {
    method: 'POST',
    url: '/api/admin/login',
    query: { path: ['login'] },
    body: { email: 'boss@callofcodesrw.com', password: 'a-good-long-password' },
  })

  assert.equal(res.statusCode, 200)
  const cookie = res.getHeader('set-cookie')
  assert.match(cookie, /^coc_admin=/)
  assert.match(cookie, /HttpOnly/)
  assert.match(cookie, /SameSite=Lax/)
})

test('a signed-in admin sees real counts and can change a status', async () => {
  const login = await call(admin, {
    method: 'POST',
    url: '/api/admin/login',
    query: { path: ['login'] },
    body: { email: 'boss@callofcodesrw.com', password: 'a-good-long-password' },
  })
  const cookies = login.getHeader('set-cookie').split(';')[0]

  const stats = await call(admin, {
    method: 'GET',
    url: '/api/admin/stats',
    query: { path: ['stats'] },
    cookies,
  })
  assert.equal(stats.statusCode, 200)
  assert.ok(stats.payload.applications.total >= 1, 'counts come from stored rows')

  const list = await call(admin, {
    method: 'GET',
    url: '/api/admin/applications',
    query: { path: ['applications'] },
    cookies,
  })
  const first = list.payload.rows[0]

  const patched = await call(admin, {
    method: 'PATCH',
    url: '/api/admin/applications',
    query: { path: ['applications'] },
    cookies,
    body: { id: first.id, status: 'shortlisted', notes: 'Strong motivation.' },
  })
  assert.equal(patched.payload.row.status, 'shortlisted')
  assert.equal(patched.payload.row.notes, 'Strong motivation.')

  const bogus = await call(admin, {
    method: 'PATCH',
    url: '/api/admin/applications',
    query: { path: ['applications'] },
    cookies,
    body: { id: first.id, status: 'promoted-to-ceo' },
  })
  assert.equal(bogus.statusCode, 422, 'an unknown status is refused')
})

test('DELETE /api/admin/content restores the defaults', async () => {
  const { store } = await import('../api/_lib/store.js')

  const login = await call(admin, {
    method: 'POST',
    url: '/api/admin/login',
    query: { path: ['login'] },
    body: { email: 'boss@callofcodesrw.com', password: 'a-good-long-password' },
  })
  const cookies = login.getHeader('set-cookie').split(';')[0]

  await call(admin, {
    method: 'PUT',
    url: '/api/admin/content',
    query: { path: ['content'] },
    cookies,
    body: { content: { settings: { tagline: 'Temporarily something else' } } },
  })

  store._reset()
  const edited = await call(content, { method: 'GET', url: '/api/content' })
  assert.equal(edited.payload.source, 'cms')
  assert.equal(edited.payload.content.settings.tagline, 'Temporarily something else')

  // The reset is a METHOD on /content, not a nested /content/reset path.
  // Vercel routes one segment past the function's directory to [...path],
  // not two, so the nested form 404s in production while passing here.
  const reset = await call(admin, {
    method: 'DELETE',
    url: '/api/admin/content',
    query: { path: ['content'] },
    cookies,
  })
  assert.equal(reset.statusCode, 200)
  assert.equal(reset.payload.source, 'defaults')

  store._reset()
  const after = await call(content, { method: 'GET', url: '/api/content' })
  assert.equal(after.payload.source, 'defaults')
  assert.notEqual(after.payload.content.settings.tagline, 'Temporarily something else')
})

test('content saved through the CMS comes back from the public endpoint', async () => {
  const login = await call(admin, {
    method: 'POST',
    url: '/api/admin/login',
    query: { path: ['login'] },
    body: { email: 'boss@callofcodesrw.com', password: 'a-good-long-password' },
  })
  const cookies = login.getHeader('set-cookie').split(';')[0]

  const saved = await call(admin, {
    method: 'PUT',
    url: '/api/admin/content',
    query: { path: ['content'] },
    cookies,
    body: { content: { settings: { tagline: 'Build. Learn. Ship.' } } },
  })
  assert.equal(saved.statusCode, 200)
  assert.equal(saved.payload.content.settings.tagline, 'Build. Learn. Ship.')
  // A partial save must not blank the rest of the document.
  assert.ok(saved.payload.content.programs.length > 0)

  const published = await call(content, { method: 'GET', url: '/api/content' })
  assert.equal(published.payload.content.settings.tagline, 'Build. Learn. Ship.')
  assert.equal(published.payload.source, 'cms')

  await call(admin, {
    method: 'DELETE',
    url: '/api/admin/content',
    query: { path: ['content'] },
    cookies,
  })
  const afterReset = await call(content, { method: 'GET', url: '/api/content' })
  assert.equal(afterReset.payload.source, 'defaults')
})

/* ── A submission that cannot be stored says so ──────────────────────────── */

test('record() reports why a submission was not kept', async () => {
  const { record } = await import('../api/_lib/submissions.js')
  assert.deepEqual(await record('applications', { id: 'app_ok', createdAt: new Date().toISOString() }), { ok: true })

  process.env.VERCEL = '1'
  try {
    const result = await record('applications', { id: 'app_lost' })
    assert.equal(result.ok, false)
    assert.match(result.error, /read-only/)
  } finally {
    delete process.env.VERCEL
  }
})

test('an admin can test storage, and a broken store returns its error', async () => {
  const login = await call(admin, {
    method: 'POST',
    url: '/api/admin/login',
    query: { path: ['login'] },
    body: { email: 'boss@callofcodesrw.com', password: 'a-good-long-password' },
  })
  const cookies = login.getHeader('set-cookie').split(';')[0]

  const works = await call(admin, { method: 'POST', url: '/api/admin/storage-check', query: { path: ['storage-check'] }, cookies, body: {} })
  assert.equal(works.statusCode, 200)
  assert.equal(works.payload.check.ok, true, 'a writable store saves and reads back the test record')

  process.env.VERCEL = '1'
  try {
    const broken = await call(admin, { method: 'POST', url: '/api/admin/storage-check', query: { path: ['storage-check'] }, cookies, body: {} })
    assert.equal(broken.payload.check.ok, false)
    assert.match(broken.payload.check.error, /cannot write/)
  } finally {
    delete process.env.VERCEL
  }

  const anonymous = await call(admin, { method: 'POST', url: '/api/admin/storage-check', query: { path: ['storage-check'] }, body: {} })
  assert.equal(anonymous.statusCode, 401, 'only a signed-in admin can run it')
})
