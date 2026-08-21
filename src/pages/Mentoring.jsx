import Section, { PageHero } from '../components/Section'
import Button from '../components/Button'
import Journey from '../components/Journey'
import Cta from '../components/Cta'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'
import { useStagger } from '../lib/motion'
import { useSeo } from '../lib/seo'

export default function Mentoring() {
  const { mentoring, journey } = useContent()
  const whoRef = useStagger('.area', { y: 18, stagger: 0.06 })
  const supportRef = useStagger('.chip', { y: 12, stagger: 0.04 })

  useSeo({
    title: 'Mentoring',
    description:
      'One-to-one and small-group mentoring for secondary students, university students and junior developers — project planning, debugging, architecture and getting a project finished.',
    path: '/mentoring',
  })

  return (
    <>
      <PageHero eyebrow="Mentoring" title={mentoring.title} lede={mentoring.lede}>
        <Button to="/contact?topic=Mentoring" variant="primary" size="lg">
          Get mentored
        </Button>
        <Button to="/programs/university-project-lab" variant="ghost" size="lg">
          University Project Lab
        </Button>
      </PageHero>

      <Section eyebrow="Who we mentor" title="Five kinds of stuck" width="wide">
        <div className="areas" ref={whoRef}>
          {mentoring.who.map((item) => (
            <article className="area" key={item.id}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section
        eyebrow="What we help with"
        title="Whatever is actually blocking you"
        tone="panel"
        width="narrow"
      >
        <div className="chips" ref={supportRef}>
          {mentoring.support.map((item) => (
            <span className="chip" key={item.id}>
              <Icon name={item.icon} size={16} />
              {item.title}
            </span>
          ))}
        </div>
      </Section>

      <Section
        eyebrow="The route"
        title={journey.title}
        lede="Mentoring follows the same path as everything else here. Most people join it somewhere in the middle."
        width="wide"
      >
        <Journey stages={journey.stages} />
      </Section>

      <Section eyebrow="Formats" title="Three ways to do it" tone="panel">
        <div className="tracks">
          {mentoring.formats.map((format) => (
            <article className="track" key={format.id}>
              <h3>{format.title}</h3>
              <p>{format.text}</p>
              <Button to={`/contact?topic=Mentoring&subject=${encodeURIComponent(format.title)}`} variant="ghost">
                Ask about this
              </Button>
            </article>
          ))}
        </div>
      </Section>

      <Cta
        title="Get mentored"
        lede="Tell us what you are building and where it stopped. Include a link to the repository if there is one."
        primary={{ label: 'Get mentored', to: '/contact?topic=Mentoring' }}
        secondary={{ label: 'See the programs', to: '/programs' }}
      />
    </>
  )
}
