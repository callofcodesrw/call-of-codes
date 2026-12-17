/**
 * The database. Three drivers, one interface.
 *
 *   blob   Vercel Blob — the durable store in production. Chosen whenever
 *          BLOB_READ_WRITE_TOKEN is present, which Vercel sets for you the
 *          moment a Blob store is connected to the project.
 *   redis  Upstash / Vercel KV, if someone has one configured already.
 *   json   data/data.json in the repo. The local default, and the seed the
 *          blob driver reads from until the first save.
 *
 * ── Why this exists ──────────────────────────────────────────────────────
 * A Vercel deployment's filesystem is READ-ONLY at runtime, so data.json is a
 * fine *content* database — the site reads it on every request — but a write
 * cannot persist there. That made /admin read-only in production. Blob fixes
 * it: it is a real read-write store, on the free tier, with no extra account.
 *
 * ── Two things worth knowing about the blob driver ───────────────────────
 * 1. Every blob is written with `access: 'private'`. Applications and
 *    messages carry names, emails and phone numbers; a public blob URL is
 *    unguessable but still public, and that is not good enough for personal
 *    data. Private blobs require the token to read.
 * 2. Writes that modify a list are conditional on the ETag we read. Two
 *    applications submitted in the same second would otherwise be a
 *    read-modify-write race in which one silently overwrites the other.
 *    On a conflict we re-read and retry rather than losing a submission.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

// Read from the environment on use, not at import: a serverless cold start
// and a test both get the right answer, and nothing depends on module order.
const blobToken = () => process.env.BLOB_READ_WRITE_TOKEN
const kvUrl = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const kvToken = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN

/** The committed database, and the blob driver's seed. DATA_FILE overrides
 *  it for tests. */
const DATA_FILE = process.env.DATA_FILE || resolve(process.cwd(), 'data', 'data.json')

const PREFIX = 'coc:v2:'
const BLOB_PREFIX = 'coc/v2/'
const EMPTY = { content: null, applications: [], messages: [] }

/** How many times a conditional write retries after losing a race.
 *  Sized for a burst of simultaneous submissions, not a busy database. */
const WRITE_ATTEMPTS = 8

/** Document keys, in one place so a typo cannot silently create a new one. */
export const KEYS = {
  content: 'content',
  applications: 'applications',
  messages: 'messages',
  /** One small record that the admin "test storage" button writes and reads back. */
  diagnostic: 'diagnostic',
}

/** The last storage error in this instance, so a failed save can say why
 *  instead of only logging it where nobody looks. */
let lastError = ''
const remember = (err) => {
  lastError = `${err?.constructor?.name && err.constructor.name !== 'Error' ? `${err.constructor.name}: ` : ''}${err?.message || String(err)}`
  return lastError
}

/* ── Caches ──────────────────────────────────────────────────────────────── */

const CACHE_MS = 5_000

/** The JSON file, read as one document. */
let fileCache = null
let fileStamp = 0

/** Per-key blob snapshots: key → { value, etag, stamp }. */
const blobCache = new Map()

/* ── The interface ───────────────────────────────────────────────────────── */

export const store = {
  /** Which backend is actually in use. */
  get driver() {
    if (blobToken()) return 'blob'
    if (kvUrl() && kvToken()) return 'redis'
    return 'json'
  },

  /** Can a write actually be persisted here? Only the JSON file can fail
   *  this, and only on a read-only deployment filesystem. */
  get writable() {
    if (this.driver === 'json') return !process.env.VERCEL
    return true
  },

  /** The store always reads, so it is always configured; what varies is
   *  whether it can be written to. Kept for the admin banner. */
  get configured() {
    return true
  },

  get lastError() {
    return lastError
  },

  /**
   * Write one record and read it back, against the real backend. Returns the
   * exact error when that fails, which is what an admin needs to fix it.
   */
  async check() {
    const driver = this.driver
    if (!this.writable) {
      return { ok: false, driver, error: 'This deployment cannot write: no Blob store (or Redis) is connected, so data/data.json is read-only.' }
    }
    const checkedAt = new Date().toISOString()
    try {
      if (driver === 'blob') {
        // The same kind of save an application makes: read with an ETag, then
        // write only if nobody changed it. A plain overwrite would pass even
        // when that path is broken, which is exactly what hid the ETag bug.
        await commit(KEYS.diagnostic, { checkedAt: 'seed' })
        blobCache.delete(KEYS.diagnostic)
        const saved = await mutate(KEYS.diagnostic, () => ({ checkedAt }))
        if (!saved) return { ok: false, driver, error: lastError || 'A conditional save failed.' }
        blobCache.delete(KEYS.diagnostic)
        const back = (await snapshot(KEYS.diagnostic)).value
        if (back?.checkedAt !== checkedAt) return { ok: false, driver, error: 'A test record was written but could not be read back.' }
        return { ok: true, driver }
      }
      const wrote = await this.write(KEYS.diagnostic, { checkedAt })
      if (!wrote) return { ok: false, driver, error: lastError || 'The test write failed.' }
      const back = await this.read(KEYS.diagnostic, null)
      if (back?.checkedAt !== checkedAt) return { ok: false, driver, error: lastError || 'A test record was written but could not be read back.' }
      return { ok: true, driver }
    } catch (err) {
      return { ok: false, driver, error: remember(err) }
    }
  },

  async read(key, fallback = null) {
    try {
      if (this.driver === 'blob') return (await snapshot(key)).value ?? fallback
      if (this.driver === 'redis') return (await kv('GET', key)) ?? fallback
      return (await loadFile())[key] ?? fallback
    } catch (err) {
      console.error('[store] read', key, remember(err))
      return fallback
    }
  },

  async write(key, value) {
    try {
      if (this.driver === 'blob') return await commit(key, value)
      if (this.driver === 'redis') return await kv('SET', key, value)
      if (!this.writable) return false
      const data = await loadFile()
      data[key] = value
      await saveFile(data)
      return true
    } catch (err) {
      console.error('[store] write', key, remember(err))
      return false
    }
  },

  /** Append to a list, newest first, with a cap so one bad day of bot
   *  traffic cannot make the document unreadable. */
  async append(key, item, { cap = 5000 } = {}) {
    const ok = await mutate(key, (list) => [item, ...(list || [])].slice(0, cap))
    return ok ? item : false
  },

  /** Patch one item in a list by id. Returns the updated item. */
  async patch(key, id, changes) {
    let updated = null
    const ok = await mutate(key, (list) => {
      const rows = list || []
      const index = rows.findIndex((item) => item.id === id)
      if (index === -1) return ABORT
      updated = { ...rows[index], ...changes, updatedAt: new Date().toISOString() }
      const next = rows.slice()
      next[index] = updated
      return next
    })
    return ok ? updated : null
  },

  async remove(key, id) {
    return mutate(key, (list) => {
      const rows = list || []
      const next = rows.filter((item) => item.id !== id)
      return next.length === rows.length ? ABORT : next
    })
  },

  /** For tests. */
  _reset() {
    fileCache = null
    fileStamp = 0
    blobCache.clear()
  },
}

/* ── Read–modify–write ───────────────────────────────────────────────────── */

/**
 * The Blob SDK, imported once and only if the blob driver is actually used —
 * so a local run or a test never loads it.
 *
 * Its error classes are the only reliable way to tell *why* a call failed:
 * they set `constructor.name` but leave `err.name` as plain "Error", so
 * matching on the name string silently never fires.
 */
let sdkPromise = null
let sdkOverride = null
const sdk = () => (sdkOverride ? Promise.resolve(sdkOverride) : (sdkPromise ||= import('@vercel/blob')))

/** Tests only: stand in for `@vercel/blob`. `null` puts the real SDK back. */
export function useBlobSdk(fake) {
  sdkOverride = fake
  blobCache.clear()
}

/** Returned by a mutator that decided there is nothing to do. */
const ABORT = Symbol('abort')

/**
 * Apply `mutator` to a key's current value and persist the result.
 *
 * On the blob driver this is a conditional write: the read carries an ETag,
 * the write requires it to still match, and a mismatch means someone else
 * wrote first — so we re-read and reapply rather than clobbering them.
 */
async function mutate(key, mutator) {
  if (!store.writable) return false

  for (let attempt = 1; attempt <= WRITE_ATTEMPTS; attempt += 1) {
    try {
      if (store.driver !== 'blob') {
        const next = mutator(await store.read(key, []))
        if (next === ABORT) return false
        return await store.write(key, next)
      }

      const current = await snapshot(key)
      const next = mutator(current.value)
      if (next === ABORT) return false
      return await commit(key, next, current.etag)
    } catch (err) {
      const { BlobPreconditionFailedError } = await sdk()
      const contended = err instanceof BlobPreconditionFailedError
      if (!contended || attempt === WRITE_ATTEMPTS) {
        console.error('[store] mutate', key, remember(err))
        return false
      }
      // Someone wrote between our read and our write. Drop the stale
      // snapshot and reapply the change to whatever is there now. The jitter
      // stops a burst of writers from retrying in lockstep forever.
      blobCache.delete(key)
      await new Promise((done) => setTimeout(done, attempt * 50 + Math.random() * 50))
    }
  }

  return false
}

/* ── Blob driver ─────────────────────────────────────────────────────────── */

const pathFor = (key) => `${BLOB_PREFIX}${key}.json`

/**
 * Read a key, with its ETag, through a short in-process cache.
 *
 * The ETag comes from `head()`, the Blob API's own record of the blob, which
 * is what a conditional `put` compares against. It used to come from `get()`,
 * whose ETag is the download response's header. That one does not match
 * (a compressed download carries a changed ETag), so every conditional write
 * failed with "Precondition failed: ETag mismatch" and no application was ever
 * saved. `head()` runs first: if a write lands in between, the content we read
 * is newer than the ETag, the conditional write fails, and mutate() retries.
 * The other order could save over a newer list.
 */
async function snapshot(key) {
  const cached = blobCache.get(key)
  if (cached && Date.now() - cached.stamp < CACHE_MS) return cached

  const { get, head, BlobNotFoundError } = await sdk()

  let etag
  try {
    etag = (await head(pathFor(key))).etag
  } catch (err) {
    if (!(err instanceof BlobNotFoundError)) throw err
  }

  let result = null
  if (etag) {
    try {
      // useCache: false — a save must be visible to the very next request, and
      // the CDN copy can lag behind origin storage.
      result = await get(pathFor(key), { access: 'private', useCache: false })
    } catch (err) {
      if (!(err instanceof BlobNotFoundError)) throw err
    }
  }

  const entry =
    result && result.statusCode === 200
      ? { value: JSON.parse(await new Response(result.stream).text()), etag }
      : // Nothing written yet: fall back to the committed data.json, so a
        // fresh Blob store starts with the content that is in the repo
        // instead of an empty site. The first save moves it into the blob.
        { value: (await loadFile())[key] ?? null, etag: undefined }

  const snap = { ...entry, stamp: Date.now() }
  blobCache.set(key, snap)
  return snap
}

/** Write a key. `etag` makes it conditional; `undefined` means unconditional. */
async function commit(key, value, etag) {
  const { put } = await sdk()

  const result = await put(pathFor(key), JSON.stringify(value ?? null), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 0,
    ...(etag ? { ifMatch: etag } : {}),
  })

  blobCache.set(key, { value, etag: result.etag, stamp: Date.now() })
  return true
}

/* ── JSON file driver ────────────────────────────────────────────────────── */

async function loadFile() {
  if (fileCache && Date.now() - fileStamp < CACHE_MS) return fileCache
  try {
    fileCache = { ...EMPTY, ...JSON.parse(await readFile(DATA_FILE, 'utf8')) }
  } catch (err) {
    if (err?.code !== 'ENOENT') console.error('[store] parse', err?.message)
    fileCache = { ...EMPTY }
  }
  fileStamp = Date.now()
  return fileCache
}

async function saveFile(data) {
  await mkdir(dirname(DATA_FILE), { recursive: true })
  // Two spaces and a trailing newline: the file lives in git, so its diffs
  // should be readable by a person reviewing a content change.
  await writeFile(DATA_FILE, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
  fileCache = data
  fileStamp = Date.now()
}

/* ── Redis driver ────────────────────────────────────────────────────────── */

/** Upstash-compatible REST call. Values are stored as JSON strings. */
async function kv(command, key, value) {
  const base = kvUrl()
  const path =
    command === 'GET'
      ? `${base}/get/${encodeURIComponent(PREFIX + key)}`
      : `${base}/set/${encodeURIComponent(PREFIX + key)}`

  // Built in two shapes rather than one with `body: undefined` — fetch is
  // strict about a GET carrying a body.
  const init =
    command === 'GET'
      ? { method: 'GET', headers: { Authorization: `Bearer ${kvToken()}` }, cache: 'no-store' }
      : {
          method: 'POST',
          headers: { Authorization: `Bearer ${kvToken()}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(value),
          cache: 'no-store',
        }

  const res = await fetch(path, init)
  if (!res.ok) throw new Error(`KV ${command} failed: ${res.status}`)

  const payload = await res.json()
  if (command !== 'GET') return true
  if (payload.result === null || payload.result === undefined) return null
  try {
    return JSON.parse(payload.result)
  } catch {
    return payload.result
  }
}

/* ── Ids ─────────────────────────────────────────────────────────────────── */

/** Short, sortable, collision-resistant enough for a submission id. */
export function newId(prefix) {
  const time = Date.now().toString(36)
  const rand = Math.random().toString(36).slice(2, 8)
  return `${prefix}_${time}${rand}`
}

export { DATA_FILE }
