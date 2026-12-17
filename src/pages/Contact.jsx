import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHero } from '../components/Section'
import Field, { Honeypot } from '../components/Field'
import Icon from '../lib/icons'
import { post } from '../lib/api'
import { useContent } from '../lib/content'
import { useSeo } from '../lib/seo'

/**
 * Consulting requests, mentoring requests and general messages all arrive
 * here. The topic decides the `kind` sent to the API, which is what sorts
 * them in the admin inbox — and the page arrives pre-set when the visitor came
 * from a "Request consulting" button.
 */
export default function Contact() {
  const { settings, options } = useContent()
  const [params] = useSearchParams()

  const topicParam = params.get('topic')
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    organisation: '',
    topic: options.contactTopics.includes(topicParam) ? topicParam : 'General enquiry',
    subject: params.get('subject') || '',
    message: '',
    company: '', // honeypot
  })

  const [state, setState] = useState({ status: 'idle', error: null })
  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }))

  useSeo({
    title: 'Contact',
    description:
      'Talk to Call of Codes about training, consulting, mentoring or building something. Kigali, Rwanda.',
    path: '/contact',
  })

  async function onSubmit(event) {
    event.preventDefault()
    if (state.status === 'sending') return
    setState({ status: 'sending', error: null })

    try {
      await post('/api/contact', { ...form, kind: kindFor(form.topic) })
      setState({ status: 'sent', error: null })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      setState({ status: 'idle', error: error.message })
    }
  }

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title={state.status === 'sent' ? 'Message received' : 'Tell us what you need'}
        lede={
          state.status === 'sent'
            ? `Thanks, ${form.name.split(' ')[0]}. It is with the team and a reply is coming to ${form.email}.`
            : 'Consulting, mentoring, training for a team, or a question about a program. Whichever it is, a person reads it.'
        }
      />

      <section className="section section--wide">
        <div className="contact">
          <div className="contact__form">
            {state.status === 'sent' ? (
              <div className="card card--glass">
                <h2>What happens now</h2>
                <p>
                  We reply to most messages within two working days. If it is urgent, WhatsApp is
                  faster than email and reaches the same people.
                </p>
                <div className="section__foot">
                  <a
                    className="btn btn--brand btn--md"
                    href={`https://wa.me/${settings.whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>Message us on WhatsApp</span>
                    <Icon name="ArrowUpRight" size={16} />
                  </a>
                </div>
              </div>
            ) : (
              <form className="form" onSubmit={onSubmit} noValidate>
                <div className="form__row">
                  <Field label="Your name" name="name" value={form.name} onChange={set('name')} required autoComplete="name" />
                  <Field label="Email" name="email" type="email" value={form.email} onChange={set('email')} required autoComplete="email" />
                </div>

                <div className="form__row">
                  <Field label="Phone / WhatsApp" name="phone" type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" />
                  <Field label="Organisation" name="organisation" value={form.organisation} onChange={set('organisation')} autoComplete="organization" />
                </div>

                <div className="form__row">
                  <Field label="Topic" name="topic" value={form.topic} onChange={set('topic')} options={options.contactTopics} required optionalNote={false} />
                  <Field label="Subject" name="subject" value={form.subject} onChange={set('subject')} />
                </div>

                <Field
                  label="Your message"
                  name="message"
                  type="textarea"
                  value={form.message}
                  onChange={set('message')}
                  required
                  rows={7}
                  hint="What you are trying to do, and where it is stuck. Detail helps us answer properly the first time."
                />

                <Honeypot value={form.company} onChange={set('company')} />

                {state.error && (
                  <p className="form__error" role="alert">
                    <Icon name="AlertCircle" size={16} />
                    {state.error}
                  </p>
                )}

                <div className="form__foot">
                  <button type="submit" className="btn btn--primary btn--lg" disabled={state.status === 'sending'}>
                    <span>{state.status === 'sending' ? 'Sending…' : 'Send message'}</span>
                    <Icon
                      name={state.status === 'sending' ? 'Loader2' : 'ArrowRight'}
                      size={17}
                      className={state.status === 'sending' ? 'spin' : ''}
                    />
                  </button>
                  <p className="form__fine">
                    We use your message to answer you. See <Link to="/terms#privacy">how we handle your data</Link>.
                  </p>
                </div>
              </form>
            )}
          </div>

          <aside className="contact__side">
            <div className="card card--glass">
              <h2>Direct</h2>
              <ul className="linklist linklist--icons">
                <li>
                  <a href={`mailto:${settings.email}`}>
                    <Icon name="Mail" size={16} />
                    {settings.email}
                  </a>
                </li>
                <li>
                  <a href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noopener noreferrer">
                    <Icon name="MessageCircle" size={16} />
                    {settings.phone}
                  </a>
                </li>
                {settings.social.map((entry) => (
                  <li key={entry.id}>
                    <a href={entry.url} target="_blank" rel="noopener noreferrer">
                      <Icon name={entry.id === 'instagram' ? 'Instagram' : 'ExternalLink'} size={16} />
                      {entry.handle}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card card--glass">
              <h2>Where we are</h2>
              <p>
                <Icon name="MapPin" size={16} /> {settings.address}
              </p>
              <p className="card__note">{settings.location}</p>
            </div>

            <div className="card card--glass">
              <h2>Applying to a program?</h2>
              <p className="card__note">
                The application form asks the right questions and reaches the right people faster
                than a message here.
              </p>
              <Link className="btn btn--ghost btn--md full" to="/apply">
                <span>Go to the application form</span>
                <Icon name="ArrowRight" size={16} />
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  )
}

function kindFor(topic) {
  if (topic === 'Consulting') return 'consulting'
  if (topic === 'Mentoring') return 'mentoring'
  return 'general'
}
