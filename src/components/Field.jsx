import { useId } from 'react'

/**
 * A labelled form control.
 *
 * The label is always a real <label> tied to the control, the hint is wired
 * through aria-describedby, and an error is announced rather than only
 * coloured — the form has to work for someone filling it in on a phone with a
 * screen reader, which is a realistic description of our applicants.
 */
export default function Field({
  label,
  name,
  type = 'text',
  value,
  onChange,
  options,
  hint,
  error,
  required = false,
  rows = 5,
  placeholder,
  autoComplete,
  optionalNote = true,
}) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  const shared = {
    id,
    name,
    value,
    onChange: (event) => onChange(event.target.value),
    required,
    'aria-describedby': describedBy,
    'aria-invalid': error ? 'true' : undefined,
    className: `field__control${error ? ' field__control--error' : ''}`,
    placeholder,
    autoComplete,
  }

  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
        {required ? (
          // Marked on the control itself as well as announced: "required" in
          // the accessible name, a visible star for everyone else.
          <span className="field__required" aria-hidden="true">
            *
          </span>
        ) : (
          optionalNote && <span className="field__optional">optional</span>
        )}
      </label>

      {options ? (
        <div className="field__select">
          <select {...shared}>
            <option value="">Select…</option>
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      ) : type === 'textarea' ? (
        <textarea {...shared} rows={rows} />
      ) : (
        <input {...shared} type={type} />
      )}

      {hint && (
        <p className="field__hint" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field__error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/**
 * The honeypot. Real people never see it and never fill it in; the bots that
 * fill in every input give themselves away for free.
 */
export function Honeypot({ value, onChange }) {
  return (
    <div className="honeypot" aria-hidden="true">
      <label htmlFor="company-website">Company (leave this empty)</label>
      <input
        id="company-website"
        name="company"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
