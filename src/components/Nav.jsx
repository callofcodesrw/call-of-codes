import { useEffect, useId, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import Logo from './Logo'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'

/**
 * Five top-level items and one call to action.
 *
 * Eight flat links plus two competing buttons is what a sitemap looks like,
 * not a navigation bar. Related destinations are grouped behind a menu, and
 * "Apply now" is the only button in the bar so it is unambiguously the thing
 * to press. Everything else is a link at one consistent size.
 */
const NAV = [
  {
    label: 'Programs',
    to: '/programs',
    items: [
      { to: '/programs', label: 'All programs', note: 'Year 4 through university and internships' },
      { to: '/roadmap', label: 'The Roadmap', note: 'Every level, what it covers, what you leave with' },
      { to: '/internship', label: 'Internship & Training', note: 'Supervised placements with real briefs' },
      { to: '/training', label: 'AI & Automation', note: 'Adopting AI deliberately, for people and teams' },
    ],
  },
  {
    label: 'Services',
    to: '/services',
    items: [
      { to: '/services', label: 'All services', note: 'Software, web, mobile, AI, cloud and more' },
      { to: '/consulting', label: 'Consulting', note: 'What to build, what to automate, what to stop' },
      { to: '/mentoring', label: 'Mentoring', note: 'One-to-one help finishing a real project' },
    ],
  },
  {
    label: 'Ecosystem',
    to: '/career',
    items: [
      { to: '/career', label: 'Career pipeline', note: 'How finished work turns into opportunity' },
      { to: '/education', label: 'Education platform', note: 'Courses, Vibe Coder and AI automation' },
      { key: 'arena', label: 'The Arena', note: 'Hackathons and challenges', external: 'arena' },
      { key: 'edtech', label: 'Start learning', note: 'edtech.callofcodesrw.com', external: 'edtech' },
    ],
  },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
]

export default function Nav() {
  const [openMenu, setOpenMenu] = useState(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { settings, announcements } = useContent()
  const location = useLocation()
  const barRef = useRef(null)
  const burgerRef = useRef(null)

  const notice = announcements?.find((item) => item.active)

  // A route change closes everything. Leaving a menu open across a navigation
  // is the most common bug in a nav like this.
  useEffect(() => {
    setMobileOpen(false)
    setOpenMenu(null)
  }, [location.pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Escape closes a menu; a click or focus outside closes it too.
  useEffect(() => {
    if (!openMenu) return

    const onKey = (event) => {
      if (event.key === 'Escape') setOpenMenu(null)
    }
    const onAway = (event) => {
      if (!barRef.current?.contains(event.target)) setOpenMenu(null)
    }

    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onAway)
    document.addEventListener('focusin', onAway)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onAway)
      document.removeEventListener('focusin', onAway)
    }
  }, [openMenu])

  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      setMobileOpen(false)
      burgerRef.current?.focus()
    }
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKey)
    }
  }, [mobileOpen])

  const hrefFor = (item) => (item.external ? settings.links[item.external] : item.to)

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      {notice && (
        <div className="notice">
          <span className="notice__dot" aria-hidden="true" />
          <span>{notice.text}</span>
          {notice.ctaHref && (
            <Link to={notice.ctaHref} className="notice__cta">
              {notice.ctaLabel || 'Learn more'}
              <Icon name="ArrowRight" size={13} />
            </Link>
          )}
        </div>
      )}

      <header className={`nav${scrolled ? ' nav--scrolled' : ''}`} ref={barRef}>
        <div className="nav__inner">
          <Logo width={128} markSize={30} />

          <nav className="nav__links" aria-label="Primary">
            {NAV.map((entry) =>
              entry.items ? (
                <Menu
                  key={entry.label}
                  entry={entry}
                  open={openMenu === entry.label}
                  onToggle={() => setOpenMenu(openMenu === entry.label ? null : entry.label)}
                  hrefFor={hrefFor}
                />
              ) : (
                <NavLink
                  key={entry.label}
                  to={entry.to}
                  className={({ isActive }) => `nav__link${isActive ? ' is-active' : ''}`}
                >
                  {entry.label}
                </NavLink>
              ),
            )}
          </nav>

          <div className="nav__actions">
            <Link to="/apply" className="nav__cta">
              Apply now
            </Link>
            <button
              type="button"
              ref={burgerRef}
              className="nav__burger"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMobileOpen((value) => !value)}
            >
              <Icon name={mobileOpen ? 'X' : 'Menu'} size={20} />
            </button>
          </div>
        </div>
      </header>

      <div id="mobile-nav" className={`mobilenav${mobileOpen ? ' is-open' : ''}`} hidden={!mobileOpen}>
        <nav aria-label="Mobile">
          <NavLink to="/" className="mobilenav__link">
            Home
            <Icon name="ChevronRight" size={17} />
          </NavLink>

          {NAV.map((entry) => (
            <div className="mobilenav__group" key={entry.label}>
              {entry.items ? (
                <>
                  <p className="mobilenav__heading">{entry.label}</p>
                  {entry.items.map((item) =>
                    item.external ? (
                      <a
                        key={item.key}
                        className="mobilenav__link"
                        href={hrefFor(item)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {item.label}
                        <Icon name="ArrowUpRight" size={17} />
                      </a>
                    ) : (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) => `mobilenav__link${isActive ? ' is-active' : ''}`}
                      >
                        {item.label}
                        <Icon name="ChevronRight" size={17} />
                      </NavLink>
                    ),
                  )}
                </>
              ) : (
                <NavLink
                  to={entry.to}
                  className={({ isActive }) => `mobilenav__link${isActive ? ' is-active' : ''}`}
                >
                  {entry.label}
                  <Icon name="ChevronRight" size={17} />
                </NavLink>
              )}
            </div>
          ))}
        </nav>

        <div className="mobilenav__foot">
          <Link to="/apply" className="btn btn--primary btn--md full">
            <span>Apply now</span>
            <Icon name="ArrowRight" size={16} />
          </Link>
        </div>
      </div>
    </>
  )
}

/**
 * One dropdown. The trigger is a button with aria-expanded, the panel is a
 * plain list — so it works with a keyboard, and the label itself still routes
 * to the section's index page for anyone who just clicks through.
 */
function Menu({ entry, open, onToggle, hrefFor }) {
  const id = useId()
  const location = useLocation()
  const active = entry.items.some(
    (item) => !item.external && location.pathname.startsWith(item.to) && item.to !== '/',
  )

  return (
    <div className={`nav__menu${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className={`nav__link nav__link--menu${active ? ' is-active' : ''}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
      >
        {entry.label}
        <Icon name="ChevronDown" size={15} className="nav__chevron" />
      </button>

      <div className="nav__panel" id={id} hidden={!open}>
        <ul>
          {entry.items.map((item) =>
            item.external ? (
              <li key={item.key}>
                <a href={hrefFor(item)} target="_blank" rel="noopener noreferrer">
                  <span className="nav__panelmain">
                    {item.label}
                    <Icon name="ArrowUpRight" size={13} />
                  </span>
                  <span className="nav__panelnote">{item.note}</span>
                </a>
              </li>
            ) : (
              <li key={item.to}>
                <Link to={item.to}>
                  <span className="nav__panelmain">{item.label}</span>
                  <span className="nav__panelnote">{item.note}</span>
                </Link>
              </li>
            ),
          )}
        </ul>
      </div>
    </div>
  )
}
