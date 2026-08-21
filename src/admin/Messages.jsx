import Inbox from './Inbox'

const STATUSES = ['new', 'open', 'answered', 'closed']
const KINDS = ['general', 'consulting', 'mentoring']

export default function Messages() {
  return (
    <Inbox
      endpoint="/api/admin/messages"
      statuses={STATUSES}
      kinds={KINDS}
      title="Messages"
      lede="Consulting requests, mentoring requests and general enquiries."
      emptyText="No messages match these filters."
      columns={(row) => `${row.kind}${row.subject ? ` · ${row.subject}` : ''}`}
      detail={(row) => (
        <>
          <Row label="Kind" value={row.kind} />
          <Row label="Topic" value={row.topic} />
          <Row label="Organisation" value={row.organisation} />
          <Row label="Subject" value={row.subject} />
          <Row label="Message" value={row.message} block />
        </>
      )}
    />
  )
}

function Row({ label, value, block }) {
  if (!value) return null
  return (
    <div className={block ? 'kv__block' : undefined}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
