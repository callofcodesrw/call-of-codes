/**
 * The database: a single `data/data.json` file, plus an optional Redis
 * upgrade path.
 *
 * ── Why a JSON file ──────────────────────────────────────────────────────
 * At this size the whole dataset is a few hundred kilobytes and is read far
 * more often than it is written. A file in the repo costs nothing, needs no
 * account, is diffable in a pull request, and can be restored from git.
 *
 * ── The one thing to know about Vercel ───────────────────────────────────
 * A deployment's filesystem is READ-ONLY at runtime. `data.json` is therefore
 * a perfect *content* database in production — the site reads it on every
 * request — but a write cannot persist there. So:
 *
 *   • Content edits: made in /admin locally (or by editing the file), then
 *     committed. The deploy publishes them. On Vercel the CMS is read-only
 *     and says so rather than pretending a save worked.
 *   • Applications and messages: emailed to the team on arrival, which is the
 *     durable record on the free tier, and additionally written to the file
 *     wherever the filesystem is writable (local, Render, a VPS, Netlify
 *     functions with a volume).
 *   • Set KV_REST_API_URL + KV_REST_API_TOKEN (Upstash/Vercel KV, free tier)
 *     and everything becomes writable in production with no code change.
 *
 * Nothing here ever silently drops a submission: `writable` is reported to
 * the admin UI, and the API returns an error only when BOTH the store and
 * email fail.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN

/** The committed database. DATA_FILE overrides it for tests. */
const DATA_FILE = process.env.DATA_FILE || resolve(process.cwd(), 'data', 'data.json')

const PREFIX = 'coc:v2:'
const EMPTY = { content: null, applications: [], messages: [] }

/** In-process cache so one request does not read the file repeatedly. */
let cache = null
let cacheStamp = 0
const CACHE_MS = 5_000

export const store = {
  /** 'redis' when a KV is configured, otherwise the JSON file. */
  get driver() {
    return KV_URL && KV_TOKEN ? 'redis' : 'json'
  },

  /** Can a write actually be persisted here? */
  get writable() {
    if (this.driver === 'redis') return true
    // Vercel's runtime filesystem is read-only outside /tmp.
    return !process.env.VERCEL
  },

  /** Kept for the admin banner: the store always *reads*, so it is always
   *  "configured"; what varies is whether it can be written to. */
  get configured() {
    return true
  },

  async read(key, fallback = null) {
    try {
      if (this.driver === 'redis') return (await kv('GET', key)) ?? fallback
      const data = await load()
      return data[key] ?? fallback
    } catch (err) {
      console.error('[store] read', key, err?.message)
      return fallback
    }
  },

  async write(key, value) {
    if (this.driver === 'redis') return kv('SET', key, value)
    if (!this.writable) return false
    try {
      const data = await load()
      data[key] = value
      await save(data)
      return true
    } catch (err) {
      console.error('[store] write', key, err?.message)
      return false
    }
  },

  /** Append to a list, newest first, with a cap so one bad day of bot traffic
   *  cannot make the file unreadable. */
  async append(key, item, { cap = 5000 } = {}) {
    const list = (await this.read(key, [])) || []
    list.unshift(item)
    const ok = await this.write(key, list.slice(0, cap))
    return ok ? item : false
  },

  /** Patch one item in a list by id. Returns the updated item. */
  async patch(key, id, changes) {
    const list = (await this.read(key, [])) || []
    const index = list.findIndex((item) => item.id === id)
    if (index === -1) return null
    list[index] = { ...list[index], ...changes, updatedAt: new Date().toISOString() }
    return (await this.write(key, list)) ? list[index] : null
  },

  async remove(key, id) {
    const list = (await this.read(key, [])) || []
    const next = list.filter((item) => item.id !== id)
    if (next.length === list.length) return false
    return this.write(key, next)
  },

  /** For tests. */
  _reset() {
    cache = null
    cacheStamp = 0
  },
}

/** Document keys, in one place so a typo cannot silently create a new one. */
export const KEYS = {
  content: 'content',
  applications: 'applications',
  messages: 'messages',
}

async function load() {
  if (cache && Date.now() - cacheStamp < CACHE_MS) return cache
  try {
    cache = { ...EMPTY, ...JSON.parse(await readFile(DATA_FILE, 'utf8')) }
  } catch (err) {
    if (err?.code !== 'ENOENT') console.error('[store] parse', err?.message)
    cache = { ...EMPTY }
  }
  cacheStamp = Date.now()
  return cache
}

async function save(data) {
  await mkdir(dirname(DATA_FILE), { recursive: true })
  // Two spaces and a trailing newline: the file lives in git, so its diffs
  // should be readable by a person reviewing a content change.
  await writeFile(DATA_FILE, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
  cache = data
  cacheStamp = Date.now()
}

/** Upstash-compatible REST call. Values are stored as JSON strings. */
async function kv(command, key, value) {
  const path =
    command === 'GET'
      ? `${KV_URL}/get/${encodeURIComponent(PREFIX + key)}`
      : `${KV_URL}/set/${encodeURIComponent(PREFIX + key)}`

  // Built in two shapes rather than one with `body: undefined` — fetch is
  // strict about a GET carrying a body.
  const init =
    command === 'GET'
      ? { method: 'GET', headers: { Authorization: `Bearer ${KV_TOKEN}` }, cache: 'no-store' }
      : {
          method: 'POST',
          headers: { Authorization: `Bearer ${KV_TOKEN}`, 'Content-Type': 'application/json' },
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

/** Short, sortable, collision-resistant enough for a submission id. */
export function newId(prefix) {
  const time = Date.now().toString(36)
  const rand = Math.random().toString(36).slice(2, 8)
  return `${prefix}_${time}${rand}`
}

export { DATA_FILE }
