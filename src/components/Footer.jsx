import { Link } from 'react-router-dom'
import { Wordmark } from './Logo'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'
import { A1A_LINKS, brandLine, copyrightYears } from '../legal/a1a-legal.js'

const COLUMNS = [
  {
    title: 'Learn',
    links: [
      { to: '/programs', label: 'Programs' },
      { to: '/roadmap', label: 'Roadmap' },
      { to: '/internship', label: 'Internship & Training' },
      { to: '/training', label: 'AI & automation' },
      { to: '/education', label: 'Education platform' },
    ],
  },
  {
    title: 'Work with us',
    links: [
      { to: '/services', label: 'Services' },
      { to: '/consulting', label: 'Consulting' },
      { to: '/mentoring', label: 'Mentoring' },
      { to: '/contact', label: 'Contact' },
    ],
  },
  {
    title: 'Ecosystem',
    links: [
      { to: '/career', label: 'Career pipeline' },
      { to: '/about', label: 'About' },
      { to: '/apply', label: 'Apply' },
    ],
  },
]

export default function Footer() {
  const { settings } = useContent()

  return (
    <footer className="sitefoot">
      <div className="sitefoot__inner">
        <div className="sitefoot__brand">
          {/* The wordmark, not typed-out text — one representation of the name
              everywhere it appears. */}
          <Wordmark width={186} />
          <p className="sitefoot__tag">{settings.tagline}</p>
          <p className="sitefoot__blurb">{settings.blurb}</p>
        </div>

        <div className="sitefoot__cols">
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2>{column.title}</h2>
              <ul>
                {column.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <nav aria-label="Platforms">
            <h2>Platforms</h2>
            <ul>
              <li>
                <a href={settings.links.edtech} target="_blank" rel="noopener noreferrer">
                  EdTech <Icon name="ArrowUpRight" size={12} />
                </a>
              </li>
              <li>
                <a href={settings.links.arena} target="_blank" rel="noopener noreferrer">
                  The Arena <Icon name="ArrowUpRight" size={12} />
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </div>

      <div className="sitefoot__contact">
        <a href={`mailto:${settings.email}`}>
          <Icon name="Mail" size={15} />
          {settings.email}
        </a>
        <a href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noopener noreferrer">
          <Icon name="MessageCircle" size={15} />
          {settings.phone}
        </a>
        <span>
          <Icon name="MapPin" size={15} />
          {settings.address}
        </span>
      </div>

      <div className="sitefoot__base">
        {/* The A1A footer lines (src/legal/a1a-legal.js), the same on every A1A
            site. The parent company is stated once, in the copyright line. */}
        <p>
          Copyright © {copyrightYears()}{' '}
          <a className="sitefoot__parent" href={settings.parent?.href ?? 'https://aba1.art'} target="_blank" rel="noopener noreferrer">
            A1A®
          </a>
          . All rights reserved. {brandLine('callofcodes')}
        </p>

        <nav className="sitefoot__legal" aria-label="Legal">
          <Link to="/terms">Terms</Link>
          <Link to="/terms#privacy">Privacy</Link>
          <Link to="/terms#cookies">Cookies</Link>
          <Link to="/contact">Help</Link>
          <a href={A1A_LINKS.company} target="_blank" rel="noopener noreferrer">Company</a>
        </nav>

        <div className="sitefoot__social">
          {settings.social.map((entry) => (
            <a key={entry.id} href={entry.url} target="_blank" rel="noopener noreferrer">
              <Icon name={entry.id === 'instagram' ? 'Instagram' : 'MessageCircle'} size={15} />
              {entry.handle}
            </a>
          ))}
        </div>
      </div>
    </footer>
  )
}
