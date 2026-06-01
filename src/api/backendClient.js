// const DEFAULT_API_BASE_URL = 'http://localhost:8000/api/v1'
import { isNetworkError, sanitizeUserMessage } from '../utils/errors.js'

const DEFAULT_API_BASE_URL = '/api/v1'
const AUTH_TOKEN_KEY = 'lendit.backend.auth.token.v1'
let refreshSessionPromise = null

function pickApiBaseUrl() {
  const configuredBaseUrl = String(import.meta.env?.VITE_API_BASE_URL ?? '').trim()
  if (configuredBaseUrl) {
    return configuredBaseUrl.replace(/\/$/, '')
  }

  return DEFAULT_API_BASE_URL
}

export const API_BASE_URL = pickApiBaseUrl()

function resolveBaseUrl(baseUrl) {
  if (/^https?:\/\//i.test(baseUrl)) {
    return baseUrl.replace(/\/$/, '')
  }

  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${baseUrl}`.replace(/\/$/, '')
  }

  return baseUrl.replace(/\/$/, '')
}

export function getAuthToken() {
  if (typeof window === 'undefined') return ''
  return window.localStorage.getItem(AUTH_TOKEN_KEY) || ''
}

export function setAuthToken(token) {
  if (typeof window === 'undefined') return
  if (!token) {
    window.localStorage.removeItem(AUTH_TOKEN_KEY)
    return
  }
  window.localStorage.setItem(AUTH_TOKEN_KEY, token)
}

export function clearAuthToken() {
  setAuthToken('')
}

async function ensureFreshSession() {
  if (!refreshSessionPromise) {
    refreshSessionPromise = refreshAuthSession().finally(() => {
      refreshSessionPromise = null
    })
  }

  return refreshSessionPromise
}

function buildUrl(path) {
  const normalizedPath = String(path || '').replace(/^\//, '')
   return new URL(normalizedPath, `${resolveBaseUrl(API_BASE_URL)}/`).toString()
}

function isJsonResponse(response) {
  const contentType = response.headers.get('content-type') || ''
  return contentType.includes('application/json')
}

async function readResponseBody(response) {
  if (response.status === 204) return null
  if (isJsonResponse(response)) {
    try {
      return await response.json()
    } catch {
      return null
    }
  }
  try {
    return await response.text()
  } catch {
    return null
  }
}

function extractErrorMessage(payload, fallback = 'Request failed.') {
  if (!payload) return fallback
  if (typeof payload === 'string') {
    const clean = sanitizeUserMessage(payload)
    return clean || fallback
  }
  if (Array.isArray(payload)) return payload.map(item => extractErrorMessage(item, '')).filter(Boolean).join(', ') || fallback
  if (typeof payload.detail === 'string') return payload.detail || fallback
  if (typeof payload.message === 'string') return payload.message || fallback
  if (Array.isArray(payload.detail)) {
    return payload.detail.map(item => extractErrorMessage(item, '')).filter(Boolean).join(', ') || fallback
  }
  return fallback
}

function normalizeUtcTimestamp(value) {
  if (!value) return null
  const text = String(value)
  if (/[zZ]$/.test(text) || /[+-]\d{2}:?\d{2}$/.test(text)) {
    return text
  }

  // MySQL / backend may emit naive datetimes. Treat them as UTC so the UI
  // localizes them correctly instead of parsing them as local time.
  return text.includes('T') ? `${text}Z` : `${text.replace(' ', 'T')}Z`
}

function parseJwtPayload(token) {
  try {
    const parts = String(token || '').split('.')
    if (parts.length < 2) return null
    const payload = parts[1]
    const padded = payload.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((payload.length + 3) % 4)
    return JSON.parse(atob(padded))
  } catch {
    return null
  }
}

export async function apiRequest(path, { method = 'GET', body, headers = {}, auth = true, retryOnAuthFailure = true } = {}) {
  const requestHeaders = { ...headers }
  const requestInit = { method, headers: requestHeaders, credentials: 'include' }

  if (auth) {
    const token = getAuthToken()
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`
    }
  }

  if (body instanceof FormData) {
    requestInit.body = body
  } else if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json'
    requestInit.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(buildUrl(path), requestInit)
  } catch (cause) {
    const err = new Error(cause?.message || 'Failed to fetch')
    err.isNetworkError = true
    err.cause = cause
    throw err
  }

  const payload = await readResponseBody(response)

  if (!response.ok) {
    const serverUnavailable = response.status === 502
      || response.status === 503
      || response.status === 504
    const fallback = serverUnavailable
      ? "Can't reach the server. Check your connection and try again."
      : `Request failed with status ${response.status}.`

    if (
      (response.status === 502 || response.status === 503 || response.status === 504)
      && typeof payload === 'string'
      && !sanitizeUserMessage(payload)
    ) {
      const err = new Error(fallback)
      err.status = response.status
      err.isNetworkError = true
      throw err
    }
    if (response.status === 401 && auth && retryOnAuthFailure && path !== '/admins/refresh') {
      try {
        await ensureFreshSession()
        return apiRequest(path, { method, body, headers, auth, retryOnAuthFailure: false })
      } catch {
        // fall through to the normal error handling below
      }
    }
    const message = extractErrorMessage(payload, fallback)
    const err = new Error(message)
    try {
      // Attach raw payload for callers that want to map field errors
      err.payload = payload
    } catch {
      // ignore
    }
    err.status = response.status
    // If the token is invalid/expired, proactively clear the token and notify the app
    if (response.status === 401) {
      try {
        clearAuthToken()
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('lendit:auth:expired', { detail: { message } }))
        }
      } catch (e) {
        // ignore failures
      }
    }
    throw err
  }

  return payload
}

export function snakeToCamel(value) {
  return String(value || '').replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
}

export function camelToSnake(value) {
  return String(value || '').replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)
}

export function normalizeAdminRecord(record = {}) {
  const type = String(record.type || '').toLowerCase()
  const roleKey = type ? `${type}-admin` : 'admin'

  return {
    id: record.id,
    type,
    roleKey,
    roleLabel: record.roleLabel || (type === 'system' ? 'System Admin' : type === 'equipment' ? 'Equipment Admin' : 'Multimedia Admin'),
    username: record.username || '',
    fullName: record.fullName || record.full_name || record.username || '',
    email: record.email || '',
    requiresPasswordReset: Boolean(record.requires_password_reset ?? record.requiresPasswordReset),
    isDeleted: Boolean(record.is_deleted ?? record.isDeleted),
    createdAt: normalizeUtcTimestamp(record.created_at || record.createdAt || null),
  }
}

export function normalizeAuditLogRecord(record = {}) {
  return {
    id: record.id,
    userId: record.user_id ?? record.userId ?? null,
    action: record.action || '',
    details: record.details || '',
    timestamp: normalizeUtcTimestamp(record.timestamp || record.created_at || record.createdAt || null),
  }
}

export function normalizeEquipmentRecord(record = {}) {
  const rawImageUrl = record.image_url || record.imageUrl || ''
  const imageUrl = rawImageUrl
    ? (/^https?:\/\//i.test(rawImageUrl) ? rawImageUrl : new URL(String(rawImageUrl).replace(/^\//, ''), `${resolveBaseUrl(API_BASE_URL)}/`).toString())
    : ''

  return {
    id: record.id,
    itemId: record.item_id || record.itemId || `EQ${String(record.id ?? '').padStart(3, '0')}`,
    name: record.name || '',
    type: record.type || '',
    imageUrl,
    totalQuantity: Number(record.total_quantity ?? record.totalQuantity ?? 0),
    isDeleted: Boolean(record.is_deleted ?? record.isDeleted),
    createdAt: normalizeUtcTimestamp(record.created_at || record.createdAt || null),
  }
}

export async function listEquipment() {
  const records = await apiRequest('/equipment', { auth: false })
  return Array.isArray(records) ? records.map(record => normalizeEquipmentRecord(record)) : []
}

function buildEquipmentFormData({ name, type, totalQuantity, imageFile }) {
  const formData = new FormData()
  if (name !== undefined) formData.append('name', String(name))
  if (type !== undefined) formData.append('type', String(type))
  if (totalQuantity !== undefined && totalQuantity !== null && totalQuantity !== '') {
    formData.append('total_quantity', String(totalQuantity))
  }
  if (imageFile) formData.append('image', imageFile)
  return formData
}

export async function createEquipment({ name, type, totalQuantity, imageFile }) {
  const payload = await apiRequest('/equipment', {
    method: 'POST',
    body: buildEquipmentFormData({ name, type, totalQuantity, imageFile }),
  })
  return payload ? normalizeEquipmentRecord(payload) : null
}

export async function updateEquipment(equipmentId, { name, type, totalQuantity, imageFile }) {
  const query = new URLSearchParams()
  if (name !== undefined && name !== null && String(name).trim()) query.set('name', String(name))
  if (type !== undefined && type !== null && String(type).trim()) query.set('type', String(type))
  if (totalQuantity !== undefined && totalQuantity !== null && totalQuantity !== '') {
    query.set('total_quantity', String(totalQuantity))
  }

  const path = query.toString() ? `/equipment/${equipmentId}?${query.toString()}` : `/equipment/${equipmentId}`
  const payload = await apiRequest(path, {
    method: 'PATCH',
    body: imageFile ? buildEquipmentFormData({ imageFile }) : undefined,
  })
  return payload ? normalizeEquipmentRecord(payload) : null
}

export async function deleteEquipment(equipmentId) {
  return apiRequest(`/equipment/${equipmentId}`, {
    method: 'DELETE',
  })
}

export async function listRequests() {
  const tokenClaims = parseJwtPayload(getAuthToken())
  const canLoadAdmins = String(tokenClaims?.type || '').toLowerCase() === 'system'

  const [requests, equipment, admins] = await Promise.all([
    apiRequest('/requests'),
    apiRequest('/equipment', { auth: false }),
    canLoadAdmins ? apiRequest('/admins').catch(() => []) : Promise.resolve([]),
  ])

  const equipmentById = indexById((Array.isArray(equipment) ? equipment : []).map(record => normalizeEquipmentRecord(record)))
  const adminsById = indexById((Array.isArray(admins) ? admins : []).map(record => normalizeAdminRecord(record)))

  return Array.isArray(requests)
    ? requests.map(record => normalizeRequestRecord(record, adminsById, equipmentById))
    : []
}

export async function approveRequest(requestId, { assignedPersonnel } = {}) {
  const payload = await apiRequest(`/requests/${requestId}/approve`, {
    method: 'POST',
    body: { assigned_personnel: assignedPersonnel },
  })
  return payload ? normalizeRequestRecord(payload) : null
}

export async function rejectRequest(requestId) {
  const payload = await apiRequest(`/requests/${requestId}/reject`, {
    method: 'POST',
  })
  return payload ? normalizeRequestRecord(payload) : null
}

export async function completeRequest(requestId, completionRemarks) {
  const payload = await apiRequest(`/requests/${requestId}/complete`, {
    method: 'POST',
    body: { completion_remarks: completionRemarks },
  })
  return payload ? normalizeRequestRecord(payload) : null
}

export async function sendOtp(email) {
  return apiRequest('/requests/otp/send', {
    method: 'POST',
    body: { email },
    auth: false,
  })
}

export async function verifyOtp(email, otp) {
  return apiRequest('/requests/otp/verify', {
    method: 'POST',
    body: { email, otp },
    auth: false,
  })
}

export async function createRequest(payload, tzOffsetMinutes) {
  const path = tzOffsetMinutes !== undefined && tzOffsetMinutes !== null
    ? `/requests?tz_offset_minutes=${encodeURIComponent(String(tzOffsetMinutes))}`
    : '/requests'

  return apiRequest(path, {
    method: 'POST',
    body: payload,
    auth: false,
  })
}

export async function login(username, password) {
  const payload = await apiRequest('/admins/login', {
    method: 'POST',
    body: { username, password },
    auth: false,
  })

  if (payload?.access_token) {
    setAuthToken(payload.access_token)
  }

  const admin = payload?.admin || null
  return {
    admin: admin ? normalizeAdminRecord(admin) : null,
    requiresPasswordReset: Boolean(payload?.requires_password_reset ?? payload?.requiresPasswordReset),
    recoveryCode: payload?.recovery_code ?? payload?.recoveryCode ?? null,
  }
}

export async function refreshAuthSession() {
  const payload = await apiRequest('/admins/refresh', {
    method: 'POST',
    auth: false,
  })

  if (payload?.access_token) {
    setAuthToken(payload.access_token)
  }

  return {
    admin: payload?.admin ? normalizeAdminRecord(payload.admin) : null,
    requiresPasswordReset: Boolean(payload?.requires_password_reset ?? payload?.requiresPasswordReset),
  }
}

export async function recoverSystemAdmin({ username, recovery_code }) {
  return apiRequest('/admins/recover', {
    method: 'POST',
    body: { username, recovery_code },
  })
}

export async function changeCurrentPassword({ new_password, confirm_password }) {
  return apiRequest('/admins/me/change-password', {
    method: 'POST',
    body: { new_password, confirm_password },
  })
}

export async function updateProfile({ username }) {
  const payload = await apiRequest('/admins/me', {
    method: 'PATCH',
    body: {
      username,
    },
  })
  return payload ? normalizeAdminRecord(payload) : null
}

export async function generateRecoveryCode() {
  return apiRequest('/admins/me/recovery-code', {
    method: 'POST',
  })
}

export async function listAuditLogs() {
  const payload = await apiRequest('/audit-logs')
  return Array.isArray(payload) ? payload.map(record => normalizeAuditLogRecord(record)) : []
}

export async function clearAuditLogs() {
  return apiRequest('/audit-logs', {
    method: 'DELETE',
  })
}

export async function listAdmins() {
  const payload = await apiRequest('/admins')
  return Array.isArray(payload) ? payload.map(record => normalizeAdminRecord(record)) : []
}

export async function createAdmin({ username, type }) {
  return apiRequest('/admins', {
    method: 'POST',
    body: { username, type },
  })
}

export async function updateAdmin(adminId, { username }) {
  return apiRequest(`/admins/${adminId}`, {
    method: 'PATCH',
    body: { username },
  })
}

export async function deleteAdmin(adminId) {
  return apiRequest(`/admins/${adminId}`, {
    method: 'DELETE',
  })
}

export async function resetAdminPassword(adminId) {
  return apiRequest(`/admins/${adminId}/reset-password`, {
    method: 'POST',
  })
}

export async function listOtps() {
  const payload = await apiRequest('/admins/otps')
  return Array.isArray(payload) ? payload.map(o => ({
    id: o.id,
    email: o.email || '',
    attempts: Number(o.attempts ?? 0),
    isUsed: Boolean(o.is_used ?? o.isUsed),
    isInvalidated: Boolean(o.is_invalidated ?? o.isInvalidated),
    expiresAt: o.expires_at || o.expiresAt || null,
    createdAt: normalizeUtcTimestamp(o.created_at || o.createdAt || null),
  })) : []
}

export async function getCurrentUser() {
  try {
    const payload = await apiRequest('/admins/me', { method: 'GET' })
    return payload ? normalizeAdminRecord(payload) : null
  } catch (e) {
    return null
  }
}

export async function logout() {
  if (!getAuthToken()) {
    clearAuthToken()
    return true
  }

  try {
    await apiRequest('/admins/logout', {
      method: 'POST',
    })
  } catch (e) {
    // Ignore logout failures and clear local state anyway.
  }
  clearAuthToken()
  return true
}

export function normalizeRequestRecord(record = {}, adminsById = {}, equipmentById = {}) {
  const equipmentItems = (record.equipment_items || record.equipmentItems || []).map(item => {
    const equipment = equipmentById[item.equipment_id ?? item.equipmentId] || {}
    return {
      equipmentId: item.equipment_id ?? item.equipmentId,
      equipmentName: item.equipment_name || item.equipmentName || equipment.name || '',
      equipmentType: item.equipment_type || item.equipmentType || equipment.type || '',
      quantity: Number(item.quantity ?? 0),
    }
  })

  const processedById = record.processed_by_admin_id ?? record.processedByAdminId ?? null
  const completedById = record.completed_by_admin_id ?? record.completedByAdminId ?? null
  // Prefer server-provided approver/completer names when available
  let processedByName = record.processed_by_admin_name ?? record.processedByAdminName ?? (adminsById[processedById]?.fullName || adminsById[processedById]?.username || null)
  let completedByName = record.completed_by_admin_name ?? record.completedByAdminName ?? (adminsById[completedById]?.fullName || adminsById[completedById]?.username || null)

  // If server didn't provide a name and we have an admin id, show a fallback label.
  if ((!processedByName || processedByName === '') && processedById) {
    processedByName = `Admin #${processedById}`
  }
  if ((!completedByName || completedByName === '') && completedById) {
    completedByName = `Admin #${completedById}`
  }

  return {
    id: record.id,
    requestId: record.request_id || record.requestId || `REQ-${String(record.id ?? '')}`,
    requiresPersonnel: Boolean(record.requires_personnel ?? record.requiresPersonnel),
    applicantName: record.applicant_name || record.applicantName || '',
    applicantIdNumber: record.applicant_id_number || record.applicantIdNumber || '',
    applicantCourseSection: record.applicant_course_section || record.applicantCourseSection || '',
    applicantEmail: record.applicant_email || record.applicantEmail || '',
    applicantInstructorName: record.applicant_instructor_name || record.applicantInstructorName || '',
    reason: record.reason || '',
    startAt: normalizeUtcTimestamp(record.start_at || record.startAt || null),
    endAt: normalizeUtcTimestamp(record.end_at || record.endAt || null),
    status: record.status || 'pending',
    assignedPersonnel: record.assigned_personnel || record.assignedPersonnel || '',
    completionRemarks: record.completion_remarks || record.completionRemarks || '',
    processedByAdminId: processedById,
    processedByName: processedByName,
    processedAt: normalizeUtcTimestamp(record.processed_at || record.processedAt || null),
    completedByAdminId: completedById,
    completedByName: completedByName,
    completedAt: normalizeUtcTimestamp(record.completed_at || record.completedAt || null),
    createdAt: normalizeUtcTimestamp(record.created_at || record.createdAt || null),
    equipmentItems,
    equipmentSummary: (record.equipmentSummary || equipmentItems).map(item => ({
      ...item,
      name: item.equipmentName || item.name || '',
      type: item.equipmentType || item.type || '',
    })),
  }
}

export function indexById(records = []) {
  return records.reduce((accumulator, record) => {
    if (record && record.id != null) {
      accumulator[record.id] = record
    }
    return accumulator
  }, {})
}