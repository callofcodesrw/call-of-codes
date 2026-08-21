import Section, { PageHero } from '../components/Section'
import Ecosystem from '../components/Ecosystem'
import Cta from '../components/Cta'
import Icon from '../lib/icons'
import { Mark } from '../components/Logo'
import { useContent } from '../lib/content'
import { useStagger } from '../lib/motion'
import { useSeo } from '../lib/seo'

export default function About() {
  const { about, home, settings } = useContent()
  const teamRef = useStagger('.person', { y: 22, stagger: 0.09 })
  const valuesRef = useStagger('.value', { y: 18, stagger: 0.07 })

  const team = [...about.team].sort((a, b) => (a.order ?? 99) - (b.order ?? 99))

  useSeo({
    title: 'About',
    description:
      'Call of Codes is a project-based technology training organisation and software studio in Kigali, Rwanda — and the ecosystem around it.',
    path: '/about',
  })

  return (
    <>
      <PageHero eyebrow="About" title={about.title} lede={about.lede} />

      <Section width="narrow">
        <div className="prose">
          {about.story.map((paragraph) => (
            <p key={paragraph.slice(0, 32)}>{paragraph}</p>
          ))}
        </div>
      </Section>

      <Section eyebrow="How we work" title="Four things we hold to" tone="panel" width="wide">
        <div className="values" ref={valuesRef}>
          {about.values.map((value) => (
            <article className="value" key={value.id}>
              <Mark size={26} />
              <h3>{value.title}</h3>
              <p>{value.text}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section
        id="team"
        eyebrow="Leadership"
        title="The people running it"
        lede="A small team with clear command over its own area. Handles, because that is how this community knows each other."
        width="wide"
      >
        <div className="team" ref={teamRef}>
          {team.map((person) => (
            <article className="person" key={person.id}>
              <div className="person__top">
                <Mark size={32} />
                <span className="person__handle">{person.handle}</span>
              </div>
              <h3>{person.role}</h3>
              <p className="person__focus">{person.focus}</p>
              <p>{person.text}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section eyebrow="The ecosystem" title={home.ecosystem.title} lede={home.ecosystem.lede} tone="panel">
        <Ecosystem data={home.ecosystem} />
      </Section>

      <Section eyebrow="Where to find us" title="Kigali" width="narrow">
        <dl className="facts">
          <div>
            <dt>Location</dt>
            <dd>{settings.address}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${settings.email}`}>{settings.email}</a>
            </dd>
          </div>
          <div>
            <dt>WhatsApp</dt>
            <dd>
              <a href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noopener noreferrer">
                {settings.phone}
              </a>
            </dd>
          </div>
          <div>
            <dt>Instagram</dt>
            <dd>
              <a
                href={settings.social.find((entry) => entry.id === 'instagram')?.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {settings.social.find((entry) => entry.id === 'instagram')?.handle}
                <Icon name="ArrowUpRight" size={13} />
              </a>
            </dd>
          </div>
        </dl>
      </Section>

      <Cta
        title="Work with us, or learn with us"
        lede="Both doors are open, and they lead to the same building."
        primary={{ label: 'Apply now', to: '/apply' }}
        secondary={{ label: 'Talk to us', to: '/contact' }}
      />
    </>
  )
}
