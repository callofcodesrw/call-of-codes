/**
 * A tiny JSON document store with two drivers, chosen from the environment.
 *
 *   redis  — Upstash / Vercel KV over their REST API. Private, free-tier
 *            friendly, and needs no npm dependency: it is two fetch calls.
 *            Set KV_REST_API_URL and KV_REST_API_TOKEN.
 *   file   — a `.data` directory, used by `npm run dev` and by the tests.
 *
 * If neither is configured the store reports `configured: false` and every
 * read returns the fallback. Nothing crashes and nothing lies: submissions
 * still send by email, and /admin says plainly that storage is not set up.
 *
 * Documents are small and whole-file — an application list, a message list,
 * the CMS content. That is the right shape at this size, and swapping in a
 * real database later means writing a third driver behind this same API.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'

const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
const DATA_DIR = process.env.DATA_DIR || resolve(process.cwd(), '.data')

const PREFIX = 'coc:v2:'

export const store = {
  get driver() {
    if (KV_URL && KV_TOKEN) return 'redis'
    if (process.env.VERCEL) return 'none' // the filesystem there is ephemeral
    return 'file'
  },

  get configured() {
    return this.driver !== 'none'
  },

  async read(key, fallback = null) {
    try {
      if (this.driver === 'redis') return (await kv('GET', key)) ?? fallback
      if (this.driver === 'file') {
        const raw = await readFile(filePath(key), 'utf8')
        return JSON.parse(raw)
      }
    } catch (err) {
      if (err?.code !== 'ENOENT') console.error('[store] read', key, err?.message)
    }
    return fallback
  },

  async write(key, value) {
    if (this.driver === 'redis') return kv('SET', key, value)
    if (this.driver === 'file') {
      const path = filePath(key)
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, JSON.stringify(value, null, 2), 'utf8')
      return true
    }
    return false
  },

  /** Append to a list document, newest first, with a hard cap so one bad day
   *  of bot traffic cannot make the document unreadable. */
  async append(key, item, { cap = 5000 } = {}) {
    const list = (await this.read(key, [])) || []
    list.unshift(item)
    await this.write(key, list.slice(0, cap))
    return item
  },

  /** Patch one item in a list document by id. Returns the updated item. */
  async patch(key, id, changes) {
    const list = (await this.read(key, [])) || []
    const index = list.findIndex((item) => item.id === id)
    if (index === -1) return null
    list[index] = { ...list[index], ...changes, updatedAt: new Date().toISOString() }
    await this.write(key, list)
    return list[index]
  },

  async remove(key, id) {
    const list = (await this.read(key, [])) || []
    const next = list.filter((item) => item.id !== id)
    if (next.length === list.length) return false
    await this.write(key, next)
    return true
  },
}

/** Document keys, in one place so a typo cannot silently create a new one. */
export const KEYS = {
  content: 'content',
  applications: 'applications',
  messages: 'messages',
}

function filePath(key) {
  return join(DATA_DIR, `${key.replace(/[^a-z0-9_-]/gi, '_')}.json`)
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
          headers: {
            Authorization: `Bearer ${KV_TOKEN}`,
            'Content-Type': 'application/json',
          },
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
