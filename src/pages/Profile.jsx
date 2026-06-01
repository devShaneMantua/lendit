import React, { useEffect, useRef, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import Sidebar from '../components/Sidebar.jsx'
import LoadingButton from '../components/LoadingButton.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'
import { updateProfile, changeCurrentPassword } from '../api/backendClient.js'
import normalizeValidationErrors from '../utils/validation.js'

const PENDING_RECOVERY_CODE_PREFIX = 'lendit.pending.recovery-code.v1:'

function getPendingRecoveryCode(username) {
  if (typeof window === 'undefined') return ''
  const key = `${PENDING_RECOVERY_CODE_PREFIX}${String(username || '').trim().toLowerCase()}`
  return window.sessionStorage.getItem(key) || ''
}

function clearPendingRecoveryCode(username) {
  if (typeof window === 'undefined') return
  const key = `${PENDING_RECOVERY_CODE_PREFIX}${String(username || '').trim().toLowerCase()}`
  window.sessionStorage.removeItem(key)
}

export default function Profile() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [confirmSave, setConfirmSave] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    username: '',
  })
  const [user, setUser] = useState(null)
  const location = useLocation()
  const [forceResetModal, setForceResetModal] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [forceError, setForceError] = useState('')
  const [forceSaving, setForceSaving] = useState(false)
  const [postResetRecoveryCode, setPostResetRecoveryCode] = useState(location?.state?.recoveryCode || '')
  const [forceChangeComplete, setForceChangeComplete] = useState(false)
  const hasConsumedResetRouteStateRef = useRef(false)

  const auth = useAuth()
  const { user: authUser, loading: authLoading, refresh, pendingRecoveryCode: authPendingRecoveryCode } = auth

  useEffect(() => {
    if (authLoading) return
    if (!authUser) {
      setLoading(false)
      navigate('/login')
      return
    }

    setUser(authUser)
    setForm({
      username: authUser.username || '',
    })

    const recoveryCodeFromState = String(location?.state?.recoveryCode || '').trim()
    const recoveryCodeFromAuth = String(authPendingRecoveryCode?.recoveryCode || '').trim()
    const recoveryCodeFromStorage = String(getPendingRecoveryCode(authUser.username) || '').trim()
    const nextRecoveryCode = recoveryCodeFromState || recoveryCodeFromAuth || recoveryCodeFromStorage
    if (nextRecoveryCode && nextRecoveryCode !== postResetRecoveryCode) {
      setPostResetRecoveryCode(nextRecoveryCode)
    }

    if (location?.state?.requirePasswordReset && !hasConsumedResetRouteStateRef.current) {
      setForceResetModal(true)
      hasConsumedResetRouteStateRef.current = true
      navigate(location.pathname, { replace: true, state: { recoveryCode: location?.state?.recoveryCode || '' } })
    } else if (authUser?.requiresPasswordReset) {
      setForceResetModal(true)
    }
    setLoading(false)
  }, [authUser, authLoading, authPendingRecoveryCode, location.pathname, location?.state?.requirePasswordReset, location?.state?.recoveryCode, navigate, postResetRecoveryCode])

  const handleSave = async event => {
    event.preventDefault()

    setError('')
    setMessage('')
    setConfirmSave(true)
  }


  const handleConfirmSave = async () => {
    try {
      setSaving(true)
      setError('')
      setMessage('')
      const updated = await updateProfile({ username: form.username })
      setUser(updated)
      await refresh()
      setForm({
        username: updated.username || '',
      })
      setMessage('Profile updated successfully.')
      setConfirmSave(false)
    } catch (err) {
      setError(err.message || 'Unable to update profile.')
    } finally {
      setSaving(false)
    }
  }

  const handleForceChange = async () => {
    setForceError('')
    if (!newPassword.trim()) return setForceError('Password is required.')
    if (newPassword !== confirmNewPassword) return setForceError('Passwords do not match.')

    try {
      setForceSaving(true)
      await changeCurrentPassword({ new_password: newPassword, confirm_password: confirmNewPassword })
      await refresh()
      if (postResetRecoveryCode) {
        clearPendingRecoveryCode(authUser?.username)
      }
      setForceChangeComplete(true)
      setMessage('')
    } catch (err) {
      if (err?.payload) {
        const normalized = normalizeValidationErrors(err.payload)
        const fieldMessage = Object.values(normalized.fields).filter(Boolean).join(' ')
        const friendlyMessage = normalized._general && !/^field required$/i.test(normalized._general)
          ? normalized._general
          : fieldMessage || 'Please check the password requirements and try again.'
        setForceError(friendlyMessage)
      } else {
        setForceError(err.message || 'Unable to change password.')
      }
    } finally {
      setForceSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="app-layout">
        <Sidebar role="system-admin" />
        <main className="main-content"><div className="page-title">Loading profile...</div></main>
      </div>
    )
  }

  return (
    <div className="app-layout">
      <Sidebar role={user?.roleKey || 'system-admin'} />
      <main className="main-content">
        <div className="page-topbar page-topbar-stacked">
          <div>
            <h1 className="page-title">Profile</h1>
          </div>
        </div>

        <div className="profile-layout">
          <aside className="profile-card">
            <div className="profile-role">{user?.roleLabel}</div>
            <div className="profile-username">@{user?.username}</div>
          </aside>

          <form className="profile-form card-surface" onSubmit={handleSave}>
            <div className="form-group">
              <label>Username</label>
              <input className="form-control" value={form.username} onChange={event => setForm(prev => ({ ...prev, username: event.target.value }))} />
            </div>

            {message && <div className="success-message">{message}</div>}
            {error && <div className="inline-error">{error}</div>}

            <div className="form-actions-right">
              <LoadingButton className="btn btn-primary" type="submit" loading={saving} loadingLabel="Saving...">
                Save Profile
              </LoadingButton>
            </div>
          </form>
        </div>

        {confirmSave && (
          <div className="modal-overlay">
            <div className="modal modal-medium">
              <div className="modal-header">
                <div className="modal-header-left">Confirm Profile Update</div>
                  <button type="button" className="icon-btn" onClick={() => setConfirmSave(false)} disabled={saving}>×</button>
              </div>
              <div className="modal-body">
                <div className="detail-grid">
                  <div className="detail-field">
                    <label>Username</label>
                    <p>{form.username || '—'}</p>
                  </div>
                </div>

                <hr className="detail-divider" />

                <p>Are you sure you want to save these profile changes?</p>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setConfirmSave(false)} disabled={saving}>Back</button>
                <LoadingButton type="button" className="btn btn-primary" onClick={handleConfirmSave} loading={saving} loadingLabel="Updating..." disabled={saving}>
                  Confirm Update
                </LoadingButton>
              </div>
            </div>
          </div>
        )}
        {forceResetModal && (
          <div className="modal-overlay">
            <div className="modal modal-medium">
              <div className="modal-header">
                <div className="modal-header-left">{forceChangeComplete ? 'Password Changed' : 'Change Password'}</div>
              </div>
              <div className="modal-body">
                {forceChangeComplete ? (
                  <>
                    <p>Your password has been changed successfully.</p>
                    {postResetRecoveryCode ? (
                      <div className="success-message">
                        New recovery code: {postResetRecoveryCode}
                      </div>
                    ) : (
                      <div className="success-message">Password changed successfully.</div>
                    )}
                    <p>Store the recovery code securely. It will not be shown again.</p>
                  </>
                ) : (
                  <>
                    <p>You must change your temporary password before continuing.</p>
                    <div className="form-group">
                      <label>New Password</label>
                      <div className="password-field">
                        <input className="form-control" type={showNewPassword ? 'text' : 'password'} value={newPassword} onChange={e => setNewPassword(e.target.value)} />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(prev => !prev)}
                          className="password-toggle"
                          aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                        >
                          {showNewPassword ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Confirm New Password</label>
                      <div className="password-field">
                        <input className="form-control" type={showConfirmPassword ? 'text' : 'password'} value={confirmNewPassword} onChange={e => setConfirmNewPassword(e.target.value)} />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(prev => !prev)}
                          className="password-toggle"
                          aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                        >
                          {showConfirmPassword ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </div>
                    {forceError && <div className="inline-error">{forceError}</div>}
                  </>
                )}
              </div>
              <div className="modal-footer">
                {forceChangeComplete ? (
                  <LoadingButton type="button" className="btn btn-primary" onClick={() => {
                    setForceResetModal(false)
                    setForceChangeComplete(false)
                    setPostResetRecoveryCode('')
                    auth?.clearPendingRecoveryCode?.()
                  }} loading={false} loadingLabel="Closing...">
                    Continue
                  </LoadingButton>
                ) : (
                  <LoadingButton type="button" className="btn btn-primary" onClick={handleForceChange} loading={forceSaving} loadingLabel="Saving..." disabled={forceSaving}>
                    Change Password
                  </LoadingButton>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}