import React, { useEffect, useMemo, useState } from 'react'
import { SquareCheck, X } from 'lucide-react'
import { createRequest, listEquipment } from '../../fake-backend/api.js'
import { equipmentTypeLabel, formatDateShort } from '../utils/requestUtils.js'

const courses = [
  'BSIT-1A', 'BSIT-1B', 'BSIT-2A', 'BSIT-2B',
  'BSIT-3A', 'BSIT-3B', 'BSIT-4A', 'BSIT-4B',
  'BSCS-1A', 'BSCS-2A', 'BSCS-3A', 'BSCS-4A',
  'BSEd-1A', 'BSEd-2A', 'Faculty', 'Other',
]

export default function MakeRequest() {
  const [equipment, setEquipment] = useState([])
  const [selected, setSelected] = useState(new Set())
  const [form, setForm] = useState({
    name: '', email: '', idNumber: '', course: '', instructor: '', reason: '', date: '', startTime: '', endTime: '',
  })
  const [quantities, setQuantities] = useState({})
  const [showOtp, setShowOtp] = useState(false)
  const [otp, setOtp] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    listEquipment().then(setEquipment)
  }, [])

  const selectedItems = useMemo(() => equipment.filter(item => selected.has(item.id)), [equipment, selected])

  const sortedEquipment = useMemo(() => {
    return [...equipment].sort((a, b) => {
      // Available items first, then by name
      const availDiff = (b.availableQuantity || 0) - (a.availableQuantity || 0)
      if (availDiff !== 0) return availDiff
      return a.name.localeCompare(b.name)
    })
  }, [equipment])

  const toggleItem = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
        setQuantities(q => { const copy = { ...q }; delete copy[id]; return copy })
      } else {
        next.add(id)
        setQuantities(q => ({ ...q, [id]: 1 }))
      }
      return next
    })
  }

  const validate = () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Required'
    if (!form.email.trim()) errs.email = 'Required'
    else if (!form.email.endsWith('@evsu.edu.ph')) errs.email = 'Must be an EVSU email'
    if (!form.idNumber.trim()) errs.idNumber = 'Required'
    if (!form.course) errs.course = 'Required'
    if (!form.reason.trim()) errs.reason = 'Required'
    if (!form.date) errs.date = 'Required'
    if (!form.startTime) errs.startTime = 'Required'
    if (!form.endTime) errs.endTime = 'Required'
    if (selected.size === 0) errs.equipment = 'Select at least one item'
    return errs
  }

  const handleSubmit = () => {
    const errs = validate()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    setErrors({})
    setSubmitError('')
    setShowOtp(true)
  }

  const handleVerify = async () => {
    if (otp.length !== 6) return

    try {
      await createRequest({
        applicantName: form.name,
        applicantEmail: form.email,
        applicantIdNumber: form.idNumber,
        applicantCourseSection: form.course,
        applicantInstructorName: form.instructor,
        reason: form.reason,
        startAt: `${form.date}T${form.startTime}:00.000Z`,
        endAt: `${form.date}T${form.endTime}:00.000Z`,
        equipmentItems: selectedItems.map(item => ({ equipmentId: item.id, quantity: quantities[item.id] || 1 })),
      })

      setShowOtp(false)
      setSubmitted(true)
    } catch (error) {
      setSubmitError(error.message || 'Unable to submit request.')
      setShowOtp(false)
    }
  }

  const handleClear = () => {
    setForm({ name: '', email: '', idNumber: '', course: '', instructor: '', reason: '', date: '', startTime: '', endTime: '' })
    setSelected(new Set())
    setErrors({})
    setSubmitError('')
  }

  if (submitted) {
    return (
      <div className="public-layout">
        <div className="public-header">
          <div className="public-logo">LendIT</div>
        </div>
        <div className="center-page">
          <div className="success-card">
            <div className="success-icon">✓</div>
            <h2>Request Submitted!</h2>
            <p>Your equipment borrow request has been submitted successfully. You will be notified once it has been reviewed.</p>
            <button className="btn btn-primary" onClick={() => { setSubmitted(false); handleClear() }}>Submit Another Request</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="public-layout">
      <div className="public-header">
        <div className="public-title-block">
          <h1>Equipment Borrow Request</h1>
          <p>Please fill out the request form below.</p>
        </div>
        <div className="public-logo">LendIT</div>
      </div>

      {/* Selected items will appear at top of the form column */}

      <div className="request-layout">
        <div className="request-equipment-panel surface-card">
          <div className="equipment-panel-header">
            <span>Pic</span>
            <span>ID</span>
            <span>Name</span>
            <span>Avail</span>
            <span>Qty</span>
          </div>
          <div className="equipment-scroll">
            {sortedEquipment.map(item => {
              const isSelected = selected.has(item.id)
              const isDisabled = item.availableQuantity <= 0
              return (
                <div
                  key={item.id}
                  className={`equipment-panel-item ${isDisabled ? 'disabled' : ''}`}
                  onClick={() => { if (!isDisabled) toggleItem(item.id) }}
                  role="button"
                >
                  <div className="equipment-img">{item.imageUrl ? <img src={item.imageUrl} alt={item.name} style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 6 }} /> : <span>📷</span>}</div>
                  <span className="equipment-meta">{item.itemId}</span>
                  <span className="equipment-name">{item.name} <small>({equipmentTypeLabel(item.type)})</small></span>
                  <span className={item.availableQuantity > 0 ? 'status-approved' : 'status-rejected'}>{item.availableQuantity}</span>
                  <div>
                    {isDisabled ? (
                      <div className="toggle-box small" style={{ opacity: 0.5 }}>—</div>
                    ) : isSelected ? (
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input
                          type="number"
                          min={1}
                          max={item.availableQuantity}
                          value={quantities[item.id] || 1}
                          onClick={e => e.stopPropagation()}
                          onChange={e => setQuantities(q => ({ ...q, [item.id]: Math.max(1, Math.min(item.availableQuantity, Number(e.target.value) || 1)) }))}
                          className="form-control"
                          style={{ width: 72 }}
                        />
                        <button onClick={(e) => { e.stopPropagation(); toggleItem(item.id) }} className="icon-btn" title="Remove selection">
                          <X />
                        </button>
                      </div>
                    ) : (
                      <div className={`toggle-box small ${isSelected ? 'checked' : ''}`}>{isSelected && '✓'}</div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="request-form-section">
          {selectedItems.length > 0 && (
            <div className="selected-box" style={{ marginBottom: 12 }}>
              <div className="selected-box-title">Selected Items ({selectedItems.length})</div>
              <div className="selected-items-list">
                {selectedItems.map(item => (
                  <span key={item.id} className="selected-item-chip">
                    <span className="chip-label" onClick={() => toggleItem(item.id)} title="Click to remove">{item.name} x {quantities[item.id] || 1}</span>
                    <button className="chip-remove" onClick={(e) => { e.stopPropagation(); toggleItem(item.id) }} aria-label="Remove">×</button>
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="surface-card request-form-card">
            <div className="form-grid-one">
              <div>
                <div className="form-group">
                  <label>Applicant Name:</label>
                  <input className="input-underline" placeholder="Enter Full Name" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} />
                  {errors.name && <span className="field-error">{errors.name}</span>}
                </div>
                <div className="form-group">
                  <label>EVSU Email:</label>
                  <input className="input-underline" placeholder="Enter EVSU Email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} />
                  {errors.email && <span className="field-error">{errors.email}</span>}
                </div>
                <div className="form-group">
                  <label>ID Number:</label>
                  <input className="input-underline" placeholder="20XX-XXXXX" value={form.idNumber} onChange={event => setForm({ ...form, idNumber: event.target.value })} />
                  {errors.idNumber && <span className="field-error">{errors.idNumber}</span>}
                </div>
                <div className="form-group">
                  <label>Course & Section:</label>
                  <select className="input-underline" value={form.course} onChange={event => setForm({ ...form, course: event.target.value })}>
                    <option value="">Select Course</option>
                    {courses.map(course => <option key={course} value={course}>{course}</option>)}
                  </select>
                  {errors.course && <span className="field-error">{errors.course}</span>}
                </div>
                <div className="form-group">
                  <label>Instructor:</label>
                  <input className="input-underline" placeholder="Leave blank if you are the instructor" value={form.instructor} onChange={event => setForm({ ...form, instructor: event.target.value })} />
                </div>
              </div>

              <div>
                <div className="form-group">
                  <label>Date:</label>
                  <input className="input-underline" type="date" value={form.date} onChange={event => setForm({ ...form, date: event.target.value })} />
                  {errors.date && <span className="field-error">{errors.date}</span>}
                </div>
                <div className="form-group">
                  <label>Schedule:</label>
                  <div className="time-row">
                    <input type="time" value={form.startTime} onChange={event => setForm({ ...form, startTime: event.target.value })} />
                    <span>to</span>
                    <input type="time" value={form.endTime} onChange={event => setForm({ ...form, endTime: event.target.value })} />
                  </div>
                  {(errors.startTime || errors.endTime) && <span className="field-error">Required</span>}
                </div>
                <div className="form-group">
                  <label>Reason:</label>
                  <textarea className="input-underline request-textarea" rows={3} value={form.reason} onChange={event => setForm({ ...form, reason: event.target.value })} />
                  {errors.reason && <span className="field-error">{errors.reason}</span>}
                </div>
              </div>
            </div>

            <div className="request-actions-row">
              <div />
              <div className="action-buttons-right">
                <button className="btn btn-outline" onClick={handleClear}>CLEAR</button>
                <button className="btn btn-primary" onClick={handleSubmit}>SUBMIT REQUEST</button>
              </div>
            </div>

            {errors.equipment && <div className="field-error field-error-block">{errors.equipment}</div>}
            {submitError && <div className="inline-error">{submitError}</div>}
          </div>
        </div>
      </div>

      {showOtp && (
        <div className="modal-overlay">
          <div className="modal modal-small otp-modal">
            <div className="otp-modal-header">
              <div>
                <div className="otp-modal-kicker">Email Verification</div>
                <h3>Verify EVSU Email</h3>
              </div>
              <button className="close-btn otp-close" onClick={() => setShowOtp(false)} aria-label="Close verification modal">
                <X />
              </button>
            </div>
            <div className="otp-modal-body">
              <p className="otp-helper">Enter the 6-digit code sent to your EVSU email to continue.</p>
              <div className="otp-input-wrap">
                <input
                  className="form-control otp-input"
                  placeholder="000000"
                  value={otp}
                  onChange={event => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                />
              </div>
            </div>
            <div className="otp-modal-footer">
              <button className="btn btn-outline otp-secondary" onClick={() => setShowOtp(false)}>Cancel</button>
              <button className="btn btn-primary otp-primary" onClick={handleVerify} disabled={otp.length !== 6}>
                <SquareCheck /> Verify Code
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
