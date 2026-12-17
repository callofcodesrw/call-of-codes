/**
 * What both public forms do with a validated submission: keep it, notify the
 * team, acknowledge the sender — and treat the three as independent, so a
 * missing SMTP variable never costs an applicant and an unconfigured store
 * never swallows an enquiry.
 */

import { KEYS, store } from './store.js'
import { fieldsToText, inbox, send } from './mail.js'

/**
 * Keep a submission. Returns `{ ok }`, and `{ ok: false, error }` with the
 * reason when it could not be kept, so the team email can say so.
 */
export async function record(collection, item) {
  if (!store.writable) {
    return { ok: false, error: 'storage is read-only on this deployment (no Blob store connected)' }
  }
  try {
    const kept = await store.append(KEYS[collection], item, { cap: collection === 'applications' ? 5000 : 3000 })
    if (kept) return { ok: true }
    return { ok: false, error: store.lastError || 'the storage write failed' }
  } catch (err) {
    console.error(`[${collection}] store failed:`, err?.message)
    return { ok: false, error: err?.message || String(err) }
  }
}

/**
 * Tell the team. When the submission could not be stored, `notSaved` carries
 * the reason: the subject is marked and the email says this is the only copy,
 * because the dashboard will not show it.
 */
export async function notifyTeam({ subject, intro, fields, replyTo, adminPath, notSaved = '' }) {
  const warning = notSaved
    ? `NOT SAVED TO THE DASHBOARD. This email is the only copy, so keep it.\nReason: ${notSaved}\nAn admin can run "Test storage" on the dashboard to check the store.\n\n`
    : ''
  return send({
    to: inbox(),
    subject: notSaved ? `[not saved] ${subject}` : subject,
    text: `${warning}${intro}\n\n${fieldsToText(fields)}\n\nOpen it in the dashboard: https://www.callofcodesrw.com${adminPath}`,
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
