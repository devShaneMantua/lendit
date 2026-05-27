import React, { useEffect, useState } from 'react'
import Sidebar from '../../components/Sidebar.jsx'
import { KeyRound, PencilLine, Plus, Search, Trash2, X, Eye, EyeOff, Copy } from 'lucide-react'
import { deleteAdmin, listAdmins, resetAdminPassword, saveAdmin } from '../../../fake-backend/api.js'

function getBadgeClass(type) {
  if (type === 'system') return 'badge badge-system'
  if (type === 'multimedia') return 'badge badge-multimedia'
  return 'badge badge-equipment'
}

export default function AdminDirectory() {
  const [admins, setAdmins] = useState([])
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [editAdmin, setEditAdmin] = useState(null)
  const [resetAdmin, setResetAdmin] = useState(null)
  
  const [deleteAdminRecord, setDeleteAdminRecord] = useState(null)
  const [form, setForm] = useState({ username: '', fullName: '', email: '', type: 'equipment', password: '' })
  const [resetPassword, setResetPassword] = useState('')
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({ username: '', email: '' })
  const [showTempModal, setShowTempModal] = useState(false)
  const [tempForDisplay, setTempForDisplay] = useState('')
  const [tempDisplayAdmin, setTempDisplayAdmin] = useState(null)
  const [showTempPassword, setShowTempPassword] = useState(false)
  const [showAddPasswordVisible, setShowAddPasswordVisible] = useState(false)
  const [showResetPasswordVisible, setShowResetPasswordVisible] = useState(false)
  const [showRecoveryVisible, setShowRecoveryVisible] = useState(false)
  const [resetCompleted, setResetCompleted] = useState(false)
  // recovery-code flow removed - using temporary password reset only per SRS FR-14/FR-15
  const [toast, setToast] = useState({ message: '', type: 'success' })

  const passwordRowStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'nowrap',
  }

  const passwordInputStyle = {
    flex: 1,
    minWidth: 0,
  }

  const suggestButtonStyle = {
    whiteSpace: 'nowrap',
    flexShrink: 0,
  }

  const loadAdmins = async () => {
    setAdmins(await listAdmins())
  }

  useEffect(() => {
    loadAdmins()
  }, [])

  const filtered = admins.filter(admin => (
    admin.username.toLowerCase().includes(search.toLowerCase()) ||
    admin.email.toLowerCase().includes(search.toLowerCase()) ||
    admin.fullName.toLowerCase().includes(search.toLowerCase())
  ))

  const openAdd = () => {
    setForm({ username: '', fullName: '', email: '', type: 'equipment', password: generateTemporaryPassword() })
    setEditAdmin(null)
    setError('')
    setFieldErrors({ username: '', email: '' })
    setShowAddPasswordVisible(false)
    setShowAdd(true)
  }

  const openEdit = admin => {
    setForm({ username: admin.username, fullName: admin.fullName, email: admin.email, type: admin.type, password: '' })
    setEditAdmin(admin)
    setError('')
    setShowAdd(true)
  }

  const openReset = admin => {
    setResetAdmin(admin)
    setResetPassword(generateTemporaryPassword())
    setShowResetPasswordVisible(true)
    setResetCompleted(false)
    setError('')
  }

  const handleSave = async () => {
    const errs = { username: '', email: '' }
    if (!form.username.trim()) errs.username = 'Username is required.'
    const emailVal = String(form.email || '').trim()
    if (!emailVal) {
      errs.email = 'Email is required.'
    } else {
      // simple email format check
      const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRe.test(emailVal)) errs.email = 'Enter a valid email address.'
    }
    setFieldErrors(errs)
    if (errs.username || errs.email) {
      // keep error state empty; show per-field messages instead
      setError('')
      return
    }

    // Use admin-provided temporary password for newly created admins (editable)
    let generatedTemp = ''
    if (editAdmin) {
      generatedTemp = form.password && form.password.trim() ? form.password : ''
    } else {
      generatedTemp = form.password && form.password.trim() ? form.password : generateTemporaryPassword()
    }

    try {
      await saveAdmin({ ...form, password: generatedTemp, id: editAdmin?.id })
      await loadAdmins()
      setShowAdd(false)
      showToast(editAdmin ? 'Admin updated successfully.' : 'Admin added successfully.')

      if (!editAdmin) {
        setTempForDisplay(generatedTemp)
        setTempDisplayAdmin({ username: form.username, fullName: form.fullName })
        setShowTempModal(true)
      }
    } catch (err) {
      showToast(err.message || 'Unable to save admin.', 'error')
    }
  }

  const handleDelete = async () => {
    try {
      await deleteAdmin(deleteAdminRecord.id)
      await loadAdmins()
      setDeleteAdminRecord(null)
      showToast('Admin removed successfully.')
    } catch (err) {
      showToast(err.message || 'Unable to remove admin.', 'error')
      setDeleteAdminRecord(null)
    }
  }

  const handleResetPassword = async () => {
    try {
      if (!resetAdmin) return
      const generated = resetPassword || generateTemporaryPassword()
      await resetAdminPassword(resetAdmin.id, generated)
      await loadAdmins()
      // show the generated password in the same Reset modal (no extra modal)
      setResetPassword(generated)
      setShowResetPasswordVisible(true)
      setResetCompleted(true)
      showToast('Password reset successfully. Copy the temporary password and provide it to the user.')
    } catch (err) {
      showToast(err.message || 'Unable to reset password.', 'error')
    }
  }

  // recovery-code generation removed; admins should use Reset Password to issue a temporary password

  function generateTemporaryPassword() {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()'
    let pw = ''
    for (let i = 0; i < 10; i++) pw += charset.charAt(Math.floor(Math.random() * charset.length))
    return pw
  }

  const copyToClipboard = async (text) => {
    try {
      if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const ta = document.createElement('textarea')
        ta.value = text
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
      showToast('Copied to clipboard.')
    } catch {
      showToast('Unable to copy.', 'error')
    }
  }

  useEffect(() => {
    if (!toast.message) return undefined
    const t = setTimeout(() => setToast({ message: '', type: 'success' }), 3000)
    return () => clearTimeout(t)
  }, [toast.message])

  const showToast = (message, type = 'success') => setToast({ message, type })

  return (
    <div className="app-layout">
      <Sidebar role="system-admin" />
      <main className="main-content">
        <div className="page-topbar page-topbar-stacked">
          <div>
            <h1 className="page-title">Admin Directory</h1>
          </div>
          <div className="toolbar">
            <div className="search-input">
              <Search />
              <input placeholder="Search admins..." value={search} onChange={event => setSearch(event.target.value)} />
            </div>
            <button className="btn btn-primary" onClick={openAdd}><Plus /> Add New Admin</button>
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Username</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Admin Type</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(admin => (
                <tr key={admin.id}>
                  <td>{admin.username}</td>
                  <td>{admin.fullName}</td>
                  <td>{admin.email}</td>
                  <td><span className={getBadgeClass(admin.type)}>{admin.roleLabel || admin.type}</span></td>
                  <td>
                    <div className="actions-cell">
                      <button className="icon-btn" onClick={() => openEdit(admin)} title="Edit"><PencilLine /></button>
                      {admin.type !== 'system' && (
                        <>
                          <button className="icon-btn" onClick={() => openReset(admin)} title="Reset Password"><KeyRound /></button>
                          <button className="icon-btn danger-icon" onClick={() => setDeleteAdminRecord(admin)} title="Delete"><Trash2 /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {error && <div className="inline-error">{error}</div>}
      </main>

      {showAdd && (
        <div className="modal-overlay">
          <div className="modal modal-medium">
            <div className="modal-header">
              <div className="modal-header-left">{editAdmin ? 'Edit Admin' : 'Add New Admin'}</div>
              <button className="icon-btn" onClick={() => setShowAdd(false)}><X /></button>
            </div>
            <div className="modal-body">
              <div className="form-grid-two">
                <div className="form-group">
                  <label>Username</label>
                  <input className="form-control" value={form.username} onChange={event => { setForm({ ...form, username: event.target.value }); setFieldErrors(prev => ({ ...prev, username: '' })); setError('') }} />
                  {fieldErrors.username && <div className="field-error">{fieldErrors.username}</div>}
                </div>
                <div className="form-group">
                  <label>Full Name</label>
                  <input className="form-control" value={form.fullName} onChange={event => setForm({ ...form, fullName: event.target.value })} />
                </div>
              </div>

              <div className="form-group">
                <label>Email</label>
                <input className="form-control" type="email" value={form.email} onChange={event => { setForm({ ...form, email: event.target.value }); setFieldErrors(prev => ({ ...prev, email: '' })); setError('') }} />
                {fieldErrors.email && <div className="field-error">{fieldErrors.email}</div>}
              </div>

              <div className="form-group">
                <label>Admin Type</label>
                <select className="form-control" value={form.type} onChange={event => setForm({ ...form, type: event.target.value })}>
                  <option value="system">System Admin</option>
                  <option value="multimedia">Multimedia Admin</option>
                  <option value="equipment">Equipment Admin</option>
                </select>
              </div>

              {!editAdmin && (
                <div className="form-group">
                  <label>Temporary Password</label>
                  <div className="password-field-inline" style={passwordRowStyle}>
                    <input className="form-control" style={passwordInputStyle} type={showAddPasswordVisible ? 'text' : 'password'} value={form.password} onChange={e => setForm(prev => ({ ...prev, password: e.target.value }))} />
                    <button type="button" className="icon-btn" onClick={() => setShowAddPasswordVisible(prev => !prev)} aria-label={showAddPasswordVisible ? 'Hide password' : 'Show password'}>
                      {showAddPasswordVisible ? <EyeOff /> : <Eye />}
                    </button>
                    <button type="button" className="btn btn-outline" style={suggestButtonStyle} onClick={() => { const g = generateTemporaryPassword(); setForm(prev => ({ ...prev, password: g })); setShowAddPasswordVisible(true) }}>Suggest</button>
                  </div>
                  <div className="form-note">You may edit the temporary password before creating the account. It will be shown after creation.</div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowAdd(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>{editAdmin ? 'Save Changes' : 'Add Admin'}</button>
            </div>
          </div>
        </div>
      )}

      {resetAdmin && (
        <div className="modal-overlay">
          <div className="modal modal-medium">
            <div className="modal-header">
              <div className="modal-header-left">Reset Password</div>
              <button className="icon-btn" onClick={() => { setResetAdmin(null); setResetPassword(''); setError(''); setShowTempPassword(false) }}><X /></button>
            </div>
            <div className="modal-body">
              {!resetCompleted ? (
                <div className="form-group">
                  <label>New Temporary Password</label>
                  <div className="password-field-inline" style={passwordRowStyle}>
                    <input className="form-control" style={passwordInputStyle} type={showResetPasswordVisible ? 'text' : 'password'} value={resetPassword} onChange={e => setResetPassword(e.target.value)} />
                    <button type="button" className="icon-btn" onClick={() => setShowResetPasswordVisible(prev => !prev)} aria-label={showResetPasswordVisible ? 'Hide password' : 'Show password'}>
                      {showResetPasswordVisible ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <p>The temporary password for <strong>{resetAdmin?.fullName || resetAdmin?.username || 'the account'}</strong> is:</p>
                  <div className="temp-password-display">
                    <div className="password-field-inline" style={passwordRowStyle}>
                      <input className="form-control" style={passwordInputStyle} type={showResetPasswordVisible ? 'text' : 'password'} readOnly value={resetPassword} />
                      <button type="button" className="icon-btn" onClick={() => setShowResetPasswordVisible(prev => !prev)} aria-label={showResetPasswordVisible ? 'Hide password' : 'Show password'}>
                        {showResetPasswordVisible ? <EyeOff /> : <Eye />}
                      </button>
                      <button type="button" className="icon-btn" onClick={() => copyToClipboard(resetPassword)} aria-label="Copy password"><Copy /></button>
                    </div>
                  </div>
                  <p>Please copy this password and provide it to the user. They will be required to change it on first login.</p>
                </div>
              )}
            </div>
            <div className="modal-footer">
              {!resetCompleted ? (
                <>
                  <button className="btn btn-outline" onClick={() => { setResetAdmin(null); setResetPassword(''); setError(''); setShowResetPasswordVisible(false); setResetCompleted(false) }}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleResetPassword}>Reset Password</button>
                </>
              ) : (
                <>
                  <button className="btn btn-primary" onClick={() => { setResetAdmin(null); setResetPassword(''); setError(''); setShowResetPasswordVisible(false); setResetCompleted(false) }}>Close</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {showTempModal && (
        <div className="modal-overlay">
          <div className="modal modal-small">
            <div className="modal-header">
              <div className="modal-header-left">Temporary Password</div>
              <button className="icon-btn" onClick={() => { setShowTempModal(false); setTempForDisplay(''); setTempDisplayAdmin(null); setShowTempPassword(false); setShowAddPasswordVisible(false); setShowResetPasswordVisible(false) }}><X /></button>
            </div>
            <div className="modal-body">
              <p>The temporary password for <strong>{tempDisplayAdmin?.fullName || tempDisplayAdmin?.username || 'the account'}</strong> is:</p>
              <div className="temp-password-display">
                <div className="password-field-inline">
                  <input className="form-control" type={showTempPassword ? 'text' : 'password'} readOnly value={tempForDisplay} />
                  <button type="button" className="icon-btn" onClick={() => setShowTempPassword(prev => !prev)} aria-label={showTempPassword ? 'Hide password' : 'Show password'}>
                    {showTempPassword ? <EyeOff /> : <Eye />}
                  </button>
                  <button type="button" className="icon-btn" onClick={() => copyToClipboard(tempForDisplay)} aria-label="Copy password">
                    <Copy />
                  </button>
                </div>
              </div>
              <p>Please copy this password and provide it to the user. They will be required to change it on first login.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={() => { setShowTempModal(false); setTempForDisplay(''); setTempDisplayAdmin(null) }}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* recovery-code UI removed; using temporary-password reset only */}

      {toast.message && (
        <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`} role={toast.type === 'error' ? 'alert' : 'status'} aria-live={toast.type === 'error' ? 'assertive' : 'polite'}>
          <span className="toast-dot" />
          <span>{toast.message}</span>
        </div>
      )}

      {deleteAdminRecord && (
        <div className="modal-overlay">
          <div className="modal modal-small">
            <div className="modal-header"><div className="modal-header-left danger-text">Delete Admin</div><button className="icon-btn" onClick={() => setDeleteAdminRecord(null)}><X /></button></div>
            <div className="modal-body"><p>Are you sure you want to remove <strong>{deleteAdminRecord.username}</strong>?</p></div>
            <div className="modal-footer"><button className="btn btn-outline" onClick={() => setDeleteAdminRecord(null)}>Cancel</button><button className="btn btn-danger" onClick={handleDelete}>Delete</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
