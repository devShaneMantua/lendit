import React, { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'
import { getCurrentUser, updateProfile } from '../../fake-backend/api.js'
import { roleRoutes } from '../../fake-backend/mockData.js'

export default function Profile() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [confirmSave, setConfirmSave] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    username: '',
    fullName: '',
    email: '',
    password: '',
  })
  const [user, setUser] = useState(null)
  const location = useLocation()
  const [forceResetModal, setForceResetModal] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [forceError, setForceError] = useState('')
  const [forceSaving, setForceSaving] = useState(false)

  useEffect(() => {
    let mounted = true
    getCurrentUser().then(currentUser => {
      if (!mounted) return

      if (!currentUser) {
        setLoading(false)
        navigate('/login')
        return
      }

      setUser(currentUser)
      setForm({
        username: currentUser.username || '',
        fullName: currentUser.fullName || '',
        email: currentUser.email || '',
        password: '',
      })
      // If user must change password (either from login redirect or flag), show forced modal
      if (location?.state?.requirePasswordReset || currentUser?.requiresPasswordReset) {
        setForceResetModal(true)
      }
      setLoading(false)
    })

    return () => {
      mounted = false
    }
  }, [])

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
      const updated = await updateProfile(form)
      setUser(updated)
      setForm({
        username: updated.username || '',
        fullName: updated.fullName || '',
        email: updated.email || '',
        password: '',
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
      const updated = await updateProfile({ ...form, password: newPassword })
      setUser(updated)
      setForceResetModal(false)
      // redirect to role home
      window.location.href = roleRoutes[updated.roleKey] || '/profile'
    } catch (err) {
      setForceError(err.message || 'Unable to change password.')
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
            <div className="profile-name">{form.fullName || user?.fullName}</div>
            <div className="profile-role">{user?.roleLabel}</div>
            <div className="profile-username">@{user?.username}</div>
          </aside>

          <form className="profile-form card-surface" onSubmit={handleSave}>
            <div className="form-grid-two">
              <div className="form-group">
                <label>Full Name</label>
                <input className="form-control" value={form.fullName} onChange={event => setForm(prev => ({ ...prev, fullName: event.target.value }))} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input className="form-control" type="email" value={form.email} onChange={event => setForm(prev => ({ ...prev, email: event.target.value }))} />
              </div>
            </div>

            <div className="form-group">
              <label>New Password</label>
              <input className="form-control" type="password" value={form.password} onChange={event => setForm(prev => ({ ...prev, password: event.target.value }))} placeholder="Leave blank to keep your current password" />
            </div>

            {message && <div className="success-message">{message}</div>}
            {error && <div className="inline-error">{error}</div>}

            <div className="form-actions-right">
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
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
                    <label>Full Name</label>
                    <p>{form.fullName || '—'}</p>
                  </div>
                  <div className="detail-field">
                    <label>Username</label>
                    <p>{form.username || '—'}</p>
                  </div>
                  <div className="detail-field">
                    <label>Email</label>
                    <p>{form.email || '—'}</p>
                  </div>
                  <div className="detail-field">
                    <label>Password</label>
                    <p>{form.password ? 'Will be updated' : 'Will stay the same'}</p>
                  </div>
                </div>

                <hr className="detail-divider" />

                <p>Are you sure you want to save these profile changes?</p>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setConfirmSave(false)} disabled={saving}>Back</button>
                <button type="button" className="btn btn-primary" onClick={handleConfirmSave} disabled={saving}>
                  {saving ? 'Updating...' : 'Confirm Update'}
                </button>
              </div>
            </div>
          </div>
        )}
        {forceResetModal && (
          <div className="modal-overlay">
            <div className="modal modal-medium">
              <div className="modal-header">
                <div className="modal-header-left">Change Password</div>
              </div>
              <div className="modal-body">
                <p>You must change your temporary password before continuing.</p>
                <div className="form-group">
                  <label>New Password</label>
                  <input className="form-control" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Confirm New Password</label>
                  <input className="form-control" type="password" value={confirmNewPassword} onChange={e => setConfirmNewPassword(e.target.value)} />
                </div>
                {forceError && <div className="inline-error">{forceError}</div>}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-primary" onClick={handleForceChange} disabled={forceSaving}>{forceSaving ? 'Saving...' : 'Change Password'}</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}