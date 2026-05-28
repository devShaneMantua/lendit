import { mockAdmins, mockEquipment, mockRequests } from './mockData.js'
import { mockCourses } from './mockData.js'
import { mockAuditLogs } from './mockData.js'

const DB_KEY = 'lendit.fake.backend.db.v1'
const SESSION_KEY = 'lendit.fake.backend.session.v1'

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function defaultDb() {
  return {
    admins: clone(mockAdmins),
    equipment: clone(mockEquipment),
    requests: clone(mockRequests),
    courses: clone(mockCourses),
    auditLogs: clone(mockAuditLogs),
  }
}

function readStorage(key) {
  if (typeof window === 'undefined') return null
  const raw = window.localStorage.getItem(key)
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function writeStorage(key, value) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(key, JSON.stringify(value))
}

function ensureDb() {
  const current = readStorage(DB_KEY)
  if (current) return current
  const initial = defaultDb()
  writeStorage(DB_KEY, initial)
  return initial
}

export function readDb() {
  return clone(ensureDb())
}

export function updateDb(mutator) {
  const current = ensureDb()
  const next = mutator(clone(current)) || current
  writeStorage(DB_KEY, next)
  return clone(next)
}

export function readSession() {
  return readStorage(SESSION_KEY)
}

export function writeSession(session) {
  writeStorage(SESSION_KEY, session)
}

export function clearSession() {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(SESSION_KEY)
}

export function computeAvailability(db, equipmentId) {
  const equipment = db.equipment.find(item => item.id === equipmentId && !item.isDeleted)
  if (!equipment) return 0

  const reservedStatuses = new Set(['pending', 'approved'])
  const reserved = db.requests
    .filter(request => reservedStatuses.has(request.status))
    .flatMap(request => request.equipmentItems || [])
    .filter(item => item.equipmentId === equipmentId)
    .reduce((sum, item) => sum + Number(item.quantity || 0), 0)

  return Math.max(0, Number(equipment.totalQuantity || 0) - reserved)
}

function parseDateTime(value) {
  const timestamp = Date.parse(value)
  return Number.isFinite(timestamp) ? timestamp : null
}

function requestsOverlap(existingStart, existingEnd, requestedStart, requestedEnd) {
  const startA = parseDateTime(existingStart)
  const endA = parseDateTime(existingEnd)
  const startB = parseDateTime(requestedStart)
  const endB = parseDateTime(requestedEnd)

  if (startA === null || endA === null || startB === null || endB === null) return false
  return startA < endB && endA > startB
}

export function computeAvailabilityForSchedule(db, equipmentId, startAt, endAt) {
  const equipment = db.equipment.find(item => item.id === equipmentId && !item.isDeleted)
  if (!equipment) return 0

  const reservedStatuses = new Set(['pending', 'approved'])
  const reserved = db.requests
    .filter(request => reservedStatuses.has(request.status) && requestsOverlap(request.startAt, request.endAt, startAt, endAt))
    .flatMap(request => request.equipmentItems || [])
    .filter(item => item.equipmentId === equipmentId)
    .reduce((sum, item) => sum + Number(item.quantity || 0), 0)

  return Math.max(0, Number(equipment.totalQuantity || 0) - reserved)
}
