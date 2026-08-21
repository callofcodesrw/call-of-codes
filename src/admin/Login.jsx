import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mark } from '../components/Logo'
import Icon from '../lib/icons'
import { post } from '../lib/api'

export default function Login({ onSignedIn, blocked }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [state, setState] = useState({ status: 'idle', error: null })

  async function onSubmit(event) {
    event.preventDefault()
    if (state.status === 'sending') return
    setState({ status: 'sending', error: null })

    try {
      await post('/api/admin/login', { email, password })
      // The cookie is set; let the shell re-check rather than trusting this
      // component's own idea of who is signed in.
      onSignedIn()
    } catch (error) {
      setState({ status: 'idle', error: error.message })
      setPassword('')
    }
  }

  return (
    <div className="admin admin--gate">
      <form className="gate" onSubmit={onSubmit}>
        <Mark size={44} />
        <h1>Call of Codes Admin</h1>
        <p className="gate__sub">Sign in to manage applications, messages and site content.</p>

        {blocked ? (
          <div className="gate__blocked">
            <Icon name="AlertCircle" size={18} />
            <p>{blocked}</p>
          </div>
        ) : (
          <>
            <label className="af">
              <span className="af__label">Email</span>
              <input
                className="af__input"
                type="email"
                value={email}
                autoComplete="username"
                required
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>

            <label className="af">
              <span className="af__label">Password</span>
              <input
                className="af__input"
                type="password"
                value={password}
                autoComplete="current-password"
                required
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>

            {state.error && (
              <p className="gate__error" role="alert">
                <Icon name="AlertCircle" size={16} />
                {state.error}
              </p>
            )}

            <button type="submit" className="btn btn--primary btn--md full" disabled={state.status === 'sending'}>
              <span>{state.status === 'sending' ? 'Signing in…' : 'Sign in'}</span>
              <Icon
                name={state.status === 'sending' ? 'Loader2' : 'ArrowRight'}
                size={16}
                className={state.status === 'sending' ? 'spin' : ''}
              />
            </button>
          </>
        )}

        <Link to="/" className="gate__back">
          <Icon name="ArrowLeft" size={14} />
          Back to the site
        </Link>
      </form>
    </div>
  )
}
