import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Icon from '../lib/icons'
import { del, get, patch } from '../lib/api'
import { Failed, Loading } from './Dashboard'

/**
 * Applications and messages are the same screen with different columns: a
 * filterable list on the left, the selected record on the right, and status
 * plus notes editable in place. Written once and configured twice rather than
 * copied — they will keep changing together.
 */
export default function Inbox({ endpoint, statuses, kinds, title, lede, columns, detail, emptyText }) {
  const [params, setParams] = useSearchParams()
  const [state, setState] = useState({ status: 'loading', rows: [], error: null, storage: null })
  const [selectedId, setSelectedId] = useState(null)
  const [saving, setSaving] = useState(false)

  const filters = {
    status: params.get('status') || '',
    kind: params.get('kind') || '',
    q: params.get('q') || '',
  }

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, status: prev.rows.length ? 'ready' : 'loading' }))
    try {
      const payload = await get(endpoint, filters)
      setState({ status: 'ready', rows: payload.rows, error: null, storage: payload.storage })
    } catch (error) {
      setState({ status: 'error', rows: [], error: error.message, storage: null })
    }
    // `filters` is derived from the URL, so the URL is the dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint, params])

  useEffect(() => {
    load()
  }, [load])

  const selected = state.rows.find((row) => row.id === selectedId) || null

  function setFilter(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  async function update(id, changes) {
    setSaving(true)
    try {
      const payload = await patch(endpoint, { id, ...changes })
      setState((prev) => ({
        ...prev,
        rows: prev.rows.map((row) => (row.id === id ? payload.row : row)),
      }))
    } catch (error) {
      window.alert(error.message)
    } finally {
      setSaving(false)
    }
  }

  async function remove(id) {
    if (!window.confirm('Delete this record permanently?')) return
    try {
      await del(endpoint, { id })
      setState((prev) => ({ ...prev, rows: prev.rows.filter((row) => row.id !== id) }))
      setSelectedId(null)
    } catch (error) {
      window.alert(error.message)
    }
  }

  if (state.status === 'loading') return <Loading />
  if (state.status === 'error') return <Failed message={state.error} />

  return (
    <div className="page">
      <header className="page__head">
        <h1>{title}</h1>
        <p>{lede}</p>
      </header>

      <div className="filters">
        <label className="filters__search">
          <Icon name="Search" size={16} />
          <input
            type="search"
            placeholder="Search name, email, text…"
            value={filters.q}
            onChange={(event) => setFilter('q', event.target.value)}
          />
        </label>

        <select value={filters.status} onChange={(event) => setFilter('status', event.target.value)}>
          <option value="">All statuses</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        {kinds && (
          <select value={filters.kind} onChange={(event) => setFilter('kind', event.target.value)}>
            <option value="">All kinds</option>
            {kinds.map((kind) => (
              <option key={kind} value={kind}>
                {kind}
              </option>
            ))}
          </select>
        )}

        <button type="button" className="filters__refresh" onClick={load}>
          <Icon name="RotateCcw" size={15} />
          Refresh
        </button>

        <span className="filters__count">
          {state.rows.length} shown
        </span>
      </div>

      {state.storage && !state.storage.writable && (
        <p className="page__note">
          Read-only deployment: statuses and notes cannot be saved from here, and new submissions
          are delivered by email rather than listed. Run the admin locally to manage records.
        </p>
      )}

      <div className="inbox">
        <ul className="inbox__list">
          {state.rows.length === 0 && <li className="inbox__empty">{emptyText}</li>}
          {state.rows.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                className={`inbox__row${row.id === selectedId ? ' is-selected' : ''}`}
                onClick={() => setSelectedId(row.id)}
              >
                <span className={`dot dot--${row.status}`} aria-hidden="true" />
                <span className="inbox__main">
                  <strong>{row.name}</strong>
                  <span>{columns(row)}</span>
                </span>
                <time dateTime={row.createdAt}>{new Date(row.createdAt).toLocaleDateString()}</time>
              </button>
            </li>
          ))}
        </ul>

        <div className="inbox__detail">
          {selected ? (
            <article>
              <header className="inbox__detailhead">
                <div>
                  <h2>{selected.name}</h2>
                  <p>
                    <a href={`mailto:${selected.email}`}>{selected.email}</a>
                    {selected.phone && (
                      <>
                        {' · '}
                        <a href={`https://wa.me/${selected.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">
                          {selected.phone}
                        </a>
                      </>
                    )}
                  </p>
                  <time dateTime={selected.createdAt}>
                    {new Date(selected.createdAt).toLocaleString()}
                  </time>
                </div>
                <button type="button" className="inbox__del" onClick={() => remove(selected.id)}>
                  <Icon name="Trash2" size={15} />
                  Delete
                </button>
              </header>

              <div className="statusbar">
                {statuses.map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`statusbar__btn${selected.status === status ? ' is-on' : ''}`}
                    disabled={saving}
                    onClick={() => update(selected.id, { status })}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <dl className="kv kv--wide">{detail(selected)}</dl>

              <Notes
                key={selected.id}
                value={selected.notes || ''}
                saving={saving}
                onSave={(notes) => update(selected.id, { notes })}
              />
            </article>
          ) : (
            <p className="inbox__placeholder">Select a record to read it.</p>
          )}
        </div>
      </div>
    </div>
  )
}

function Notes({ value, onSave, saving }) {
  const [draft, setDraft] = useState(value)
  const dirty = draft !== value

  return (
    <div className="notes">
      <label htmlFor="notes">Internal notes</label>
      <textarea
        id="notes"
        rows={4}
        value={draft}
        placeholder="Who spoke to them, what was agreed, what happens next…"
        onChange={(event) => setDraft(event.target.value)}
      />
      <button type="button" className="btn btn--brand btn--sm" disabled={!dirty || saving} onClick={() => onSave(draft)}>
        <span>{saving ? 'Saving…' : 'Save notes'}</span>
        <Icon name="Save" size={15} />
      </button>
    </div>
  )
}
