import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import Logo from './Logo'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'

const PRIMARY = [
  { to: '/programs', label: 'Programs' },
  { to: '/services', label: 'Services' },
  { to: '/consulting', label: 'Consulting' },
  { to: '/mentoring', label: 'Mentoring' },
  { to: '/career', label: 'Career Pipeline' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
]

export default function Nav() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { settings, announcements } = useContent()
  const location = useLocation()
  const panelRef = useRef(null)
  const toggleRef = useRef(null)

  const notice = announcements?.find((item) => item.active)

  // A route change closes the menu; leaving it open across a navigation is the
  // single most common mobile-nav bug.
  useEffect(() => setOpen(false), [location.pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // While the panel is open it owns the keyboard: Escape closes it and returns
  // focus to the button that opened it, and the page behind cannot scroll.
  useEffect(() => {
    if (!open) return

    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggleRef.current?.focus()
    }

    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)
    panelRef.current?.querySelector('a')?.focus()

    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      {notice && (
        <div className="notice">
          <span>{notice.text}</span>
          {notice.ctaHref && (
            <Link to={notice.ctaHref} className="notice__cta">
              {notice.ctaLabel || 'Learn more'}
              <Icon name="ArrowRight" size={14} />
            </Link>
          )}
        </div>
      )}

      <header className={`nav${scrolled ? ' nav--scrolled' : ''}`}>
        <div className="nav__inner">
          <Logo width={132} markSize={32} />

          <nav className="nav__links" aria-label="Primary">
            {PRIMARY.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) => `nav__link${isActive ? ' is-active' : ''}`}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="nav__actions">
            <a
              className="nav__ghost"
              href={settings.links.edtech}
              target="_blank"
              rel="noopener noreferrer"
            >
              Start learning
              <Icon name="ArrowUpRight" size={15} />
            </a>
            <Link to="/apply" className="nav__cta">
              Apply now
            </Link>
            <button
              type="button"
              ref={toggleRef}
              className="nav__burger"
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen((value) => !value)}
            >
              <Icon name={open ? 'X' : 'Menu'} size={22} />
            </button>
          </div>
        </div>
      </header>

      <div
        id="mobile-nav"
        ref={panelRef}
        className={`mobilenav${open ? ' is-open' : ''}`}
        hidden={!open}
      >
        <nav aria-label="Mobile">
          {[{ to: '/', label: 'Home' }, ...PRIMARY].map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `mobilenav__link${isActive ? ' is-active' : ''}`}
            >
              {link.label}
              <Icon name="ChevronRight" size={18} />
            </NavLink>
          ))}
          <NavLink to="/internship" className="mobilenav__link">
            Internship & Training
            <Icon name="ChevronRight" size={18} />
          </NavLink>
          <NavLink to="/roadmap" className="mobilenav__link">
            Roadmap
            <Icon name="ChevronRight" size={18} />
          </NavLink>
        </nav>

        <div className="mobilenav__foot">
          <Link to="/apply" className="btn btn--primary btn--md">
            <span>Apply now</span>
            <Icon name="ArrowRight" size={17} />
          </Link>
          <a
            className="btn btn--ghost btn--md"
            href={settings.links.edtech}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>Start learning</span>
            <Icon name="ArrowUpRight" size={17} />
          </a>
        </div>
      </div>
    </>
  )
}
