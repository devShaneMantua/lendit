import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getFriendlyErrorMessage } from '../utils/errors.js'

const ToastContext = createContext(null)

const TOAST_DURATION_MS = 4000

function ToastBanner({ message, type }) {
  return (
    <div
      className={`toast ${type === 'error' ? 'toast-error' : 'toast-success'}`}
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
    >
      <span className="toast-dot" />
      <span>{message}</span>
    </div>
  )
}

export function ToastProvider({ children }) {
  const [toast, setToast] = useState({ message: '', type: 'success' })

  useEffect(() => {
    if (!toast.message) return undefined
    const timer = setTimeout(() => setToast({ message: '', type: 'success' }), TOAST_DURATION_MS)
    return () => clearTimeout(timer)
  }, [toast.message])

  const showToast = useCallback((message, type = 'success') => {
    if (!message) return
    setToast({ message, type })
  }, [])

  const showError = useCallback((err, context = 'default') => {
    showToast(getFriendlyErrorMessage(err, context), 'error')
  }, [showToast])

  const value = useMemo(
    () => ({ showToast, showError }),
    [showToast, showError],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast.message ? <ToastBanner message={toast.message} type={toast.type} /> : null}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}
