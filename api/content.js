/**
 * GET /api/content — the whole site, as edited in /admin.
 *
 * Always answers with something usable: stored content merged over the
 * bundled defaults, or the defaults alone when nothing has been saved yet.
 * The browser also ships the same defaults, so the site renders correctly
 * even if this endpoint is unreachable.
 */

import { mergeContent } from '../content/defaults.js'
import { KEYS, store } from './_lib/store.js'
import { allow, handler } from './_lib/http.js'

export default handler(async (req, res) => {
  if (!allow(req, res, ['GET'])) return

  const stored = await store.read(KEYS.content, null)
  const content = mergeContent(stored)

  // Short cache with revalidation: an edit in /admin shows up within a minute
  // without every visitor hitting the store.
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=600')
  res.statusCode = 200
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify({ ok: true, content, source: stored ? 'cms' : 'defaults' }))
})
