import React, { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Sidebar from '../../components/Sidebar.jsx'
import ConfirmModal from '../../components/ConfirmModal.jsx'
import LoadingButton from '../../components/LoadingButton.jsx'
import { KeyRound, PencilLine, Plus, Search, Trash2, X, Eye, EyeOff, Copy } from 'lucide-react'
import { deleteAdmin, listAdmins, resetAdminPassword, createAdmin, updateAdmin } from '../../api/backendClient.js'
import { generateRecoveryCode } from '../../api/backendClient.js'
import { useAuth } from '../../contexts/AuthContext.jsx'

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

function getBadgeClass(type) {
  if (type === 'system') return 'badge badge-system'
  if (type === 'multimedia') return 'badge badge-multimedia'
  return 'badge badge-equipment'
}

export default function AdminDirectory() {
  const auth = useAuth()
  const hasConsumedRecoveryRouteStateRef = useRef(false)
  const [admins, setAdmins] = useState([])
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [editAdmin, setEditAdmin] = useState(null)
  const [resetAdmin, setResetAdmin] = useState(null)
  
  const [deleteAdminRecord, setDeleteAdminRecord] = useState(null)
  const [form, setForm] = useState({ username: '', type: 'equipment' })
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({ username: '' })
  const [showTempModal, setShowTempModal] = useState(false)
  const [tempForDisplay, setTempForDisplay] = useState('')
  const [tempDisplayAdmin, setTempDisplayAdmin] = useState(null)
  const [showTempPassword, setShowTempPassword] = useState(false)
  const [showAddPasswordVisible, setShowAddPasswordVisible] = useState(false)
  const [showResetPasswordVisible, setShowResetPasswordVisible] = useState(false)
  const [showRecoveryVisible, setShowRecoveryVisible] = useState(false)
  const [recoveryCode, setRecoveryCode] = useState('')
  const [recoveryCopyStatus, setRecoveryCopyStatus] = useState('')
  const [toast, setToast] = useState({ message: '', type: 'success' })
  const [confirmOptions, setConfirmOptions] = useState({ open: false })
  const [generatingRecovery, setGeneratingRecovery] = useState(false)
  const [deletingAdmin, setDeletingAdmin] = useState(false)
  const [loadingAdmins, setLoadingAdmins] = useState(true)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const codeFromState = String(location?.state?.recoveryCode || '').trim()
    const codeFromAuth = String(auth?.pendingRecoveryCode?.recoveryCode || '').trim()
    const codeFromStorage = auth?.user?.username ? String(getPendingRecoveryCode(auth.user.username) || '').trim() : ''
    const nextRecoveryCode = codeFromState || codeFromAuth || codeFromStorage

    if (!nextRecoveryCode) return
    if (hasConsumedRecoveryRouteStateRef.current && nextRecoveryCode === recoveryCode && showRecoveryVisible) return

    setRecoveryCode(nextRecoveryCode)
    setRecoveryCopyStatus('')
    setShowRecoveryVisible(true)
    hasConsumedRecoveryRouteStateRef.current = true

    if (location?.state?.recoveryCode) {
      navigate(location.pathname, { replace: true, state: {} })
    }
  }, [auth?.pendingRecoveryCode?.recoveryCode, auth?.user?.username, location?.state?.recoveryCode, location.pathname, navigate, recoveryCode, showRecoveryVisible])

  const closeConfirmModal = () => setConfirmOptions({ open: false })

  const resetTempModalState = () => {
    setShowTempModal(false)
    setTempForDisplay('')
    setTempDisplayAdmin(null)
    setShowTempPassword(false)
    setShowAddPasswordVisible(false)
    setShowResetPasswordVisible(false)
  }

  const resetRecoveryModalState = () => {
    setShowRecoveryVisible(false)
    setRecoveryCode('')
    setRecoveryCopyStatus('')
    hasConsumedRecoveryRouteStateRef.current = false
    clearPendingRecoveryCode(auth?.user?.username)
    auth?.clearPendingRecoveryCode?.()
  }

  const resetTransientAdminModals = () => {
    closeConfirmModal()
    resetTempModalState()
    resetRecoveryModalState()
  }

  const openTempPasswordModal = (username, tempPassword) => {
    resetTempModalState()
    setResetAdmin(null)
    closeConfirmModal()
    setTempForDisplay(tempPassword || '')
    setTempDisplayAdmin({ username })
    setShowTempModal(true)
  }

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
    setLoadingAdmins(true)
    try {
      setAdmins(await listAdmins())
      setError('')
    } catch (err) {
      setAdmins([])
      setError(err?.message || 'Unable to load admins right now.')
    } finally {
      setLoadingAdmins(false)
    }
  }

  useEffect(() => {
    loadAdmins()
  }, [])

  useEffect(() => {
    if (showTempModal) closeConfirmModal()
  }, [showTempModal])

  const filtered = admins.filter(admin => (
    admin.username.toLowerCase().includes(search.toLowerCase()) ||
    admin.roleLabel.toLowerCase().includes(search.toLowerCase()) ||
    admin.type.toLowerCase().includes(search.toLowerCase())
  ))

  const openAdd = () => {
    resetTransientAdminModals()
    setForm({ username: '', type: 'equipment' })
    setEditAdmin(null)
    setError('')
    setFieldErrors({ username: '' })
    setShowAddPasswordVisible(false)
    setShowAdd(true)
  }

  const openEdit = admin => {
    resetTransientAdminModals()
    setForm({ username: admin.username, type: admin.type })
    setEditAdmin(admin)
    setError('')
    setShowAdd(true)
  }

  const openReset = admin => {
    resetTransientAdminModals()
    setResetAdmin(admin)
    setShowResetPasswordVisible(true)
    setError('')
  }

  const handleSave = async () => {
    const errs = { username: '' }
    if (!form.username.trim()) errs.username = 'Username is required.'
    setFieldErrors(errs)
    if (errs.username) {
      // keep error state empty; show per-field messages instead
      setError('')
      return
    }

    const proceedSave = async () => {
      try {
        const payload = { username: form.username.trim(), type: form.type }
        const result = editAdmin
          ? await updateAdmin(editAdmin.id, payload)
          : await createAdmin(payload)
        await loadAdmins()
        setShowAdd(false)
        showToast(editAdmin ? 'Admin updated successfully.' : 'Admin added successfully.')

        if (!editAdmin) {
          openTempPasswordModal(form.username, result?.temp_password)
        }
      } catch (err) {
        showToast(err.message || 'Unable to save admin.', 'error')
      } finally {
        closeConfirmModal()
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
      onCancel: closeConfirmModal,
    })
  }

  const handleDelete = async () => {
    try {
      setDeletingAdmin(true)
      await deleteAdmin(deleteAdminRecord.id)
      await loadAdmins()
      setDeleteAdminRecord(null)
      showToast('Admin removed successfully.')
    } catch (err) {
      showToast(err.message || 'Unable to remove admin.', 'error')
      setDeleteAdminRecord(null)
    } finally {
      setDeletingAdmin(false)
    }
  }

  const handleResetPassword = async () => {
    if (!resetAdmin) return

    const doReset = async () => {
      try {
        const result = await resetAdminPassword(resetAdmin.id)
        await loadAdmins()
        openTempPasswordModal(resetAdmin.username, result?.temp_password)
        showToast('Password reset successfully. Copy the temporary password and provide it to the user.')
      } catch (err) {
        showToast(err.message || 'Unable to reset password.', 'error')
      } finally {
        closeConfirmModal()
      }
    }

    setConfirmOptions({
      open: true,
      title: 'Confirm Reset',
      message: `Reset password for ${resetAdmin.username || resetAdmin.fullName || 'this admin'}? This will issue a temporary password.`,
      confirmLabel: 'Reset',
      danger: true,
      onConfirm: doReset,
      onCancel: closeConfirmModal,
    })
  }

  const handleGenerateRecoveryCode = async () => {
    try {
      setGeneratingRecovery(true)
      resetTransientAdminModals()
      setRecoveryCopyStatus('')
      const res = await generateRecoveryCode()
      setRecoveryCode(res?.recovery_code || '')
      setShowRecoveryVisible(true)
    } catch (err) {
      showToast(err.message || 'Unable to generate recovery code.', 'error')
    } finally {
      setGeneratingRecovery(false)
    }
  }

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
            <LoadingButton className="btn btn-outline" onClick={handleGenerateRecoveryCode} loading={generatingRecovery} loadingLabel="Generating..."><KeyRound /> Recovery Code</LoadingButton>
            <button className="btn btn-primary" onClick={openAdd}><Plus /> Add New Admin</button>
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Username</th>
                <th>Admin Type</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loadingAdmins ? (
                <tr>
                  <td colSpan={3} className="table-loading-cell">
                    <span className="table-loading-content">
                      <span className="table-loading-spinner" aria-hidden="true" />
                      <span>Loading admins...</span>
                    </span>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={3} style={{ textAlign: 'center', color: '#9a8979', padding: 32 }}>
                    No admins found
                  </td>
                </tr>
              ) : filtered.map(admin => (
                <tr key={admin.id}>
                  <td>{admin.username}</td>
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
              <button className="icon-btn" onClick={() => { setShowAdd(false); resetTransientAdminModals() }}><X /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Username</label>
                <input className="form-control" value={form.username} onChange={event => { setForm({ ...form, username: event.target.value }); setFieldErrors(prev => ({ ...prev, username: '' })); setError('') }} />
                {fieldErrors.username && <div className="field-error">{fieldErrors.username}</div>}
              </div>

              <div className="form-group">
                <label>Admin Type</label>
                <select className="form-control" value={form.type} onChange={event => setForm({ ...form, type: event.target.value })}>
                  <option value="system">System Admin</option>
                  <option value="multimedia">Multimedia Admin</option>
                  <option value="equipment">Equipment Admin</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => { setShowAdd(false); resetTransientAdminModals() }}>Cancel</button>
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
              <button className="icon-btn" onClick={() => { setResetAdmin(null); setError(''); resetTransientAdminModals() }}><X /></button>
            </div>
            <div className="modal-body">
              <p>Reset password for <strong>{resetAdmin?.username || 'this admin'}</strong>? A temporary password will be generated by the backend.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => { setResetAdmin(null); setError(''); resetTransientAdminModals() }}>Cancel</button>
              <button className="btn btn-primary" onClick={handleResetPassword}>Reset Password</button>
            </div>
          </div>
        </div>
      )}

      {showTempModal && (
        <div className="modal-overlay">
          <div className="modal modal-small">
            <div className="modal-header">
              <div className="modal-header-left">Temporary Password</div>
              <button className="icon-btn" onClick={resetTransientAdminModals}><X /></button>
            </div>
            <div className="modal-body">
              <p>The temporary password for <strong>{tempDisplayAdmin?.username || 'the account'}</strong> is:</p>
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
              <button className="btn btn-primary" onClick={resetTransientAdminModals}>Close</button>
            </div>
          </div>
        </div>
      )}

      {showRecoveryVisible && (
        <div className="modal-overlay">
          <div className="modal modal-small">
            <div className="modal-header">
              <div className="modal-header-left">Recovery Code</div>
              <button className="icon-btn" onClick={resetRecoveryModalState}><X /></button>
            </div>
            <div className="modal-body">
              <p>This code can be used to recover the System Admin account. Store it securely.</p>
              <div className="temp-password-display">
                <div className="password-field-inline">
                  <input className="form-control" type="text" readOnly value={recoveryCode} />
                  <button type="button" className="icon-btn" onClick={() => copyToClipboard(recoveryCode)} aria-label="Copy recovery code">
                    <Copy />
                  </button>
                </div>
              </div>
              {recoveryCopyStatus && <div className="form-note">{recoveryCopyStatus}</div>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={resetRecoveryModalState}>Close</button>
            </div>
          </div>
        </div>
      )}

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
            <div className="modal-footer"><button className="btn btn-outline" onClick={() => setDeleteAdminRecord(null)} disabled={deletingAdmin}>Cancel</button><LoadingButton className="btn btn-danger" onClick={handleDelete} loading={deletingAdmin} loadingLabel="Deleting...">Delete</LoadingButton></div>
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
        loading={confirmOptions.loading}
        onConfirm={confirmOptions.onConfirm}
        onCancel={confirmOptions.onCancel}
      />
    </div>
  )
}
