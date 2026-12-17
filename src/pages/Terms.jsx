/**
 * /terms — the Call of Codes annex to the A1A Master Agreement.
 *
 * A1A's Master Agreement (aba1.art/agreements-data-terms, owned by A1A's Data
 * Protection Officer) covers every A1A service; its annex F.1 is Call of
 * Codes. This page adds what is particular to this site: applications,
 * service requests, the assistant, the data the forms collect, and the one
 * cookie the site sets.
 *
 * Every fact here is checked against the code: the form fields in api/apply.js
 * and api/contact.js, the assistant in api/chat.js (it saves nothing), the
 * `coc_admin` cookie in api/_lib/auth.js. Change the code, change this page,
 * and move TERMS_VERSION.
 */
import { Link } from 'react-router-dom'
import { PageHero } from '../components/Section'
import { useContent } from '../lib/content'
import { useSeo } from '../lib/seo'

export const TERMS_VERSION = '2026-12-17'
const MASTER = 'https://www.aba1.art/agreements-data-terms'
const PRIVACY = 'privacy@aba1.art'

const SECTIONS = [
  { id: 'applying', title: 'Applying to a program' },
  { id: 'services', title: 'Asking for a service' },
  { id: 'assistant', title: 'The assistant' },
  { id: 'site', title: 'Using this site' },
  { id: 'privacy', title: 'Your data' },
  { id: 'cookies', title: 'Cookies' },
]

function Part({ id, title, children }) {
  return (
    <section id={id} className="legal__part" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      {children}
    </section>
  )
}

export default function Terms() {
  const { settings } = useContent()
  const effective = new Date(`${TERMS_VERSION}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })

  useSeo({
    title: 'Terms, privacy and cookies',
    description:
      'The Call of Codes terms: applying to a program, asking for a service, the assistant, how we use your data, and the one cookie this site sets.',
    path: '/terms',
  })

  return (
    <>
      <PageHero
        eyebrow="Terms · Privacy · Cookies"
        title="The Call of Codes™ terms"
        lede={`Version ${TERMS_VERSION}, in effect from ${effective}. This page is the Call of Codes annex to the A1A® Master Agreement, which covers every A1A service.`}
      />

      <div className="legal">
        <nav className="legal__toc" aria-label="On this page">
          <ol>
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>{s.title}</a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="legal__text">
          <section className="legal__part" aria-label="About these terms">
            <p>
              Call of Codes™ (callofcodesrw.com) is run by A1A® (TIN 156006528) in Kigali, Rwanda. When you use this
              site, apply to a program or send us a request, you agree to the{' '}
              <a href={MASTER} target="_blank" rel="noopener noreferrer">
                A1A Master Agreement
              </a>{' '}
              and to this page. Where the two differ, the Master Agreement applies, except on how applications and
              service requests work. On those, this page applies.
            </p>
            <p>
              The education platform ({settings.links.edtech.replace('https://', '')}) and the Arena (
              {settings.links.arena.replace('https://', '')}) are Call of Codes services too. Each shows its own rules
              where they differ from this page.
            </p>
            <p>
              Data protection questions go to A1A&apos;s Data Protection Officer at{' '}
              <a href={`mailto:${PRIVACY}`}>{PRIVACY}</a>. Anything else goes to{' '}
              <a href={`mailto:${settings.email}`}>{settings.email}</a> or the <Link to="/contact">contact page</Link>.
            </p>
          </section>

          <Part id="applying" title="Applying to a program">
            <ul>
              <li>
                <strong>Applying is not admission.</strong> We read every application and reply by email. We may accept
                it, offer a different program or intake, or decline it, and we don&apos;t always give a reason.
              </li>
              <li>
                <strong>Be truthful.</strong> What you tell us about your level, studies, experience and work must be
                true and your own. We may withdraw a place given on false information.
              </li>
              <li>
                <strong>Nothing is owed when you apply.</strong> Fees, dates and what a program includes are confirmed
                to you in writing before you pay anything. Payments to A1A services go through EywanPay, A1A&apos;s
                payment service.
              </li>
              <li>
                <strong>Under 18?</strong> A parent or guardian must agree to your application and to these terms.
              </li>
              <li>
                <strong>Your work.</strong> Projects you build in a program stay yours unless a written agreement for
                that program says otherwise. Work entered in a competition on the Arena follows its rules and annex F.1
                of the Master Agreement.
              </li>
            </ul>
          </Part>

          <Part id="services" title="Asking for a service">
            <ul>
              <li>
                A request through the contact page (consulting, a build, mentoring, a partnership) is not a contract.
                Work starts only after we agree a scope and price with you in writing.
              </li>
              <li>
                Anything you share about your organisation stays confidential. We use it only to answer you and prepare
                a proposal.
              </li>
            </ul>
          </Part>

          <Part id="assistant" title="The assistant">
            <ul>
              <li>
                The chat on this site is an AI assistant. It answers from this site&apos;s own content, through
                OpenRouter and the AI model it routes to. It can be wrong: check anything important with us before you
                rely on it.
              </li>
              <li>
                What you type is sent to OpenRouter and that model to produce the answer. We don&apos;t save the
                conversation. Don&apos;t type passwords, ID numbers, health details or anything you would not want an
                AI provider to process.
              </li>
              <li>An answer from the assistant is not an offer, a quote or admission to a program.</li>
            </ul>
          </Part>

          <Part id="site" title="Using this site">
            <ul>
              <li>
                Don&apos;t try to break, overload or get around the site, its forms or its limits, and don&apos;t send
                applications or messages in someone else&apos;s name.
              </li>
              <li>
                The Call of Codes name, logo, words, images and code on this site belong to A1A. You may share links to
                it and quote it with credit.
              </li>
              <li>
                Our responsibility when something goes wrong is set out in the Master Agreement. Nothing on this page
                takes away rights you have under Rwandan law.
              </li>
            </ul>
          </Part>

          <Part id="privacy" title="Your data">
            <p>
              A1A is the controller of the personal data this site collects. We follow Law N° 058/2021 on the
              protection of personal data and privacy, and Part D of the Master Agreement, which also explains how long
              data is kept.
            </p>
            <h3>What we collect, and why</h3>
            <ul>
              <li>
                <strong>When you apply:</strong> your name, email, phone number, the program and how you want to take
                it, your level, school or company, experience, motivation, a portfolio link if you give one, and your
                project&apos;s status. We use them to review your application, contact you about it, and plan intakes.
              </li>
              <li>
                <strong>When you contact us:</strong> your name, email, phone number if you give one, your organisation,
                the topic and your message. We use them to answer you.
              </li>
              <li>
                <strong>Staff on /admin:</strong> the email they sign in with, to keep the admin area to our team.
              </li>
            </ul>
            <p>
              Both forms send a copy of what you wrote to our team inbox and a confirmation to you by email. We
              don&apos;t sell your data or use it for advertising.
            </p>
            <h3>Who processes it for us</h3>
            <ul>
              <li>Vercel: hosting, and storing applications and messages (Vercel Blob).</li>
              <li>Google: the Gmail inboxes our emails are sent from and received in, and the fonts on this site.</li>
              <li>OpenRouter and the AI model it routes to: the assistant, only for what you type into it.</li>
              <li>GitHub: our code and the site&apos;s content. Your applications and messages are not stored there.</li>
            </ul>
            <p>
              Some of these providers keep data outside Rwanda. We use them under the safeguards in Part D of the
              Master Agreement.
            </p>
            <h3>Your rights</h3>
            <p>
              You can ask to see the data we hold about you, correct it, or have it deleted. Write to{' '}
              <a href={`mailto:${PRIVACY}`}>{PRIVACY}</a>. If you are in a program, we may keep the records the law or
              the program requires, such as attendance and certificates, after you ask us to delete the rest.
            </p>
          </Part>

          <Part id="cookies" title="Cookies">
            <p>
              This site sets one cookie, and only for our staff: <code>coc_admin</code> keeps a team member signed in to
              /admin for up to 12 hours. It is needed for the admin area to work, so it doesn&apos;t ask for consent.
            </p>
            <p>
              Visitors get no cookies from us: no analytics, no advertising and no tracking pixels. Your browser does
              fetch this site&apos;s fonts from Google, which sees your IP address when it does. If we ever add
              analytics or advertising, we will ask you first, using the consent shared across A1A sites (Part E of the
              Master Agreement), and update this page.
            </p>
          </Part>
        </div>
      </div>
    </>
  )
}
