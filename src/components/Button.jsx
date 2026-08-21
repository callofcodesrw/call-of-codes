import { Link } from 'react-router-dom'
import Icon from '../lib/icons'

/**
 * One button, three destinations: an in-app route, an external URL, or a
 * handler. Which element gets rendered is decided from the props rather than
 * asked for, so nobody has to remember to use an <a> for the Arena link.
 *
 * External links always carry rel="noopener noreferrer" and an outward arrow,
 * because a link that leaves the site should say so before it is clicked.
 */
export default function Button({
  to,
  href,
  children,
  variant = 'primary',
  size = 'md',
  icon,
  className = '',
  ...props
}) {
  const external = Boolean(href) && /^(https?:)?\/\//.test(href)
  const classes = `btn btn--${variant} btn--${size} ${className}`.trim()

  const inner = (
    <>
      <span>{children}</span>
      {icon !== null && <Icon name={icon || (external ? 'ArrowUpRight' : 'ArrowRight')} size={17} />}
    </>
  )

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {inner}
      </Link>
    )
  }

  if (href) {
    return (
      <a
        href={href}
        className={classes}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        {...props}
      >
        {inner}
      </a>
    )
  }

  return (
    <button type="button" className={classes} {...props}>
      {inner}
    </button>
  )
}
