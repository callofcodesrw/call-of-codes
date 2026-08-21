import { Link } from 'react-router-dom'
import { Mark } from './Logo'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'

const COLUMNS = [
  {
    title: 'Learn',
    links: [
      { to: '/programs', label: 'Programs' },
      { to: '/roadmap', label: 'Roadmap' },
      { to: '/internship', label: 'Internship & Training' },
      { to: '/training', label: 'AI & automation training' },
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
  const year = new Date().getFullYear()

  return (
    <footer className="sitefoot">
      <div className="sitefoot__inner">
        <div className="sitefoot__brand">
          <Mark size={44} />
          <p className="sitefoot__word">
            Call<span>of</span>Codes
          </p>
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
                  EdTech <Icon name="ArrowUpRight" size={13} />
                </a>
              </li>
              <li>
                <a href={settings.links.arena} target="_blank" rel="noopener noreferrer">
                  The Arena <Icon name="ArrowUpRight" size={13} />
                </a>
              </li>
              <li>
                <a href={settings.links.a1a} target="_blank" rel="noopener noreferrer">
                  A1A <Icon name="ArrowUpRight" size={13} />
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </div>

      <div className="sitefoot__contact">
        <a href={`mailto:${settings.email}`}>
          <Icon name="Mail" size={16} />
          {settings.email}
        </a>
        <a href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noopener noreferrer">
          <Icon name="MessageCircle" size={16} />
          {settings.phone}
        </a>
        <span>
          <Icon name="MapPin" size={16} />
          {settings.address}
        </span>
      </div>

      <div className="sitefoot__base">
        <p>
          © {year} {settings.brand}. Built in {settings.location}.
        </p>
        <div className="sitefoot__social">
          {settings.social.map((entry) => (
            <a key={entry.id} href={entry.url} target="_blank" rel="noopener noreferrer">
              <Icon name={socialIcon(entry.id)} size={16} />
              {entry.handle}
            </a>
          ))}
        </div>
      </div>
    </footer>
  )
}

function socialIcon(id) {
  if (id === 'instagram') return 'Instagram'
  if (id === 'whatsapp') return 'MessageCircle'
  return 'ExternalLink'
}
