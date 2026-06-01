import React from 'react'
import Sidebar from '../../components/Sidebar.jsx'
import ConfirmModal from '../../components/ConfirmModal.jsx'
import LoadingButton from '../../components/LoadingButton.jsx'
import { listAuditLogs, clearAuditLogs, listAdmins } from '../../api/backendClient.js'

export default function AuditLogs() {
  const [logs, setLogs] = React.useState([])
  const [admins, setAdmins] = React.useState([])
  const [loading, setLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState('')
  const [confirmOptions, setConfirmOptions] = React.useState({ open: false })
  const [page, setPage] = React.useState(1)
  const [clearingLogs, setClearingLogs] = React.useState(false)
  const pageSize = 20

  const load = async () => {
    setLoading(true)
    setLoadError('')
    try {
      const [a, l] = await Promise.all([listAdmins(), listAuditLogs()])
      setAdmins(a || [])
      setLogs(l || [])
    } catch (e) {
      setAdmins([])
      setLogs([])
      setLoadError(e?.message || 'Unable to load audit logs right now.')
    } finally {
      setLoading(false)
    }
  }

  React.useEffect(() => { load() }, [])

  const handleClear = async () => {
    setConfirmOptions({
      open: true,
      title: 'Clear Audit Logs',
      message: 'Clear all audit logs? This action cannot be undone.',
      confirmLabel: 'Clear',
      danger: true,
      onConfirm: async () => {
        try {
          setClearingLogs(true)
          await clearAuditLogs()
          await load()
        } catch (e) {
          console.error(e)
        } finally {
          setClearingLogs(false)
          setConfirmOptions({ open: false })
        }
      },
      onCancel: () => setConfirmOptions({ open: false }),
    })
  }

  const getUserName = (id) => {
    const a = admins.find(x => x.id === id)
    return a ? a.username || `#${id}` : id ? `#${id}` : 'System'
  }

  // Pagination helpers (fixed page size)
  const total = Array.isArray(logs) ? logs.length : 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const currentPage = Math.min(Math.max(1, page), totalPages)
  const startIndex = (currentPage - 1) * pageSize
  const endIndex = Math.min(total, startIndex + pageSize)
  const visibleLogs = Array.isArray(logs) ? logs.slice(startIndex, endIndex) : []

  React.useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [totalPages])

  const getPageNumbers = (cur, totalP) => {
    const delta = 2
    const range = []
    const left = Math.max(1, cur - delta)
    const right = Math.min(totalP, cur + delta)
    for (let i = left; i <= right; i++) range.push(i)
    if (left > 2) range.unshift('...')
    if (left > 1) range.unshift(1)
    if (right < totalP - 1) range.push('...')
    if (right < totalP) range.push(totalP)
    return range
  }

  return (
    <div className="app-layout">
      <Sidebar role="system-admin" />
      <main className="main-content">
        <div className="page-topbar page-topbar-stacked">
          <div>
            <h1 className="page-title">Audit Logs</h1>
          </div>
          <div className="toolbar">
            <div className="page-actions">
              <LoadingButton className="btn" onClick={load} loading={loading} loadingLabel="Refreshing...">Refresh</LoadingButton>
              <button className="btn btn-danger" onClick={handleClear} disabled={loading}>Clear Logs</button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            {!loading && logs.length > 0 && (
              <div className="table-toolbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
                <div style={{ color: 'var(--text-gray)', fontSize: 13 }}>{startIndex + 1}-{endIndex} of {total}</div>
                <div className="pagination" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <button className="page-btn" onClick={() => setPage(1)} disabled={currentPage === 1}>«</button>
                  <button className="page-btn" onClick={() => setPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1}>‹</button>
                  {getPageNumbers(currentPage, totalPages).map((p, i) => (
                    typeof p === 'string' ? (
                      <div key={`e-${i}`} className="page-btn ellipsis">{p}</div>
                    ) : (
                      <button key={p} className={`page-btn ${p === currentPage ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
                    )
                  ))}
                  <button className="page-btn" onClick={() => setPage(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages}>›</button>
                  <button className="page-btn" onClick={() => setPage(totalPages)} disabled={currentPage === totalPages}>»</button>
                </div>
              </div>
            )}

            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>User</th>
                    <th>Action</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="table-loading-cell">
                        <span className="table-loading-content">
                          <span className="table-loading-spinner" aria-hidden="true" />
                          <span>Loading audit logs...</span>
                        </span>
                      </td>
                    </tr>
                  ) : visibleLogs.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', color: '#9a8979', padding: 32 }}>
                        No audit logs found.
                      </td>
                    </tr>
                  ) : visibleLogs.map(row => (
                    <tr key={row.id}>
                      <td>{new Date(row.timestamp).toLocaleString()}</td>
                      <td>{getUserName(row.userId)}</td>
                      <td>{row.action}</td>
                      <td style={{ whiteSpace: 'pre-wrap' }}>{row.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {!loading && logs.length > 0 && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                <div style={{ color: 'var(--text-gray)', fontSize: 13 }}>Page {currentPage} of {totalPages}</div>
              </div>
            )}

            {loadError && <div className="inline-error">{loadError}</div>}
          </div>
        </div>
      </main>
      <ConfirmModal
        open={confirmOptions.open}
        title={confirmOptions.title}
        message={confirmOptions.message}
        confirmLabel={confirmOptions.confirmLabel}
        cancelLabel={confirmOptions.cancelLabel}
        danger={confirmOptions.danger}
        loading={clearingLogs}
        onConfirm={confirmOptions.onConfirm}
        onCancel={confirmOptions.onCancel}
      />
    </div>
  )
}
