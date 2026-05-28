import React from 'react'
import { X } from 'lucide-react'

export default function ConfirmModal({ open, title = 'Confirm', message, onConfirm, onCancel, confirmLabel = 'Yes', cancelLabel = 'Cancel', danger = false }) {
  if (!open) return null

  return (
    <div className="modal-overlay">
      <div className={`modal modal-small` } role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <div className="modal-header">
          <div className={`modal-header-left ${danger ? 'danger-text' : ''}`} id="confirm-title">{title}</div>
          <button className="icon-btn" onClick={onCancel}><X /></button>
        </div>
        <div className="modal-body">
          {typeof message === 'string' ? <p>{message}</p> : message}
        </div>
        <div className="modal-footer">
          <div />
          <div className="modal-footer-right">
            <button className="btn btn-outline" onClick={onCancel}>{cancelLabel}</button>
            <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>{confirmLabel}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
