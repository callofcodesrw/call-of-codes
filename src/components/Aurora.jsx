import { useEffect, useRef } from 'react'
import { gsap, prefersReducedMotion } from '../lib/motion'

/**
 * The living background the whole ecosystem shares: mint→indigo spheres
 * floating at different depths over a near-white ground. Far spheres are big,
 * soft and slow; near ones are small, sharp and quick — that difference is
 * what sells the depth. Two wide washes sit behind everything so the glass
 * surfaces have colour to refract even where no sphere is passing.
 *
 * With reduced motion the composition still renders; it simply holds still.
 */

const WASHES = [
  { size: 58, top: '-28%', left: '-24%', c: '#2BE7A3', o: 0.16, dur: 26, dx: 140, dy: 90 },
  { size: 54, top: '58%', left: '62%', c: '#51208D', o: 0.12, dur: 33, dx: -150, dy: -110 },
  { size: 44, top: '4%', left: '72%', c: '#2E9F95', o: 0.11, dur: 29, dx: -110, dy: 130 },
]

// Kept to the margins on purpose. The headline occupies the upper left, and
// a sphere drifting through a word is noise, not depth.
const SPHERES = [
  { size: 150, top: '3%', left: '86%', depth: 0.5, dur: 19, dx: -70, dy: 110, rot: 22 },
  { size: 74, top: '34%', left: '93%', depth: 0.15, dur: 13, dx: -60, dy: -90, rot: -30 },
  { size: 118, top: '72%', left: '80%', depth: 0.45, dur: 22, dx: -90, dy: -120, rot: 26 },
  { size: 190, top: '88%', left: '10%', depth: 0.85, dur: 27, dx: 110, dy: -80, rot: -18 },
  { size: 52, top: '58%', left: '-3%', depth: 0.1, dur: 11, dx: 80, dy: -70, rot: 40 },
]

/** Lit from the upper left, like the identity artwork. */
const fill = (a, b) => `radial-gradient(circle at 30% 26%, #ffffff 0%, ${a} 26%, ${b} 78%, ${b} 100%)`

const FILLS = [
  fill('#5BEFB8', '#2BA7C4'),
  fill('#3FD9AE', '#5B2FA8'),
  fill('#6FE6C2', '#3E7FC1'),
  fill('#2BE7A3', '#4B2E9E'),
  fill('#7AF0C8', '#2E9F95'),
]

export default function Aurora() {
  const root = useRef(null)

  useEffect(() => {
    if (prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      gsap.utils.toArray('.aurora__wash').forEach((el, i) => {
        const w = WASHES[i]
        gsap.to(el, {
          x: w.dx,
          y: w.dy,
          scale: 1.2,
          duration: w.dur,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })
      })

      // A drift, a tumble and a breath, each on its own clock, so the
      // composition never settles into a loop you can see.
      gsap.utils.toArray('.aurora__sphere').forEach((el, i) => {
        const s = SPHERES[i]
        gsap.to(el, { x: s.dx, y: s.dy, duration: s.dur, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        gsap.to(el, {
          rotate: s.rot,
          duration: s.dur * 1.45,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })
        gsap.to(el, {
          scale: 1 + 0.09 * (1 - s.depth),
          duration: s.dur * 0.6,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: i * 0.4,
        })
      })
    }, root)

    return () => ctx.revert()
  }, [])

  // Pointer parallax: near spheres lead, far ones lag. Skipped on touch, where
  // there is no pointer to follow and the battery is worth more.
  useEffect(() => {
    if (prefersReducedMotion()) return
    if (window.matchMedia('(pointer: coarse)').matches) return

    const onMove = (event) => {
      const nx = event.clientX / window.innerWidth - 0.5
      const ny = event.clientY / window.innerHeight - 0.5
      gsap.utils.toArray('.aurora__sphere').forEach((el, i) => {
        const pull = 40 * (1 - SPHERES[i].depth) + 8
        gsap.to(el, {
          xPercent: nx * pull,
          yPercent: ny * pull,
          duration: 1.5,
          ease: 'power2.out',
          overwrite: 'auto',
        })
      })
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  return (
    <div className="aurora" ref={root} aria-hidden="true">
      {WASHES.map((w, i) => (
        <div
          key={`wash-${w.c}-${i}`}
          className="aurora__wash"
          style={{
            width: `${w.size}vmax`,
            height: `${w.size}vmax`,
            top: w.top,
            left: w.left,
            opacity: w.o,
            background: `radial-gradient(circle at 40% 38%, ${w.c}, transparent 68%)`,
          }}
        />
      ))}

      {SPHERES.map((s, i) => (
        <div
          key={`sphere-${s.size}-${i}`}
          className="aurora__sphere"
          style={{
            width: s.size,
            height: s.size,
            top: s.top,
            left: s.left,
            background: FILLS[i],
            filter: `blur(${(s.depth * 26).toFixed(1)}px)`,
            opacity: 0.5 - s.depth * 0.18,
          }}
        />
      ))}

      {/* A white scrim between the backdrop and the page: the colour still
          shows through, but text sits on something close to paper. */}
      <div className="aurora__veil" />
      <div className="aurora__grain" />
    </div>
  )
}
