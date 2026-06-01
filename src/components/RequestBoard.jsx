import React, { useEffect, useMemo, useState, useRef } from 'react'
import { ArrowUpDown, CalendarDays, ChevronDown, CircleCheck, CircleX, Search, X } from 'lucide-react'
import Sidebar from './Sidebar.jsx'
import ConfirmModal from './ConfirmModal.jsx'
import LoadingButton from './LoadingButton.jsx'
import {
  approveRequest,
  completeRequest,
  listRequests,
  rejectRequest,
} from '../api/backendClient.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import {
  formatDateLong,
  formatDateShort,
  matchRequestSearch,
  requestStatusClass,
  requestStatusLabel,
  sortRequests,
  withinDateRange,
} from '../utils/requestUtils.js'

const defaultSortOptions = [
  { key: 'latest', label: 'Latest First' },
  { key: 'status', label: 'Status Type' },
]

const pendingSortOptions = [
  { key: 'createdAt', label: 'Submitted (Oldest)' },
  { key: 'startAt', label: 'Date Needed (Latest)' },
]

const defaultDateRange = {
  start: '',
  end: '',
}

const defaultStatusOptions = [
  { key: 'all', label: 'All Statuses' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'completed', label: 'Completed' },
]

function buildRequestTimeline(request) {
  const timeline = []

  if (request?.createdAt) {
    timeline.push({
      label: 'Submitted At',
      value: request.createdAt,
      tone: 'submitted',
    })
  }

  if (request?.processedAt) {
    const processedLabel = request.status === 'rejected'
      ? 'Rejected At'
      : 'Approved At'

    timeline.push({
      label: processedLabel,
      value: request.processedAt,
      tone: request.status === 'rejected' ? 'rejected' : 'approved',
    })
  }

  if (request?.completedAt) {
    timeline.push({
      label: 'Completed At',
      value: request.completedAt,
      tone: 'completed',
    })
  }

  return timeline
}

export default function RequestBoard({
  title,
  mode = 'history',
  scope = 'all',
  sidebarRole = null,
  hideSortToggle = false,
  fixedSort = null,
  enablePagination = false,
  statusFilterOptions = defaultStatusOptions,
}) {
  const pageSize = 20
  const sortOptions = fixedSort ? [fixedSort] : (mode === 'pending' ? pendingSortOptions : defaultSortOptions)
  const [requests, setRequests] = useState([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [modalMode, setModalMode] = useState('view')
  const [personnel, setPersonnel] = useState('')
  const [remarks, setRemarks] = useState('')
  const [showDateFilter, setShowDateFilter] = useState(false)
  const [dateRange, setDateRange] = useState(defaultDateRange)
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [showStatusFilter, setShowStatusFilter] = useState(false)
  const [sortIndex, setSortIndex] = useState(0)
  const [busy, setBusy] = useState(false)
  const [loadingRequests, setLoadingRequests] = useState(true)
  const [error, setError] = useState('')
  const [userRole, setUserRole] = useState(sidebarRole)
  const [currentUser, setCurrentUser] = useState(null)
  const [confirmAction, setConfirmAction] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [toast, setToast] = useState({ message: '', type: 'success' })

  const { user: authUser } = useAuth()

  useEffect(() => {
    if (!toast.message) return undefined
    const timer = setTimeout(() => setToast({ message: '', type: 'success' }), 4000)
    return () => clearTimeout(timer)
  }, [toast.message])

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
  }

  useEffect(() => {
    setSortIndex(0)
  }, [mode, scope, fixedSort])

  useEffect(() => {
    setCurrentPage(1)
  }, [enablePagination, mode, scope, search, dateRange.start, dateRange.end, selectedStatus, sortIndex, fixedSort])

  useEffect(() => {
    let mounted = true
    setLoadingRequests(true)
    setError('')

    listRequests()
      .then(data => {
        if (!mounted) return
        setRequests(data)
      })
      .catch(err => {
        if (!mounted) return
        setError(err?.message || 'Unable to load requests right now.')
      })
      .finally(() => {
        if (!mounted) return
        setLoadingRequests(false)
      })

    if (!sidebarRole) {
      if (mounted && authUser) {
        setUserRole(authUser.roleKey)
        setCurrentUser(authUser)
      }
    } else {
      if (mounted && authUser) setCurrentUser(authUser)
    }

    return () => {
      mounted = false
    }
  }, [sidebarRole, authUser])

  const visibleRequests = useMemo(() => {
    const statusFilter = scope === 'pending'
      ? ['pending']
      : scope === 'approved'
        ? ['approved']
        : scope === 'handled'
          ? ['approved', 'rejected', 'completed']
          : null
    const ownHistoryOnly = mode === 'history' && sidebarRole === 'multimedia-admin' && currentUser?.id
    const selectedStatusFilter = selectedStatus && selectedStatus !== 'all' ? selectedStatus : null

    const filtered = requests
      .filter(request => (statusFilter ? statusFilter.includes(request.status) : true))
      .filter(request => (selectedStatusFilter ? request.status === selectedStatusFilter : true))
      .filter(request => {
        if (!ownHistoryOnly) return true
        const allowed = scope === 'handled' ? ['approved', 'rejected', 'completed'] : ['approved', 'rejected']
        return allowed.includes(request.status) && request.processedByAdminId === currentUser.id
      })
      .filter(request => matchRequestSearch(request, search))
      .filter(request => withinDateRange(request, dateRange))

    if (mode === 'pending') {
      const pendingKey = sortOptions[sortIndex].key
      const pendingDir = pendingKey === 'createdAt' ? 'asc' : 'desc'
      return sortRequests(filtered, pendingKey, pendingDir)
    }

    if (fixedSort) {
      return sortRequests(filtered, fixedSort.key, fixedSort.direction || 'asc')
    }

    if (sortOptions[sortIndex].key === 'status') {
      const statusOrder = { pending: 0, approved: 1, rejected: 2, completed: 3 }
      return [...filtered].sort((left, right) => {
        const leftRank = statusOrder[left.status] ?? 99
        const rightRank = statusOrder[right.status] ?? 99
        if (leftRank !== rightRank) return leftRank - rightRank

        // Keep latest requests first inside each status bucket.
        const leftCreated = new Date(left.createdAt || 0).getTime()
        const rightCreated = new Date(right.createdAt || 0).getTime()
        return rightCreated - leftCreated
      })
    }

    return sortRequests(filtered, 'createdAt', 'desc')
  }, [currentUser?.id, dateRange, mode, requests, scope, search, selectedStatus, sidebarRole, sortIndex, sortOptions])

  const totalPages = enablePagination ? Math.max(1, Math.ceil(visibleRequests.length / pageSize)) : 1
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const startIndex = (safeCurrentPage - 1) * pageSize
  const pagedRequests = enablePagination ? visibleRequests.slice(startIndex, startIndex + pageSize) : visibleRequests
  const hideApplicantId = sidebarRole === 'equipment-admin'

  useEffect(() => {
    if (!enablePagination) return
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, enablePagination, totalPages])

  const refresh = async (keepSelection = true) => {
    setLoadingRequests(true)
    const data = await listRequests()
    setRequests(data)
    setLoadingRequests(false)
    if (!keepSelection) {
      setSelected(null)
    }
  }

  const openRequest = (request, nextMode = 'view') => {
    setSelected(request)
    setModalMode(nextMode)
    setPersonnel(request.assignedPersonnel || '')
    setRemarks(nextMode === 'return' ? request.completionRemarks || '' : '')
    setConfirmAction(null)
    setError('')
  }

  const personnelError = error === 'Assigned personnel is required for this request.' ? error : ''
  const pageError = error && !personnelError ? error : ''
  const personnelRef = useRef(null)

  const handleAction = async (action) => {
    if (!selected) return

    try {
      console.debug('handleAction start', { action, selectedId: selected?.id, personnel })
      setBusy(true)
      setError('')

      if (action === 'approve') {
        console.debug('calling approveRequest', { id: selected.id, personnel })
        await approveRequest(selected.id, { assignedPersonnel: personnel })
      }

      if (action === 'reject') {
        console.debug('calling rejectRequest', { id: selected.id })
        await rejectRequest(selected.id)
      }

      if (action === 'complete') {
        await completeRequest(selected.id, remarks)
      }

      await refresh(false)
      setPersonnel('')
      setRemarks('')
      if (action === 'approve' || action === 'reject') {
        setConfirmAction(null)
        setSelected(null)
      }
    } catch (err) {
      if (action === 'approve' && err.status === 409) {
        showToast(
          err.message
            ? `${err.message} The request has been rejected.`
            : 'Equipment is no longer available for this schedule. The request has been rejected.',
          'error',
        )
        setError('')
        setConfirmAction(null)
        setSelected(null)
        await refresh(false)
      } else {
        setError(err.message || 'Something went wrong.')
        if (err.status === 409) {
          await refresh(false)
        }
      }
    } finally {
      setBusy(false)
    }
  }

  const toggleSort = () => {
    if (fixedSort) return
    setSortIndex(index => (index + 1) % sortOptions.length)
  }

  const sortLabel = sortOptions[sortIndex].label
  const dateLabel = `${dateRange.start ? formatDateShort(`${dateRange.start}T00:00:00.000Z`) : 'Any'} - ${dateRange.end ? formatDateShort(`${dateRange.end}T00:00:00.000Z`) : 'Any'}`
  const selectedStatusLabel = statusFilterOptions.find(option => option.key === selectedStatus)?.label || 'All Statuses'

  const columns = mode === 'pending'
    ? ['Applicant', 'Date Needed', 'Submitted', 'Review']
    : mode === 'return'
      ? ['Applicant', 'Date Needed', 'Approved', 'No. Items', 'Details', 'Return']
      : ['Applicant', 'Date Needed', 'Submitted', 'No. Items', 'Status', 'Items']

  const selectedTimeline = selected ? buildRequestTimeline(selected) : []

  const emptyMessage = mode === 'pending'
    ? 'No pending requests'
    : mode === 'return'
      ? 'No approved requests to return'
      : 'No requests found'

  return (
    <div className="app-layout">
      {userRole && <Sidebar role={userRole} />}
      <main className="main-content main-content-wide">
        <div className="page-topbar page-topbar-stacked">
          <div>
            <h1 className="page-title">{title}</h1>
          </div>

          <div className="toolbar toolbar-wrap">
            <div className="search-input">
              <Search />
              <input placeholder="Search requests..." value={search} onChange={event => setSearch(event.target.value)} />
            </div>

            <div className="filter-group">
              {mode === 'history' && (
                <div style={{ position: 'relative' }}>
                  <button className="filter-btn" onClick={() => setShowStatusFilter(value => !value)}>
                    <CircleCheck />
                    {selectedStatusLabel}
                    <ChevronDown />
                  </button>

                  {showStatusFilter && (
                    <div className="filter-popover">
                      {statusFilterOptions.map(option => (
                        <button
                          key={option.key}
                          className="filter-popover-option"
                          type="button"
                          onClick={() => {
                            setSelectedStatus(option.key)
                            setShowStatusFilter(false)
                          }}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button className="filter-btn" onClick={() => setShowDateFilter(value => !value)}>
                <CalendarDays />
                {dateLabel}
                <ChevronDown />
              </button>

              {!hideSortToggle && (
                <button className="filter-btn" onClick={toggleSort}>
                  <ArrowUpDown />
                  {sortLabel}
                </button>
              )}

              {showDateFilter && (
                <div className="filter-popover">
                  <label>
                    Start date
                    <input type="date" value={dateRange.start} onChange={event => setDateRange(prev => ({ ...prev, start: event.target.value }))} />
                  </label>
                  <label>
                    End date
                    <input type="date" value={dateRange.end} onChange={event => setDateRange(prev => ({ ...prev, end: event.target.value }))} />
                  </label>
                  <div className="filter-popover-actions">
                    <button className="btn btn-outline btn-sm" onClick={() => setDateRange({ start: '', end: '' })}>Clear</button>
                    <button className="btn btn-primary btn-sm" onClick={() => setShowDateFilter(false)}>Apply</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                {columns.map(column => <th key={column}>{column}</th>)}
              </tr>
            </thead>
            <tbody>
              {loadingRequests ? (
                <tr>
                  <td colSpan={columns.length} className="table-loading-cell">
                    <span className="table-loading-content">
                      <span className="table-loading-spinner" aria-hidden="true" />
                      <span>Loading requests...</span>
                    </span>
                  </td>
                </tr>
              ) : pagedRequests.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} style={{ textAlign: 'center', color: '#9a8979', padding: 32 }}>
                    {emptyMessage}
                  </td>
                </tr>
              ) : pagedRequests.map(request => (
                <tr key={request.id}>
                  <td>{request.applicantName}</td>
                  <td>{formatDateLong(request.startAt)}</td>
                  {mode !== 'pending' && mode !== 'return' && <td>{formatDateLong(request.createdAt)}</td>}
                  {mode !== 'pending' && mode !== 'return' && <td>{request.equipmentSummary.reduce((sum, item) => sum + Number(item.quantity || 0), 0)} Items</td>}
                  {mode !== 'pending' && mode !== 'return' && <td><span className={requestStatusClass(request.status)}>{requestStatusLabel(request.status)}</span></td>}
                  {mode !== 'pending' && mode !== 'return' && (
                    <td>
                      <button className="btn btn-danger btn-sm" onClick={() => openRequest(request)}>View</button>
                    </td>
                  )}

                  {mode === 'pending' && <td>{formatDateLong(request.createdAt)}</td>}
                  {mode === 'pending' && <td><button className="btn btn-danger btn-sm" onClick={() => openRequest(request)}>Review</button></td>}

                  {/* Approver name is shown only in the request modal when opened in 'view' mode */}
                  {mode === 'return' && <td>{request.equipmentSummary.reduce((sum, item) => sum + Number(item.quantity || 0), 0)} Items</td>}
                  {mode === 'return' && <td><button className="btn btn-outline btn-sm" onClick={() => openRequest(request, 'view')}>View Details</button></td>}
                  {mode === 'return' && <td><button className="btn btn-primary btn-sm" onClick={() => openRequest(request, 'return')}>Return Item</button></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {enablePagination && !loadingRequests && visibleRequests.length > 0 && (
          <div className="pagination-bar">
            <div className="pagination-info">
              Showing {startIndex + 1}-{Math.min(startIndex + pageSize, visibleRequests.length)} of {visibleRequests.length}
            </div>
            <div className="pagination-controls">
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                disabled={safeCurrentPage === 1}
              >
                Previous
              </button>
              <span className="pagination-page">
                Page {safeCurrentPage} of {totalPages}
              </span>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                disabled={safeCurrentPage === totalPages}
              >
                Next
              </button>
            </div>
          </div>
        )}

        {pageError && <div className="inline-error">{pageError}</div>}
      </main>

      {selected && (
        <div className="modal-overlay">
          <div className="modal modal-wide">
            <div className="modal-header">
              <div className="modal-header-left">
                <span className="request-pill">{selected.requestId}</span>
                {selected.applicantName}
              </div>
              <button className="icon-btn" onClick={() => setSelected(null)}><X /></button>
            </div>

            <div className="modal-body">
              {mode === 'return' && modalMode === 'return' ? (
                <>
                  <div className="detail-grid">
                    <div className="detail-field">
                      <label>Borrowed By</label>
                      <p>{selected.applicantName}</p>
                    </div>
                  </div>

                  <hr className="detail-divider" />

                  <div className="detail-field detail-block">
                    <label>Items Borrowed</label>
                    <div className="selected-items-list">
                      {selected.equipmentSummary.map(item => (
                        <span key={`${item.equipmentId}-${item.quantity}`} className="item-tag" title={`${item.name} x ${item.quantity}`}>
                          {item.name} x {item.quantity}
                        </span>
                      ))}
                    </div>
                  </div>

                  <hr className="detail-divider" />
                  <div className="detail-field">
                    <label>Remarks</label>
                    <textarea className="form-control" value={remarks} onChange={event => setRemarks(event.target.value)} placeholder="Add return remarks (e.g., Good condition, complete accessories, no visible damage)." />
                  </div>
                </>
              ) : (
                <>
                  <div className="detail-grid">
                    {!hideApplicantId && <div className="detail-field"><label>Applicant ID</label><p>{selected.applicantIdNumber}</p></div>}
                    <div className="detail-field"><label>Date Needed</label><p>{formatDateLong(selected.startAt)}</p></div>
                    <div className="detail-field"><label>Applicant Name</label><p>{selected.applicantName}</p></div>
                    <div className="detail-field"><label>Return Date</label><p>{formatDateLong(selected.endAt)}</p></div>
                    <div className="detail-field"><label>Course & Section</label><p>{selected.applicantCourseSection}</p></div>
                    <div className="detail-field"><label>EVSU Email</label><p>{selected.applicantEmail}</p></div>
                    <div className="detail-field"><label>Assigned Personnel</label><p>{selected.assignedPersonnel && String(selected.assignedPersonnel).trim() ? selected.assignedPersonnel : '—'}</p></div>
                    <div className="detail-field detail-block"><label>Reason</label><p className="italic">{selected.reason}</p></div>
                  </div>

                  <hr className="detail-divider" />

                  <div className="detail-field detail-block">
                    <label>Timeline</label>
                    <div className="request-timeline">
                      {selectedTimeline.map(step => (
                        <div key={`${step.label}-${step.value}`} className={`timeline-pill timeline-pill-${step.tone}`}>
                          <span className="timeline-pill-label">{step.label}</span>
                          <span className="timeline-pill-value">{formatDateLong(step.value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <hr className="detail-divider" />

                  <div className="detail-field detail-block">
                    <label>Equipment Borrowed</label>
                    <div className="selected-items-list">
                      {selected.equipmentSummary.map(item => (
                        <span key={`${item.equipmentId}-${item.quantity}`} className="item-tag">
                          {item.name} x {item.quantity}
                        </span>
                      ))}
                    </div>
                  </div>

                  {selected.status === 'completed' && selected.completionRemarks && (
                    <>
                      <hr className="detail-divider" />
                      <div className="detail-field detail-block">
                        <label>Remarks</label>
                        <p>{selected.completionRemarks}</p>
                      </div>
                    </>
                  )}

                  {mode === 'pending' && userRole !== 'equipment-admin' && (
                    <>
                      <hr className="detail-divider" />
                      <div className="detail-field">
                        <label>Personnel Name/s {selected.requiresPersonnel ? '(required)' : '(optional)'}</label>
                        <div className="personnel-input-wrapper">
                          <input
                            placeholder="Enter personnel names"
                              ref={personnelRef}
                              value={personnel}
                              onChange={event => {
                                const v = event.target.value
                                setPersonnel(v)
                                if (personnelError) setError('')
                              }}
                          />
                        </div>
                        {personnelError && <div className="field-error" style={{ marginTop: 6 }}>{personnelError}</div>}
                      </div>
                    </>
                  )}
                </>
              )}
            </div>

            <div className="modal-footer">
              <div>
                {modalMode === 'view' && selected.status === 'rejected' && (
                  <>
                    <span className="rejected-label">REJECTED</span>
                    {selected.processedByName && selected.processedByName !== '--' && <span className="status-by"> by {selected.processedByName}</span>}
                  </>
                )}

                {modalMode === 'view' && selected.status === 'approved' && (
                  <>
                    <span className="approved-label">APPROVED</span>
                    {selected.processedByName && selected.processedByName !== '--' && <span className="status-by"> by {selected.processedByName}</span>}
                  </>
                )}

                {modalMode === 'view' && selected.status === 'completed' && (
                  <>
                    <span className="approved-label">APPROVED</span>
                    {selected.processedByName && selected.processedByName !== '--' && <span className="status-by"> by {selected.processedByName}</span>}
                  </>
                )}
              </div>

              <div className="modal-footer-right">
                {mode === 'pending' && userRole !== 'equipment-admin' && !confirmAction && (
                  <>
                    <button className="btn btn-danger" onClick={() => setConfirmAction('reject')} disabled={busy}>
                      <CircleX /> Reject
                    </button>
                    <button
                      className="btn btn-success"
                      onClick={() => {
                        if (selected?.requiresPersonnel && !(personnel && personnel.trim())) {
                          setError('Assigned personnel is required for this request.')
                          try {
                            personnelRef.current?.focus()
                          } catch (e) {}
                          return
                        }
                        setConfirmAction('approve')
                      }}
                      disabled={busy}
                    >
                      <CircleCheck /> Approve
                    </button>
                  </>
                )}

                {mode === 'return' && modalMode === 'return' && (
                  <>
                    <button className="btn btn-outline" onClick={() => setSelected(null)}>
                      Close
                    </button>
                    <button className="btn btn-success" onClick={() => setConfirmAction('complete')} disabled={busy}>
                      Mark Returned
                    </button>
                  </>
                )}

                {!(mode === 'return' && modalMode === 'return') && (
                  <button className="btn btn-outline" onClick={() => setSelected(null)}>
                    Close
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(selected && confirmAction === 'approve')}
        title="Approve Request"
        message={selected ? `Approve ${selected.requestId} and assign the requested equipment for this schedule?` : ''}
        confirmLabel="Approve"
        onConfirm={() => handleAction('approve')}
        onCancel={() => setConfirmAction(null)}
      />

      <ConfirmModal
        open={Boolean(selected && confirmAction === 'reject')}
        title="Reject Request"
        message={selected ? `Are you sure you want to reject ${selected.requestId}? This cannot be undone.` : ''}
        confirmLabel="Reject"
        danger
        onConfirm={() => handleAction('reject')}
        onCancel={() => setConfirmAction(null)}
      />

      <ConfirmModal
        open={Boolean(selected && confirmAction === 'complete')}
        title="Confirm Return"
        message={selected ? `Mark equipment for ${selected.requestId} as returned?` : ''}
        confirmLabel="Confirm Return"
        onConfirm={async () => {
          await handleAction('complete')
          setConfirmAction(null)
        }}
        onCancel={() => setConfirmAction(null)}
      />

      {toast.message && (
        <div
          className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}
          role={toast.type === 'error' ? 'alert' : 'status'}
          aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
        >
          <span className="toast-dot" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  )
}
