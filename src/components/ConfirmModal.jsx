import React from 'react'
import { X } from 'lucide-react'
import LoadingButton from './LoadingButton.jsx'

export default function ConfirmModal({ open, title = 'Confirm', message, onConfirm, onCancel, confirmLabel = 'Yes', cancelLabel = 'Cancel', danger = false }) {
  const [confirming, setConfirming] = React.useState(false)

  if (!open) return null

  const handleConfirm = async () => {
    try {
      setConfirming(true)
      await onConfirm?.()
    } finally {
      setConfirming(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div className={`modal modal-small` } role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <div className="modal-header">
          <div className={`modal-header-left ${danger ? 'danger-text' : ''}`} id="confirm-title">{title}</div>
          <button type="button" className="icon-btn" onClick={onCancel} disabled={confirming}><X /></button>
        </div>
        <div className="modal-body">
          {typeof message === 'string' ? <p>{message}</p> : message}
        </div>
        <div className="modal-footer">
          <div />
          <div className="modal-footer-right">
            <button type="button" className="btn btn-outline" onClick={onCancel} disabled={confirming}>{cancelLabel}</button>
            <LoadingButton
              type="button"
              className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
              onClick={handleConfirm}
              loading={confirming}
              loadingLabel="Working..."
              disabled={confirming}
            >
              {confirmLabel}
            </LoadingButton>
          </div>
        </div>
      </div>
    </div>
  )
}
