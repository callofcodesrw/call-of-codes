import { Link } from 'react-router-dom'
import Section, { PageHero } from '../components/Section'
import Button from '../components/Button'
import Cta from '../components/Cta'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'
import { useStagger } from '../lib/motion'
import { useSeo } from '../lib/seo'

export default function Services() {
  const { serviceGroups, settings } = useContent()

  useSeo({
    title: 'Services',
    description:
      'Software, web and mobile development, AI automation and training, game and VR development, IoT, embedded systems, cloud and infrastructure — built from Kigali.',
    path: '/services',
  })

  return (
    <>
      <PageHero
        eyebrow="Services"
        title="The studio side of the school"
        lede="The team that trains also ships. Grouped by what the work actually is, so you can find yours without reading thirteen cards."
      >
        <Button to="/contact?topic=Consulting" variant="primary" size="lg">
          Request a consultation
        </Button>
        <Button to="/consulting" variant="ghost" size="lg">
          Consulting
        </Button>
      </PageHero>

      <nav className="jump" aria-label="Service groups">
        {serviceGroups.map((group) => (
          <a key={group.id} href={`#${group.id}`}>
            <Icon name={group.icon} size={16} />
            {group.title}
          </a>
        ))}
      </nav>

      {serviceGroups.map((group, index) => (
        <ServiceGroup
          key={group.id}
          group={group}
          edtech={settings.links.edtech}
          tone={index % 2 === 1 ? 'panel' : undefined}
        />
      ))}

      <Cta
        title="Have something that needs building?"
        lede="Send us the problem rather than the spec. The first half of good work is deciding what to build."
        primary={{ label: 'Request consulting', to: '/contact?topic=Consulting' }}
        secondary={{ label: 'See how we work', to: '/consulting' }}
      />
    </>
  )
}

function ServiceGroup({ group, edtech, tone }) {
  const ref = useStagger('.service', { y: 20, stagger: 0.07 })

  return (
    <Section id={group.id} eyebrow={group.title} title={group.text} tone={tone} width="wide">
      <div className="services" ref={ref}>
        {group.services.map((service) => (
          <article className="service" key={service.slug}>
            <span className="service__icon">
              <Icon name={service.icon} size={20} />
            </span>
            <h3>
              <Link to={`/services/${service.slug}`}>{service.title}</Link>
            </h3>
            <p>{service.summary}</p>
            <div className="service__actions">
              <Link className="service__link" to={`/services/${service.slug}`}>
                Details
                <Icon name="ArrowRight" size={14} />
              </Link>
              {/* Where a service is also taught, the education platform is the
                  more useful destination than another sales page. */}
              {service.edtech && (
                <a className="service__link service__link--alt" href={edtech} target="_blank" rel="noopener noreferrer">
                  Learn it
                  <Icon name="ArrowUpRight" size={14} />
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </Section>
  )
}
