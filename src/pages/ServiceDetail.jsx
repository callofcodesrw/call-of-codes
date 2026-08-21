import { Link, Navigate, useParams } from 'react-router-dom'
import Section, { PageHero } from '../components/Section'
import Button from '../components/Button'
import Cta from '../components/Cta'
import Icon from '../lib/icons'
import { useContent, useServices } from '../lib/content'
import { useSeo } from '../lib/seo'

export default function ServiceDetail() {
  const { slug } = useParams()
  const services = useServices()
  const service = services.find((item) => item.slug === slug)

  if (!service) return <Navigate to="/services" replace />

  return <ServiceBody service={service} services={services} />
}

function ServiceBody({ service, services }) {
  const { settings } = useContent()

  useSeo({
    title: service.title,
    description: service.summary,
    path: `/services/${service.slug}`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: service.title,
      description: service.summary,
      serviceType: service.group,
      provider: { '@type': 'Organization', name: settings.brand, url: settings.links.main },
      areaServed: 'Rwanda',
    },
  })

  const siblings = services.filter(
    (item) => item.groupId === service.groupId && item.slug !== service.slug,
  )

  return (
    <>
      <PageHero eyebrow={`Services · ${service.group}`} title={service.title} lede={service.summary}>
        <Button to={`/contact?topic=Consulting&subject=${encodeURIComponent(service.title)}`} variant="primary" size="lg">
          Request a consultation
        </Button>
        {service.edtech && (
          <Button href={settings.links.edtech} variant="ghost" size="lg">
            Learn this instead
          </Button>
        )}
      </PageHero>

      <Section width="wide">
        <div className="detail">
          <div className="detail__main">
            <p className="lede">{service.detail}</p>

            <h2>What the engagement includes</h2>
            <ul className="ticks ticks--lg">
              {service.deliverables.map((item) => (
                <li key={item}>
                  <Icon name="Check" size={16} />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <aside className="detail__side">
            <div className="card card--glass">
              <h2>Start the conversation</h2>
              <p className="card__note">
                Thirty minutes, no charge, and an honest answer about whether this is the right
                thing to spend money on.
              </p>
              <Button
                to={`/contact?topic=Consulting&subject=${encodeURIComponent(service.title)}`}
                variant="brand"
                className="full"
              >
                Request consulting
              </Button>
            </div>

            {siblings.length > 0 && (
              <div className="card card--glass">
                <h2>{service.group}</h2>
                <ul className="linklist">
                  {siblings.map((item) => (
                    <li key={item.slug}>
                      <Link to={`/services/${item.slug}`}>
                        {item.title}
                        <Icon name="ArrowRight" size={14} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </Section>

      <Cta
        title="Tell us what you are trying to solve"
        lede="Send the problem, the constraint and the deadline. We will tell you what it takes."
        primary={{ label: 'Request consulting', to: '/contact?topic=Consulting' }}
        secondary={{ label: 'All services', to: '/services' }}
      />
    </>
  )
}
