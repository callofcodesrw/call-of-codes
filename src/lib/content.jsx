import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { defaults, mergeContent } from '../../content/defaults.js'

/**
 * Content for the whole site.
 *
 * The defaults are bundled, so the first paint is complete and correct with no
 * network at all — the site is never dependent on the API being up. If
 * /api/content answers, whatever the team edited in /admin merges over the top
 * and the page updates.
 */

const ContentContext = createContext({ content: defaults, source: 'defaults', ready: false })

export function ContentProvider({ children }) {
  const [state, setState] = useState({ content: defaults, source: 'defaults', ready: false })

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()

    fetch('/api/content', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (cancelled || !payload?.content) return
        setState({ content: mergeContent(payload.content), source: payload.source, ready: true })
      })
      .catch(() => {
        // Offline, or the API is not deployed yet. The defaults already render.
      })
      .finally(() => {
        if (!cancelled) setState((prev) => ({ ...prev, ready: true }))
      })

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [])

  return <ContentContext.Provider value={state}>{children}</ContentContext.Provider>
}

/** The whole content document. */
export function useContent() {
  return useContext(ContentContext).content
}

/** One top-level section, e.g. `useSection('mentoring')`. */
export function useSection(key) {
  return useContent()[key]
}

export function useSettings() {
  return useContent().settings
}

/** Every service flattened out of its group, with the group carried along. */
export function useServices() {
  const groups = useContent().serviceGroups
  return useMemo(
    () =>
      groups.flatMap((group) =>
        group.services.map((service) => ({ ...service, group: group.title, groupId: group.id })),
      ),
    [groups],
  )
}

export { defaults }
