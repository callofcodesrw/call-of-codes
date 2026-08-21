import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import Button from '../components/Button'
import Terminal from '../components/Terminal'
import Marquee from '../components/Marquee'
import Section from '../components/Section'
import Journey from '../components/Journey'
import Ecosystem from '../components/Ecosystem'
import Faq from '../components/Faq'
import Cta from '../components/Cta'
import Icon from '../lib/icons'
import { useContent } from '../lib/content'
import { useCountUp, useReveal, useStagger } from '../lib/motion'
import { faqJsonLd, organisationJsonLd, useSeo } from '../lib/seo'

export default function Home() {
  const { home, journey, programs, settings, faqs, education } = useContent()

  // Both records travel together in one script tag; memoised so the head is
  // written once rather than on every render.
  const jsonLd = useMemo(
    () => [organisationJsonLd(settings), faqJsonLd(faqs)],
    [settings, faqs],
  )

  useSeo({
    title: 'Project-based technology training in Rwanda',
    description: settings.blurb,
    path: '/',
    jsonLd,
  })

  return (
    <>
      <Hero hero={home.hero} stats={home.stats} />

      <Marquee items={home.marquee} />

      <Section
        id="what"
        eyebrow="What we do"
        title="Four things, and they hold together"
        lede="Training that produces working projects, AI taught as a tool rather than a trick, mentoring for the part where people get stuck, and a studio that ships real software."
      >
        <Pillars items={home.pillars} />
      </Section>

      <Section
        eyebrow="Who it is for"
        title={home.audience.title}
        lede="From a first line of code in Year 4 to an organisation deciding what to build next."
        tone="panel"
      >
        <Audience items={home.audience.items} />
      </Section>

      <Section
        id="journey"
        eyebrow="Project completion support"
        title={journey.title}
        lede={journey.lede}
      >
        <Journey stages={journey.stages} />
        <div className="section__foot">
          <Button to="/mentoring" variant="brand">
            Get mentored through it
          </Button>
        </div>
      </Section>

      <Section
        id="programs"
        eyebrow="The roadmap"
        title="Programs by level"
        lede="Each level builds on the one before it, and each one ends in something you can show."
        actions={
          <Button to="/roadmap" variant="ghost" size="sm">
            See the full roadmap
          </Button>
        }
        tone="panel"
      >
        <ProgramStrip programs={programs.filter((program) => program.published)} />
      </Section>

      <Section
        id="education"
        eyebrow="Education platform"
        title={education.title}
        lede={education.lede}
      >
        <EducationTeaser education={education} edtech={settings.links.edtech} />
      </Section>

      <Section
        id="ecosystem"
        eyebrow="The ecosystem"
        title={home.ecosystem.title}
        lede={home.ecosystem.lede}
        tone="panel"
      >
        <Ecosystem data={home.ecosystem} />
      </Section>

      <Section
        id="faq"
        eyebrow="Questions"
        title="The things people ask first"
        width="narrow"
      >
        <Faq items={faqs} />
      </Section>

      <Cta
        title="Start where you are"
        lede="Beginner, stuck mid-project, or an organisation with something to build — the first conversation is the same."
        primary={{ label: 'Apply now', to: '/apply' }}
        secondary={{ label: 'Talk to us', to: '/contact' }}
      />
    </>
  )
}

function Hero({ hero, stats }) {
  const ref = useReveal({ y: 26, start: 'top 100%' })

  return (
    <header className="hero">
      <div className="hero__inner" ref={ref}>
        <p className="hero__eyebrow">
          <span className="dot" />
          {hero.eyebrow}
        </p>

        <h1 className="hero__title">{hero.title}</h1>

        <p className="hero__lede">{hero.lede}</p>

        <div className="hero__actions">
          <Button to={hero.primary.href} variant="primary" size="lg">
            {hero.primary.label}
          </Button>
          <Button to={hero.secondary.href} variant="ghost" size="lg">
            {hero.secondary.label}
          </Button>
          <Button href={hero.tertiary.href} variant="link" size="lg">
            {hero.tertiary.label}
          </Button>
        </div>

        <Terminal phrases={hero.ticker} />

        <dl className="hero__stats">
          {stats.map((stat) => (
            <Stat key={stat.id} value={stat.value} label={stat.label} />
          ))}
        </dl>
      </div>
    </header>
  )
}

function Stat({ value, label }) {
  const ref = useCountUp(value)
  return (
    <div className="stat">
      <dt className="stat__value" ref={ref}>
        {value}
      </dt>
      <dd className="stat__label">{label}</dd>
    </div>
  )
}

function Pillars({ items }) {
  const ref = useStagger('.pillar', { y: 24, stagger: 0.09 })

  return (
    <div className="pillars" ref={ref}>
      {items.map((pillar) => (
        <Link className="pillar" to={pillar.href} key={pillar.id}>
          <span className="pillar__icon">
            <Icon name={pillar.icon} size={22} />
          </span>
          <h3>{pillar.title}</h3>
          <p>{pillar.text}</p>
          <span className="pillar__cta">
            {pillar.cta}
            <Icon name="ArrowRight" size={15} />
          </span>
        </Link>
      ))}
    </div>
  )
}

function Audience({ items }) {
  const ref = useStagger('.audience__item', { y: 18, stagger: 0.07 })

  return (
    <div className="audience" ref={ref}>
      {items.map((item) => (
        <article className="audience__item" key={item.id}>
          <h3>{item.title}</h3>
          <p>{item.text}</p>
        </article>
      ))}
    </div>
  )
}

function ProgramStrip({ programs }) {
  const ref = useStagger('.progcard', { y: 22, stagger: 0.08 })

  return (
    <div className="progstrip" ref={ref}>
      {programs.map((program) => (
        <Link className="progcard" to={`/programs/${program.slug}`} key={program.slug}>
          <span className="progcard__level">{program.level}</span>
          <h3>{program.title}</h3>
          <p>{program.summary}</p>
          <span className="progcard__meta">
            {program.duration} · {program.mode}
          </span>
        </Link>
      ))}
    </div>
  )
}

function EducationTeaser({ education, edtech }) {
  const ref = useStagger('.edu__card', { y: 20, stagger: 0.08 })

  return (
    <>
      <div className="edu" ref={ref}>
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
            <a className="edu__cta" href={edtech} target="_blank" rel="noopener noreferrer">
              {offering.cta}
              <Icon name="ArrowUpRight" size={15} />
            </a>
          </article>
        ))}
      </div>

      <div className="section__foot">
        <Button to="/education" variant="ghost">
          How the education platform works
        </Button>
      </div>
    </>
  )
}

