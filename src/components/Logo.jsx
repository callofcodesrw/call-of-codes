import { Link } from 'react-router-dom'
import markSrc from '../assets/logo-mark.png'
import wordSrc from '../assets/logo-wordmark.png'

/**
 * The mark exactly as drawn on the identity sheet — two arcs and an inner
 * circle, mint through indigo. Never redrawn, never recoloured; motion goes on
 * a wrapper so the artwork itself is not distorted.
 */
export function Mark({ size = 40, className = '' }) {
  return (
    <img
      src={markSrc}
      className={`mark ${className}`.trim()}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      style={{ width: size, height: size }}
    />
  )
}

/** The techno wordmark. Always "CALL OF CODES" — the S is part of the name. */
export function Wordmark({ width = 180, className = '' }) {
  return (
    <img
      src={wordSrc}
      className={`wordmark ${className}`.trim()}
      style={{ width }}
      alt="Call of Codes"
    />
  )
}

/** Mark + wordmark, linked home. The site's primary identity block. */
export default function Logo({ width = 150, markSize = 34, className = '' }) {
  return (
    <Link to="/" className={`logo ${className}`.trim()} aria-label="Call of Codes — home">
      <Mark size={markSize} />
      <Wordmark width={width} />
    </Link>
  )
}
