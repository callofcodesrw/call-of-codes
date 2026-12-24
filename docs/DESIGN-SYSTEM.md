# Call of Codes — Design System

The visual and structural language this platform is built in, written down so
the EdTech platform, the Arena and anything else in the ecosystem can extend it
instead of reinventing it.

Read this before you build a new page. It is not a style guide to admire — it
is the set of decisions already made, so you spend your time on the thing you
are actually building.

| | |
|---|---|
| **Tokens** | `src/styles/index.css` (`:root`), mirrored to `public/design-tokens.css` |
| **Vendor the tokens** | `curl -O https://www.callofcodesrw.com/design-tokens.css` |
| **After changing a token** | `node scripts/sync-tokens.mjs` — `npm test` fails if you forget |
| **Content model** | `content/defaults.js` |

---

## 1. The rules that matter most

Five things. If you keep only these, the result will still look like Call of
Codes.

1. **The brand is "Call of Codes" — with the s.** Everywhere, always, in every
   visible string. `CallOfCodes` and `Call of Code` are both wrong.
2. **Never hard-code a colour, radius, shadow or font.** Every value comes from
   a token. A raw hex in a component is a bug, not a shortcut.
3. **Controls in a row are sized by `--control-h`, not by padding.** Padding
   drifts the moment a font-size or an icon differs; a fixed height lines a row
   up by construction. This is why the v1 navbar buttons were uneven.
4. **Copy is plain, specific and never over-promises.** No "guaranteed job", no
   invented price, no "world-class". If the org has not committed to it, the
   site does not say it.
5. **Every animation checks `prefers-reduced-motion` at the source** — see
   `src/lib/motion.js`. Reduced motion means the element is *visible*, never
   animated-to-visible.

---

## 2. Tokens

### Brand palette

Six values from the identity sheet. They are locked by a test
(`test/tokens.test.js`) — changing one should require changing the test and
saying why.

| Token | Value | Use |
|---|---|---|
| `--primary` | `#2be7a3` | Mint. Accents, icon fills, the start of the gradient. Never body text — it fails contrast. |
| `--secondary` | `#2e9f95` | Teal. Focus rings, hover borders, mid-gradient. |
| `--accent` | `#51208d` | Indigo. Links, the user's own chat bubble, the end of the gradient. The only brand colour safe for text on light. |
| `--dark` | `#0d0f14` | Near-black ground. |
| `--gray` | `#6b7280` | Muted text. |
| `--light` | `#f4f6f8` | Page background. Not white — white is a surface, not a ground. |

```css
--brand-gradient:      linear-gradient(135deg, #2be7a3 0%, #2e9f95 50%, #51208d 100%);
--brand-gradient-soft: linear-gradient(135deg, #2be7a3 0%, #3aa8ab 45%, #7a4bc4 100%);
```

The gradient is the brand's signature. Use it on **one** thing per viewport —
the primary button, or the icon tile, or the launcher. Two competing gradients
read as a template.

### Ink

Text never picks a colour at random. Four steps, and that is all there is.

| Token | Use |
|---|---|
| `--ink` | Headings and primary text |
| `--ink-2` | Body copy |
| `--ink-3` | Secondary, captions, muted labels |
| `--ink-4` | Placeholders and disabled — decorative weight only |
| `--hairline` / `--hairline-strong` | Borders. Alpha-based, so they sit correctly on glass |

### Status

Shared deliberately between form errors and admin decisions, so "declined" and
"this field is wrong" are the same red everywhere.

`--danger` `#c0563c` · `--danger-ink` `#a8442c` (text weight) · `--warn`
`#e0a852` · `--success` `#2f9e4f`

### Surfaces and glass

`--glass` · `--glass-strong` · `--glass-edge` · `--glass-blur`

Glass needs three things or it looks cheap: a translucent background, a
1px `--glass-edge` border, and `backdrop-filter: var(--glass-blur)` with the
`-webkit-` prefix. Always give it a solid fallback ground behind it.

### Radius, shadow, motion

```
--r-xl 28px   --r-lg 20px   --r-md 14px   --r-sm 10px
--shadow-lift   large, for floating things (modals, the chat panel)
--shadow-soft   cards that sit above the page
--shadow-tight  the faintest lift, for grid tiles
--ease          cubic-bezier(.32,.72,0,1) — the only easing curve in the system
```

Shadows are **stacking cues**, not decoration: the higher a thing floats, the
larger the shadow. Never two different shadows at the same elevation.

### Type

| Token | Family | Use |
|---|---|---|
| `--font-display` | Space Grotesk | Headings. Technical without costume. |
| `--font-ui` | Inter | Everything else. |
| `--font-label` | Orbitron | Small uppercase labels only. **Never at headline size** — it stops being readable. |
| `--font-mono` | JetBrains Mono | Code, the terminal strip, IDs. |

### Layout

```
--page        min(1180px, 100% - 2.5rem)   default
--page-narrow min(760px,  100% - 2.5rem)   prose, forms
--page-wide   min(1320px, 100% - 2.5rem)   full-bleed grids
--control-h 40px · --control-h-lg 48px · --control-h-sm 34px
```

---

## 3. Naming

BEM, flat, no nesting beyond one element:

```
.block            .chat
.block__element   .chat__panel
.is-state         .chat.is-open      ← state is a separate class, never a modifier
.block--variant   .btn--primary
```

Stylesheets are grouped by *role*, not by page, and imported in this order
(`src/main.jsx`) — later files may override earlier ones:

```
index.css       tokens, reset, type, buttons, shared utilities
layout.css      nav, footer, sections, page shells
components.css  reusable blocks (hero, cards, faq, marquee…)
pages.css       anything that belongs to exactly one page
forms.css       inputs, fields, validation
chat.css        the assistant widget
admin.css       loaded only by the admin bundle
```

If a new block is used twice, it belongs in `components.css`. Once, and it is
`pages.css`. That is the whole decision.

---

## 4. Components worth copying

| File | Why |
|---|---|
| `src/components/Button.jsx` | One component, three destinations — router `Link`, external `<a>` (auto `rel="noopener noreferrer"` + outward arrow), or a handler. Decided from props so nobody has to remember. |
| `src/lib/icons.jsx` | An explicit icon whitelist. A namespace import of `lucide-react` pulls the entire set into the bundle; this maps a string name to a component so the CMS can pick an icon without knowing React. **Add your icon to both the import and the `ICONS` map** or it renders nothing. |
| `src/components/Section.jsx` | Every page section: eyebrow, title, lede, tone, width. Use it rather than hand-rolling a `<section>`. |
| `src/components/Faq.jsx` | `<button>` + a controlled region, not `<details>`, so one opens at a time and it still announces correctly. |
| `src/lib/motion.js` | All animation. Reduced motion honoured at the source. |
| `src/lib/content.jsx` | Content provider — bundled defaults render immediately, CMS content merges over the top when `/api/content` answers. The site is never blocked on the API. |
| `src/lib/api.js` | One place that knows what a failure looks like, so every form reports errors identically. |

### Buttons

`variant`: `primary` (gradient, one per view) · `brand` · `ghost` · `subtle`.
`size`: `sm` `md` `lg` — all height-locked to `--control-h*`.

---

## 5. Content model

`content/defaults.js` is **the whole website as one object**. Nothing on the
site is written twice: change a programme title there (or in `/admin`) and it
changes in the nav, on the card, on the detail page, in the sitemap and in what
the chatbot says.

Rules for extending it:

- **Plain data only** — no imports, no JSX, no browser globals. It is shared by
  the browser bundle *and* the serverless functions.
- **Add, never rename.** `mergeContent()` deep-merges saved CMS content over the
  defaults, so a new field appears without a migration — but a renamed one
  orphans whatever the team already saved.
- **Icons are strings** (`icon: 'ShieldCheck'`), resolved through the whitelist.
- **Arrays replace, objects merge.** That is deliberate: reordering a list in
  the CMS must not be re-merged against the old order.

---

## 6. Accessibility — the non-negotiables

These are already true everywhere in this codebase. Keep them true.

- Every interactive element is a real `<button>` or `<a>`. Never a clickable `<div>`.
- Visible focus on everything: `:focus-visible` with a `--secondary` ring or a
  2px `--accent` outline at `3px` offset.
- Icons are `aria-hidden` (the `Icon` component does this for you). An
  icon-only control needs an `aria-label`.
- Disclosure widgets carry `aria-expanded` + `aria-controls`; toggle groups
  carry `aria-pressed`.
- Live regions for anything that updates without a click — see `.chat__log`
  (`role="log"` / `aria-live="polite"`).
- `.sr-only` for labels that must exist for a screen reader but not the eye. It
  uses `clip-path`, not `display:none`, which would remove it from the
  accessibility tree too.
- Touch targets ≥ 40px. On small screens the *label* is what disappears, never
  the target.
- Contrast: body text is `--ink-2` or darker on `--light` or `--white`.
  `--primary` on white is decorative only.

---

## 7. Extending this on another site

The EdTech platform and the Arena should read as the same company. The minimum
to achieve that:

1. **Vendor `design-tokens.css`** into your repo and load it first. Do not
   hotlink it — a cross-origin stylesheet is a runtime dependency on someone
   else's deploy, and a sane CSP blocks it anyway.
2. **Load the same three fonts** — Space Grotesk, Inter, Orbitron — from Google
   Fonts, and keep the same role for each.
3. **Keep the ground `--light`, not white.** This is the single biggest reason
   two sites look like one company or two.
4. **One gradient per viewport.**
5. **Use the same wordmark**, not the text "Call of Codes" set in a font. Assets
   are in `src/assets/`.
6. **Match the footer lines** exactly: `Copyright © 2026 A1A®. All rights
   reserved.` then the brand line, such as `Call of Codes™ is part of A1A.`
   Both come from `src/legal/a1a-legal.js`, the same file on every A1A site.
   They are a legal statement, not a tagline, and belong in the footer only.
7. **Copy the tone**, which is the part people forget: short sentences, concrete
   nouns, British spelling, no exclamation marks, and never a promise the
   organisation has not made.

### What *not* to copy

`src/styles/admin.css` and everything in `src/admin/`. The CMS is a private
tool with its own denser conventions; applying them to a public page will make
it look like a dashboard.

---

## 8. Checks before you ship

```bash
npm run lint        # oxlint — 0 warnings is the standard, not a target
npm test            # lint + API + token-drift tests
npm run build       # vite build + prerender (per-route metadata, sitemap, robots)
npm run e2e         # layout checks in a real browser
npm run e2e:admin   # the full admin walkthrough
```

`npm run build` writes a real HTML file per route with its own title,
description, canonical, OG tags and structured data, plus `sitemap.xml` and
`robots.txt` — all from the content model. **A new public route must be added to
`routes()` in `scripts/prerender.mjs`** or it ships with the homepage's
metadata and never enters the sitemap.

---

## 9. Two platform constraints that will bite you

**Vercel routes exactly one path segment past a function's directory.**
`api/admin/[...path].js` serves `/api/admin/x` but **404s on `/api/admin/x/y`**
— at the platform, before your code runs. This is why the CMS reset is
`DELETE /api/admin/content` and not `POST /api/admin/content/reset`. Keep API
paths one segment deep.

**The deployment filesystem is read-only.** `data/data.json` is a fine content
database and it seeds production, but nothing can write to it there. Writes go
to Vercel Blob (`api/_lib/store.js`), on a store created with **private**
access — applications carry names, emails and phone numbers, and an unguessable
public URL is still a public URL.

---

## 10. Secrets

Non-negotiable, and the reason the chatbot has a server-side proxy at all:

- **No secret ever reaches the browser.** Vite inlines exactly one prefix —
  `VITE_` — into the client bundle. Nothing secret may ever carry it.
- **No credential in the repository**, no exceptions, including in a comment or
  a test fixture. `.env` and `.env.*` are git-ignored; `.env.example` documents
  the *names* only.
- **Never log a secret**, and never log a visitor's message body.
- The mailbox behind `SMTP_USER` is a transport credential, not an identity. It
  is never rendered on the site, never returned by the API, and never used as a
  visible From name. The public address is `settings.email`.
