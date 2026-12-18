import { Link } from 'react-router-dom'
import Section, { PageHero } from '../components/Section'
import Button from '../components/Button'
import Cta from '../components/Cta'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'
import { useStagger } from '../lib/motion'
import { useSeo } from '../lib/seo'

export default function Programs() {
  const { programs, journey } = useContent()
  const published = programs.filter((program) => program.published)
  const ref = useStagger('.program', { y: 24, stagger: 0.08 })

  useSeo({
    title: 'Programs',
    description:
      'Project-based programs from Year 4 foundations through Year 6, university project support and the Industrial Attachment Program — on-site in Kigali and online.',
    path: '/programs',
  })

  return (
    <>
      <PageHero
        eyebrow="Programs"
        title="Structured levels. One rule: you build."
        lede="Five programs covering the whole path — a first line of code, a backend that runs, a defended final-year project, a supervised internship."
      >
        <Button to="/apply" variant="primary" size="lg">
          Apply for a program
        </Button>
        <Button to="/roadmap" variant="ghost" size="lg">
          See the roadmap
        </Button>
      </PageHero>

      <Section width="wide">
        <div className="programs" ref={ref}>
          {published.map((program) => (
            <article className="program" key={program.slug}>
              <div className="program__head">
                <span className="pill pill--mint">{program.level}</span>
                <span className="program__meta">{program.duration}</span>
              </div>

              <h2>
                <Link to={`/programs/${program.slug}`}>{program.title}</Link>
              </h2>
              <p className="program__summary">{program.summary}</p>

              <ul className="program__outcomes">
                {program.outcomes.slice(0, 3).map((outcome) => (
                  <li key={outcome}>
                    <Icon name="Check" size={15} />
                    {outcome}
                  </li>
                ))}
              </ul>

              <footer className="program__foot">
                <span className="program__mode">{program.mode}</span>
                <Link className="program__link" to={`/programs/${program.slug}`}>
                  Full outline
                  <Icon name="ArrowRight" size={15} />
                </Link>
              </footer>
            </article>
          ))}
        </div>
      </Section>

      <Section
        eyebrow="Every program ends the same way"
        title={journey.title}
        lede={journey.lede}
        tone="panel"
        width="narrow"
      >
        <ol className="steps">
          {journey.stages.map((stage, index) => (
            <li key={stage.id}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <div>
                <h3>{stage.name}</h3>
                <p>{stage.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Cta
        title="Not sure which level you belong in?"
        lede="Tell us what you have built so far — even if the answer is nothing yet. We place people by what they can do, not by their year."
        primary={{ label: 'Apply now', to: '/apply' }}
        secondary={{ label: 'Ask first', to: '/contact' }}
      />
    </>
  )
}
