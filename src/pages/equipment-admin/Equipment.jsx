import React, { useEffect, useMemo, useState } from 'react'
import Sidebar from '../../components/Sidebar.jsx'
import { Eye, PencilLine, Plus, Search, Trash2, X } from 'lucide-react'
import { deleteEquipment, listEquipment, saveEquipment } from '../../../fake-backend/api.js'
import { equipmentTypeLabel } from '../../utils/requestUtils.js'

const equipmentTypes = [
  'light_equipment',
  'photo_video_equipment',
  'computer_equipment',
  'multimedia_accessories',
  'audio_equipment',
]

export default function Equipment() {
  const [equipment, setEquipment] = useState([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [viewItem, setViewItem] = useState(null)
  const [deleteItem, setDeleteItem] = useState(null)
  const [form, setForm] = useState({ name: '', type: 'photo_video_equipment', totalQuantity: 1, imageUrl: '' })
  const [error, setError] = useState('')

  const loadEquipment = async () => {
    setEquipment(await listEquipment())
  }

  useEffect(() => { loadEquipment() }, [])

  const filtered = useMemo(() => equipment.filter(item => (
    item.name.toLowerCase().includes(search.toLowerCase()) ||
    item.itemId.toLowerCase().includes(search.toLowerCase()) ||
    equipmentTypeLabel(item.type).toLowerCase().includes(search.toLowerCase())
  )), [equipment, search])

  const openAdd = () => {
    setForm({ name: '', type: 'photo_video_equipment', totalQuantity: 1, imageUrl: '' })
    setEditItem(null)
    setError('')
    setShowModal(true)
  }

  const openEdit = item => {
    setForm({ name: item.name, type: item.type, totalQuantity: item.totalQuantity, imageUrl: item.imageUrl || '' })
    setEditItem(item)
    setError('')
    setShowModal(true)
  }

  const handleImageFileChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please choose a valid image file.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setForm(prev => ({ ...prev, imageUrl: String(reader.result || '') }))
      setError('')
    }
    reader.readAsDataURL(file)
  }

  const handleSave = async () => {
    if (!form.name.trim()) { setError('Equipment name is required.'); return }
    await saveEquipment({ ...form, id: editItem?.id })
    await loadEquipment()
    setShowModal(false)
  }

  const handleDelete = async () => {
    try {
      await deleteEquipment(deleteItem.id)
      await loadEquipment()
      setDeleteItem(null)
    } catch (err) {
      setError(err.message || 'Unable to delete equipment.')
      setDeleteItem(null)
    }
  }

  return (
    <div className="app-layout">
      <Sidebar role="equipment-admin" />
      <main className="main-content">
        <div className="page-topbar page-topbar-stacked">
          <div>
            <h1 className="page-title">Equipment Management</h1>
          </div>
          <div className="toolbar">
            <div className="search-input">
              <Search />
              <input placeholder="Search..." value={search} onChange={event => setSearch(event.target.value)} />
            </div>
            <button className="btn btn-primary" onClick={openAdd}><Plus /> New Equipment</button>
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Pic</th>
                <th>ItemID</th>
                <th>Name</th>
                <th>Type</th>
                <th>Available</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => (
                <tr key={item.id}>
                  <td style={{ width: 64 }}>
                    {item.imageUrl ? <img src={item.imageUrl} alt={item.name} style={{ width: 48, height: 36, objectFit: 'cover', borderRadius: 6 }} /> : <div style={{ width: 48, height: 36, background: '#fbf5f5', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>📷</div>}
                  </td>
                  <td>{item.itemId}</td>
                  <td style={{ maxWidth: 420 }}>{item.name}</td>
                  <td>{equipmentTypeLabel(item.type)}</td>
                  <td><span className="equipment-availability">{item.availableQuantity} / {item.totalQuantity}</span></td>
                  <td>
                    <div className="actions-cell">
                      <button className="icon-btn" onClick={() => setViewItem(item)} title="View"><Eye /></button>
                      <button className="icon-btn" onClick={() => openEdit(item)} title="Edit"><PencilLine /></button>
                      <button className="icon-btn danger-icon" onClick={() => setDeleteItem(item)} title="Delete"><Trash2 /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {error && <div className="inline-error">{error}</div>}
      </main>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal modal-medium">
            <div className="modal-header">
              <div className="modal-header-left">{editItem ? 'Edit Equipment' : 'Add Equipment'}</div>
              <button className="icon-btn" onClick={() => setShowModal(false)}><X /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Equipment Name</label>
                <input className="form-control" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="Enter equipment name" />
              </div>
              <div className="form-group">
                <label>Choose Image</label>
                <input className="form-control" type="file" accept="image/*" onChange={handleImageFileChange} />
                {form.imageUrl && <div style={{ marginTop: 8 }}><img src={form.imageUrl} alt="preview" style={{ maxWidth: 220, maxHeight: 120, objectFit: 'cover', borderRadius: 6 }} /></div>}
              </div>
              <div className="form-grid-two">
                <div className="form-group">
                  <label>Type</label>
                  <select className="form-control" value={form.type} onChange={event => setForm({ ...form, type: event.target.value })}>
                    {equipmentTypes.map(type => <option key={type} value={type}>{equipmentTypeLabel(type)}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Total Quantity</label>
                  <input className="form-control" type="number" min={1} value={form.totalQuantity} onChange={event => setForm({ ...form, totalQuantity: Number(event.target.value) || 1 })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>Save</button>
            </div>
          </div>
        </div>
      )}

      {viewItem && (
        <div className="modal-overlay">
          <div className="modal modal-small">
            <div className="modal-header">
              <div className="modal-header-left">{viewItem.name}</div>
              <button className="icon-btn" onClick={() => setViewItem(null)}><X /></button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-field"><label>Item ID</label><p>{viewItem.itemId}</p></div>
                <div className="detail-field"><label>Type</label><p>{equipmentTypeLabel(viewItem.type)}</p></div>
                <div className="detail-field"><label>Total Quantity</label><p>{viewItem.totalQuantity}</p></div>
                <div className="detail-field"><label>Available</label><p>{viewItem.availableQuantity}</p></div>
              </div>
            </div>
            <div className="modal-footer">
              <div />
              <button className="btn btn-primary" onClick={() => setViewItem(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {deleteItem && (
        <div className="modal-overlay">
          <div className="modal modal-small">
            <div className="modal-header">
              <div className="modal-header-left danger-text">Delete Equipment</div>
              <button className="icon-btn" onClick={() => setDeleteItem(null)}><X /></button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to delete <strong>{deleteItem.name}</strong>? This uses soft delete and preserves historical requests.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setDeleteItem(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
