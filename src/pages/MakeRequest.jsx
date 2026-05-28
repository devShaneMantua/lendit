import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { SquareCheck, X } from 'lucide-react'
import { createRequest, listEquipment, sendOtp, verifyOtp, listCourses } from '../../fake-backend/api.js'
import { equipmentTypeLabel, formatDateShort } from '../utils/requestUtils.js'

const idNumberPattern = /^\d{4}-\d{5}$/

const createInitialForm = () => ({
  name: '', email: '', idNumber: '', course: '', instructor: '', reason: '', date: '', startTime: '', endTime: '', requiresPersonnel: false,
})

export default function MakeRequest() {
  const [equipment, setEquipment] = useState([])
  const [selected, setSelected] = useState(new Set())
  const [courses, setCourses] = useState([])
  const [showCourseDropdown, setShowCourseDropdown] = useState(false)
  const [form, setForm] = useState(createInitialForm)
  const [quantities, setQuantities] = useState({})
  const [showOtp, setShowOtp] = useState(false)
  const [otp, setOtp] = useState('')
  const [sendingOtp, setSendingOtp] = useState(false)
  const [demoCode, setDemoCode] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [showClearConfirm, setShowClearConfirm] = useState(false)

  useEffect(() => {
    listEquipment().then(setEquipment)
    listCourses().then(list => setCourses(Array.isArray(list) ? list : []))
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
    else if (!idNumberPattern.test(form.idNumber.trim())) errs.idNumber = 'Use the YYYY-XXXXX format'
    if (!form.course) errs.course = 'Required'
    if (!form.reason.trim()) errs.reason = 'Required'
    if (!form.date) errs.date = 'Required'
    if (!form.startTime) errs.startTime = 'Start time is required'
    if (!form.endTime) errs.endTime = 'End time is required'
    else if (form.startTime && form.endTime && form.endTime <= form.startTime) errs.endTime = 'End time must be after start time'
    if (selected.size === 0) errs.equipment = 'Select at least one item'
    return errs
  }

  const handleSubmit = async () => {
    const errs = validate()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    setErrors({})
    setSubmitError('')
    setSendingOtp(true)
    try {
      const resp = await sendOtp(form.email)
      setDemoCode(resp?.code || '')
      setShowOtp(true)
    } catch (err) {
      setSubmitError(err.message || 'Unable to send verification code.')
    } finally {
      setSendingOtp(false)
    }
  }

  const handleVerify = async () => {
    if (otp.length !== 6) return

    try {
      await verifyOtp(form.email, otp)

      await createRequest({
        applicantName: form.name,
        applicantEmail: form.email,
        applicantIdNumber: form.idNumber,
        applicantCourseSection: form.course,
        applicantInstructorName: form.instructor,
        requiresPersonnel: form.requiresPersonnel,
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
    setForm(createInitialForm())
    setSelected(new Set())
    setErrors({})
    setSubmitError('')
    setShowClearConfirm(false)
  }

  const confirmClear = () => {
    handleClear()
  }

  if (submitted) {
    return (
      <div className="public-layout">
        <div className="public-header">
          <div className="public-logo"><img src="/images/lendit_logo.png" alt="LendIT" /></div>
        </div>
        <div className="center-page">
          <div className="success-card">
            <div className="success-icon">✓</div>
            <h2>Request Submitted!</h2>
            <p>Your equipment borrow request has been submitted successfully.</p>
            <button className="btn btn-primary" onClick={() => { setSubmitted(false); handleClear() }}>Okay</button>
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
        <Link to="/" className="public-logo"><img src="/images/lendit_logo.png" alt="LendIT" /></Link>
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
                    <span className="chip-label" onClick={() => toggleItem(item.id)} title={`${item.name} x ${quantities[item.id] || 1}`}>{item.name} x {quantities[item.id] || 1}</span>
                    <button className="chip-remove" onClick={(e) => { e.stopPropagation(); toggleItem(item.id) }} aria-label="Remove">×</button>
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="surface-card request-form-card">
            <div className="form-group request-personnel-toggle" style={{ marginBottom: 18 }}>
              <div className="personnel-box">
                <label>
                  <input
                    type="checkbox"
                    checked={form.requiresPersonnel}
                    onChange={event => setForm({ ...form, requiresPersonnel: event.target.checked })}
                  />
                  <span className="request-personnel-copy">Need multimedia personnel to handle the equipment</span>
                </label>
              </div>
            </div>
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
                  <div className="course-select-wrapper">
                    <input
                      className="input-underline course-select-input"
                      placeholder="e.g. BSIT-3A"
                      value={form.courseQuery !== undefined ? form.courseQuery : form.course}
                      onChange={e => {
                        const q = e.target.value
                        setForm(prev => ({ ...prev, courseQuery: q }))
                        setShowCourseDropdown(true)
                      }}
                      onFocus={() => setShowCourseDropdown(true)}
                      onBlur={() => setTimeout(() => setShowCourseDropdown(false), 150)}
                    />

                    {showCourseDropdown && (
                      <div className="course-dropdown">
                        {courses && courses.length > 0 ? (
                          courses
                            .filter(c => String(c).toLowerCase().includes(String(form.courseQuery || form.course || '').toLowerCase()))
                            .slice(0, 300)
                            .map(c => (
                              <div
                                key={c}
                                className="course-item"
                                onMouseDown={(ev) => { ev.preventDefault(); setForm(prev => ({ ...prev, course: c, courseQuery: c })); setShowCourseDropdown(false) }}
                              >
                                {c}
                              </div>
                            ))
                        ) : (
                          <div className="course-item">No courses</div>
                        )}
                      </div>
                    )}
                  </div>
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
                    <div className="time-field">
                      <span className="time-field-label">Borrow time</span>
                      <input className="time-input" type="time" value={form.startTime} onChange={event => setForm({ ...form, startTime: event.target.value })} />
                      {errors.startTime && <span className="field-error">{errors.startTime}</span>}
                    </div>
                    <div className="time-divider">
                      <span>to</span>
                    </div>
                    <div className="time-field">
                      <span className="time-field-label">Return time</span>
                      <input className="time-input" type="time" value={form.endTime} onChange={event => setForm({ ...form, endTime: event.target.value })} />
                      {errors.endTime && <span className="field-error">{errors.endTime}</span>}
                    </div>
                  </div>
                  <div className="schedule-hint"></div>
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
                <button className="btn btn-outline" onClick={() => setShowClearConfirm(true)}>CLEAR</button>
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

      {showClearConfirm && (
        <div className="modal-overlay">
          <div className="modal modal-small">
            <div className="modal-header">
              <div className="modal-header-left">Clear Form</div>
              <button className="icon-btn" onClick={() => setShowClearConfirm(false)} aria-label="Close clear confirmation">
                <X />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ margin: 0, color: 'var(--text-gray)' }}>This will remove all selected equipment and reset the form. Continue?</p>
            </div>
            <div className="modal-footer">
              <div />
              <div className="modal-footer-right">
                <button className="btn btn-outline" onClick={() => setShowClearConfirm(false)}>Cancel</button>
                <button className="btn btn-danger" onClick={confirmClear}>Clear</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
