import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'

export default function RequireRole({ allowed = [], children }) {
  const { roleKey, loading } = useAuth()

  if (loading) {
    return (
      <div className="auth-loading" role="status" aria-live="polite">
        Loading…
      </div>
    )
  }

  if (!roleKey || (allowed.length && !allowed.includes(roleKey))) {
    return <Navigate to="/" replace />
  }

  return children
}
