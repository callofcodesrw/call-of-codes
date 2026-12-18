#!/usr/bin/env node
/**
 * Post-build SEO pass.
 *
 * The site is a single-page app, so every route would otherwise be served the
 * one index.html with the homepage's title and description. This walks the
 * content model, writes a real HTML file per route with its own title,
 * description, canonical URL, Open Graph tags and structured data, and emits
 * robots.txt and sitemap.xml from the same list.
 *
 * The app still hydrates and takes over on the client — this only fixes what a
 * crawler or a link preview sees before any JavaScript runs.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { defaults, links } from '../content/defaults.js'

const DIST = 'dist'
const ORIGIN = links.main
const { settings } = defaults

/** Every public route, with the metadata that belongs to it. */
function routes() {
  const list = [
    ['/', 'Project-based technology training in Rwanda', settings.blurb, 1.0],
    [
      '/about',
      'About',
      'Call of Codes is a project-based technology training organisation and software studio in Kigali, Rwanda — and the ecosystem around it.',
      0.7,
    ],
    [
      '/programs',
      'Programs',
      'Project-based programs from Year 4 foundations through Year 6, university project support and the Industrial Attachment Program — on-site in Kigali and online.',
      0.9,
    ],
    [
      '/internship',
      'Internship & Training',
      'Supervised, project-based internships and training in Kigali — real briefs, weekly code review, and the official signing, stamping and supervision your institution requires.',
      0.9,
    ],
    [
      '/training',
      'AI adoption & automation training',
      'Practical AI training for students, developers and organisations in Rwanda — AI-assisted development, workflow automation and the judgement to use both well.',
      0.8,
    ],
    [
      '/education',
      'Education platform',
      'Freemium and premium courses, the Vibe Coder package, AI automation and sponsored business technology programs on the Call of Codes education platform.',
      0.8,
    ],
    [
      '/services',
      'Services',
      'Software, web and mobile development, AI automation and training, game and VR development, IoT, embedded systems, cloud and infrastructure — built from Kigali.',
      0.9,
    ],
    [
      '/consulting',
      'Consulting',
      'Technology consulting from Kigali: digital transformation, AI adoption, automation, software architecture, product strategy and infrastructure.',
      0.8,
    ],
    [
      '/mentoring',
      'Mentoring',
      'One-to-one and small-group mentoring for secondary students, university students and junior developers — project planning, debugging, architecture and getting a project finished.',
      0.8,
    ],
    [
      '/career',
      'Career pipeline & opportunity',
      'The Colosseum is where finished work gets seen — hackathons, challenges, project visibility, talent discovery and routes to real opportunity.',
      0.7,
    ],
    [
      '/roadmap',
      'The Roadmap',
      'The full Call of Codes roadmap: Year 4 frontend foundations, Year 5 backend stack, Year 6 projects and exams, university project support and the Industrial Attachment Program.',
      0.8,
    ],
    ['/contact', 'Contact', 'Talk to Call of Codes about training, consulting, mentoring or building something. Kigali, Rwanda.', 0.7],
    ['/apply', 'Apply', 'Apply for a Call of Codes program, internship or training place in Kigali. Reviewed by a person, not a filter.', 0.9],
    ['/terms', 'Terms, privacy and cookies', 'The Call of Codes terms: applying to a program, asking for a service, the assistant, how we use your data, and the one cookie this site sets.', 0.3],
  ]

  for (const program of defaults.programs.filter((item) => item.published)) {
    list.push([`/programs/${program.slug}`, `${program.title} · ${program.level}`, program.summary, 0.7])
  }

  for (const group of defaults.serviceGroups) {
    for (const service of group.services) {
      list.push([`/services/${service.slug}`, service.title, service.summary, 0.6])
    }
  }

  return list.map(([path, title, description, priority]) => ({ path, title, description, priority }))
}

const escape = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Rewrite the head of the built index.html for one route. */
function pageFor(shell, route) {
  const title = route.path === '/' ? `${settings.brand} — ${settings.tagline}` : `${route.title} — ${settings.brand}`
  const url = `${ORIGIN}${route.path === '/' ? '/' : route.path}`

  return shell
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(title)}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/,
      `<meta name="description" content="${escape(route.description)}" />`,
    )
    .replace(/<link rel="canonical"[\s\S]*?\/>/, `<link rel="canonical" href="${url}" />`)
    .replace(
      /<meta property="og:title"[\s\S]*?\/>/,
      `<meta property="og:title" content="${escape(title)}" />`,
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/,
      `<meta property="og:description" content="${escape(route.description)}" />`,
    )
    .replace(/<meta property="og:url"[\s\S]*?\/>/, `<meta property="og:url" content="${url}" />`)
}

function sitemap(list) {
  const today = new Date().toISOString().slice(0, 10)
  const urls = list
    .map(
      (route) =>
        `  <url>\n    <loc>${ORIGIN}${route.path === '/' ? '/' : route.path}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${route.priority.toFixed(1)}</priority>\n  </url>`,
    )
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

const robots = `User-agent: *
Allow: /
Disallow: /admin

Sitemap: ${ORIGIN}/sitemap.xml
`

async function main() {
  const shell = await readFile(join(DIST, 'index.html'), 'utf8')
  const list = routes()

  for (const route of list) {
    if (route.path === '/') continue
    // cleanUrls in vercel.json serves /programs from /programs.html.
    const file = join(DIST, `${route.path.slice(1)}.html`)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, pageFor(shell, route), 'utf8')
  }

  // The admin is a client-only area: no marketing metadata, and never
  // indexed. Writing its shells to disk means Vercel's cleanUrls serves them
  // directly — more reliable than a catch-all rewrite, which is evaluated
  // after exact files but before dynamic functions and so cannot be trusted
  // to cover both /admin and /api/admin/*.
  const adminShell = pageFor(shell, {
    path: '/admin',
    title: 'Admin',
    description: 'Call of Codes administration.',
  }).replace('<head>', '<head>\n    <meta name="robots" content="noindex, nofollow" />')

  const ADMIN_ROUTES = [
    'admin',
    'admin/dashboard',
    'admin/applications',
    'admin/messages',
    'admin/content',
  ]

  for (const route of ADMIN_ROUTES) {
    const file = join(DIST, `${route}.html`)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, adminShell, 'utf8')
  }

  // Vercel serves 404.html for anything it cannot match. Making it the app
  // shell means an unknown URL still renders the site's own "not found"
  // page, with the nav and footer, instead of a bare platform error.
  const notFound = pageFor(shell, {
    path: '/404',
    title: 'Page not found',
    description: 'That page does not exist. Everything else is still here.',
  })
  await writeFile(join(DIST, '404.html'), notFound, 'utf8')

  await writeFile(join(DIST, 'index.html'), pageFor(shell, list[0]), 'utf8')
  await writeFile(join(DIST, 'sitemap.xml'), sitemap(list), 'utf8')
  await writeFile(join(DIST, 'robots.txt'), robots, 'utf8')

  console.log(`prerendered ${list.length} routes + admin shells + 404 + sitemap.xml + robots.txt`)
}

main().catch((err) => {
  console.error('[prerender]', err)
  process.exit(1)
})
