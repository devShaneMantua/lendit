import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'

export default function RequireRole({ allowed = [], children }) {
  const { roleKey, loading } = useAuth()

  if (loading) return null

  if (!roleKey || (allowed.length && !allowed.includes(roleKey))) {
    return <Navigate to="/" replace />
  }

  return children
}
