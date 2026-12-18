import Section, { PageHero } from '../components/Section'
import Button from '../components/Button'
import Journey from '../components/Journey'
import Cta from '../components/Cta'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'
import { useStagger } from '../lib/motion'
import { useSeo } from '../lib/seo'

const WHAT_YOU_GET = [
  {
    id: 'real-work',
    icon: 'Code2',
    title: 'Real briefs, not filing',
    text: 'You are placed on live work at your level and reviewed weekly by someone senior. If you can only do part of it, you are given that part and taught the rest.',
  },
  {
    id: 'paperwork',
    icon: 'FileText',
    title: 'The paperwork your school needs',
    text: 'Official internship signing and stamping, logbooks, reports and supervision visits — handled properly, because a placement that is not recognised is not a placement.',
  },
  {
    id: 'mentor',
    icon: 'Users',
    title: 'A named mentor',
    text: 'One person who knows what you are working on, what you are stuck on, and what you should learn next.',
  },
  {
    id: 'portfolio',
    icon: 'FolderGit2',
    title: 'Something to show afterwards',
    text: 'You leave with a repository, a deployed project and a reference — the three things a first employer actually asks for.',
  },
]

const STEPS = [
  { id: 'apply', title: 'Apply', text: 'A short form: who you are, where you study and what you have built.' },
  { id: 'review', title: 'Review', text: 'We read it. If your level is unclear, we ask — nobody is filtered out by a dropdown.' },
  { id: 'placement', title: 'Placement', text: 'You are matched to a program or a live project and given a start date.' },
  { id: 'build', title: 'Build', text: 'Weeks of supervised work with review, feedback and the documentation running alongside.' },
  { id: 'close', title: 'Close out', text: 'Report, demo, signed and stamped paperwork, and a conversation about what comes next.' },
]

export default function Internship() {
  const { settings, programs } = useContent()
  const ref = useStagger('.feature', { y: 20, stagger: 0.08 })
  const internship = programs.find((program) => program.slug === 'internship-program')

  useSeo({
    title: 'Internship & Training',
    description:
      'Supervised, project-based internships and training in Kigali — real briefs, weekly code review, and the official signing, stamping and supervision your institution requires.',
    path: '/internship',
  })

  return (
    <>
      <PageHero
        eyebrow="Internship & Training"
        title="A placement where you actually build something"
        lede="Call of Codes runs project-based training and supervised technology placements. You work on real briefs, you are reviewed by working engineers, and you leave with the paperwork and the portfolio."
      >
        <Button to="/apply?program=Industrial%20Attachment%20Program" variant="primary" size="lg">
          Start your journey
        </Button>
        <Button to="/programs" variant="ghost" size="lg">
          See the programs
        </Button>
      </PageHero>

      <Section width="wide">
        <div className="features" ref={ref}>
          {WHAT_YOU_GET.map((item) => (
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

      <Section
        eyebrow="How it runs"
        title="From application to signed-off placement"
        lede="Five steps, and a person at every one of them."
        tone="panel"
        width="narrow"
      >
        <ol className="steps">
          {STEPS.map((step, index) => (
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

      {internship && (
        <Section eyebrow="Inside the placement" title="What the weeks look like" width="wide">
          <Journey
            stages={internship.modules.map((module, index) => ({
              id: `m${index}`,
              name: module.title,
              text: module.text,
            }))}
          />
        </Section>
      )}

      <Section
        eyebrow="Practical"
        title="Where and when"
        tone="panel"
        width="narrow"
      >
        <dl className="facts">
          <div>
            <dt>Location</dt>
            <dd>{settings.address}</dd>
          </div>
          <div>
            <dt>Mode</dt>
            <dd>On-site in Kigali, hybrid available</dd>
          </div>
          <div>
            <dt>Length</dt>
            <dd>4–12 weeks, matched to your institution&rsquo;s requirement</dd>
          </div>
          <div>
            <dt>Applications</dt>
            <dd>{settings.applicationsOpen ? 'Open for the next intake' : 'Currently closed — join the waiting list'}</dd>
          </div>
        </dl>
      </Section>

      <Cta
        title="Join the next program"
        lede="Places are limited by how many people we can supervise properly, so applications close when the cohort is full."
        primary={{ label: 'Apply now', to: '/apply?program=Industrial%20Attachment%20Program' }}
        secondary={{ label: 'Ask a question', to: '/contact' }}
      />
    </>
  )
}
