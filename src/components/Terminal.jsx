import { useEffect, useState } from 'react'
import { prefersReducedMotion } from '../lib/motion'

const GLYPHS = '!<>-_\\/[]{}—=+*^?#'

/**
 * The line under the hero: one phrase resolving into the next out of noise.
 *
 * It is decorative, so it is hidden from assistive technology and it stops
 * entirely under reduced motion — showing the first phrase, which is a real
 * sentence, not a frozen frame of scrambled characters.
 */
export default function Terminal({ phrases, interval = 2600 }) {
  const [text, setText] = useState(phrases[0])

  useEffect(() => {
    if (prefersReducedMotion() || phrases.length < 2) {
      setText(phrases[0])
      return
    }

    let index = 0
    let frame = 0
    let raf = 0
    let timer = 0

    const scrambleTo = (next) => {
      const from = text
      const length = Math.max(from.length, next.length)
      frame = 0

      const tick = () => {
        // Each character settles at its own moment, so the phrase resolves
        // left to right instead of snapping all at once.
        const out = Array.from({ length }, (_, i) => {
          const settleAt = i * 1.6
          if (frame >= settleAt + 8) return next[i] ?? ''
          if (frame >= settleAt) return GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
          return from[i] ?? ''
        }).join('')

        setText(out)
        frame += 1

        if (frame < length * 1.6 + 10) {
          raf = requestAnimationFrame(tick)
        } else {
          setText(next)
          timer = window.setTimeout(() => {
            index = (index + 1) % phrases.length
            scrambleTo(phrases[index])
          }, interval)
        }
      }

      raf = requestAnimationFrame(tick)
    }

    timer = window.setTimeout(() => {
      index = 1 % phrases.length
      scrambleTo(phrases[index])
    }, interval)

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
    }
    // `text` is read once at the start of each scramble as the "from" state;
    // depending on it here would restart the cycle on every frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phrases, interval])

  return (
    <div className="terminal" aria-hidden="true">
      <span className="terminal__prompt">›</span>
      <span className="terminal__text">{text}</span>
      <span className="terminal__caret" />
    </div>
  )
}
