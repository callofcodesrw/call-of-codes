import Section, { PageHero } from '../components/Section'
import Button from '../components/Button'
import Cta, { EdtechCta } from '../components/Cta'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'
import { useStagger } from '../lib/motion'
import { useSeo } from '../lib/seo'

/**
 * The education platform explained on the main site, with every action
 * pointing at edtech.callofcodesrw.com. The CTA wording changes with the
 * offering — "Start free" and "Apply for course" are different promises and
 * should not share a label.
 */
export default function Education() {
  const { education, settings } = useContent()
  const ref = useStagger('.edu__card', { y: 20, stagger: 0.07 })

  useSeo({
    title: 'Education platform',
    description:
      'Freemium and premium courses, the Vibe Coder package, AI automation and sponsored business technology programs — on the Call of Codes education platform.',
    path: '/education',
  })

  return (
    <>
      <PageHero eyebrow="Education platform" title={education.title} lede={education.lede}>
        <EdtechCta label="Go to the platform" size="lg" variant="primary" />
        <Button to="/programs" variant="ghost" size="lg">
          On-site programs
        </Button>
      </PageHero>

      <div className="banner">
        <Icon name="AlertCircle" size={18} />
        <p>{education.note}</p>
      </div>

      <Section eyebrow="What it opens with" title="Five ways in" width="wide">
        <div className="edu edu--full" ref={ref}>
          {education.offerings.map((offering) => (
            <article
              className={`edu__card${offering.featured ? ' edu__card--featured' : ''}`}
              key={offering.id}
            >
              <div className="edu__head">
                <Icon name={offering.icon} size={20} />
                {offering.badge && <span className="pill pill--mint">{offering.badge}</span>}
                {offering.sponsorable && <span className="pill pill--indigo">Sponsorship available</span>}
              </div>
              <h3>{offering.title}</h3>
              <p>{offering.text}</p>
              <a className="edu__cta" href={settings.links.edtech} target="_blank" rel="noopener noreferrer">
                {offering.cta}
                <Icon name="ArrowUpRight" size={15} />
              </a>
            </article>
          ))}
        </div>
      </Section>

      <Section
        eyebrow="Certificates"
        title={education.certificates.title}
        lede={education.certificates.text}
        tone="panel"
        width="narrow"
      >
        <div className="certs">
          {education.certificates.points.map((point) => (
            <article className="cert" key={point.id}>
              <span className="cert__icon">
                <Icon name={point.icon} size={19} />
              </span>
              <h3>{point.title}</h3>
              <p>{point.text}</p>
            </article>
          ))}
        </div>

        <div className="card card--glass cert__detail">
          <h3>
            <Icon name="ShieldCheck" size={17} />
            Verifying a certificate
          </h3>
          <p>{education.certificates.verification}</p>
          <p>{education.certificates.signing}</p>
          <h3>
            <Icon name="Coins" size={17} />
            What it costs
          </h3>
          <p>{education.certificates.fees}</p>
          <ul className="ticks">
            <li>
              <Icon name="Check" size={15} />
              Criteria are published on each programme before you enrol
            </li>
            <li>
              <Icon name="Check" size={15} />
              Not every programme carries a certificate, and we say which do
            </li>
          </ul>
        </div>
      </Section>

      <Section eyebrow="Sponsorship" title="Business packages can be sponsored" width="narrow">
        <p className="lede">
          Organisations, partners and programme sponsors can fund places for a cohort or a team.
          Where a package is sponsored, it is marked as sponsored on the platform and the
          conditions are stated with it — no hidden cost appearing at the end.
        </p>
        <div className="section__foot">
          <Button to="/contact?topic=Partnership" variant="brand">
            Talk about sponsoring a cohort
          </Button>
        </div>
      </Section>

      <Cta
        title="Start learning"
        lede="Free courses to find your footing, structured tracks when you want to go further."
        primary={{ label: 'Open the education platform', href: settings.links.edtech }}
        secondary={{ label: 'Apply for on-site training', to: '/apply' }}
      />
    </>
  )
}
