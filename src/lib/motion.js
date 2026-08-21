import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * Motion, with the reduced-motion switch honoured at the source.
 *
 * Every animation on the site goes through one of these, and each one checks
 * the preference before it does anything. When motion is reduced the elements
 * are simply visible — never animated-to-visible, which would leave content
 * hidden if a tween were interrupted.
 */

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** Reveal a container as it enters the viewport. */
export function useReveal({ y = 28, duration = 0.7, start = 'top 88%', delay = 0 } = {}) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, y },
        {
          opacity: 1,
          y: 0,
          duration,
          delay,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start, once: true },
        },
      )
    }, el)

    return () => ctx.revert()
  }, [y, duration, start, delay])

  return ref
}

/** Reveal children matching `selector`, one after another. */
export function useStagger(selector, { y = 24, stagger = 0.08, start = 'top 85%' } = {}) {
  const ref = useRef(null)

  useEffect(() => {
    const container = ref.current
    if (!container) return
    if (prefersReducedMotion()) return

    const items = container.querySelectorAll(selector)
    if (!items.length) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        items,
        { opacity: 0, y },
        {
          opacity: 1,
          y: 0,
          duration: 0.65,
          stagger,
          ease: 'power3.out',
          scrollTrigger: { trigger: container, start, once: true },
        },
      )
    }, container)

    return () => ctx.revert()
  }, [selector, y, stagger, start])

  return ref
}

/** Count a number up when it scrolls into view. Returns a ref for the span. */
export function useCountUp(value, { duration = 1.4 } = {}) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    // Only a value that is *entirely* a number counts up. "Y4 → Uni" contains
    // a digit but is a label, and animating it renders "Y0 → Uni" — which is
    // simply wrong on screen until the tween lands.
    const text = String(value)
    const numeric = text.match(/^(\d+(?:\.\d+)?)([%+x×]?)$/)
    if (!numeric || prefersReducedMotion()) {
      el.textContent = text
      return
    }

    const target = Number(numeric[1])
    const prefix = ''
    const suffix = numeric[2]
    const counter = { n: 0 }

    const ctx = gsap.context(() => {
      gsap.to(counter, {
        n: target,
        duration,
        ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 92%', once: true },
        onUpdate() {
          const shown = Number.isInteger(target) ? Math.round(counter.n) : counter.n.toFixed(1)
          el.textContent = `${prefix}${shown}${suffix}`
        },
      })
    }, el)

    return () => ctx.revert()
  }, [value, duration])

  return ref
}

export { gsap, ScrollTrigger }
