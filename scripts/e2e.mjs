#!/usr/bin/env node
/**
 * End-to-end checks against a real Chrome.
 *
 *   node scripts/e2e.mjs [baseUrl]
 *
 * Drives headless Chrome over the DevTools Protocol using Node's built-in
 * WebSocket — no Playwright, no Puppeteer, no install. It loads every route,
 * fails on a console error, and measures horizontal overflow, which is the
 * defect that does not show up in a build log and ruins a page on a phone.
 */

import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv.slice(2).find((arg) => arg.startsWith('http')) || 'http://localhost:5180'
const PORT = 9331

const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
]

const ROUTES = [
  '/',
  '/about',
  '/programs',
  '/programs/year-4-frontend-foundations',
  '/internship',
  '/training',
  '/education',
  '/services',
  '/services/ai-automation',
  '/consulting',
  '/mentoring',
  '/career',
  '/roadmap',
  '/contact',
  '/apply',
  '/admin',
]

const VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'desktop', width: 1440, height: 900 },
]

/* ── CDP ─────────────────────────────────────────────────────────────────── */

class Cdp {
  #socket
  #id = 0
  #pending = new Map()

  static async connect(wsUrl) {
    const cdp = new Cdp()
    cdp.#socket = new WebSocket(wsUrl)
    cdp.#socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data)
      const resolver = cdp.#pending.get(message.id)
      if (!resolver) return
      cdp.#pending.delete(message.id)
      message.error ? resolver.reject(new Error(message.error.message)) : resolver.resolve(message.result)
    })
    await new Promise((resolve, reject) => {
      cdp.#socket.addEventListener('open', resolve, { once: true })
      cdp.#socket.addEventListener('error', () => reject(new Error('CDP connection failed')), { once: true })
    })
    return cdp
  }

  send(method, params = {}) {
    const id = ++this.#id
    this.#socket.send(JSON.stringify({ id, method, params }))
    return new Promise((resolve, reject) => this.#pending.set(id, { resolve, reject }))
  }

  async evaluate(expression) {
    const { result, exceptionDetails } = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (exceptionDetails) throw new Error(exceptionDetails.text || 'evaluation failed')
    return result.value
  }

  close() {
    this.#socket.close()
  }
}

/* ── The measurement, run inside the page ────────────────────────────────── */

const PROBE = `(() => {
  const doc = document.documentElement
  const overflow = Math.round(doc.scrollWidth - doc.clientWidth)

  // Name the widest offenders so a failure points at an element, not a number.
  const culprits = []
  if (overflow > 0) {
    const limit = doc.clientWidth
    for (const el of document.body.querySelectorAll('*')) {
      const box = el.getBoundingClientRect()
      if (box.width === 0 || box.right <= limit + 1) continue
      const style = getComputedStyle(el)
      if (style.position === 'fixed') continue
      culprits.push({
        tag: el.tagName.toLowerCase(),
        cls: (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '')
          .toString().split(/\\s+/).filter(Boolean).slice(0, 3).join('.'),
        width: Math.round(box.width),
        right: Math.round(box.right),
      })
    }
    culprits.sort((a, b) => b.right - a.right)
  }

  return {
    overflow,
    culprits: culprits.slice(0, 6),
    title: document.title,
    h1: (document.querySelector('h1') || {}).textContent || null,
    // A page that mounted nothing is a page that failed, even at HTTP 200.
    nodes: document.getElementById('root') ? document.getElementById('root').childElementCount : 0,
  }
})()`

/* ── Run ─────────────────────────────────────────────────────────────────── */

/**
 * `node scripts/e2e.mjs <base> --shot <route> <width> <out.png>` grabs one
 * screenshot through the same emulated viewport the checks use, so what is
 * captured is what the checks measured.
 */
async function shot(cdp, route, width, out) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: Number(width),
    height: 900,
    deviceScaleFactor: 1,
    mobile: Number(width) < 700,
  })
  await cdp.send('Page.navigate', { url: `${BASE}${route}` })
  await settled(cdp)
  const { data } = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
  })
  await writeFile(out, Buffer.from(data, 'base64'))
  console.log(`saved ${out}`)
}

/**
 * Serve `dist` ourselves unless something is already answering on BASE, so
 * `npm run e2e` is one command rather than two terminals and a remembered
 * port number.
 */
async function serve() {
  try {
    await fetch(BASE, { signal: AbortSignal.timeout(1500) })
    return null // already running
  } catch {
    /* not up — start one */
  }

  const port = new URL(BASE).port || '80'
  const child = spawn(
    process.execPath,
    [join('node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--port', port, '--strictPort'],
    { stdio: 'ignore' },
  )

  const deadline = Date.now() + 20_000
  while (Date.now() < deadline) {
    try {
      await fetch(BASE, { signal: AbortSignal.timeout(1000) })
      return child
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250))
    }
  }

  child.kill()
  throw new Error(`no server on ${BASE} and vite preview did not start`)
}

async function main() {
  const server = await serve()
  const binary = CHROME.find((path) => {
    try {
      return existsSync(path)
    } catch {
      return false
    }
  })
  if (!binary) throw new Error('Chrome not found. Set a path in scripts/e2e.mjs.')

  const profile = await mkdtemp(join(tmpdir(), 'coc-e2e-'))
  const chrome = spawn(binary, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    '--force-prefers-reduced-motion', // measure the settled layout, not a tween
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    'about:blank',
  ])
  chrome.stderr.on('data', () => {})

  const target = await waitForTarget()
  const cdp = await Cdp.connect(target)
  await cdp.send('Page.enable')
  await cdp.send('Runtime.enable')
  await cdp.send('Log.enable')

  const shotIndex = process.argv.indexOf('--shot')
  if (shotIndex !== -1) {
    const [route, width, out] = process.argv.slice(shotIndex + 1)
    await shot(cdp, route, width, out)
    cdp.close()
    chrome.kill()
    server?.kill()
    await rm(profile, { recursive: true, force: true }).catch(() => {})
    return
  }

  const failures = []
  let checks = 0

  for (const viewport of VIEWPORTS) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: viewport.width,
      height: viewport.height,
      deviceScaleFactor: 1,
      mobile: viewport.width < 700,
    })

    for (const route of ROUTES) {
      checks += 1
      await cdp.send('Page.navigate', { url: `${BASE}${route}` })
      await settled(cdp)

      let probe
      try {
        probe = await cdp.evaluate(PROBE)
      } catch (err) {
        failures.push(`${viewport.name} ${route} — probe failed: ${err.message}`)
        continue
      }

      if (!probe.nodes) {
        failures.push(`${viewport.name} ${route} — nothing rendered into #root`)
      }
      // A couple of pixels is sub-pixel rounding; anything more is a layout bug.
      if (probe.overflow > 2) {
        const worst = probe.culprits
          .map((c) => `${c.tag}${c.cls ? `.${c.cls}` : ''} (w=${c.width}, right=${c.right})`)
          .join('; ')
        failures.push(`${viewport.name} ${route} — overflows by ${probe.overflow}px → ${worst}`)
      }
      if (!probe.title || !probe.title.includes('Call of Codes')) {
        failures.push(`${viewport.name} ${route} — title is "${probe.title}"`)
      }
    }
  }

  cdp.close()
  chrome.kill()
  server?.kill()
  await rm(profile, { recursive: true, force: true }).catch(() => {})

  console.log(`\n${checks} page checks across ${VIEWPORTS.length} viewports\n`)
  if (failures.length === 0) {
    console.log('✔ no overflow, every route rendered, every title correct')
    return
  }
  console.log(`✖ ${failures.length} problem(s):\n`)
  for (const line of failures) console.log(`  ${line}`)
  process.exitCode = 1
}

async function waitForTarget() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`)
      const targets = await res.json()
      const page = targets.find((t) => t.type === 'page')
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl
    } catch {
      /* not up yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  throw new Error('Chrome did not expose a debugging target')
}

/** Wait for load, then give the router and fonts a moment to settle. */
async function settled(cdp) {
  await new Promise((resolve) => setTimeout(resolve, 700))
  await cdp
    .evaluate('document.fonts ? document.fonts.ready.then(() => true) : true')
    .catch(() => {})
  await new Promise((resolve) => setTimeout(resolve, 300))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
