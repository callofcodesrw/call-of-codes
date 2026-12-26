/**
 * Put the section with this id at the top of the screen, and keep it there while
 * late fonts and images settle. Stops after 2.5 seconds, or as soon as the
 * reader scrolls, taps or types.
 */
export function holdAtSection(id) {
  const el = document.getElementById(id)
  if (!el) return () => {}
  const go = () => el.scrollIntoView({ behavior: 'instant', block: 'start' })
  const watch = new ResizeObserver(go)
  const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown']
  const stop = () => {
    watch.disconnect()
    clearTimeout(timer)
    inputs.forEach((type) => window.removeEventListener(type, stop))
  }
  const timer = setTimeout(stop, 2500)
  inputs.forEach((type) => window.addEventListener(type, stop, { passive: true }))
  go()
  watch.observe(document.body)
  return stop
}
