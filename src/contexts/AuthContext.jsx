import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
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
  const [pendingRecoveryCode, setPendingRecoveryCode] = useState(null)
  const [routeSignal, setRouteSignal] = useState(0)
  const sessionValidationInFlightRef = useRef(false)
  const lastSessionValidationAtRef = useRef(0)

  const isPublicRoute = () => {
    if (typeof window === 'undefined') return false
    const path = window.location.pathname || '/'
    // tolerate index.html and empty paths served by some dev servers
    return ['/', '/login', '/request', '/index.html', ''].includes(path)
  }

  const resolveRoleKey = (admin, tokenClaims) => {
    const claimType = String(tokenClaims?.type || '').toLowerCase()
    if (claimType) {
      return `${claimType}-admin`
    }

    return admin?.roleKey || null
  }

  const validateSession = useCallback(async ({ minIntervalMs = 0 } = {}) => {
    if (typeof window === 'undefined') return
    if (!user) return

    const now = Date.now()
    if (minIntervalMs > 0 && now - lastSessionValidationAtRef.current < minIntervalMs) {
      return
    }
    if (sessionValidationInFlightRef.current) {
      return
    }

    sessionValidationInFlightRef.current = true
    lastSessionValidationAtRef.current = now
    try {
      await apiGetCurrentUser()
    } catch (e) {
      // apiRequest emits lendit:auth:expired on 401 and this context handles redirect.
    } finally {
      sessionValidationInFlightRef.current = false
    }
  }, [user])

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
    if (!user || loading) return
    validateSession({ minIntervalMs: 5000 })
    // Re-check the current token whenever the route changes so revoked sessions
    // are denied even if the user only navigates within the SPA.
  }, [routeSignal, user, loading, validateSession])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined

    const notifyRouteChange = () => setRouteSignal(signal => signal + 1)
    const history = window.history
    const originalPushState = history.pushState
    const originalReplaceState = history.replaceState

    history.pushState = function pushState(...args) {
      const result = originalPushState.apply(this, args)
      notifyRouteChange()
      return result
    }

    history.replaceState = function replaceState(...args) {
      const result = originalReplaceState.apply(this, args)
      notifyRouteChange()
      return result
    }

    window.addEventListener('popstate', notifyRouteChange)

    return () => {
      history.pushState = originalPushState
      history.replaceState = originalReplaceState
      window.removeEventListener('popstate', notifyRouteChange)
    }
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
          // Only redirect to login if we're not already on a public route
          if (!isPublicRoute()) {
            window.location.replace('/login')
          }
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

  useEffect(() => {
    if (typeof window === 'undefined' || !user) return undefined

    const HEARTBEAT_MS = 15000

    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      validateSession({ minIntervalMs: HEARTBEAT_MS })
    }, HEARTBEAT_MS)

    return () => window.clearInterval(timer)
  }, [user, validateSession])

  const login = async (username, password) => {
    const res = await apiLogin(username, password)
    setUser(res.admin)
    if (res.recoveryCode && res.admin?.username) {
      setPendingRecoveryCode({ username: String(res.admin.username || '').toLowerCase(), recoveryCode: res.recoveryCode })
    }
    const token = getAuthToken()
    setClaims(token ? parseJwt(token) : null)
    setLoading(false)
    return res
  }

  const logout = async () => {
    try { await apiLogout() } catch (e) {}
    setUser(null)
    setClaims(null)
    setPendingRecoveryCode(null)
    setLoading(false)
  }

  const clearPendingRecoveryCode = () => setPendingRecoveryCode(null)

  const value = { user, loading, login, logout, refresh, pendingRecoveryCode, clearPendingRecoveryCode, setPendingRecoveryCode }
  value.claims = claims
  value.roleKey = resolveRoleKey(user, claims)

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthContext
