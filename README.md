# Call of Codes

The main platform for **Call of Codes** — project-based technology training,
consulting, mentoring and software development, from Kigali.

> The brand is **Call of Codes**. The `s` is part of the name.

| | |
| --- | --- |
| Production | <https://callofcodesrw.com> |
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
api/                  serverless functions (content, apply, contact, admin)
scripts/prerender.mjs post-build SEO pass: per-route HTML, sitemap, robots
edtech/               the standalone Netlify placeholder page
```

## Running it

```bash
npm install
npm run dev        # http://localhost:5173 — the API runs too, via a Vite plugin
npm run build      # production build + prerender
npm test           # lint + API tests
npm run lint
```

`npm run dev` runs the real API against `data/data.json` and loads `.env`, so
the whole flow — apply, admin, edit content, send email — works exactly as it
does in production.

## The database

`data/data.json` — one committed file holding site content, applications and
messages. No account, no service, diffable in a pull request, restorable from
git.

One thing to know: **a Vercel deployment's filesystem is read-only**, so the
file is publish-only in production. Content is edited locally (`npm run dev`
→ `/admin`), committed, and published by the deploy. Applications and contact
messages are emailed to the team the moment they arrive, which is the durable
record on the free tier, and `/admin` says plainly when it is read-only rather
than pretending a save worked.

To make production fully writable, set `KV_REST_API_URL` and
`KV_REST_API_TOKEN` (Upstash or Vercel KV, both free tier). The store switches
driver with no code change.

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
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | *optional* — makes production writable instead of publish-only |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | sending email |
| `MAIL_TO`, `MAIL_FROM_NAME` | where staff mail lands, and the sender name shown to recipients |

Generate a password hash — the plain password is never stored anywhere:

```bash
npm run hash-password -- "a long password"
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
Add the environment variables above, then deploy. Four serverless functions are
created, well under the plan limit.

**The education placeholder** — see [`edtech/README.md`](edtech/README.md).
One HTML file, drag-and-drop onto Netlify.
