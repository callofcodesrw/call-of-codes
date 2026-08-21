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

`npm run dev` stores submissions in a local `.data/` directory (git-ignored),
so the whole flow — apply, admin, edit content — works offline.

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
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | storing applications, messages and CMS content |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | sending email |
| `MAIL_TO`, `MAIL_FROM_NAME` | where staff mail lands, and the sender name |

Generate a password hash — the plain password is never stored anywhere:

```bash
npm run hash-password -- "a long password"
```

The site degrades honestly. With no store configured, submissions are still
emailed and `/admin` says plainly that storage is off. With no SMTP configured,
submissions are still stored and appear in `/admin`. It takes both being absent
to lose anything, and that returns an error the visitor can act on.

## Email identity

The SMTP account is a transport credential, not a public identity. Everything
leaves as **Call of Codes Team**; the sending address is never rendered on the
site and never returned by the API. The address shown to visitors is
`settings.email` in the CMS.

## Deploying

**Vercel** — the repo is already shaped for it (`vercel.json`: Vite build,
`dist` output, SPA rewrites that exclude `/api`, security headers and a CSP).
Add the environment variables above, then deploy. Four serverless functions are
created, well under the plan limit.

**The education placeholder** — see [`edtech/README.md`](edtech/README.md).
One HTML file, drag-and-drop onto Netlify.
