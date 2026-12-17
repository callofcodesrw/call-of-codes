import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../lib/icons'
import { get, post } from '../lib/api'

/**
 * Every figure on this page is counted from stored rows. When storage is not
 * configured the numbers are zero and the page says why — a dashboard that
 * invents plausible-looking numbers is worse than no dashboard.
 */
export default function Dashboard() {
  const [state, setState] = useState({ status: 'loading', data: null, error: null })

  useEffect(() => {
    get('/api/admin/stats')
      .then((data) => setState({ status: 'ready', data, error: null }))
      .catch((error) => setState({ status: 'error', data: null, error: error.message }))
  }, [])

  if (state.status === 'loading') return <Loading />
  if (state.status === 'error') return <Failed message={state.error} />

  const { applications, messages, content, storage } = state.data

  return (
    <div className="page">
      <header className="page__head">
        <h1>Dashboard</h1>
        <p>What has come in, and what the site is currently serving.</p>
      </header>

      <div className="tiles">
        <Tile
          label="Applications"
          value={applications.total}
          note={`${applications.thisWeek} in the last 7 days`}
          to="/admin/applications"
          icon="Users"
        />
        <Tile
          label="Needs review"
          value={applications.byStatus.new}
          note="Applications still marked new"
          to="/admin/applications?status=new"
          icon="AlertCircle"
          accent={applications.byStatus.new > 0}
        />
        <Tile
          label="Messages"
          value={messages.total}
          note={`${messages.thisWeek} in the last 7 days`}
          to="/admin/messages"
          icon="Inbox"
        />
        <Tile
          label="Unanswered"
          value={messages.byStatus.new}
          note="Messages nobody has picked up"
          to="/admin/messages?status=new"
          icon="MessageCircle"
          accent={messages.byStatus.new > 0}
        />
      </div>

      <div className="panels">
        <section className="panel">
          <h2>Applications by status</h2>
          <Bars data={applications.byStatus} total={applications.total} />
        </section>

        <section className="panel">
          <h2>Program interest</h2>
          {Object.keys(applications.byProgram).length ? (
            <Bars data={applications.byProgram} total={applications.total} />
          ) : (
            <p className="panel__empty">No applications yet.</p>
          )}
        </section>

        <section className="panel">
          <h2>Requests by kind</h2>
          {Object.keys(messages.byKind).length ? (
            <Bars data={messages.byKind} total={messages.total} />
          ) : (
            <p className="panel__empty">No messages yet.</p>
          )}
        </section>

        <section className="panel">
          <h2>Content</h2>
          <dl className="kv">
            <div>
              <dt>Serving</dt>
              <dd>{content.source === 'cms' ? 'Edited content from the CMS' : 'Bundled defaults'}</dd>
            </div>
            <div>
              <dt>Last edit</dt>
              <dd>{content.updatedAt ? new Date(content.updatedAt).toLocaleString() : '—'}</dd>
            </div>
            <div>
              <dt>Programs</dt>
              <dd>{content.programs}</dd>
            </div>
            <div>
              <dt>Services</dt>
              <dd>{content.services}</dd>
            </div>
            <div>
              <dt>Team members</dt>
              <dd>{content.team}</dd>
            </div>
            <div>
              <dt>Storage</dt>
              <dd>{storage.configured ? storage.driver : 'not configured'}</dd>
            </div>
          </dl>
          <StorageCheck />
          <Link className="panel__link" to="/admin/content">
            Edit content
            <Icon name="ArrowRight" size={14} />
          </Link>
        </section>
      </div>

      <div className="panels">
        <section className="panel">
          <h2>Recent applications</h2>
          <RecentList
            rows={applications.recent}
            empty="Nothing yet."
            to="/admin/applications"
            render={(row) => (
              <>
                <strong>{row.name}</strong>
                <span>{row.program}</span>
              </>
            )}
          />
        </section>

        <section className="panel">
          <h2>Recent messages</h2>
          <RecentList
            rows={messages.recent}
            empty="Nothing yet."
            to="/admin/messages"
            render={(row) => (
              <>
                <strong>{row.name}</strong>
                <span>{row.topic || row.kind}</span>
              </>
            )}
          />
        </section>
      </div>
    </div>
  )
}

function Tile({ label, value, note, to, icon, accent }) {
  return (
    <Link className={`tile${accent ? ' tile--accent' : ''}`} to={to}>
      <span className="tile__icon">
        <Icon name={icon} size={18} />
      </span>
      <span className="tile__value">{value}</span>
      <span className="tile__label">{label}</span>
      <span className="tile__note">{note}</span>
    </Link>
  )
}

function Bars({ data, total }) {
  const entries = Object.entries(data)
  const max = Math.max(1, ...entries.map(([, count]) => count))

  return (
    <ul className="bars">
      {entries.map(([key, count]) => (
        <li key={key}>
          <span className="bars__label">{key}</span>
          <span className="bars__track">
            <span className="bars__fill" style={{ width: `${(count / max) * 100}%` }} />
          </span>
          <span className="bars__count">
            {count}
            {total > 0 && <em>{Math.round((count / total) * 100)}%</em>}
          </span>
        </li>
      ))}
    </ul>
  )
}

function RecentList({ rows, empty, to, render }) {
  if (!rows.length) return <p className="panel__empty">{empty}</p>
  return (
    <>
      <ul className="recent">
        {rows.map((row) => (
          <li key={row.id}>
            <div>{render(row)}</div>
            <time dateTime={row.createdAt}>{new Date(row.createdAt).toLocaleDateString()}</time>
          </li>
        ))}
      </ul>
      <Link className="panel__link" to={to}>
        See all
        <Icon name="ArrowRight" size={14} />
      </Link>
    </>
  )
}

export function Loading() {
  return (
    <div className="page page--center">
      <Icon name="Loader2" size={24} className="spin" />
      <p>Loading…</p>
    </div>
  )
}

export function Failed({ message }) {
  return (
    <div className="page page--center">
      <Icon name="AlertCircle" size={24} />
      <p>{message}</p>
    </div>
  )
}

/**
 * Applications are emailed even when they cannot be stored, so an empty list
 * here can mean a broken store. This writes a test record and reads it back
 * on the live store, and shows the exact error when that fails.
 */
function StorageCheck() {
  const [state, setState] = useState({ status: 'idle', check: null, error: '' })
  const run = () => {
    setState({ status: 'checking', check: null, error: '' })
    post('/api/admin/storage-check', {})
      .then((data) => setState({ status: 'done', check: data.check, error: '' }))
      .catch((error) => setState({ status: 'done', check: null, error: error.message }))
  }
  const { check } = state
  return (
    <div className="storage-check" style={{ display: 'grid', gap: '0.5rem', marginTop: '1rem', justifyItems: 'start' }}>
      <button type="button" className="btn btn--ghost" onClick={run} disabled={state.status === 'checking'}>
        {state.status === 'checking' ? 'Testing storage…' : 'Test storage'}
      </button>
      {state.error && <p role="alert">Could not run the test: {state.error}</p>}
      {check?.ok && <p role="status">Storage works ({check.driver}): a test record was saved and read back.</p>}
      {check && !check.ok && (
        <p role="alert">
          Storage is not saving ({check.driver}). New applications only reach the team inbox. Error: {check.error}
        </p>
      )}
    </div>
  )
}
