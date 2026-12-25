# Call of Codes

The main platform for **Call of Codes** — project-based technology training,
consulting, mentoring and software development, from Kigali. Its programmes include
the **Industrial Attachment Program**.

Call of Codes is A1A trading as Call of Codes.

> The brand is **Call of Codes**. The `s` is part of the name.

| | |
| --- | --- |
| Production | <https://www.callofcodesrw.com> |
| Education platform | <https://edtech.callofcodesrw.com> |
| Career / Arena | <https://arena.callofcodesrw.com> |
| A1A | <https://aba1.art> |

## Stack

Vite 6 + React 19 SPA, deployed on Vercel, with `/api/*` served by Vercel
serverless functions. GSAP for motion, lucide for icons. No CSS framework —
the design system is six stylesheets built on the brand tokens.

```
content/defaults.js   the entire site as one data object — the CMS edits a copy
src/                  the site: pages, components, styles
  admin/              the protected dashboard and CMS
api/                  serverless functions (content, apply, contact, chat, admin)
scripts/prerender.mjs post-build SEO pass: per-route HTML, sitemap, robots
edtech/               the standalone Netlify placeholder page
```

## Running it

```bash
npm install
npm run dev        # http://localhost:5173 — the API runs too, via a Vite plugin
npm run build      # production build + prerender
npm test           # lint + 61 tests
npm run e2e        # 48 layout checks, 16 routes x 3 viewports, real Chrome
npm run e2e:admin  # 72 checks — clicks through the whole admin, real Chrome
npm run lint
```

`npm run e2e:admin` is the one that matters before a release. It starts its
own dev server with its own data file and its own credentials, then signs in,
submits an application, clicks every decision button and re-reads each one
from the server, saves a note and reloads to confirm it stuck, searches,
filters, edits and resets the CMS, deletes a record and signs out. It touches
nothing real and sends no mail.

`npm run dev` runs the real API against `data/data.json` and loads `.env`, so
the whole flow — apply, admin, edit content, send email — works exactly as it
does in production.

## The database

One interface, three drivers, chosen from the environment:

| driver | when | used for |
| --- | --- | --- |
| `blob` | `BLOB_READ_WRITE_TOKEN` is set | **production** |
| `redis` | `KV_REST_API_URL` + `KV_REST_API_TOKEN` are set | optional alternative |
| `json` | neither | local development, and the production seed |

`data/data.json` is a committed file holding site content, applications and
messages. It needs no account, is diffable in a pull request, and is
restorable from git. It is the whole database locally.

It cannot be the database in production, because **a Vercel deployment's
filesystem is read-only at runtime** — which is what made `/admin` read-only.
Vercel Blob fixes that: a real read-write store on the free tier. Connect one
in the dashboard (Storage → Blob → Connect to project) and Vercel injects
`BLOB_READ_WRITE_TOKEN`; nothing in the code changes.

Two details that matter:

- **The Blob store must be created with private access.** Every blob is
  written with `access: 'private'`, because applications and messages carry
  names, emails and phone numbers, and a public blob URL is unguessable but
  still public. A public store *refuses* private writes rather than silently
  downgrading them, so a misconfigured store fails loudly instead of
  publishing personal data.
- **List writes are conditional on an ETag.** Two applications submitted in
  the same second would otherwise be a read-modify-write race in which one
  silently overwrites the other; on a conflict the write re-reads and
  reapplies. Verified with six simultaneous appends: six stored.

Until the first save, the blob driver reads through to `data/data.json`, so a
freshly connected store serves the content that is in the repo instead of an
empty site. Applications and messages are also emailed on arrival, so mail
remains a second durable record.

## Content and the CMS

Everything the site displays lives in `content/defaults.js`. It is bundled into
the browser build, so the first paint is always complete and correct even if the
API is unreachable.

`/admin` edits a copy of that document held in the store. The site fetches
`/api/content` and merges whatever has been saved over the defaults, so a
partial save can never blank a section, and a new field added in code appears
without a migration.

## Environment

Copy `.env.example` to `.env` for local work; set the real values in Vercel for
production. **No secret is ever prefixed `VITE_`** — that prefix is the only one
Vite inlines into the browser bundle.

| Variable | Needed for |
| --- | --- |
| `SESSION_SECRET` | signing the admin session cookie |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` | admin sign-in (or `ADMIN_ACCOUNTS` for several) |
| `BLOB_READ_WRITE_TOKEN` | set by Vercel when a **private** Blob store is connected — the production database |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | *optional* — Redis instead of Blob |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | sending email |
| `MAIL_TO`, `MAIL_FROM_NAME` | where staff mail lands, and the sender name shown to recipients |

Generate a password hash — the plain password is never stored anywhere:

```bash
node scripts/hash-password.mjs "a long password"
```

The site degrades honestly. Read-only deployment: submissions are still emailed
and `/admin` says so. No SMTP: submissions are still stored where the filesystem
allows. It takes both failing to lose anything, and that returns an error the
visitor can act on.

## Email identity

The SMTP account is a transport credential, not a public identity. Everything
leaves as **Call of Codes**; the sending address is never rendered on the
site and never returned by the API. The address shown to visitors is
`settings.email` in the CMS.

## Deploying

**Vercel** — the repo is already shaped for it (`vercel.json`: Vite build,
`dist` output, SPA rewrites that exclude `/api`, security headers and a CSP).
Add the environment variables above, then deploy. Five serverless functions are
created, well under the plan limit.

**A push to `main` does not deploy this site**: the project has no Git link. Release
from a clean `main` with `vercel deploy --prod`.

**The education placeholder** — see [`edtech/README.md`](edtech/README.md).
One HTML file, drag-and-drop onto Netlify.
