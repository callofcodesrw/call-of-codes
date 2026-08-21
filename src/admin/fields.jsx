import { useId } from 'react'
import Icon from '../lib/icons'

/**
 * The CMS is built from four controls: a text input, a textarea, a list of
 * strings, and a repeater of objects. Every editable section of the site is
 * described as a small schema and rendered by these — which is why adding a
 * field to a programme is one line rather than a new form.
 */

export function Text({ label, value, onChange, placeholder, mono, type = 'text' }) {
  const id = useId()
  return (
    <label className="af" htmlFor={id}>
      <span className="af__label">{label}</span>
      <input
        id={id}
        type={type}
        className={`af__input${mono ? ' af__input--mono' : ''}`}
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

export function Area({ label, value, onChange, rows = 4, hint }) {
  const id = useId()
  return (
    <label className="af" htmlFor={id}>
      <span className="af__label">{label}</span>
      <textarea
        id={id}
        className="af__input af__input--area"
        rows={rows}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint && <span className="af__hint">{hint}</span>}
    </label>
  )
}

export function Toggle({ label, value, onChange, hint }) {
  const id = useId()
  return (
    <div className="af af--toggle">
      <label className="af__switch" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          checked={Boolean(value)}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="af__track" aria-hidden="true">
          <span className="af__thumb" />
        </span>
        <span className="af__label">{label}</span>
      </label>
      {hint && <span className="af__hint">{hint}</span>}
    </div>
  )
}

/** An editable list of plain strings — outcomes, deliverables, a stack. */
export function StringList({ label, value = [], onChange, placeholder = 'Add an item…' }) {
  const items = value || []

  const update = (index, next) => onChange(items.map((item, i) => (i === index ? next : item)))
  const remove = (index) => onChange(items.filter((_, i) => i !== index))
  const move = (index, delta) => {
    const target = index + delta
    if (target < 0 || target >= items.length) return
    const next = [...items]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  return (
    <div className="af">
      <span className="af__label">{label}</span>
      <ul className="af__list">
        {items.map((item, index) => (
          // Index is the identity here: these are plain strings and two of
          // them may legitimately be identical while being edited.
          // eslint-disable-next-line react/no-array-index-key
          <li key={index}>
            <input
              className="af__input"
              value={item}
              onChange={(event) => update(index, event.target.value)}
            />
            <div className="af__rowbtns">
              <button type="button" onClick={() => move(index, -1)} aria-label="Move up" disabled={index === 0}>
                ↑
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                aria-label="Move down"
                disabled={index === items.length - 1}
              >
                ↓
              </button>
              <button type="button" onClick={() => remove(index)} aria-label="Remove">
                <Icon name="Trash2" size={14} />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" className="af__add" onClick={() => onChange([...items, ''])}>
        <Icon name="Plus" size={14} />
        {placeholder}
      </button>
    </div>
  )
}

/**
 * A list of objects, each rendered from `schema`.
 *
 * @param {{key: string, label: string, type?: 'text'|'area'|'toggle'|'list'}[]} schema
 */
export function Repeater({ label, value = [], onChange, schema, blank, titleKey = 'title', addLabel = 'Add' }) {
  const items = value || []

  const update = (index, key, next) =>
    onChange(items.map((item, i) => (i === index ? { ...item, [key]: next } : item)))

  const remove = (index) => onChange(items.filter((_, i) => i !== index))

  const move = (index, delta) => {
    const target = index + delta
    if (target < 0 || target >= items.length) return
    const next = [...items]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  return (
    <div className="af af--repeater">
      <span className="af__label">{label}</span>

      {items.map((item, index) => (
        <details className="rep" key={item.id || item.slug || `row-${index}`}>
          <summary>
            <span className="rep__title">{item[titleKey] || item.handle || `Item ${index + 1}`}</span>
            <span className="rep__tools">
              <button type="button" onClick={(e) => { e.preventDefault(); move(index, -1) }} disabled={index === 0}>
                ↑
              </button>
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); move(index, 1) }}
                disabled={index === items.length - 1}
              >
                ↓
              </button>
              <button type="button" className="rep__del" onClick={(e) => { e.preventDefault(); remove(index) }}>
                <Icon name="Trash2" size={14} />
              </button>
            </span>
          </summary>

          <div className="rep__body">
            {schema.map((field) => {
              // `key` is passed explicitly rather than through the spread:
              // React 19 warns when it arrives that way, and a linter cannot
              // see it inside an object either.
              const shared = {
                label: field.label,
                value: item[field.key],
                onChange: (next) => update(index, field.key, next),
              }
              if (field.type === 'area') {
                return <Area key={field.key} {...shared} rows={field.rows || 3} />
              }
              if (field.type === 'toggle') return <Toggle key={field.key} {...shared} />
              if (field.type === 'list') return <StringList key={field.key} {...shared} />
              if (field.type === 'repeater') {
                return (
                  <Repeater
                    key={field.key}
                    {...shared}
                    schema={field.schema}
                    blank={field.blank}
                    titleKey={field.titleKey}
                    addLabel={field.addLabel}
                  />
                )
              }
              return <Text key={field.key} {...shared} mono={field.mono} />
            })}
          </div>
        </details>
      ))}

      <button type="button" className="af__add" onClick={() => onChange([...items, { ...blank }])}>
        <Icon name="Plus" size={14} />
        {addLabel}
      </button>
    </div>
  )
}
