import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { Mark } from '../components/Logo'
import Icon from '../lib/icons'
import { get, post } from '../lib/api'
import Login from './Login'
import Dashboard from './Dashboard'
import Applications from './Applications'
import Messages from './Messages'
import Cms from './Cms'

import '../styles/admin.css'

const NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
  { to: '/admin/applications', label: 'Applications', icon: 'Users' },
  { to: '/admin/messages', label: 'Messages', icon: 'Inbox' },
  { to: '/admin/content', label: 'Content', icon: 'FileText' },
]

/**
 * The admin shell.
 *
 * Authentication is a server-side session cookie: this component asks the API
 * who it is talking to, and every admin endpoint verifies the cookie again on
 * its own. Hiding the navigation would not protect anything, and does not
 * protect anything here.
 */
export default function Admin() {
  const [session, setSession] = useState({ status: 'checking', email: null, storage: null })

  const check = useCallback(async () => {
    try {
      const payload = await get('/api/admin/session')
      setSession({ status: 'in', email: payload.email, storage: payload.storage })
    } catch (error) {
      setSession({
        status: 'out',
        email: null,
        storage: null,
        // A 503 means the deployment has no SESSION_SECRET — worth saying
        // plainly rather than showing a login that cannot succeed.
        blocked: error.status === 503 ? error.message : null,
      })
    }
  }, [])

  useEffect(() => {
    check()
  }, [check])

  if (session.status === 'checking') {
    return (
      <div className="booting">
        <Icon name="Loader2" size={26} className="spin" />
        <span>Checking your session…</span>
      </div>
    )
  }

  if (session.status === 'out') {
    return <Login onSignedIn={check} blocked={session.blocked} />
  }

  return <Shell session={session} onSignedOut={check} />
}

function Shell({ session, onSignedOut }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  async function signOut() {
    await post('/api/admin/logout', {}).catch(() => {})
    onSignedOut()
    navigate('/admin')
  }

  return (
    <div className="admin">
      <header className="admin__top">
        <div className="admin__brand">
          <Mark size={30} />
          <span>Call of Codes</span>
          <em>Admin</em>
        </div>

        <button
          type="button"
          className="admin__burger"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="admin-nav"
        >
          <Icon name={open ? 'X' : 'Menu'} size={20} />
        </button>

        <div className="admin__who">
          <span>{session.email}</span>
          <Link to="/" className="admin__site">
            View site
            <Icon name="ArrowUpRight" size={14} />
          </Link>
          <button type="button" onClick={signOut} className="admin__signout">
            <Icon name="LogOut" size={15} />
            Sign out
          </button>
        </div>
      </header>

      {session.storage && !session.storage.writable && (
        <div className="admin__alert">
          <Icon name="AlertCircle" size={18} />
          <div>
            <strong>This deployment is read-only.</strong>
            <p>
              Everything below is live and accurate, but nothing can be saved from here:
              a Vercel deployment&rsquo;s filesystem cannot be written to, so{' '}
              <code>data/data.json</code> is publish-only. Edit content locally with{' '}
              <code>npm run dev</code> and commit it, or set <code>KV_REST_API_URL</code> and{' '}
              <code>KV_REST_API_TOKEN</code> to make production writable. Applications and messages
              are emailed to the team either way, so nothing is lost.
            </p>
          </div>
        </div>
      )}

      <nav className={`admin__nav${open ? ' is-open' : ''}`} id="admin-nav" aria-label="Admin">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setOpen(false)}
            className={({ isActive }) => `admin__navlink${isActive ? ' is-active' : ''}`}
          >
            <Icon name={item.icon} size={17} />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="admin__body">
        <Routes>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="login" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="applications" element={<Applications />} />
          <Route path="messages" element={<Messages />} />
          <Route path="content" element={<Cms />} />
          {/* The brief lists these as separate routes; they are tabs of the
              same editor, so send them there rather than 404. */}
          <Route path="programs" element={<Navigate to="/admin/content?tab=programs" replace />} />
          <Route path="services" element={<Navigate to="/admin/content?tab=services" replace />} />
          <Route path="team" element={<Navigate to="/admin/content?tab=team" replace />} />
          <Route path="settings" element={<Navigate to="/admin/content?tab=settings" replace />} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Routes>
      </div>
    </div>
  )
}
