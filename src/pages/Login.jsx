import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, X } from 'lucide-react'
import { recoverSystemAdmin } from '../api/backendClient.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import { getRoleRoute } from '../utils/roleRoutes.js'
import LoadingButton from '../components/LoadingButton.jsx'

const PENDING_RECOVERY_CODE_PREFIX = 'lendit.pending.recovery-code.v1:'

function getPendingRecoveryCode(username) {
  if (typeof window === 'undefined') return ''
  const key = `${PENDING_RECOVERY_CODE_PREFIX}${String(username || '').trim().toLowerCase()}`
  return window.sessionStorage.getItem(key) || ''
}

function setPendingRecoveryCode(username, recoveryCode) {
  if (typeof window === 'undefined') return
  const key = `${PENDING_RECOVERY_CODE_PREFIX}${String(username || '').trim().toLowerCase()}`
  if (!recoveryCode) {
    window.sessionStorage.removeItem(key)
    return
  }
  window.sessionStorage.setItem(key, recoveryCode)
}

export default function Login() {
  const navigate = useNavigate()
  const auth = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState({ message: '', type: 'success' })
  const [loggingIn, setLoggingIn] = useState(false)
  const [recovering, setRecovering] = useState(false)
  // simplify forgot password flow: show inline contact info instead of modal
  const [showForgot, setShowForgot] = useState(false)
  const [forgotInput, setForgotInput] = useState('')
  const [forgotStatus, setForgotStatus] = useState('')
  const showRecoveryAdminButton = username.trim().toLowerCase() === 'sysadmin' && password.trim().toLowerCase() === 'recover'

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoggingIn(true)
    try {
      const res = await auth.login(username, password)
      const account = res.admin
      const normalizedUsername = username.trim().toLowerCase()
      const pendingRecoveryCode = getPendingRecoveryCode(normalizedUsername)
      const recoveryCode = res.recoveryCode || pendingRecoveryCode

      if (res.recoveryCode) {
        setPendingRecoveryCode(normalizedUsername, res.recoveryCode)
      }

      if (res.requiresPasswordReset) {
        navigate('/profile', { state: { requirePasswordReset: true, recoveryCode } })
        return
      }

      if (pendingRecoveryCode) {
        setPendingRecoveryCode(normalizedUsername, '')
      }

      navigate(getRoleRoute(account?.roleKey))
    } catch {
      setError('Invalid username or password.')
    } finally {
      setLoggingIn(false)
    }
  }

  useEffect(() => {
    if (!toast.message) return undefined
    const t = setTimeout(() => setToast({ message: '', type: 'success' }), 3000)
    return () => clearTimeout(t)
  }, [toast.message])

  const showToast = (message, type = 'success') => setToast({ message, type })

  // Forgot Password: recovery for System Admins via backend
  const [showRecovery, setShowRecovery] = useState(false)
  const [recUsername, setRecUsername] = useState('')
  const [recCode, setRecCode] = useState('')
  const [recStatus, setRecStatus] = useState('')

  useEffect(() => {
    if (auth.loading) return
    if (!auth.user) return
    if (auth.user.requiresPasswordReset) return

    navigate(getRoleRoute(auth.roleKey), { replace: true })
  }, [auth.loading, auth.roleKey, auth.user, navigate])

  const handleRecover = async () => {
    setRecStatus('')
    setRecovering(true)
    try {
      if (!recUsername.trim()) throw new Error('Username is required')
      if (!recCode.trim()) throw new Error('Recovery code is required')
      const res = await recoverSystemAdmin({ username: recUsername.trim(), recovery_code: recCode.trim() })
      setShowRecovery(false)
      setUsername(recUsername.trim())
      setPassword(res?.temp_password || '')
      if (auth?.user && String(auth.user.username || '').toLowerCase() === recUsername.trim().toLowerCase()) {
        await auth.logout()
      }
      if (res?.recovery_code) {
        auth?.setPendingRecoveryCode?.({
          username: recUsername.trim().toLowerCase(),
          recoveryCode: res.recovery_code,
        })
      }
      if (!res?.recovery_code) {
        showToast(res?.message || 'Password recovered. Use the temporary password to sign in.')
      }
    } catch (err) {
      setRecStatus(err.message || 'Recovery failed')
    } finally {
      setRecovering(false)
    }
  }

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
              onChange={e => { const v = e.target.value; setUsername(v); setError('') }}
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
                onChange={e => { const v = e.target.value; setPassword(v); setError('') }}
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
            {showRecoveryAdminButton && (
              <button type="button" className="link-button" onClick={() => { setShowRecovery(true); setRecUsername(username); setRecCode(''); setRecStatus('') }} style={{ marginLeft: 12 }}>Recover System Admin</button>
            )}
          </div>

          <LoadingButton type="submit" className="btn btn-primary login-submit" loading={loggingIn} loadingLabel="Signing In...">
            Sign In
          </LoadingButton>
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

        {showRecovery && (
          <div className="modal-overlay">
            <div className="modal modal-small">
              <div className="modal-header">
                <div className="modal-header-left">Account Recovery</div>
                <button className="icon-btn" onClick={() => setShowRecovery(false)} aria-label="Close"><X /></button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label>Username</label>
                  <input className="form-control" value={recUsername} onChange={e => setRecUsername(e.target.value)} placeholder="Your username" />
                </div>
                <div style={{ marginBottom: 12, color: 'var(--text-gray)', fontSize: 13 }}>{recStatus}</div>
                <div className="form-group">
                  <label>Recovery code</label>
                  <input className="form-control" value={recCode} onChange={e => setRecCode(e.target.value)} placeholder="Enter recovery code" />
                </div>
                
                {recStatus && <div style={{ color: 'var(--danger)', marginTop: 8 }}>{recStatus}</div>}
              </div>
              <div className="modal-footer">
                <div />
                <div>
                  <button className="btn btn-outline" onClick={() => setShowRecovery(false)} disabled={recovering}>Cancel</button>
                  <LoadingButton className="btn btn-primary" onClick={handleRecover} loading={recovering} loadingLabel="Recovering..." disabled={recovering} style={{ marginLeft: 8 }}>
                    Recover
                  </LoadingButton>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
