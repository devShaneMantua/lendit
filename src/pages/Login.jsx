import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, X } from 'lucide-react'
import { login, sendOtp, recoverAdminPassword, listAdmins } from '../../fake-backend/api.js'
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
      // If the system generated a recovery code (first login for system-admin), show it to the user
      if (account?.recoveryCode) {
        showToast(`Recovery code: ${account.recoveryCode}`)
      }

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
  const [showRecovery, setShowRecovery] = useState(false)
  const [recUsername, setRecUsername] = useState('')
  const [recCode, setRecCode] = useState('')
  const [recNewPassword, setRecNewPassword] = useState('')
  const [recConfirmPassword, setRecConfirmPassword] = useState('')
  const [recStatus, setRecStatus] = useState('')

  const sendRecoveryCode = async () => {
    setRecStatus('')
    try {
      if (!recUsername.trim()) throw new Error('Enter your username first')
      const admins = await listAdmins()
      const target = (admins || []).find(a => String(a.username || '').toLowerCase() === String(recUsername || '').toLowerCase())
      if (!target) throw new Error('Admin not found')
      if (target.roleKey !== 'system-admin') throw new Error('Recovery is allowed only for System Admin accounts')
      const res = await sendOtp(target.email)
      // fake backend returns code — show to user in this environment
      setRecStatus(`Recovery code sent to ${target.email}${res?.code ? ` (code: ${res.code})` : ''}`)
    } catch (err) {
      setRecStatus(err.message || 'Unable to send recovery code')
    }
  }

  const [showRecoveryButton, setShowRecoveryButton] = useState(false)

  // check whether entered username corresponds to a system-admin
  // and whether the password equals the unlock keyword 'recover'
  const checkSystemAdmin = async (name, pass) => {
    try {
      if (!name || !name.trim()) { setShowRecoveryButton(false); return }
      if (!pass || String(pass).trim().toLowerCase() !== 'recover') { setShowRecoveryButton(false); return }
      const admins = await listAdmins()
      const target = (admins || []).find(a => String(a.username || '').toLowerCase() === String(name || '').toLowerCase())
      setShowRecoveryButton(Boolean(target && target.roleKey === 'system-admin'))
    } catch (e) {
      setShowRecoveryButton(false)
    }
  }

  const handleRecover = async () => {
    setRecStatus('')
    try {
      if (!recUsername.trim()) throw new Error('Username is required')
      if (!recCode.trim()) throw new Error('Recovery code is required')
      if (!recNewPassword) throw new Error('New password is required')
      if (recNewPassword !== recConfirmPassword) throw new Error('Passwords do not match')
      const res = await recoverAdminPassword({ username: recUsername.trim(), code: recCode.trim(), newPassword: recNewPassword })
      setShowRecovery(false)
      setUsername(recUsername.trim())
      setPassword('')
      // show returned new recovery code if provided
      if (res && res.newRecoveryCode) {
        showToast(`Password recovered. New recovery code: ${res.newRecoveryCode}`)
      } else {
        showToast('Password recovered. Please sign in with your new password.')
      }
    } catch (err) {
      setRecStatus(err.message || 'Recovery failed')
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
              onChange={e => { const v = e.target.value; setUsername(v); setError(''); checkSystemAdmin(v, password) }}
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
                onChange={e => { const v = e.target.value; setPassword(v); setError(''); checkSystemAdmin(username, v) }}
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
            {showRecoveryButton && (
              <button type="button" className="link-button" onClick={() => { setShowRecovery(true); setRecUsername(username); setRecCode(''); setRecNewPassword(''); setRecConfirmPassword(''); setRecStatus('') }} style={{ marginLeft: 12 }}>Recover System Admin</button>
            )}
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
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  <button className="btn btn-outline" onClick={sendRecoveryCode}>Send recovery code</button>
                  <div style={{ color: 'var(--text-gray)', fontSize: 13, alignSelf: 'center' }}>{recStatus}</div>
                </div>
                <div className="form-group">
                  <label>Recovery code</label>
                  <input className="form-control" value={recCode} onChange={e => setRecCode(e.target.value)} placeholder="Enter recovery code" />
                </div>
                <div className="form-group">
                  <label>New password</label>
                  <input className="form-control" type="password" value={recNewPassword} onChange={e => setRecNewPassword(e.target.value)} placeholder="New password" />
                </div>
                <div className="form-group">
                  <label>Confirm password</label>
                  <input className="form-control" type="password" value={recConfirmPassword} onChange={e => setRecConfirmPassword(e.target.value)} placeholder="Confirm password" />
                </div>
                {recStatus && <div style={{ color: 'var(--danger)', marginTop: 8 }}>{recStatus}</div>}
              </div>
              <div className="modal-footer">
                <div />
                <div>
                  <button className="btn btn-outline" onClick={() => setShowRecovery(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleRecover} style={{ marginLeft: 8 }}>Recover</button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
