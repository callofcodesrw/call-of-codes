import { Link } from 'react-router-dom'
import { PageHero } from '../components/Section'
import Icon from '../lib/icons'
import { useSeo } from '../lib/seo'

const ELSEWHERE = [
  { to: '/programs', label: 'Programs' },
  { to: '/services', label: 'Services' },
  { to: '/roadmap', label: 'The Roadmap' },
  { to: '/apply', label: 'Apply' },
  { to: '/contact', label: 'Contact' },
]

export default function NotFound() {
  useSeo({ title: 'Page not found', description: 'That page does not exist.', path: '/404' })

  return (
    <>
      <PageHero
        eyebrow="404"
        title="That page is not here"
        lede="It may have moved when the site was rebuilt. These are the places people are usually looking for."
      />
      <section className="section section--narrow">
        <ul className="linklist linklist--big">
          {ELSEWHERE.map((item) => (
            <li key={item.to}>
              <Link to={item.to}>
                {item.label}
                <Icon name="ArrowRight" size={16} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
