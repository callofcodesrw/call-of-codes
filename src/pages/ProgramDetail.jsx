import { Link, Navigate, useParams } from 'react-router-dom'
import Section, { PageHero } from '../components/Section'
import Button from '../components/Button'
import Cta from '../components/Cta'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'
import { useStagger } from '../lib/motion'
import { courseJsonLd, useSeo } from '../lib/seo'

export default function ProgramDetail() {
  const { slug } = useParams()
  const { programs } = useContent()
  const program = programs.find((item) => item.slug === slug)

  // An unpublished or renamed programme should not be a dead end — the index
  // lists what exists right now.
  if (!program) return <Navigate to="/programs" replace />

  return <ProgramBody program={program} programs={programs} />
}

function ProgramBody({ program, programs }) {
  const ref = useStagger('.module', { y: 18, stagger: 0.06 })

  useSeo({
    title: `${program.title} · ${program.level}`,
    description: program.summary,
    path: `/programs/${program.slug}`,
    jsonLd: courseJsonLd(program),
  })

  const others = programs.filter((item) => item.published && item.slug !== program.slug).slice(0, 3)

  return (
    <>
      <PageHero eyebrow={`Programs · ${program.level}`} title={program.title} lede={program.summary}>
        <Button to={`/apply?program=${encodeURIComponent(program.title)}`} variant="primary" size="lg">
          Apply for this program
        </Button>
        <Button to="/contact" variant="ghost" size="lg">
          Ask a question
        </Button>
      </PageHero>

      <Section width="wide">
        <dl className="facts">
          <div>
            <dt>Level</dt>
            <dd>{program.level}</dd>
          </div>
          <div>
            <dt>Duration</dt>
            <dd>{program.duration}</dd>
          </div>
          <div>
            <dt>Mode</dt>
            <dd>{program.mode}</dd>
          </div>
          <div>
            <dt>Who it is for</dt>
            <dd>{program.audience}</dd>
          </div>
        </dl>

        <div className="detail">
          <div className="detail__main">
            <h2>What you cover</h2>
            <div className="modules" ref={ref}>
              {program.modules.map((module, index) => (
                <article className="module" key={module.title}>
                  <span className="module__n">{String(index + 1).padStart(2, '0')}</span>
                  <div>
                    <h3>{module.title}</h3>
                    <p>{module.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <aside className="detail__side">
            <div className="card card--glass">
              <h2>What you leave with</h2>
              <ul className="ticks">
                {program.outcomes.map((outcome) => (
                  <li key={outcome}>
                    <Icon name="Check" size={15} />
                    {outcome}
                  </li>
                ))}
              </ul>
            </div>

            {program.stack?.length > 0 && (
              <div className="card card--glass">
                <h2>Current stack</h2>
                <p className="card__note">
                  Kept in the CMS and reviewed each cohort — the technologies follow the market,
                  the fundamentals do not move.
                </p>
                <ul className="tags">
                  {program.stack.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </Section>

      {others.length > 0 && (
        <Section eyebrow="Other levels" title="Where this sits" tone="panel">
          <div className="progstrip">
            {others.map((item) => (
              <Link className="progcard" to={`/programs/${item.slug}`} key={item.slug}>
                <span className="progcard__level">{item.level}</span>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
                <span className="progcard__meta">
                  {item.duration} · {item.mode}
                </span>
              </Link>
            ))}
          </div>
        </Section>
      )}

      <Cta
        title={`Ready for ${program.title}?`}
        lede="Applications are reviewed by a person, not a form filter. Tell us what you want to build."
        primary={{ label: 'Apply now', to: `/apply?program=${encodeURIComponent(program.title)}` }}
        secondary={{ label: 'All programs', to: '/programs' }}
      />
    </>
  )
}
