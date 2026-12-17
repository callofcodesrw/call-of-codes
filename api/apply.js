/**
 * POST /api/apply — internship, training and programme applications.
 *
 * The applicant gets a success response if the submission was captured by at
 * least one of storage or email, so a half-configured deployment still works.
 */

import { newId } from './_lib/store.js'
import { allow, clean, handler, isEmail, isPhone, json, rateLimit, readJson } from './_lib/http.js'
import { acknowledge, firstName, notifyTeam, record } from './_lib/submissions.js'

export default handler(async (req, res) => {
  if (!allow(req, res, ['POST'])) return
  rateLimit(req, { key: 'apply', limit: 5, windowMs: 10 * 60_000 })

  const body = await readJson(req)

  // Bots fill in every field they find, including the one nobody can see.
  if (clean(body.company, 100)) return json(res, 201, { ok: true, id: 'received' })

  const application = {
    id: newId('app'),
    kind: 'application',
    status: 'new',
    createdAt: new Date().toISOString(),
    name: clean(body.name, 120),
    email: clean(body.email, 160).toLowerCase(),
    phone: clean(body.phone, 40),
    level: clean(body.level, 80),
    institution: clean(body.institution, 160),
    program: clean(body.program, 120),
    experience: clean(body.experience, 80),
    projectStatus: clean(body.projectStatus, 80),
    motivation: clean(body.motivation, 4000),
    portfolio: clean(body.portfolio, 300),
    mode: clean(body.mode, 40),
    notes: '',
  }

  // Validated here, not only in the browser: the form is not the only thing
  // that can POST to this endpoint. Each message names the one field to fix,
  // and `field` lets the form focus it.
  const problem = validate(application)
  if (problem) return json(res, 422, { ok: false, ...problem })

  const saved = await record('applications', application)
  const stored = saved.ok

  const staff = await notifyTeam({
    subject: `New application — ${application.name} · ${application.program}`,
    intro: 'A new application came in through callofcodesrw.com.',
    fields: {
      Name: application.name,
      Email: application.email,
      Phone: application.phone,
      'Education level': application.level,
      Institution: application.institution,
      'Applying for': application.program,
      Experience: application.experience,
      'Project status': application.projectStatus,
      Mode: application.mode,
      Portfolio: application.portfolio,
      Motivation: application.motivation,
    },
    replyTo: application.email,
    adminPath: '/admin/applications',
    notSaved: saved.ok ? '' : saved.error,
  })

  await acknowledge({
    to: application.email,
    subject: 'We received your application — Call of Codes',
    text: `Hi ${firstName(application.name)},

Thank you for applying to Call of Codes. Your application for ${application.program} has reached us, and a member of the team will review it and come back to you.

While you wait: everything we run is project-based, so arrive with an idea of what you want to build. A rough one is fine — shaping it is part of the work.

Call of Codes Team
Kigali, Rwanda`,
  })

  if (!stored && !staff.sent) {
    return json(res, 503, {
      ok: false,
      error:
        'We could not record your application just now. Please message us on WhatsApp and we will take it directly.',
    })
  }

  return json(res, 201, { ok: true, id: application.id, stored, notified: staff.sent })
})

/**
 * The required set: who you are, how we reach you, where you are studying,
 * and what you are applying for. Everything else on the form is optional and
 * stays that way — it helps us place someone, it should not stop them
 * finishing the form on a phone.
 */
function validate(application) {
  if (!application.name) {
    return { error: 'Please tell us your name.', field: 'name' }
  }
  if (!isEmail(application.email)) {
    return { error: 'That email address does not look right.', field: 'email' }
  }
  if (!application.phone) {
    return { error: 'Please add a phone or WhatsApp number so we can reach you.', field: 'phone' }
  }
  if (!isPhone(application.phone)) {
    return { error: 'That phone number does not look right. Include the country code.', field: 'phone' }
  }
  if (!application.level) {
    return { error: 'Please choose your education level.', field: 'level' }
  }
  if (!application.institution) {
    return { error: 'Please tell us your school or university.', field: 'institution' }
  }
  if (!application.program) {
    return { error: 'Please choose what you are applying for.', field: 'program' }
  }
  return null
}
