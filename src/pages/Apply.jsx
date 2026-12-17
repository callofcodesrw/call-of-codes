import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHero } from '../components/Section'
import Field, { Honeypot } from '../components/Field'
import Icon from '../lib/icons'
import { post } from '../lib/api'
import { useContent } from '../lib/content'
import { useSeo } from '../lib/seo'

/**
 * One application form serving internships, training and every programme.
 *
 * Required: name, email, phone, education level, school, programme and why.
 * A number and a level are what turn a submission into someone we can
 * actually place and contact — an application missing them costs more time
 * than it saves. Everything below "Your work" stays optional so it never
 * stops a seventeen-year-old on a phone from finishing.
 *
 * The same rules run on the server (api/apply.js), which is the one that
 * counts; these run first so the answer is instant and points at the field.
 */
const REQUIRED = {
  name: 'Please tell us your name.',
  email: 'Please add your email address.',
  phone: 'Please add a phone or WhatsApp number so we can reach you.',
  level: 'Please choose your education level.',
  institution: 'Please tell us your school or university.',
  program: 'Please choose what you are applying for.',
  motivation: 'Please tell us what you want to build.',
}

/** Permissive on shape, strict on substance — see isPhone in api/_lib/http.js. */
function phoneLooksRight(value) {
  if (!/^[+()\-.\s\d]+$/.test(value)) return false
  const digits = value.replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15
}

function validate(form) {
  const errors = {}
  for (const [field, message] of Object.entries(REQUIRED)) {
    if (!form[field]?.trim()) errors[field] = message
  }
  if (!errors.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) {
    errors.email = 'That email address does not look right.'
  }
  if (!errors.phone && !phoneLooksRight(form.phone)) {
    errors.phone = 'That number does not look right. Include the country code.'
  }
  return errors
}

export default function Apply() {
  const { programs, options, settings } = useContent()
  const [params] = useSearchParams()

  const programNames = programs.filter((program) => program.published).map((program) => program.title)
  const preselected = params.get('program')

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    level: '',
    institution: '',
    program: programNames.includes(preselected) ? preselected : '',
    experience: '',
    projectStatus: '',
    mode: '',
    portfolio: '',
    motivation: '',
    company: '', // honeypot
  })

  const [state, setState] = useState({ status: 'idle', error: null })
  const [errors, setErrors] = useState({})
  const formRef = useRef(null)

  // Editing a field clears its error, so the form stops nagging the moment
  // it is fixed rather than only on the next submit.
  const set = (key) => (value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev))
  }

  /** Move the cursor to the first field that needs attention. */
  function focusField(field) {
    const control = formRef.current?.querySelector(`[name="${field}"]`)
    if (!control) return
    control.focus()
    control.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  useSeo({
    title: 'Apply',
    description:
      'Apply for a Call of Codes program, internship or training place in Kigali. Reviewed by a person, not a filter.',
    path: '/apply',
  })

  async function onSubmit(event) {
    event.preventDefault()
    if (state.status === 'sending') return

    const found = validate(form)
    if (Object.keys(found).length) {
      setErrors(found)
      setState({ status: 'idle', error: 'Please check the highlighted fields.' })
      focusField(Object.keys(found)[0])
      return
    }

    setErrors({})
    setState({ status: 'sending', error: null })

    try {
      await post('/api/apply', form)
      setState({ status: 'sent', error: null })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      // The server names the field it rejected; show it there, not just at
      // the bottom of the form.
      const field = error.payload?.field
      if (field) {
        setErrors({ [field]: error.message })
        focusField(field)
      }
      setState({ status: 'idle', error: error.message })
    }
  }

  if (state.status === 'sent') {
    return (
      <>
        <PageHero eyebrow="Application received" title="That is with us" lede={`Thanks, ${form.name.split(' ')[0]}. We have your application for ${form.program} and a confirmation is on its way to ${form.email}.`} />
        <section className="section section--narrow">
          <div className="card card--glass">
            <h2>What happens next</h2>
            <ol className="steps steps--compact">
              <li>
                <span>01</span>
                <div>
                  <h3>A person reads it</h3>
                  <p>Usually within a few days. If your level is unclear from the form, we ask.</p>
                </div>
              </li>
              <li>
                <span>02</span>
                <div>
                  <h3>A short conversation</h3>
                  <p>On WhatsApp or in person, about what you want to build.</p>
                </div>
              </li>
              <li>
                <span>03</span>
                <div>
                  <h3>Placement and a start date</h3>
                  <p>Matched to the level you are actually at, not the one on paper.</p>
                </div>
              </li>
            </ol>
            <p className="card__note">
              Nothing yet after a week? Message us on{' '}
              <a href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>{' '}
              — it is the fastest way to reach us.
            </p>
            <div className="section__foot">
              <Link className="btn btn--ghost btn--md" to="/programs">
                <span>Read about the programs</span>
                <Icon name="ArrowRight" size={16} />
              </Link>
            </div>
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <PageHero
        eyebrow="Apply"
        title="Start your journey"
        lede="One form for internships, training and every program. The starred fields are the ones we need to reach you and place you — the rest just helps."
      />

      <section className="section section--narrow">
        {!settings.applicationsOpen && (
          <div className="banner banner--warn">
            <Icon name="AlertCircle" size={18} />
            <p>
              The current cohort is full. You can still apply — we will hold your application for
              the next intake and contact you when dates are set.
            </p>
          </div>
        )}

        <form className="form" onSubmit={onSubmit} ref={formRef} noValidate>
          <fieldset>
            <legend>About you</legend>
            <div className="form__row">
              <Field label="Full name" name="name" value={form.name} onChange={set('name')} required error={errors.name} autoComplete="name" />
              <Field label="Email" name="email" type="email" value={form.email} onChange={set('email')} required error={errors.email} autoComplete="email" />
            </div>
            <div className="form__row">
              <Field label="Phone / WhatsApp" name="phone" type="tel" value={form.phone} onChange={set('phone')} required error={errors.phone} autoComplete="tel" hint="The fastest way for us to reach you. Include the country code, e.g. +250 78…" />
              <Field label="Education level" name="level" value={form.level} onChange={set('level')} options={options.educationLevels} required error={errors.level} />
            </div>
            <Field label="School or university" name="institution" value={form.institution} onChange={set('institution')} required error={errors.institution} autoComplete="organization" hint="Your most recent one if you have finished studying." />
          </fieldset>

          <fieldset>
            <legend>What you are applying for</legend>
            <Field label="Program" name="program" value={form.program} onChange={set('program')} options={programNames} required error={errors.program} />
            <div className="form__row">
              <Field label="Technical experience" name="experience" value={form.experience} onChange={set('experience')} options={options.experience} />
              <Field label="Current project status" name="projectStatus" value={form.projectStatus} onChange={set('projectStatus')} options={options.projectStatus} />
            </div>
            <Field label="Preferred mode" name="mode" value={form.mode} onChange={set('mode')} options={['On-site in Kigali', 'Online', 'Either']} />
          </fieldset>

          <fieldset>
            <legend>Your work</legend>
            <Field
              label="Portfolio, GitHub or LinkedIn"
              name="portfolio"
              type="url"
              value={form.portfolio}
              onChange={set('portfolio')}
              placeholder="https://github.com/…"
              hint="Any link at all, even an unfinished project. It helps more than a paragraph."
            />
            <Field
              label="What do you want to build, and why here?"
              name="motivation"
              type="textarea"
              value={form.motivation}
              onChange={set('motivation')}
              required
              error={errors.motivation}
              rows={6}
              hint="A few honest sentences. This is the part we actually read first."
            />
          </fieldset>

          <Honeypot value={form.company} onChange={set('company')} />

          {state.error && (
            <p className="form__error" role="alert">
              <Icon name="AlertCircle" size={16} />
              {state.error}
            </p>
          )}

          <div className="form__foot">
            <button type="submit" className="btn btn--primary btn--lg" disabled={state.status === 'sending'}>
              <span>{state.status === 'sending' ? 'Sending…' : 'Submit application'}</span>
              <Icon name={state.status === 'sending' ? 'Loader2' : 'ArrowRight'} size={17} className={state.status === 'sending' ? 'spin' : ''} />
            </button>
            <p className="form__fine">
              We use what you send here to review your application and contact you about it.
              Nothing more. By applying you agree to our <Link to="/terms">terms</Link>, and to how
              we use your data in <Link to="/terms#privacy">Your data</Link>.
            </p>
          </div>
        </form>
      </section>
    </>
  )
}
