import Section, { PageHero } from '../components/Section'
import Button from '../components/Button'
import Cta, { EdtechCta } from '../components/Cta'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'
import { useStagger } from '../lib/motion'
import { useSeo } from '../lib/seo'

/**
 * The AI-adoption page. The line it has to hold is that AI is a tool inside a
 * workflow — powerful when you can read what it produced, expensive when you
 * cannot. Everything here is written against that.
 */

const PRINCIPLES = [
  {
    id: 'own',
    icon: 'Blocks',
    title: 'You stay the engineer',
    text: 'AI drafts; you decide. If you cannot read what came back and say why it is correct, it does not ship. That is the standard we teach and the one we work to.',
  },
  {
    id: 'faster',
    icon: 'Rocket',
    title: 'Speed where it is free',
    text: 'Scaffolding, boilerplate, test data, unfamiliar syntax, first drafts of documentation — the parts that were never the point. That is where the hours come back.',
  },
  {
    id: 'careful',
    icon: 'AlertCircle',
    title: 'Care where it is not',
    text: 'Architecture, security, data handling and anything that touches money or people. We teach where the tool is confidently wrong and how to catch it.',
  },
  {
    id: 'workflow',
    icon: 'Workflow',
    title: 'A workflow, not a habit',
    text: 'Prompting is the small part. The value is in a repeatable loop — plan, generate, verify, integrate, review — that a whole team can follow.',
  },
]

const TRACKS = [
  {
    id: 'individuals',
    title: 'For individuals',
    text: 'Students and developers who want to build faster without losing the understanding that makes them employable.',
    points: [
      'AI-assisted development inside a real project',
      'Prototyping an idea into something running',
      'Debugging with AI — and knowing when it is guessing',
      'Reading, testing and owning generated code',
    ],
    cta: 'Join Vibe Coder',
  },
  {
    id: 'teams',
    title: 'For teams and organisations',
    text: 'Staff training and process automation, run against your actual work rather than a generic curriculum.',
    points: [
      'Where AI fits your existing processes',
      'Automating the repetitive work first',
      'Verification habits and an internal policy',
      'Follow-up review once it is in use',
    ],
    cta: 'Request team training',
    href: '/contact?topic=Training%20for%20a%20team',
  },
]

export default function Training() {
  const { education, settings } = useContent()
  const ref = useStagger('.feature', { y: 20, stagger: 0.08 })

  useSeo({
    title: 'AI adoption & automation training',
    description:
      'Practical AI training for students, developers and organisations in Rwanda — AI-assisted development, workflow automation and the judgement to use both well.',
    path: '/training',
  })

  return (
    <>
      <PageHero
        eyebrow="Training"
        title="Adopt AI deliberately"
        lede="AI is part of a modern workflow, and it is not a replacement for knowing what you are doing. We teach the combination: move faster on the work that was never the point, and keep judgement on your side of the keyboard."
      >
        <EdtechCta label="Start now" size="lg" variant="primary" />
        <Button to="/contact?topic=Training%20for%20a%20team" variant="ghost" size="lg">
          Train my team
        </Button>
      </PageHero>

      <Section eyebrow="How we teach it" title="Four rules that do not move" width="wide">
        <div className="features" ref={ref}>
          {PRINCIPLES.map((item) => (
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

      <Section eyebrow="Two tracks" title="Depending on who is learning" tone="panel">
        <div className="tracks">
          {TRACKS.map((track) => (
            <article className="track" key={track.id}>
              <h3>{track.title}</h3>
              <p>{track.text}</p>
              <ul className="ticks">
                {track.points.map((point) => (
                  <li key={point}>
                    <Icon name="Check" size={15} />
                    {point}
                  </li>
                ))}
              </ul>
              {track.href ? (
                <Button to={track.href} variant="ghost">
                  {track.cta}
                </Button>
              ) : (
                <EdtechCta label={track.cta} />
              )}
            </article>
          ))}
        </div>
      </Section>

      <Section
        eyebrow="On the education platform"
        title="Courses that go with this"
        lede={education.lede}
      >
        <div className="edu">
          {education.offerings
            .filter((offering) => ['vibe-coder', 'ai-automation', 'business'].includes(offering.id))
            .map((offering) => (
              <article
                className={`edu__card${offering.featured ? ' edu__card--featured' : ''}`}
                key={offering.id}
              >
                <div className="edu__head">
                  <Icon name={offering.icon} size={20} />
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

      <Cta
        title="Put AI to work on something real"
        lede="Bring a project or a process. That is the fastest way to find out what the tool is worth to you."
        primary={{ label: 'Start on the education platform', href: settings.links.edtech }}
        secondary={{ label: 'Talk about team training', to: '/contact?topic=Training%20for%20a%20team' }}
      />
    </>
  )
}
