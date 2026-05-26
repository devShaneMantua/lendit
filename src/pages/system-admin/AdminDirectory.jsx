import React, { useEffect, useState } from 'react'
import Sidebar from '../../components/Sidebar.jsx'
import { KeyRound, PencilLine, Plus, Search, Trash2, X } from 'lucide-react'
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
  const [confirmResetAdmin, setConfirmResetAdmin] = useState(null)
  const [deleteAdminRecord, setDeleteAdminRecord] = useState(null)
  const [form, setForm] = useState({ username: '', fullName: '', email: '', type: 'multimedia', password: '' })
  const [resetPassword, setResetPassword] = useState('')
  const [error, setError] = useState('')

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
    setForm({ username: '', fullName: '', email: '', type: 'multimedia', password: '' })
    setEditAdmin(null)
    setError('')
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
    setConfirmResetAdmin(null)
    setResetPassword('')
    setError('')
  }

  const handleSave = async () => {
    if (!form.username.trim() || !form.email.trim()) {
      setError('Username and email are required.')
      return
    }

    await saveAdmin({ ...form, id: editAdmin?.id })
    await loadAdmins()
    setShowAdd(false)
  }

  const handleDelete = async () => {
    await deleteAdmin(deleteAdminRecord.id)
    await loadAdmins()
    setDeleteAdminRecord(null)
  }

  const openConfirmReset = () => {
    if (!resetPassword.trim()) {
      setError('Please enter a temporary password before continuing.')
      return
    }

    setError('')
    setConfirmResetAdmin(resetAdmin)
  }

  const handleResetPassword = async () => {
    await resetAdminPassword(resetAdmin.id, resetPassword || 'Temp1234!')
    await loadAdmins()
    setResetAdmin(null)
    setConfirmResetAdmin(null)
    setResetPassword('')
  }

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
                <div className="form-group"><label>Username</label><input className="form-control" value={form.username} onChange={event => setForm({ ...form, username: event.target.value })} /></div>
                <div className="form-group"><label>Full Name</label><input className="form-control" value={form.fullName} onChange={event => setForm({ ...form, fullName: event.target.value })} /></div>
              </div>
              <div className="form-group"><label>Email</label><input className="form-control" type="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} /></div>
              <div className="form-group"><label>Admin Type</label><select className="form-control" value={form.type} onChange={event => setForm({ ...form, type: event.target.value })}><option value="system">System Admin</option><option value="multimedia">Multimedia Admin</option><option value="equipment">Equipment Admin</option></select></div>
              {!editAdmin && <div className="form-group"><label>Temporary Password</label><input className="form-control" type="password" value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} placeholder="Enter temporary password" /></div>}
            </div>
            <div className="modal-footer"><button className="btn btn-outline" onClick={() => setShowAdd(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave}>{editAdmin ? 'Save Changes' : 'Add Admin'}</button></div>
          </div>
        </div>
      )}

      {resetAdmin && (
        <div className="modal-overlay">
          <div className="modal modal-medium">
            <div className="modal-header">
              <div className="modal-header-left">Reset Password</div>
              <button className="icon-btn" onClick={() => { setResetAdmin(null); setResetPassword(''); setError('') }}><X /></button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-field">
                  <label>Admin Account</label>
                  <p>{resetAdmin.fullName}</p>
                </div>
                <div className="detail-field">
                  <label>Username</label>
                  <p>{resetAdmin.username}</p>
                </div>
                <div className="detail-field">
                  <label>Email</label>
                  <p>{resetAdmin.email}</p>
                </div>
                <div className="detail-field">
                  <label>Role</label>
                  <p>{resetAdmin.roleLabel || resetAdmin.type}</p>
                </div>
              </div>

              <hr className="detail-divider" />

              <div className="form-group">
                <label>New Temporary Password</label>
                <input
                  className="form-control"
                  type="password"
                  value={resetPassword}
                  onChange={event => setResetPassword(event.target.value)}
                  placeholder="Enter temporary password"
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => { setResetAdmin(null); setResetPassword(''); setError('') }}>Cancel</button>
              <button className="btn btn-primary" onClick={openConfirmReset}>Continue</button>
            </div>
          </div>
        </div>
      )}

      {confirmResetAdmin && (
        <div className="modal-overlay">
          <div className="modal modal-small">
            <div className="modal-header">
              <div className="modal-header-left danger-text">Confirm Reset</div>
              <button className="icon-btn" onClick={() => setConfirmResetAdmin(null)}><X /></button>
            </div>
            <div className="modal-body">
              <p>Reset the password for <strong>{confirmResetAdmin.fullName}</strong> ({confirmResetAdmin.username})?</p>
              <p>This will replace the current password with the temporary one you entered and force a password change on next login.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setConfirmResetAdmin(null)}>Back</button>
              <button className="btn btn-danger" onClick={handleResetPassword}>Confirm Reset</button>
            </div>
          </div>
        </div>
      )}

      {deleteAdminRecord && (
        <div className="modal-overlay">
          <div className="modal modal-small">
            <div className="modal-header"><div className="modal-header-left danger-text">Delete Admin</div><button className="icon-btn" onClick={() => setDeleteAdminRecord(null)}><X /></button></div>
            <div className="modal-body"><p>Are you sure you want to remove <strong>{deleteAdminRecord.username}</strong>? This uses soft delete and preserves existing requests.</p></div>
            <div className="modal-footer"><button className="btn btn-outline" onClick={() => setDeleteAdminRecord(null)}>Cancel</button><button className="btn btn-danger" onClick={handleDelete}>Delete</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
