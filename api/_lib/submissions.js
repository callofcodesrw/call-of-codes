/**
 * What both public forms do with a validated submission: keep it, notify the
 * team, acknowledge the sender — and treat the three as independent, so a
 * missing SMTP variable never costs an applicant and an unconfigured store
 * never swallows an enquiry.
 */

import { KEYS, store } from './store.js'
import { fieldsToText, inbox, send } from './mail.js'

export async function record(collection, item) {
  if (!store.writable) return false
  try {
    await store.append(KEYS[collection], item, { cap: collection === 'applications' ? 5000 : 3000 })
    return true
  } catch (err) {
    console.error(`[${collection}] store failed:`, err?.message)
    return false
  }
}

export async function notifyTeam({ subject, intro, fields, replyTo, adminPath }) {
  return send({
    to: inbox(),
    subject,
    text: `${intro}\n\n${fieldsToText(fields)}\n\nOpen it in the dashboard: https://www.callofcodesrw.com${adminPath}`,
    replyTo,
  })
}

export async function acknowledge({ to, subject, text }) {
  return send({ to, subject, text })
}

/** First name, for an acknowledgement that does not read like a mail merge. */
export function firstName(fullName) {
  return String(fullName || '').trim().split(/\s+/)[0] || 'there'
}
