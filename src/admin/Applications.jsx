import Inbox from './Inbox'

const STATUSES = ['new', 'reviewing', 'shortlisted', 'accepted', 'waitlisted', 'declined']

export default function Applications() {
  return (
    <Inbox
      endpoint="/api/admin/applications"
      statuses={STATUSES}
      title="Applications"
      lede="Everyone who has applied for a program, an internship or training."
      emptyText="No applications match these filters."
      columns={(row) => `${row.program}${row.level ? ` · ${row.level}` : ''}`}
      detail={(row) => (
        <>
          <Row label="Applying for" value={row.program} />
          <Row label="Education level" value={row.level} />
          <Row label="Institution" value={row.institution} />
          <Row label="Experience" value={row.experience} />
          <Row label="Project status" value={row.projectStatus} />
          <Row label="Preferred mode" value={row.mode} />
          <Row label="Portfolio" value={row.portfolio} link />
          <Row label="Motivation" value={row.motivation} block />
        </>
      )}
    />
  )
}

function Row({ label, value, link, block }) {
  if (!value) return null
  return (
    <div className={block ? 'kv__block' : undefined}>
      <dt>{label}</dt>
      <dd>
        {link ? (
          <a href={value} target="_blank" rel="noopener noreferrer">
            {value}
          </a>
        ) : (
          value
        )}
      </dd>
    </div>
  )
}
