#!/usr/bin/env node
/**
 * The admin, driven through a real browser.
 *
 *   node scripts/e2e-admin.mjs
 *
 * The API tests prove the endpoints behave. They cannot prove the screen is
 * usable: that the decision buttons render, that clicking one saves, that the
 * saved state survives a reload, that a form reports what is wrong. Those are
 * exactly the failures that reach a live site unnoticed, so they are checked
 * here by clicking the actual buttons.
 *
 * It runs against `vite dev` (which serves the real API) with its own data
 * file, so nothing here touches real applications.
 */

import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

const PORT = 5183
const BASE = `http://localhost:${PORT}`
const CDP_PORT = 9334

const EMAIL = 'e2e@callofcodesrw.com'
const PASSWORD = 'an-e2e-password-long-enough'

const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
]

const APPLICATION_STATUSES = ['new', 'reviewing', 'shortlisted', 'accepted', 'waitlisted', 'declined']
const MESSAGE_STATUSES = ['new', 'open', 'answered', 'closed']

const failures = []
let checks = 0

/** Progress, so a hang names the step it hung on instead of going silent. */
const step = (label) => console.log(`  · ${label}`)

function check(ok, label) {
  checks += 1
  if (!ok) failures.push(label)
  return ok
}

/* ── CDP ─────────────────────────────────────────────────────────────────── */

class Cdp {
  #socket
  #id = 0
  #pending = new Map()

  #listeners = new Map()

  static async connect(url) {
    const cdp = new Cdp()
    cdp.#socket = new WebSocket(url)
    cdp.#socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data)
      if (message.method) {
        for (const cb of cdp.#listeners.get(message.method) || []) cb(message.params)
        return
      }
      const entry = cdp.#pending.get(message.id)
      if (!entry) return
      cdp.#pending.delete(message.id)
      message.error ? entry.reject(new Error(message.error.message)) : entry.resolve(message.result)
    })
    await new Promise((done, fail) => {
      cdp.#socket.addEventListener('open', done, { once: true })
      cdp.#socket.addEventListener('error', () => fail(new Error('CDP socket failed')), { once: true })
    })
    return cdp
  }

  /** Subscribe to a CDP event, e.g. Log.entryAdded. */
  on(method, callback) {
    if (!this.#listeners.has(method)) this.#listeners.set(method, [])
    this.#listeners.get(method).push(callback)
  }

  send(method, params = {}, timeoutMs = 30_000) {
    const id = ++this.#id
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#pending.delete(id)
        reject(new Error(`CDP ${method} timed out after ${timeoutMs}ms`))
      }, timeoutMs)
      const settle = (fn) => (value) => {
        clearTimeout(timer)
        fn(value)
      }
      this.#pending.set(id, { resolve: settle(resolve), reject: settle(reject) })
      this.#socket.send(JSON.stringify({ id, method, params }))
    })
  }

  close() {
    this.#socket.close()
  }
}

/** Evaluate an expression in the page and return its value. */
async function evaluate(cdp, expression) {
  const { result, exceptionDetails } = await cdp.send('Runtime.evaluate', {
    expression: `(async () => { ${expression} })()`,
    awaitPromise: true,
    returnByValue: true,
  })
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || 'eval failed')
  return result.value
}

async function goto(cdp, path) {
  await cdp.send('Page.navigate', { url: `${BASE}${path}` })
  await settle(cdp)
}

/**
 * Wait for the admin to have actually rendered.
 *
 * Not just "#root has a child": both the lazy-chunk fallback and the session
 * check render a `.booting` spinner into #root, so treating any child as
 * ready meant every assertion ran against a loading screen and the vacuous
 * ones passed. Ready means the spinner is gone.
 *
 * The timeout is generous because Vite transforms the whole admin bundle on
 * the first request to it, which takes seconds on a cold dev server.
 */
async function settle(cdp, tries = 150) {
  for (let i = 0; i < tries; i += 1) {
    const ready = await evaluate(
      cdp,
      `if (document.readyState !== 'complete') return false;
       const root = document.querySelector('#root');
       if (!root?.children.length) return false;
       if (document.querySelector('.booting')) return false;
       return true;`,
    ).catch(() => false)
    if (ready) {
      await new Promise((done) => setTimeout(done, 260))
      return true
    }
    await new Promise((done) => setTimeout(done, 140))
  }
  throw new Error('the admin never finished loading (still showing a spinner)')
}

/**
 * Wait for a selector to exist. Fixed sleeps are the wrong tool against a
 * Vite dev server: the first navigation compiles the whole bundle and can
 * take many seconds, and a sleep that is long enough there is wasted on
 * every later step.
 */
async function waitFor(cdp, selector, tries = 120) {
  for (let i = 0; i < tries; i += 1) {
    const found = await evaluate(
      cdp,
      `return !!document.querySelector(${JSON.stringify(selector)})`,
    ).catch(() => false)
    if (found) {
      await new Promise((done) => setTimeout(done, 200))
      return true
    }
    await new Promise((done) => setTimeout(done, 140))
  }
  throw new Error(`"${selector}" never appeared`)
}

/** Click the first element matching a selector whose text contains `text`. */
async function clickText(cdp, selector, text) {
  const clicked = await evaluate(
    cdp,
    `const el = [...document.querySelectorAll(${JSON.stringify(selector)})]
       .find((n) => n.textContent.trim().toLowerCase().includes(${JSON.stringify(text.toLowerCase())}));
     if (!el) return false;
     el.click();
     return true;`,
  )
  await new Promise((done) => setTimeout(done, 420))
  return clicked
}

/** Set a React-controlled input's value so React actually sees the change. */
async function fill(cdp, selector, value) {
  return evaluate(
    cdp,
    `const el = document.querySelector(${JSON.stringify(selector)});
     if (!el) return false;
     const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : el.tagName === 'SELECT' ? HTMLSelectElement : HTMLInputElement;
     const setter = Object.getOwnPropertyDescriptor(proto.prototype, 'value').set;
     setter.call(el, ${JSON.stringify(value)});
     el.dispatchEvent(new Event('input', { bubbles: true }));
     el.dispatchEvent(new Event('change', { bubbles: true }));
     return true;`,
  )
}

const text = (cdp, selector = 'body') =>
  evaluate(cdp, `return document.querySelector(${JSON.stringify(selector)})?.innerText || ''`)

/* ── Fixtures ────────────────────────────────────────────────────────────── */

/** Submit one application and one message through the public API. */
async function seed(cdp) {
  return evaluate(
    cdp,
    `const application = await fetch('/api/apply', {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({
         name: 'E2E Applicant',
         email: 'e2e-applicant@example.com',
         phone: '+250788000111',
         level: 'Secondary — Year 5',
         institution: 'E2E School',
         program: 'Frontend Foundations',
         motivation: 'Testing the admin end to end.',
       }),
     }).then((r) => r.json());
     const message = await fetch('/api/contact', {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({
         name: 'E2E Sender',
         email: 'e2e-sender@example.com',
         subject: 'E2E subject',
         message: 'Testing the message inbox end to end.',
       }),
     }).then((r) => r.json());
     return { application, message };`,
  )
}

/* ── The walkthrough ─────────────────────────────────────────────────────── */

/**
 * The public application form, which is what fills the admin.
 *
 * Phone, education level and school are required: an application without a
 * number is one nobody can follow up, and without a level is one nobody can
 * place. Both the browser and the API have to say so.
 */
async function applicationForm(cdp) {
  step('the application form')
  await cdp.send('Page.navigate', { url: `${BASE}/apply` })
  await waitFor(cdp, 'form.form [name="motivation"]')

  const required = await evaluate(
    cdp,
    `const names = ['name', 'email', 'phone', 'level', 'institution', 'program', 'motivation'];
     const out = {};
     for (const n of names) {
       const el = document.querySelector(\`[name="\${n}"]\`);
       out[n] = el ? !!el.required : null;
     }
     return out;`,
  )
  for (const field of ['name', 'email', 'phone', 'level', 'institution', 'program', 'motivation']) {
    check(required[field] === true, `the form marks "${field}" as required`)
  }

  // Submitting a half-filled form must not create an application.
  const before = await evaluate(
    cdp,
    `return (await fetch('/api/apply', {
       method: 'POST', headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({ name: 'Half Filled', email: 'half@example.com', program: 'Frontend Foundations', motivation: 'x' }),
     })).status;`,
  )
  check(before === 422, `an application without a phone is refused by the API (got ${before})`)

  await fill(cdp, '[name="name"]', 'Form Tester')
  await fill(cdp, '[name="email"]', 'form-tester@example.com')
  await fill(cdp, '[name="motivation"]', 'Checking the form reports what is missing.')
  await clickText(cdp, 'button[type="submit"]', 'submit')
  await new Promise((done) => setTimeout(done, 800))

  const errors = await evaluate(
    cdp,
    `return [...document.querySelectorAll('.field__error')].map((n) => n.innerText.trim());`,
  )
  check(errors.length > 0, `the form shows per-field errors (saw ${errors.length})`)
  check(
    await evaluate(cdp, `return !!document.querySelector('form.form')`),
    'and stays on the form rather than reporting success',
  )

  // A phone that is not a number must be rejected too, not just an empty one.
  await fill(cdp, '[name="phone"]', 'call me maybe')
  await clickText(cdp, 'button[type="submit"]', 'submit')
  await new Promise((done) => setTimeout(done, 700))
  check(
    await evaluate(
      cdp,
      `return [...document.querySelectorAll('.field__error')].some((n) => /number/i.test(n.innerText))`,
    ),
    'an unusable phone number is rejected',
  )

  // Now complete it properly and confirm it goes through.
  await fill(cdp, '[name="phone"]', '+250788555444')
  await fill(cdp, '[name="institution"]', 'Form Test School')
  await evaluate(
    cdp,
    `const level = document.querySelector('[name="level"]');
     const program = document.querySelector('[name="program"]');
     const set = (el, value) => {
       const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
       setter.call(el, value);
       el.dispatchEvent(new Event('change', { bubbles: true }));
     };
     set(level, [...level.options].find((o) => o.value)?.value);
     set(program, [...program.options].find((o) => o.value)?.value);
     return true;`,
  )
  await clickText(cdp, 'button[type="submit"]', 'submit')
  await new Promise((done) => setTimeout(done, 1500))
  check(
    /received|that is with us|thank/i.test(await text(cdp)),
    'a complete application submits successfully',
  )
}

async function run(cdp) {
  await applicationForm(cdp)

  /* 1. The login gate ---------------------------------------------------- */
  step('the login gate')
  await goto(cdp, '/admin')
  check(
    (await text(cdp)).toLowerCase().includes('sign in') ||
      (await evaluate(cdp, `return !!document.querySelector('input[type="password"]')`)),
    'the admin shows a sign-in form when signed out',
  )

  check(
    !(await text(cdp)).toLowerCase().includes('applications received'),
    'the dashboard is not visible before signing in',
  )

  /* 2. A wrong password is refused --------------------------------------- */
  step('a wrong password')
  await fill(cdp, 'input[type="email"], input[name="email"]', EMAIL)
  await fill(cdp, 'input[type="password"]', 'definitely-not-the-password')
  await clickText(cdp, 'button', 'sign in')
  await new Promise((done) => setTimeout(done, 900))
  // Assert on the error element, not on its wording — the copy is allowed to
  // change, the fact that a refusal is shown is not.
  const shownError = await evaluate(
    cdp,
    `const el = document.querySelector('.gate__error, [role="alert"]');
     return el ? el.innerText.trim() : '';`,
  )
  check(shownError.length > 0, `a wrong password shows an error (saw: "${shownError}")`)
  check(
    await evaluate(cdp, `return !!document.querySelector('input[type="password"]')`),
    'and leaves the user on the login form',
  )

  /* 3. The real password ------------------------------------------------- */
  step('signing in')
  await fill(cdp, 'input[type="email"], input[name="email"]', EMAIL)
  await fill(cdp, 'input[type="password"]', PASSWORD)
  await clickText(cdp, 'button', 'sign in')
  await settle(cdp)
  check(
    !(await evaluate(cdp, `return !!document.querySelector('input[type="password"]')`)),
    'the correct password signs in',
  )

  /* 4. Seed data and load the dashboard ---------------------------------- */
  step('seeding and the dashboard')
  const seeded = await seed(cdp)
  check(seeded?.application?.ok === true, 'the fixture application was accepted')
  check(seeded?.message?.ok === true, 'the fixture message was accepted')

  await goto(cdp, '/admin/dashboard')
  const dashboard = await text(cdp)
  check(/application/i.test(dashboard), 'the dashboard names applications')
  check(/message/i.test(dashboard), 'the dashboard names messages')

  /* 5. Applications: the decision buttons -------------------------------- */
  step('application decisions')
  await goto(cdp, '/admin/applications')
  check((await text(cdp)).includes('E2E Applicant'), 'the application appears in the list')

  check(await clickText(cdp, '.inbox__row', 'E2E Applicant'), 'a row can be selected')

  const detail = await text(cdp, '.inbox__detail')
  check(/decision/i.test(detail), 'the detail pane labels the decision control')
  check(/currently/i.test(detail), 'and says where the record currently stands')

  const buttons = await evaluate(
    cdp,
    `return [...document.querySelectorAll('.decision__btn')].map((b) => b.textContent.trim().toLowerCase())`,
  )
  for (const status of APPLICATION_STATUSES) {
    check(buttons.some((b) => b.includes(status)), `applications offer the "${status}" decision`)
  }

  // Every decision, clicked for real, then re-read from the server.
  for (const status of APPLICATION_STATUSES.filter((s) => s !== 'new')) {
    const clicked = await clickText(cdp, '.decision__btn', status)
    if (!check(clicked, `clicking "${status}" is possible`)) continue
    await new Promise((done) => setTimeout(done, 500))

    const stored = await evaluate(
      cdp,
      `const r = await fetch('/api/admin/applications').then((x) => x.json());
       return r.rows?.find((row) => row.name === 'E2E Applicant')?.status ?? JSON.stringify(r).slice(0, 120);`,
    )
    check(stored === status, `clicking "${status}" saves it (server says "${stored}")`)

    const shown = await text(cdp, '.decision__head')
    check(new RegExp(status, 'i').test(shown), `and the screen shows "${status}" as current`)
  }

  // The current decision must be un-clickable, so it cannot be re-submitted.
  check(
    await evaluate(
      cdp,
      `return !!document.querySelector('.decision__btn.is-on')?.disabled`,
    ),
    'the current decision is marked and disabled',
  )

  /* 6. Notes -------------------------------------------------------------- */
  step('notes')
  await fill(cdp, '.notes textarea', 'Spoke on the phone. Starting in March.')
  await clickText(cdp, '.notes button', 'save')
  await new Promise((done) => setTimeout(done, 600))
  const storedNote = await evaluate(
    cdp,
    `const r = await fetch('/api/admin/applications').then((x) => x.json());
     return r.rows?.find((row) => row.name === 'E2E Applicant')?.notes ?? JSON.stringify(r).slice(0, 120);`,
  )
  check(storedNote === 'Spoke on the phone. Starting in March.', 'a note saves')

  // And survives a full reload, which is what "saved" has to mean.
  await goto(cdp, '/admin/applications')
  await clickText(cdp, '.inbox__row', 'E2E Applicant')
  // A textarea's value is a property, not a child node, so innerText never
  // contains it — read the control itself.
  const reloadedNote = await evaluate(
    cdp,
    `return document.querySelector('.notes textarea')?.value ?? ''`,
  )
  check(
    reloadedNote === 'Spoke on the phone. Starting in March.',
    `the note is still there after a reload (saw: "${reloadedNote}")`,
  )

  /* 7. Search and filter -------------------------------------------------- */
  step('search and filter')
  await fill(cdp, '.filters__search input', 'E2E Applicant')
  await new Promise((done) => setTimeout(done, 700))
  check((await text(cdp, '.inbox__list')).includes('E2E Applicant'), 'search finds the row')

  await fill(cdp, '.filters__search input', 'zzzznotarealname')
  await new Promise((done) => setTimeout(done, 700))
  check(
    !(await text(cdp, '.inbox__list')).includes('E2E Applicant'),
    'search excludes non-matching rows',
  )
  await fill(cdp, '.filters__search input', '')
  await new Promise((done) => setTimeout(done, 700))

  /* 8. Messages ----------------------------------------------------------- */
  step('messages')
  await goto(cdp, '/admin/messages')
  check((await text(cdp)).includes('E2E Sender'), 'the message appears in the inbox')
  check(await clickText(cdp, '.inbox__row', 'E2E Sender'), 'a message can be selected')

  const messageButtons = await evaluate(
    cdp,
    `return [...document.querySelectorAll('.decision__btn')].map((b) => b.textContent.trim().toLowerCase())`,
  )
  for (const status of MESSAGE_STATUSES) {
    check(messageButtons.some((b) => b.includes(status)), `messages offer the "${status}" decision`)
  }
  check(
    !messageButtons.some((b) => b.includes('accepted') || b.includes('shortlisted')),
    'and do not offer application-only decisions',
  )

  for (const status of MESSAGE_STATUSES.filter((s) => s !== 'new')) {
    await clickText(cdp, '.decision__btn', status)
    await new Promise((done) => setTimeout(done, 500))
    const stored = await evaluate(
      cdp,
      `const r = await fetch('/api/admin/messages').then((x) => x.json());
       return r.rows?.find((row) => row.name === 'E2E Sender')?.status ?? JSON.stringify(r).slice(0, 120);`,
    )
    check(stored === status, `clicking "${status}" on a message saves it (server says "${stored}")`)
  }

  /* 9. The CMS ------------------------------------------------------------ */
  step('the CMS')
  await goto(cdp, '/admin/content')
  const cms = await text(cdp)
  check(/settings|content|homepage/i.test(cms), 'the CMS screen renders')

  const taglineFilled = await evaluate(
    cdp,
    `const label = [...document.querySelectorAll('label')].find((l) => /tagline/i.test(l.textContent));
     if (!label) return false;
     const el = document.getElementById(label.htmlFor);
     if (!el) return false;
     const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
     setter.call(el, 'E2E tagline');
     el.dispatchEvent(new Event('input', { bubbles: true }));
     return true;`,
  )
  if (check(taglineFilled, 'the CMS exposes an editable tagline')) {
    await clickText(cdp, 'button', 'save')
    await new Promise((done) => setTimeout(done, 900))
    const published = await evaluate(
      cdp,
      `const r = await fetch('/api/content?cb=' + Date.now()).then((x) => x.json());
       return { source: r.source, tagline: r.content.settings.tagline };`,
    )
    check(published.tagline === 'E2E tagline', 'a CMS save reaches the public API')
    check(published.source === 'cms', 'and is reported as coming from the CMS')

    // Reset must put it back — the button that was 404ing in production.
    await clickText(cdp, 'button', 'reset')
    await new Promise((done) => setTimeout(done, 900))
    const afterReset = await evaluate(
      cdp,
      `const r = await fetch('/api/content?cb=' + Date.now()).then((x) => x.json());
       return { source: r.source, tagline: r.content.settings.tagline };`,
    )
    check(afterReset.source === 'defaults', 'the Reset button restores the defaults')
    check(afterReset.tagline !== 'E2E tagline', 'and the edit is gone')
  }

  /* 10. Delete ------------------------------------------------------------ */
  step('delete')
  await goto(cdp, '/admin/applications')
  await clickText(cdp, '.inbox__row', 'E2E Applicant')
  await clickText(cdp, '.inbox__del', 'delete')
  await new Promise((done) => setTimeout(done, 700))
  const confirmed = await evaluate(
    cdp,
    `return (window.__dialogs || []).some(([kind]) => kind === 'confirm')`,
  )
  check(confirmed, 'deleting asks for confirmation first')
  const remaining = await evaluate(
    cdp,
    `const r = await fetch('/api/admin/applications').then((x) => x.json());
     return r.rows ? r.rows.filter((row) => row.name === 'E2E Applicant').length : -1;`,
  )
  check(remaining === 0, 'delete removes the record')

  /* 11. Sign out ---------------------------------------------------------- */
  step('sign out')
  await clickText(cdp, 'button, a', 'sign out')
  await new Promise((done) => setTimeout(done, 900))
  const signedOut = await evaluate(
    cdp,
    `const r = await fetch('/api/admin/session');
     return r.status;`,
  )
  check(signedOut === 401, 'signing out invalidates the session')

  await goto(cdp, '/admin/applications')
  check(
    await evaluate(cdp, `return !!document.querySelector('input[type="password"]')`),
    'and an admin URL then asks for the password again',
  )

  return true
}

/* ── Harness ─────────────────────────────────────────────────────────────── */

async function waitForTarget() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)
      const targets = await res.json()
      const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl)
      if (page) return page.webSocketDebuggerUrl
    } catch {
      /* not up yet */
    }
    await new Promise((done) => setTimeout(done, 150))
  }
  throw new Error('Chrome did not expose a debugging target')
}

async function main() {
  const binary = CHROME.find((path) => {
    try {
      return existsSync(path)
    } catch {
      return false
    }
  })
  if (!binary) throw new Error('Chrome not found. Set a path in scripts/e2e-admin.mjs.')

  // Its own data file and its own credentials: this must never be able to
  // touch a real application or a real admin password.
  const dataDir = await mkdtemp(join(tmpdir(), 'coc-admin-e2e-'))
  const dataFile = join(dataDir, 'data.json')
  await mkdir(dirname(dataFile), { recursive: true })
  await writeFile(dataFile, JSON.stringify({ content: null, applications: [], messages: [] }), 'utf8')

  const { hashPassword } = await import(
    `file:///${resolve('api/_lib/auth.js').replaceAll('\\', '/')}`
  )

  const server = spawn(
    process.execPath,
    [join('node_modules', 'vite', 'bin', 'vite.js'), '--port', String(PORT), '--strictPort'],
    {
      stdio: 'ignore',
      env: {
        ...process.env,
        DATA_FILE: dataFile,
        SESSION_SECRET: 'e2e-session-secret-long-enough-for-hmac',
        ADMIN_EMAIL: EMAIL,
        ADMIN_PASSWORD_HASH: hashPassword(PASSWORD),
        ADMIN_ACCOUNTS: '',
        // No SMTP: the run must not send mail to anyone.
        SMTP_HOST: '',
        SMTP_USER: '',
        SMTP_PASS: '',
        BLOB_READ_WRITE_TOKEN: '',
        KV_REST_API_URL: '',
        KV_REST_API_TOKEN: '',
      },
    },
  )

  const deadline = Date.now() + 40_000
  let up = false
  while (Date.now() < deadline && !up) {
    try {
      await fetch(BASE, { signal: AbortSignal.timeout(1000) })
      up = true
    } catch {
      await new Promise((done) => setTimeout(done, 250))
    }
  }
  if (!up) {
    server.kill()
    throw new Error(`the dev server did not start on ${BASE}`)
  }

  const profile = await mkdtemp(join(tmpdir(), 'coc-admin-chrome-'))
  const chrome = spawn(binary, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    '--force-prefers-reduced-motion',
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${profile}`,
    'about:blank',
  ])
  chrome.stderr.on('data', () => {})

  const cdp = await Cdp.connect(await waitForTarget())
  await cdp.send('Page.enable')
  await cdp.send('Runtime.enable')
  await cdp.send('Log.enable')

  // A native confirm() or alert() blocks the DevTools protocol outright: the
  // page stops answering and the run hangs until the watchdog kills it. The
  // admin uses confirm() before deleting a record and before resetting the
  // CMS, so answer them in the page, on every document, before any script
  // runs. Recording them also lets the run assert that the guard exists.
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      window.__dialogs = [];
      window.confirm = (message) => { window.__dialogs.push(['confirm', message]); return true; };
      window.alert = (message) => { window.__dialogs.push(['alert', message]); };
      window.prompt = (message) => { window.__dialogs.push(['prompt', message]); return ''; };
    `,
  })

  // Belt and braces: if one slips through natively, dismiss it rather than
  // deadlocking.
  cdp.on('Page.javascriptDialogOpening', () => {
    cdp.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {})
  })

  // A console error during an admin session is a defect even when the click
  // appeared to work, so collect them and fail on them at the end.
  const consoleErrors = []
  cdp.on('Log.entryAdded', ({ entry }) => {
    if (entry.level === 'error') consoleErrors.push(`${entry.text} ${entry.url || ''}`.trim())
  })
  cdp.on('Runtime.exceptionThrown', ({ exceptionDetails }) => {
    consoleErrors.push(exceptionDetails.exception?.description || exceptionDetails.text)
  })

  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  })

  const watchdog = setTimeout(() => {
    console.error('[e2e-admin] the run exceeded 5 minutes — killing it')
    chrome.kill()
    server.kill()
    process.exit(1)
  }, 5 * 60_000)

  try {
    await run(cdp)

    // Three kinds of noise are expected, not defects: a missing favicon; the
    // 401 from /api/admin/session while signed out, which is how the app
    // decides to show the login form; and the 422 from deliberately
    // submitting an incomplete application above.
    const expected = (line) =>
      /favicon/i.test(line) ||
      (/401/.test(line) && /\/api\/admin\//.test(line)) ||
      (/422/.test(line) && /\/api\/apply/.test(line))
    const real = consoleErrors.filter((line) => !expected(line))
    check(real.length === 0, `no console errors (saw: ${real.slice(0, 3).join(' | ') || 'none'})`)
  } finally {
    clearTimeout(watchdog)
    cdp.close()
    chrome.kill()
    server.kill()
    await rm(profile, { recursive: true, force: true }).catch(() => {})
    await rm(dataDir, { recursive: true, force: true }).catch(() => {})
  }

  console.log(`\n${checks} admin checks\n`)
  if (failures.length === 0) {
    console.log('✔ every admin screen, decision and save works')
    return
  }
  console.log(`✖ ${failures.length} problem(s):\n`)
  for (const failure of failures) console.log(`  ${failure}`)
  process.exitCode = 1
}

main().catch((err) => {
  console.error('[e2e-admin]', err)
  process.exit(1)
})
