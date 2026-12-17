/**
 * POST /api/contact — general enquiries, consulting requests and mentoring
 * requests. One endpoint, one inbox in /admin, distinguished by `topic`.
 */

import { newId } from './_lib/store.js'
import { allow, clean, handler, isEmail, json, rateLimit, readJson } from './_lib/http.js'
import { acknowledge, firstName, notifyTeam, record } from './_lib/submissions.js'

const TOPIC_LABELS = {
  consulting: 'Consulting request',
  mentoring: 'Mentoring request',
  general: 'Message',
}

export default handler(async (req, res) => {
  if (!allow(req, res, ['POST'])) return
  rateLimit(req, { key: 'contact', limit: 6, windowMs: 10 * 60_000 })

  const body = await readJson(req)
  if (clean(body.company, 100)) return json(res, 201, { ok: true, id: 'received' })

  const kind = ['consulting', 'mentoring'].includes(body.kind) ? body.kind : 'general'

  const message = {
    id: newId('msg'),
    kind,
    status: 'new',
    createdAt: new Date().toISOString(),
    name: clean(body.name, 120),
    email: clean(body.email, 160).toLowerCase(),
    phone: clean(body.phone, 40),
    organisation: clean(body.organisation, 160),
    topic: clean(body.topic, 120),
    subject: clean(body.subject, 200),
    message: clean(body.message, 6000),
    notes: '',
  }

  if (!message.name) return json(res, 422, { ok: false, error: 'Please tell us your name.' })
  if (!isEmail(message.email)) {
    return json(res, 422, { ok: false, error: 'That email address does not look right.' })
  }
  if (message.message.length < 10) {
    return json(res, 422, { ok: false, error: 'Please add a little more detail so we can help.' })
  }

  const label = TOPIC_LABELS[kind]
  const saved = await record('messages', message)
  const stored = saved.ok

  const staff = await notifyTeam({
    subject: `${label} — ${message.name}${message.organisation ? ` · ${message.organisation}` : ''}`,
    intro: `A ${label.toLowerCase()} came in through callofcodesrw.com.`,
    fields: {
      Name: message.name,
      Email: message.email,
      Phone: message.phone,
      Organisation: message.organisation,
      Topic: message.topic,
      Subject: message.subject,
      Message: message.message,
    },
    replyTo: message.email,
    adminPath: '/admin/messages',
    notSaved: saved.ok ? '' : saved.error,
  })

  await acknowledge({
    to: message.email,
    subject: 'We got your message — Call of Codes',
    text: `Hi ${firstName(message.name)},

Thanks for getting in touch with Call of Codes. Your ${label.toLowerCase()} has reached the team and someone will reply to this address.

If it is urgent, WhatsApp is the fastest route: +250 793 754 490.

Call of Codes Team
Kigali, Rwanda`,
  })

  if (!stored && !staff.sent) {
    return json(res, 503, {
      ok: false,
      error: 'We could not deliver that just now. Please try WhatsApp and we will pick it up directly.',
    })
  }

  return json(res, 201, { ok: true, id: message.id, stored, notified: staff.sent })
})
