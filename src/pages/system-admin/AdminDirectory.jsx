import React, { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Sidebar from '../../components/Sidebar.jsx'
import ConfirmModal from '../../components/ConfirmModal.jsx'
import { KeyRound, PencilLine, Plus, Search, Trash2, X, Eye, EyeOff, Copy } from 'lucide-react'
import { deleteAdmin, listAdmins, resetAdminPassword, saveAdmin, listCourses, saveCourse, deleteCourse } from '../../../fake-backend/api.js'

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
  const [confirmOptions, setConfirmOptions] = useState({ open: false })
  const [coursesModalOpen, setCoursesModalOpen] = useState(false)
  const [coursesList, setCoursesList] = useState([])
  const [newCourseInput, setNewCourseInput] = useState('')
  const location = useLocation()
  const navigate = useNavigate()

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

  const loadCourses = async () => {
    try {
      const list = await listCourses()
      setCoursesList(Array.isArray(list) ? list : [])
    } catch {
      setCoursesList([])
    }
  }

  useEffect(() => {
    loadAdmins()
    loadCourses()
    // Open courses modal when navigated from the sidebar trigger
    if (location && (location.state?.openCourses || new URLSearchParams(location.search).get('openCourses') === '1')) {
      setCoursesModalOpen(true)
      // remove the query/state so the modal doesn't auto-open on subsequent navigations
      try {
        navigate(location.pathname, { replace: true, state: {} })
      } catch {}
    }
  }, [])

  // Also respond to location changes (e.g., clicking the sidebar button while already on this page)
  useEffect(() => {
    if (location && (location.state?.openCourses || new URLSearchParams(location.search).get('openCourses') === '1')) {
      setCoursesModalOpen(true)
      try { navigate(location.pathname, { replace: true, state: {} }) } catch {}
    }
  }, [location])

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

    const proceedSave = async () => {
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
      } finally {
        setConfirmOptions({ open: false })
      }
    }

    setConfirmOptions({
      open: true,
      title: editAdmin ? 'Confirm Update' : 'Confirm Create',
      message: editAdmin
        ? `Are you sure you want to update the admin account for "${form.username}"?`
        : `Are you sure you want to create a new admin account for "${form.username}"? A temporary password will be shown after creation.`,
      confirmLabel: editAdmin ? 'Update' : 'Create',
      danger: false,
      onConfirm: proceedSave,
      onCancel: () => setConfirmOptions({ open: false }),
    })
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
    if (!resetAdmin) return

    const doReset = async () => {
      try {
        const generated = resetPassword || generateTemporaryPassword()
        await resetAdminPassword(resetAdmin.id, generated)
        await loadAdmins()
        setResetPassword(generated)
        setShowResetPasswordVisible(true)
        setResetCompleted(true)
        showToast('Password reset successfully. Copy the temporary password and provide it to the user.')
      } catch (err) {
        showToast(err.message || 'Unable to reset password.', 'error')
      } finally {
        setConfirmOptions({ open: false })
      }
    }

    setConfirmOptions({
      open: true,
      title: 'Confirm Reset',
      message: `Reset password for ${resetAdmin.username || resetAdmin.fullName || 'this admin'}? This will issue a temporary password.`,
      confirmLabel: 'Reset',
      danger: true,
      onConfirm: doReset,
      onCancel: () => setConfirmOptions({ open: false }),
    })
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

      {coursesModalOpen && (
        <div className="modal-overlay">
          <div className="modal modal-medium">
            <div className="modal-header">
              <div className="modal-header-left">Manage Courses &amp; Sections</div>
              <button className="icon-btn" onClick={() => setCoursesModalOpen(false)}><X /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Add new course/section</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="form-control" value={newCourseInput} onChange={e => setNewCourseInput(e.target.value)} placeholder="e.g. BSCS-4B" />
                  <button className="btn btn-primary" onClick={async () => {
                    if (!newCourseInput.trim()) return
                    try {
                      await saveCourse(newCourseInput.trim())
                      setNewCourseInput('')
                      await loadCourses()
                      showToast('Course added.')
                    } catch (err) {
                      showToast(err.message || 'Unable to add course.', 'error')
                    }
                  }}>Add</button>
                </div>
              </div>
              <div className="form-group">
                <label>Existing courses</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {coursesList.map(c => (
                    <div key={c} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <div>{c}</div>
                      <div>
                        <button className="icon-btn danger-icon" onClick={async () => {
                          try {
                            await deleteCourse(c)
                            await loadCourses()
                            showToast('Course removed.')
                          } catch (err) {
                            showToast(err.message || 'Unable to remove course.', 'error')
                          }
                        }} title="Delete"><Trash2 /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setCoursesModalOpen(false)}>Close</button>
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
      <ConfirmModal
        open={confirmOptions.open}
        title={confirmOptions.title}
        message={confirmOptions.message}
        confirmLabel={confirmOptions.confirmLabel}
        cancelLabel={confirmOptions.cancelLabel}
        danger={confirmOptions.danger}
        onConfirm={confirmOptions.onConfirm}
        onCancel={confirmOptions.onCancel}
      />
    </div>
  )
}
