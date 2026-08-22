#!/usr/bin/env node
/**
 * Regenerate public/design-tokens.css from src/styles/index.css.
 *
 * The site's tokens are authored once, in the stylesheet that uses them. This
 * lifts the `:root` block out so another product — the EdTech platform, the
 * Arena — can vendor the brand without vendoring this repository.
 *
 * test/tokens.test.js fails if the two fall out of step, so run this after
 * touching a token.
 */

import { readFile, writeFile } from 'node:fs/promises'

const SOURCE = new URL('../src/styles/index.css', import.meta.url)
const TARGET = new URL('../public/design-tokens.css', import.meta.url)

const HEADER = `/* ── Call of Codes — design tokens ────────────────────────────────────────
   The single source of truth for the brand's visual language, extracted so a
   sibling product (the EdTech platform, the Arena) can adopt it without
   copying this repository.

   Served at https://www.callofcodesrw.com/design-tokens.css — but VENDOR IT,
   do not hotlink: a cross-origin stylesheet is a runtime dependency on
   someone else's deploy, and it will be blocked by any sane CSP.

       curl -O https://www.callofcodesrw.com/design-tokens.css

   GENERATED FILE — edit src/styles/index.css and run:

       node scripts/sync-tokens.mjs

   See docs/DESIGN-SYSTEM.md for what each token is for.                    */

`

const css = await readFile(SOURCE, 'utf8')
const block = css.match(/:root\s*\{[\s\S]*?\n\}/)
if (!block) {
  console.error('[sync-tokens] no :root block in src/styles/index.css')
  process.exit(1)
}

await writeFile(TARGET, `${HEADER}${block[0]}\n`, 'utf8')
console.log(`sync-tokens: ${block[0].match(/--[a-z0-9-]+\s*:/gi).length} tokens → public/design-tokens.css`)
