import React, { createContext, useContext, useEffect, useState } from 'react'
import { login as apiLogin, getCurrentUser as apiGetCurrentUser, logout as apiLogout, refreshAuthSession as apiRefreshSession, getAuthToken } from '../api/backendClient.js'

const AuthContext = createContext(null)

function parseJwt(token) {
  try {
    const parts = token.split('.')
    if (parts.length < 2) return null
    const payload = parts[1]
    const padded = payload.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((payload.length + 3) % 4)
    const decoded = atob(padded)
    return JSON.parse(decoded)
  } catch (e) {
    return null
  }
}

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [claims, setClaims] = useState(null)
  const [loading, setLoading] = useState(true)

  const isPublicRoute = () => {
    if (typeof window === 'undefined') return false
    return ['/', '/login', '/request'].includes(window.location.pathname)
  }

  const resolveRoleKey = (admin, tokenClaims) => {
    const claimType = String(tokenClaims?.type || '').toLowerCase()
    if (claimType) {
      return `${claimType}-admin`
    }

    return admin?.roleKey || null
  }

  const refresh = async () => {
    setLoading(true)
    try {
      const token = getAuthToken()
      if (!token) {
        if (isPublicRoute()) {
          setUser(null)
          setClaims(null)
          setLoading(false)
          return
        }

        const session = await apiRefreshSession().catch(() => null)
        if (!session?.admin) {
          setUser(null)
          setClaims(null)
          return
        }
        setUser(session.admin)
        const refreshedToken = getAuthToken()
        setClaims(refreshedToken ? parseJwt(refreshedToken) : null)
        return
      }
      const parsedClaims = token ? parseJwt(token) : null
      const u = await apiGetCurrentUser()
      setUser(u)
      setClaims(parsedClaims)
    } catch (e) {
      setUser(null)
      setClaims(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // attempt to hydrate current session on startup
    refresh()
  }, [])

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== 'lendit.backend.auth.token.v1') return

      if (!event.newValue) {
        setUser(null)
        setClaims(null)
        setLoading(false)
        return
      }

      refresh()
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', handleStorage)
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', handleStorage)
      }
    }
  }, [])

  useEffect(() => {
    // Listen for global auth expiry events triggered by API client
    const handleAuthExpired = (event) => {
      // Ensure local state is cleared and redirect to login
      setUser(null)
      setClaims(null)
      setLoading(false)
      try {
        // Also clear token in localStorage if not already cleared
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem('lendit.backend.auth.token.v1')
          // Redirect to login page so user can re-authenticate
          window.location.replace('/login')
        }
      } catch (e) {
        // ignore
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('lendit:auth:expired', handleAuthExpired)
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('lendit:auth:expired', handleAuthExpired)
      }
    }
  }, [])

  const login = async (username, password) => {
    const res = await apiLogin(username, password)
    setUser(res.admin)
    const token = getAuthToken()
    setClaims(token ? parseJwt(token) : null)
    setLoading(false)
    return res
  }

  const logout = async () => {
    try { await apiLogout() } catch (e) {}
    setUser(null)
    setClaims(null)
    setLoading(false)
  }

  const value = { user, loading, login, logout, refresh }
  value.claims = claims
  value.roleKey = resolveRoleKey(user, claims)

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthContext
