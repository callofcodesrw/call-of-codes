#!/usr/bin/env node
/**
 * Render scripts/og-card.html to public/og.png at exactly 1200x630 — the size
 * every social platform crops to. Run it after editing the card:
 *
 *   npm run og
 */

import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((path) => existsSync(path))

if (!CHROME) {
  console.error('Chrome not found — add its path to scripts/make-og.mjs')
  process.exit(1)
}

const out = resolve('public/og.png')
const card = resolve('scripts/og-card.html')

const result = spawnSync(
  CHROME,
  [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--window-size=1200,630',
    '--virtual-time-budget=6000',
    `--screenshot=${out}`,
    `file://${card.split(String.fromCharCode(92)).join('/')}`,
  ],
  { stdio: 'ignore' },
)

if (result.error || !existsSync(out)) {
  console.error('Failed to render the card:', result.error?.message || 'no output written')
  process.exit(1)
}
console.log(`wrote ${out} (1200x630)`)
