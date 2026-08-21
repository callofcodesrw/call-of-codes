import Section, { PageHero } from '../components/Section'
import Button from '../components/Button'
import Ecosystem from '../components/Ecosystem'
import Cta from '../components/Cta'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'
import { useStagger } from '../lib/motion'
import { useSeo } from '../lib/seo'

/**
 * The Arena page. Careful with the promises here: this is opportunity and
 * visibility, never a guarantee of a job or an income. The wording in
 * `career.promise` is deliberate and is rendered prominently rather than
 * buried in a footnote.
 */
export default function Career() {
  const { career, home, settings } = useContent()
  const ref = useStagger('.feature', { y: 20, stagger: 0.07 })

  useSeo({
    title: 'Career pipeline & opportunity',
    description:
      'The Colosseum is where finished work gets seen — hackathons, challenges, project visibility, talent discovery and routes to real opportunity.',
    path: '/career',
  })

  return (
    <>
      <PageHero eyebrow="Career pipeline" title={career.title} lede={career.lede}>
        <Button href={career.cta.href} variant="primary" size="lg">
          {career.cta.label}
        </Button>
        <Button to="/programs" variant="ghost" size="lg">
          Start with a program
        </Button>
      </PageHero>

      <Section eyebrow="What the Arena is for" title="Six things it gives you" width="wide">
        <div className="features" ref={ref}>
          {career.items.map((item) => (
            <article className="feature" key={item.id}>
              <span className="feature__icon">
                <Icon name={item.icon} size={20} />
              </span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section eyebrow="Being straight with you" title="What we do and do not promise" width="narrow" tone="panel">
        <blockquote className="quote">
          <p>{career.promise}</p>
        </blockquote>
        <p className="note">
          Anyone telling a young developer that a course guarantees a job is selling something.
          What a portfolio of finished, visible work does is put you in the room — the rest is
          yours.
        </p>
      </Section>

      <Section eyebrow="The pipeline" title="How the three platforms connect" width="wide">
        <ol className="pipeline">
          <li>
            <span>01</span>
            <h3>Learn</h3>
            <p>A program here or a course on the education platform.</p>
          </li>
          <li>
            <span>02</span>
            <h3>Build</h3>
            <p>Projects with review, from planning through deployment.</p>
          </li>
          <li>
            <span>03</span>
            <h3>Compete</h3>
            <p>Hackathons and challenges in the Arena, against a clock and other builders.</p>
          </li>
          <li>
            <span>04</span>
            <h3>Be seen</h3>
            <p>Finished work in front of people looking for people who finish.</p>
          </li>
        </ol>

        <div className="section__foot">
          <Button href={settings.links.arena} variant="brand" size="lg">
            Enter the Arena
          </Button>
        </div>
      </Section>

      <Section eyebrow="The ecosystem" title={home.ecosystem.title} lede={home.ecosystem.lede} tone="panel">
        <Ecosystem data={home.ecosystem} />
      </Section>

      <Cta
        title="Enter the Arena"
        lede="Bi-weekly hackathons, monthly finals, and briefs from organisations that need something built."
        primary={{ label: 'Enter the Arena', href: settings.links.arena }}
        secondary={{ label: 'Apply for training first', to: '/apply' }}
      />
    </>
  )
}
