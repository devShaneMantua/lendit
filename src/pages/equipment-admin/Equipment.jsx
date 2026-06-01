import React, { useEffect, useMemo, useRef, useState } from 'react'
import Sidebar from '../../components/Sidebar.jsx'
import { Eye, PencilLine, Plus, Search, Trash2, X } from 'lucide-react'
import LoadingButton from '../../components/LoadingButton.jsx'
import { deleteEquipment, listEquipment, createEquipment, updateEquipment } from '../../api/backendClient.js'
import normalizeValidationErrors from '../../utils/validation.js'
import { equipmentTypeLabel } from '../../utils/requestUtils.js'

const equipmentTypes = [
  'light_equipment',
  'photo_video_equipment',
  'computer_equipment',
  'multimedia_accessories',
  'audio_equipment',
]

export default function Equipment() {
  const imageInputRef = useRef(null)
  const [equipment, setEquipment] = useState([])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [viewItem, setViewItem] = useState(null)
  const [deleteItem, setDeleteItem] = useState(null)
  const [form, setForm] = useState({ name: '', type: 'photo_video_equipment', totalQuantity: 1 })
  const [formErrors, setFormErrors] = useState({ _general: null, fields: {} })
  const [imagePreview, setImagePreview] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [toast, setToast] = useState({ message: '', type: 'success' })
  const [savingEquipment, setSavingEquipment] = useState(false)
  const [deletingEquipment, setDeletingEquipment] = useState(false)
  const [loadingEquipment, setLoadingEquipment] = useState(true)
  const [loadError, setLoadError] = useState('')

  const resetEquipmentForm = () => {
    setForm({ name: '', type: 'photo_video_equipment', totalQuantity: 1 })
    setFormErrors({ _general: null, fields: {} })
    setImagePreview('')
    setImageFile(null)

    if (imageInputRef.current) {
      imageInputRef.current.value = ''
    }
  }

  const loadEquipment = async () => {
    setLoadingEquipment(true)
    setLoadError('')
    try {
      setEquipment(await listEquipment())
    } catch (err) {
      setEquipment([])
      setLoadError(err?.message || 'Unable to load equipment right now.')
    } finally {
      setLoadingEquipment(false)
    }
  }

  useEffect(() => { loadEquipment() }, [])

  useEffect(() => {
    if (!toast.message) return undefined

    const timer = setTimeout(() => setToast({ message: '', type: 'success' }), 3000)
    return () => clearTimeout(timer)
  }, [toast.message])

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
  }

  const filtered = useMemo(() => equipment.filter(item => (
    (item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.itemId.toLowerCase().includes(search.toLowerCase()) ||
      equipmentTypeLabel(item.type).toLowerCase().includes(search.toLowerCase())) &&
    (typeFilter === 'all' || item.type === typeFilter)
  )), [equipment, search, typeFilter])

  const openAdd = () => {
    resetEquipmentForm()
    setEditItem(null)
    setShowModal(true)
  }

  const openEdit = item => {
    resetEquipmentForm()
    setForm({ name: item.name, type: item.type, totalQuantity: item.totalQuantity })
    setImagePreview(item.imageUrl || '')
    setImageFile(null)
    setEditItem(item)
    setShowModal(true)
  }

  const handleImageFileChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) {
      setImageFile(null)
      setImagePreview(editItem?.imageUrl || '')
      return
    }

    if (!file.type.startsWith('image/')) {
      setImageFile(null)
      setImagePreview(editItem?.imageUrl || '')
      showToast('Please choose a valid image file.', 'error')
      return
    }

    setImageFile(file)
    const reader = new FileReader()
    reader.onload = () => {
      setImagePreview(String(reader.result || ''))
      showToast('Image loaded successfully.')
    }
    reader.readAsDataURL(file)
  }

  const handleSave = async () => {
    try {
      setSavingEquipment(true)
      setFormErrors({ _general: null, fields: {} })
      if (editItem) {
        await updateEquipment(editItem.id, {
          name: form.name,
          type: form.type,
          totalQuantity: form.totalQuantity,
          imageFile,
        })
      } else {
        await createEquipment({
          name: form.name,
          type: form.type,
          totalQuantity: form.totalQuantity,
          imageFile,
        })
      }
      await loadEquipment()
      resetEquipmentForm()
      setShowModal(false)
      setEditItem(null)
      showToast(editItem ? 'Equipment updated successfully.' : 'Equipment added successfully.')
    } catch (err) {
      if (err && err.payload) {
        const normalized = normalizeValidationErrors(err.payload)
        setFormErrors(normalized)
        const hasFieldErrors = Object.keys(normalized.fields).length > 0
        const friendlyMessage = normalized._general && !/^field required$/i.test(normalized._general)
          ? normalized._general
          : hasFieldErrors
            ? 'Please correct the highlighted fields and try again.'
            : 'Unable to save equipment.'
        showToast(friendlyMessage, 'error')
      } else {
        showToast(err.message || 'Unable to save equipment.', 'error')
      }
    } finally {
      setSavingEquipment(false)
    }
  }

  const handleDelete = async () => {
    try {
      setDeletingEquipment(true)
      await deleteEquipment(deleteItem.id)
      await loadEquipment()
      setDeleteItem(null)
      showToast('Equipment deleted successfully.')
    } catch (err) {
      showToast(err.message || 'Unable to delete equipment.', 'error')
      setDeleteItem(null)
    } finally {
      setDeletingEquipment(false)
    }
  }

  const getAvailableQuantity = item => Number(item.availableQuantity || 0)
  const getTotalQuantity = item => Number(item.totalQuantity || 0)

  return (
    <div className="app-layout">
      <Sidebar role="equipment-admin" />
      <main className="main-content">
        <div className="page-topbar page-topbar-stacked">
          <div>
            <h1 className="page-title">Equipment Management</h1>
          </div>
          <div className="toolbar equipment-toolbar single-line-toolbar">
            <div className="search-input equipment-search-input">
              <Search />
              <input placeholder="Search..." value={search} onChange={event => setSearch(event.target.value)} />
            </div>
            <select className="form-control equipment-filter" value={typeFilter} onChange={event => setTypeFilter(event.target.value)}>
              <option value="all">All Types</option>
              {equipmentTypes.map(type => <option key={type} value={type}>{equipmentTypeLabel(type)}</option>)}
            </select>
            <button className="btn btn-primary equipment-new-button" onClick={openAdd}><Plus /> New Equipment</button>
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
                <th>Total</th>
                <th>Available</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loadingEquipment ? (
                <tr>
                  <td colSpan={7} className="table-loading-cell">
                    <span className="table-loading-content">
                      <span className="table-loading-spinner" aria-hidden="true" />
                      <span>Loading equipment...</span>
                    </span>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: '#9a8979', padding: 32 }}>
                    No equipment found
                  </td>
                </tr>
              ) : filtered.map(item => (
                <tr key={item.id}>
                  <td style={{ width: 64 }}>
                    {item.imageUrl ? <img src={item.imageUrl} alt={item.name} style={{ width: 48, height: 36, objectFit: 'cover', borderRadius: 6 }} /> : <div style={{ width: 48, height: 36, background: '#fbf5f5', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>📷</div>}
                  </td>
                  <td>{item.itemId}</td>
                  <td style={{ maxWidth: 420 }}>{item.name}</td>
                  <td>{equipmentTypeLabel(item.type)}</td>
                  <td>{getTotalQuantity(item)}</td>
                  <td>
                    <span className={`equipment-availability ${getAvailableQuantity(item) > 0 ? 'status-approved' : 'status-rejected'}`}>
                      {getAvailableQuantity(item)}
                    </span>
                  </td>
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

        {loadError && <div className="inline-error">{loadError}</div>}

      </main>

      {toast.message && (
        <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`} role={toast.type === 'error' ? 'alert' : 'status'} aria-live={toast.type === 'error' ? 'assertive' : 'polite'}>
          <span className="toast-dot" />
          <span>{toast.message}</span>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal modal-medium">
            <div className="modal-header">
              <div className="modal-header-left">{editItem ? 'Edit Equipment' : 'Add Equipment'}</div>
              <button className="icon-btn" onClick={() => { resetEquipmentForm(); setEditItem(null); setShowModal(false) }}><X /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Equipment Name</label>
                <input className={`form-control ${formErrors.fields.name ? 'form-control-error' : ''}`} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="Enter equipment name" aria-invalid={Boolean(formErrors.fields.name)} />
                {formErrors.fields.name && <div className="form-error">{formErrors.fields.name}</div>}
              </div>
              <div className="form-group">
                <label>Choose Image</label>
                <input ref={imageInputRef} className="form-control" type="file" accept="image/*" onChange={handleImageFileChange} />
                {imagePreview && (
                  <div className="equipment-image-preview-wrap">
                    <img src={imagePreview} alt="preview" className="equipment-image-preview" />
                  </div>
                )}
                {formErrors.fields.image && <div className="form-error">{formErrors.fields.image}</div>}
              </div>
              <div className="form-grid-two">
                <div className="form-group">
                  <label>Type</label>
                  <select className={`form-control ${formErrors.fields.type ? 'form-control-error' : ''}`} value={form.type} onChange={event => setForm({ ...form, type: event.target.value })} aria-invalid={Boolean(formErrors.fields.type)}>
                    {equipmentTypes.map(type => <option key={type} value={type}>{equipmentTypeLabel(type)}</option>)}
                  </select>
                  {formErrors.fields.type && <div className="form-error">{formErrors.fields.type}</div>}
                </div>
                <div className="form-group">
                  <label>Total Quantity</label>
                  <input className={`form-control ${formErrors.fields.total_quantity ? 'form-control-error' : ''}`} type="number" min={1} value={form.totalQuantity} onChange={event => setForm({ ...form, totalQuantity: Number(event.target.value) || 1 })} aria-invalid={Boolean(formErrors.fields.total_quantity)} />
                  {formErrors.fields.total_quantity && <div className="form-error">{formErrors.fields.total_quantity}</div>}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => { resetEquipmentForm(); setEditItem(null); setShowModal(false) }}>Cancel</button>
              <LoadingButton className="btn btn-primary" onClick={handleSave} loading={savingEquipment} loadingLabel="Saving...">Save</LoadingButton>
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
              {viewItem.imageUrl ? <img src={viewItem.imageUrl} alt={viewItem.name} style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 8, marginBottom: 16 }} /> : <div style={{ width: '100%', height: 180, background: '#fbf5f5', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16, fontSize: 48 }}>📷</div>}
              <div className="detail-grid">
                <div className="detail-field"><label>Item ID</label><p>{viewItem.itemId}</p></div>
                <div className="detail-field"><label>Type</label><p>{equipmentTypeLabel(viewItem.type)}</p></div>
                <div className="detail-field"><label>Total Quantity</label><p>{viewItem.totalQuantity}</p></div>
                <div className="detail-field"><label>Available Left</label><p>{viewItem.availableQuantity}</p></div>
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
              <p>Are you sure you want to delete <strong>{deleteItem.name}</strong>?</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setDeleteItem(null)}>Cancel</button>
              <LoadingButton className="btn btn-danger" onClick={handleDelete} loading={deletingEquipment} loadingLabel="Deleting...">Delete</LoadingButton>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
