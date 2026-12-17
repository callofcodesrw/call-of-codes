/**
 * Outbound email.
 *
 * Everything leaves as "Call of Codes Team". The mailbox behind SMTP_USER is
 * an implementation detail of the deployment: it is never rendered on the
 * site, never returned by the API, and never used as the visible From name.
 *
 * If SMTP is not configured, `send` resolves with `{ sent: false }` instead of
 * throwing — a submission is still stored and still shown in /admin, so a
 * missing environment variable loses an email, never an applicant.
 */

import { escapeHtml } from './http.js'

const FROM_NAME = process.env.MAIL_FROM_NAME || 'Call of Codes'

function config() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null
  const port = Number(SMTP_PORT || 587)
  return {
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  }
}

/**
 * Who gets a copy of every email: MAIL_CC (comma-separated), by default
 * callofcodesrw@gmail.com. Never the message's own recipient twice.
 */
export function copies(to) {
  const already = String(to || '').toLowerCase().split(',').map((a) => a.trim())
  return (process.env.MAIL_CC ?? 'callofcodesrw@gmail.com')
    .split(',')
    .map((a) => a.trim())
    .filter((a) => a && !already.includes(a.toLowerCase()))
}

/** Where staff notifications land. Falls back to the sending account. */
export function inbox() {
  return process.env.MAIL_TO || process.env.SMTP_USER || null
}

let transportPromise = null

async function transport() {
  const settings = config()
  if (!settings) return null
  if (!transportPromise) {
    transportPromise = import('nodemailer')
      .then((mod) => (mod.default || mod).createTransport(settings))
      .catch((err) => {
        console.error('[mail] transport unavailable:', err?.message)
        return null
      })
  }
  return transportPromise
}

/**
 * @param {{to: string, subject: string, text: string, html?: string, replyTo?: string}} message
 */
export async function send(message) {
  const mailer = await transport()
  if (!mailer || !message.to) return { sent: false, reason: 'smtp-not-configured' }

  try {
    await mailer.sendMail({
      from: { name: FROM_NAME, address: process.env.SMTP_USER },
      to: message.to,
      ...(copies(message.to).length ? { cc: copies(message.to) } : {}),
      subject: message.subject,
      text: message.text,
      html: message.html || wrap(message.subject, message.text),
      replyTo: message.replyTo || undefined,
    })
    return { sent: true }
  } catch (err) {
    // Never let a mail failure fail the request the visitor is waiting on.
    console.error('[mail] send failed:', err?.message)
    return { sent: false, reason: 'send-failed' }
  }
}

/** Minimal branded HTML shell — inline styles only, as email demands. */
export function wrap(title, body) {
  const paragraphs = String(body)
    .split(/\n{2,}/)
    .map((block) => `<p style="margin:0 0 14px;line-height:1.6">${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
    .join('')

  return `<!doctype html><html><body style="margin:0;background:#f4f6f8;padding:24px;font-family:-apple-system,'Segoe UI',Roboto,sans-serif;color:#0d0f14">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 10px 30px -14px rgba(20,24,40,.28)">
      <tr><td style="height:5px;background:linear-gradient(135deg,#2be7a3 0%,#2e9f95 50%,#51208d 100%)"></td></tr>
      <tr><td style="padding:26px 28px">
        <div style="font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#6b7280;font-weight:700">Call of Codes</div>
        <h1 style="margin:8px 0 18px;font-size:20px;line-height:1.3">${escapeHtml(title)}</h1>
        ${paragraphs}
      </td></tr>
      <tr><td style="padding:16px 28px 26px;border-top:1px solid rgba(13,15,20,.08);font-size:12px;color:#6b7280">
        Call of Codes · Kigali, Rwanda · <a href="https://www.callofcodesrw.com" style="color:#51208d">callofcodesrw.com</a>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`
}

/** A readable "field: value" block for staff notification emails. */
export function fieldsToText(fields) {
  return Object.entries(fields)
    .filter(([, value]) => value !== '' && value !== undefined && value !== null)
    .map(([label, value]) => `${label}: ${value}`)
    .join('\n')
}
