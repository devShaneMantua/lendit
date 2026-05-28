import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, X } from 'lucide-react'
import { login } from '../../fake-backend/api.js'
import { roleRoutes } from '../../fake-backend/mockData.js'

export default function Login() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState({ message: '', type: 'success' })
  // simplify forgot password flow: show inline contact info instead of modal
  const [showForgot, setShowForgot] = useState(false)
  const [forgotInput, setForgotInput] = useState('')
  const [forgotStatus, setForgotStatus] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    try {
      const account = await login(username, password)
      if (account.requiresPasswordReset) {
        navigate('/profile', { state: { requirePasswordReset: true } })
        return
      }

      navigate(roleRoutes[account.roleKey] || '/profile')
    } catch {
      setError('Invalid username or password.')
    }
  }

  useEffect(() => {
    if (!toast.message) return undefined
    const t = setTimeout(() => setToast({ message: '', type: 'success' }), 3000)
    return () => clearTimeout(t)
  }, [toast.message])

  const showToast = (message, type = 'success') => setToast({ message, type })

  // Forgot Password: users must contact their System Administrator to reset

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="login-logo">
            <img src="/images/lendit_logo.png" alt="LendIT" />
          </div>
        </div>

        <form onSubmit={handleLogin} className="login-form">
          <div className="form-group">
            <label>Username</label>
            <input
              className="form-control"
              type="text"
              placeholder="Enter username"
              value={username}
              onChange={e => { setUsername(e.target.value); setError('') }}
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="password-field">
              <input
                className="form-control"
                type={showPw ? 'text' : 'password'}
                placeholder="Enter password"
                value={password}
                onChange={e => { setPassword(e.target.value); setError('') }}
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="password-toggle"
                aria-label={showPw ? 'Hide password' : 'Show password'}
              >
                {showPw ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </div>

          {error && (
            <div className="login-error">{error}</div>
          )}

          <div className="forgot-link">
            <button type="button" className="link-button" onClick={() => { setShowForgot(prev => !prev); setForgotStatus(''); setForgotInput('') }}>Forgot Password?</button>
          </div>

          <button type="submit" className="btn btn-primary login-submit">
            Sign In
          </button>
        </form>

        {toast.message && (
          <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`} role={toast.type === 'error' ? 'alert' : 'status'} aria-live={toast.type === 'error' ? 'assertive' : 'polite'}>
            <span className="toast-dot" />
            <span>{toast.message}</span>
          </div>
        )}

        {showForgot && (
          <div className="modal-overlay">
            <div className="modal modal-small">
              <div className="modal-header">
                <div className="modal-header-left">Forgot Password</div>
                <button className="icon-btn" onClick={() => setShowForgot(false)} aria-label="Close"><X /></button>
              </div>
              <div className="modal-body">
                <p style={{ margin: 0, color: 'var(--text-gray)' }}>If you forgot your password, contact your System Administrator to request a reset. They will provide a temporary password which must be changed on first login.</p>
              </div>
              <div className="modal-footer">
                <div />
                <button className="btn btn-primary" onClick={() => setShowForgot(false)}>Close</button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
