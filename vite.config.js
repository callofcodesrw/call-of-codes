import { readdir } from 'node:fs/promises'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * The site is a Vite SPA on Vercel — the shape the deployment already
 * expected — with `/api/*` served by Vercel functions.
 *
 * Vite's dev server knows nothing about those functions, so this plugin loads
 * them itself. It means `npm run dev` exercises the real handlers, the real
 * validation and the real store instead of a mock.
 */
function devApi() {
  return {
    name: 'coc-dev-api',
    apply: 'serve',
    configureServer(server) {
      // The API reads process.env, and Vite only exposes VITE_-prefixed
      // variables to the client. Load the real .env here so `npm run dev`
      // exercises the same SMTP and storage configuration as production.
      try {
        process.loadEnvFile('.env')
      } catch {
        // No .env yet — the API degrades honestly and says so in /admin.
      }

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()

        const url = new URL(req.url, 'http://localhost')
        const path = url.pathname.replace(/^\/api\//, '').replace(/\/$/, '')

        try {
          const module = await server.ssrLoadModule(await resolveApi(path))
          // Vercel hands handlers a parsed query; match that here.
          req.query = Object.fromEntries(url.searchParams)
          if (path.startsWith('admin/')) {
            req.query.path = path.replace(/^admin\//, '').split('/')
          }
          await module.default(req, res)
        } catch (err) {
          if (err?.code === 'API_NOT_FOUND') {
            res.statusCode = 404
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: false, error: `No API route for /${path}` }))
            return
          }
          server.config.logger.error(`[dev-api] ${path}: ${err?.message}`)
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: false, error: 'Dev API error — see the terminal.' }))
        }
      })
    },
  }
}

/** Mirror Vercel's file routing: an exact file, else a `[...path]` catch-all. */
async function resolveApi(path) {
  const segments = path.split('/')
  const files = await readdir('api', { recursive: true })

  const exact = `${segments.join('/')}.js`
  if (files.includes(exact.replaceAll('/', '\\')) || files.includes(exact)) return `/api/${exact}`

  for (let depth = segments.length - 1; depth >= 0; depth -= 1) {
    const candidate = [...segments.slice(0, depth), '[...path].js'].join('/')
    if (files.includes(candidate.replaceAll('/', '\\')) || files.includes(candidate)) {
      return `/api/${candidate}`
    }
  }

  const error = new Error(`No API route for ${path}`)
  error.code = 'API_NOT_FOUND'
  throw error
}

export default defineConfig({
  plugins: [react(), devApi()],
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        // Keep the marketing pages off the admin bundle's critical path.
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          motion: ['gsap'],
        },
      },
    },
  },
})
