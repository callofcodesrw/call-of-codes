/**
 * The design tokens exist twice on purpose: once where the site uses them
 * (src/styles/index.css) and once as a standalone file another product can
 * vendor (public/design-tokens.css).
 *
 * Two copies of anything drift. This is the thing that stops it — change a
 * token in one and `npm test` says which one you forgot.
 *
 *   node scripts/sync-tokens.mjs   regenerates the public copy from the source
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const SOURCE = new URL('../src/styles/index.css', import.meta.url)
const PUBLISHED = new URL('../public/design-tokens.css', import.meta.url)

/** Every `--name: value` inside the first `:root { … }` block. */
function tokens(css) {
  const block = css.match(/:root\s*\{[\s\S]*?\n\}/)
  assert.ok(block, 'no :root block found')
  const map = new Map()
  for (const [, name, value] of block[0].matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    map.set(name, value.replace(/\s+/g, ' ').trim())
  }
  return map
}

test('the published tokens match the ones the site actually uses', async () => {
  const source = tokens(await readFile(SOURCE, 'utf8'))
  const published = tokens(await readFile(PUBLISHED, 'utf8'))

  assert.ok(source.size > 30, 'expected a real token set, got ' + source.size)

  const missing = [...source.keys()].filter((name) => !published.has(name))
  const extra = [...published.keys()].filter((name) => !source.has(name))
  const changed = [...source.entries()]
    .filter(([name, value]) => published.has(name) && published.get(name) !== value)
    .map(([name]) => name)

  assert.deepEqual(
    { missing, extra, changed },
    { missing: [], extra: [], changed: [] },
    'public/design-tokens.css is out of date — run: node scripts/sync-tokens.mjs',
  )
})

test('the brand palette is the one on the identity sheet', async () => {
  const source = tokens(await readFile(SOURCE, 'utf8'))

  // These six are the brand, not a preference. A pull request that changes
  // one of them should have to change this test and explain why.
  assert.equal(source.get('--primary'), '#2be7a3')
  assert.equal(source.get('--secondary'), '#2e9f95')
  assert.equal(source.get('--accent'), '#51208d')
  assert.equal(source.get('--dark'), '#0d0f14')
  assert.equal(source.get('--gray'), '#6b7280')
  assert.equal(source.get('--light'), '#f4f6f8')
})
