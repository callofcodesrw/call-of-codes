import { Link } from 'react-router-dom'
import Section, { PageHero } from '../components/Section'
import Button from '../components/Button'
import Cta from '../components/Cta'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'
import { useStagger } from '../lib/motion'
import { useSeo } from '../lib/seo'

/**
 * The Roadmap — the whole schedule on one page, level by level.
 *
 * The old site aimed almost everything at Year 6 exam candidates. This one
 * starts at Year 4 and carries through university, which is where the
 * organisation's focus actually is now.
 */
export default function Roadmap() {
  const { programs, journey } = useContent()
  const published = programs.filter((program) => program.published)
  const ref = useStagger('.level', { y: 26, stagger: 0.08 })

  useSeo({
    title: 'The Roadmap',
    description:
      'The full Call of Codes roadmap: Year 4 frontend foundations, Year 5 backend stack, Year 6 projects and exams, university project support and the Industrial Attachment Program.',
    path: '/roadmap',
  })

  return (
    <>
      <PageHero
        eyebrow="The Roadmap"
        title="Programs & schedule"
        lede="Where each level starts, what it covers and what you leave with. Read down the page and you have the whole path — Year 4 to a working professional project."
      >
        <Button to="/apply" variant="primary" size="lg">
          Apply for a level
        </Button>
        <Button to="/programs" variant="ghost" size="lg">
          Program index
        </Button>
      </PageHero>

      <Section width="wide">
        <div className="levels" ref={ref}>
          {published.map((program, index) => (
            <article className="level" key={program.slug}>
              <div className="level__rail">
                <span className="level__dot" />
                <span className="level__n">{String(index + 1).padStart(2, '0')}</span>
              </div>

              <div className="level__body">
                <div className="level__head">
                  <span className="pill pill--mint">{program.level}</span>
                  <span className="level__meta">
                    {program.duration} · {program.mode}
                  </span>
                </div>

                <h2>
                  <Link to={`/programs/${program.slug}`}>{program.title}</Link>
                </h2>
                <p className="level__summary">{program.summary}</p>
                <p className="level__audience">
                  <Icon name="Users" size={15} />
                  {program.audience}
                </p>

                <div className="level__grid">
                  <div>
                    <h3>Covered</h3>
                    <ul className="level__modules">
                      {program.modules.map((module) => (
                        <li key={module.title}>
                          <strong>{module.title}</strong>
                          <span>{module.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3>You leave with</h3>
                    <ul className="ticks">
                      {program.outcomes.map((outcome) => (
                        <li key={outcome}>
                          <Icon name="Check" size={15} />
                          {outcome}
                        </li>
                      ))}
                    </ul>

                    {program.stack?.length > 0 && (
                      <>
                        <h3 className="mt">Stack this cohort</h3>
                        <ul className="tags">
                          {program.stack.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </>
                    )}

                    <Button
                      to={`/apply?program=${encodeURIComponent(program.title)}`}
                      variant="ghost"
                      size="sm"
                      className="mt"
                    >
                      Apply for {program.level}
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </Section>

      <Section
        eyebrow="Across every level"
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
        title="Find your level"
        lede="If you are between two of them, apply for the lower one and say so — we move people up in the first week when it is obvious."
        primary={{ label: 'Apply now', to: '/apply' }}
        secondary={{ label: 'Ask us first', to: '/contact' }}
      />
    </>
  )
}
