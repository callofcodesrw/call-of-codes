import Section, { PageHero } from '../components/Section'
import Button from '../components/Button'
import Cta from '../components/Cta'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'
import { useStagger } from '../lib/motion'
import { useSeo } from '../lib/seo'

export default function Consulting() {
  const { consulting } = useContent()
  const ref = useStagger('.area', { y: 18, stagger: 0.06 })

  useSeo({
    title: 'Consulting',
    description:
      'Technology consulting from Kigali: digital transformation, AI adoption, automation, software architecture, product strategy and infrastructure.',
    path: '/consulting',
  })

  return (
    <>
      <PageHero eyebrow="Consulting" title={consulting.title} lede={consulting.lede}>
        <Button to="/contact?topic=Consulting" variant="primary" size="lg">
          Request consulting
        </Button>
        <Button to="/services" variant="ghost" size="lg">
          See our services
        </Button>
      </PageHero>

      <Section eyebrow="Where we are useful" title="Eight questions we get asked" width="wide">
        <div className="areas" ref={ref}>
          {consulting.areas.map((area) => (
            <article className="area" key={area.id}>
              <h3>{area.title}</h3>
              <p>{area.text}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section
        eyebrow="How it works"
        title="Four steps, and you can stop after any of them"
        lede="We would rather tell you not to build something than sell you the build."
        tone="panel"
        width="narrow"
      >
        <ol className="steps">
          {consulting.process.map((step, index) => (
            <li key={step.id}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section eyebrow="Straight answers" title="What you should expect from us" width="narrow">
        <ul className="ticks ticks--lg">
          <li>
            <Icon name="Check" size={16} />A written recommendation you can act on without us
          </li>
          <li>
            <Icon name="Check" size={16} />
            Cost and effort stated in ranges, with what moves them
          </li>
          <li>
            <Icon name="Check" size={16} />
            An opinion about what not to do, which is usually the valuable half
          </li>
          <li>
            <Icon name="Check" size={16} />
            A young, technical team that works in the open — you will see the progress, not a reveal
          </li>
        </ul>
      </Section>

      <Cta
        title="Request consulting"
        lede="Thirty minutes on what you are trying to do, at no charge. If we are not the right people, we will say so."
        primary={{ label: 'Request consulting', to: '/contact?topic=Consulting' }}
        secondary={{ label: 'See our services', to: '/services' }}
      />
    </>
  )
}
