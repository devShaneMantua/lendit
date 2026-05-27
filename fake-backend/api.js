import { computeAvailability, computeAvailabilityForSchedule, clearSession, readDb, readSession, updateDb, writeSession } from './store.js'

function delay(value) {
  return Promise.resolve(structuredClone(value))
}

function normalizeUsername(username) {
  return String(username || '').trim().toLowerCase()
}

function enrichRequest(db, request) {
  const processedByAdmin = db.admins.find(admin => admin.id === request.processedByAdminId)
  const completionAdmin = db.admins.find(admin => admin.id === request.completedByAdminId)

  return {
    ...request,
    processedByName: processedByAdmin?.fullName || '--',
    completedByName: completionAdmin?.fullName || '--',
    equipmentSummary: (request.equipmentItems || []).map(item => {
      const equipment = db.equipment.find(entry => entry.id === item.equipmentId)
      return {
        ...item,
        itemId: equipment?.itemId || '',
        name: equipment?.name || 'Unknown equipment',
        type: equipment?.type || '',
        availableQuantity: equipment ? computeAvailability(db, equipment.id) : 0,
      }
    }),
  }
}

function findSessionUser(db) {
  const session = readSession()
  if (!session?.userId) return null
  return db.admins.find(admin => admin.id === session.userId && !admin.isDeleted) || null
}

export async function login(username, password) {
  const db = readDb()
  const account = db.admins.find(admin => !admin.isDeleted && normalizeUsername(admin.username) === normalizeUsername(username))

  if (!account || account.password !== password) {
    throw new Error('Invalid username or password.')
  }

  writeSession({ userId: account.id })
  return delay({ ...account })
}

export async function logout() {
  clearSession()
  return delay(true)
}

export async function getCurrentUser() {
  const db = readDb()
  return delay(findSessionUser(db))
}

export async function updateProfile(payload) {
  const session = readSession()
  if (!session?.userId) throw new Error('No user session found.')

  const updated = updateDb(db => {
    db.admins = db.admins.map(admin => {
      if (admin.id !== session.userId) return admin

      return {
        ...admin,
        fullName: payload.fullName?.trim() || admin.fullName,
        email: payload.email?.trim() || admin.email,
        password: payload.password ? payload.password : admin.password,
        requiresPasswordReset: payload.password ? false : admin.requiresPasswordReset,
      }
    })

    return db
  })

  const user = updated.admins.find(admin => admin.id === session.userId)
  return delay(user || null)
}

export async function listAdmins() {
  const db = readDb()
  return delay(db.admins.filter(admin => !admin.isDeleted))
}

export async function saveAdmin(payload) {
  const updated = updateDb(db => {
    const existing = payload.id ? db.admins.find(admin => admin.id === payload.id) : null
    const nextAdmin = {
      id: existing?.id || Date.now(),
      type: payload.type || 'multimedia',
      roleKey: payload.type === 'equipment' ? 'equipment-admin' : payload.type === 'system' ? 'system-admin' : 'multimedia-admin',
      roleLabel: payload.type === 'system' ? 'System Admin' : payload.type === 'equipment' ? 'Equipment Admin' : 'Multimedia Admin',
      username: payload.username?.trim() || existing?.username || '',
      password: payload.password?.trim() || existing?.password || 'admin123',
      fullName: payload.fullName?.trim() || existing?.fullName || payload.username || 'Admin User',
      email: payload.email?.trim() || existing?.email || '',
      bio: payload.bio ?? existing?.bio ?? '',
      avatar: payload.avatar?.trim() || existing?.avatar || 'AA',
      requiresPasswordReset: payload.id ? existing?.requiresPasswordReset || false : true,
      isDeleted: existing?.isDeleted || false,
      createdAt: existing?.createdAt || new Date().toISOString(),
    }

    if (existing) {
      db.admins = db.admins.map(admin => (admin.id === existing.id ? nextAdmin : admin))
    } else {
      db.admins = [...db.admins, nextAdmin]
    }

    return db
  })

  return delay(updated.admins.find(admin => admin.id === payload.id) || updated.admins[updated.admins.length - 1])
}

export async function resetAdminPassword(adminId, password) {
  const updated = updateDb(db => {
    db.admins = db.admins.map(admin => (admin.id === adminId ? { ...admin, password, requiresPasswordReset: true } : admin))
    return db
  })

  return delay(updated.admins.find(admin => admin.id === adminId) || null)
}

export async function deleteAdmin(adminId) {
  const updated = updateDb(db => {
    db.admins = db.admins.map(admin => (admin.id === adminId ? { ...admin, isDeleted: true } : admin))
    db.requests = db.requests.map(request => (request.processedByAdminId === adminId ? { ...request, processedByAdminId: null } : request))
    return db
  })

  return delay(updated)
}

export async function listEquipment() {
  const db = readDb()
  return delay(db.equipment.filter(item => !item.isDeleted).map(item => ({
    ...item,
    availableQuantity: computeAvailability(db, item.id),
  })))
}

export async function sendOtp(email) {
  if (!email || !String(email).trim()) throw new Error('Email is required for OTP.')
  const code = String(Math.floor(100000 + Math.random() * 900000))
  const expiresAt = Date.now() + 5 * 60 * 1000 // 5 minutes

  const updated = updateDb(db => {
    db.otps = db.otps || []
    db.otps = [...db.otps, { email: String(email).trim().toLowerCase(), code, createdAt: new Date().toISOString(), expiresAt }]
    return db
  })

  // Simulate sending by returning the code in the response in this fake backend environment.
  return delay({ email: String(email).trim().toLowerCase(), code })
}

export async function verifyOtp(email, code) {
  if (!email || !code) throw new Error('Email and code are required.')
  const db = readDb()
  db.otps = db.otps || []
  const now = Date.now()
  const idx = db.otps.findIndex(o => String(o.email).toLowerCase() === String(email).trim().toLowerCase() && String(o.code) === String(code))
  if (idx === -1) throw new Error('Invalid or expired code.')
  const entry = db.otps[idx]
  if (entry.expiresAt && Number(entry.expiresAt) < now) {
    // remove expired
    updateDb(d => { d.otps = (d.otps || []).filter((_, i) => i !== idx); return d })
    throw new Error('Invalid or expired code.')
  }

  // remove used code
  updateDb(d => { d.otps = (d.otps || []).filter((_, i) => i !== idx); return d })
  return delay(true)
}

export async function saveEquipment(payload) {
  const updated = updateDb(db => {
    const existing = payload.id ? db.equipment.find(item => item.id === payload.id) : null
    const requestedName = String(payload.name || '').trim().toLowerCase()
    const nextName = String(payload.name || '').trim()
    const nextType = payload.type || existing?.type || 'photo_video_equipment'
    const nextTotalQuantity = Number(payload.totalQuantity || existing?.totalQuantity || 1)
    const nextImageUrl = payload.imageUrl ?? existing?.imageUrl ?? ''

    const duplicate = db.equipment.find(item => {
      if (item.isDeleted) return false
      if (existing && item.id === existing.id) return false
      return String(item.name || '').trim().toLowerCase() === requestedName
    })

    if (!requestedName) {
      throw new Error('Equipment name is required.')
    }

    if (duplicate) {
      throw new Error('An equipment item with this name already exists.')
    }

    if (existing) {
      const borrowed = computeAvailability(db, existing.id) < Number(existing.totalQuantity || 0)
      const noChanges =
        String(existing.name || '').trim() === nextName &&
        String(existing.type || '') === String(nextType || '') &&
        Number(existing.totalQuantity || 0) === nextTotalQuantity &&
        String(existing.imageUrl || '') === String(nextImageUrl || '')

      if (noChanges) {
        throw new Error('No changes detected.')
      }

      if (borrowed) {
        throw new Error('This equipment is currently borrowed and cannot be edited.')
      }
    }

    const nextItem = {
      id: existing?.id || Date.now(),
      itemId: existing?.itemId || `EQ${String(db.equipment.filter(item => !item.isDeleted).length + 1).padStart(3, '0')}`,
      name: nextName || existing?.name || '',
      type: nextType,
      imageUrl: nextImageUrl,
      totalQuantity: nextTotalQuantity,
      isDeleted: existing?.isDeleted || false,
      createdAt: existing?.createdAt || new Date().toISOString(),
    }

    if (existing) {
      db.equipment = db.equipment.map(item => (item.id === existing.id ? nextItem : item))
    } else {
      db.equipment = [...db.equipment, nextItem]
    }

    return db
  })

  return delay(updated.equipment.find(item => item.id === payload.id) || updated.equipment[updated.equipment.length - 1])
}

export async function deleteEquipment(itemId) {
  const updated = updateDb(db => {
    const activeStatuses = new Set(['pending', 'approved'])
    const inUse = db.requests.some(request => activeStatuses.has(request.status) && (request.equipmentItems || []).some(item => item.equipmentId === itemId))
    if (inUse) {
      throw new Error('This equipment cannot be deleted while it is in an active request.')
    }

    db.equipment = db.equipment.map(item => (item.id === itemId ? { ...item, isDeleted: true } : item))
    return db
  })

  return delay(updated)
}

export async function listRequests() {
  const db = readDb()
  return delay(db.requests.map(request => enrichRequest(db, request)))
}

export async function createRequest(payload) {
  const updated = updateDb(db => {
    const selectedItems = payload.equipmentItems || []
    const idNumberPattern = /^\d{4}-\d{5}$/
    const startTime = Date.parse(payload.startAt)
    const endTime = Date.parse(payload.endAt)

    if (!idNumberPattern.test(String(payload.applicantIdNumber || '').trim())) {
      throw new Error('ID number must follow the YYYY-XXXXX format.')
    }

    if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || endTime <= startTime) {
      throw new Error('The return time must be after the borrow time.')
    }

    for (const item of selectedItems) {
      const equipment = db.equipment.find(entry => entry.id === item.equipmentId && !entry.isDeleted)
      if (!equipment) {
        throw new Error('Selected equipment no longer exists.')
      }

      const available = computeAvailabilityForSchedule(db, equipment.id, payload.startAt, payload.endAt)
      if (Number(item.quantity || 0) > available) {
        throw new Error(`Not enough availability for ${equipment.name} during the selected schedule.`)
      }
    }

    const nextRequest = {
      id: Date.now(),
      requestId: `REQ-${Date.now()}`,
      requiresPersonnel: Boolean(payload.requiresPersonnel),
      applicantName: payload.applicantName.trim(),
      applicantIdNumber: payload.applicantIdNumber.trim(),
      applicantCourseSection: payload.applicantCourseSection.trim(),
      applicantEmail: payload.applicantEmail.trim(),
      applicantInstructorName: payload.applicantInstructorName?.trim() || '',
      reason: payload.reason.trim(),
      startAt: payload.startAt,
      endAt: payload.endAt,
      status: 'pending',
      assignedPersonnel: '',
      completionRemarks: '',
      processedByAdminId: null,
      processedAt: null,
      completedByAdminId: null,
      completedAt: null,
      createdAt: new Date().toISOString(),
      equipmentItems: selectedItems.map(item => ({ equipmentId: item.equipmentId, quantity: Number(item.quantity || 1) })),
    }

    db.requests = [...db.requests, nextRequest]
    return db
  })

  return delay(enrichRequest(updated, updated.requests[updated.requests.length - 1]))
}

export async function approveRequest(requestId, payload) {
  const session = readSession()
  const updated = updateDb(db => {
    const target = db.requests.find(r => r.id === requestId)
    if (!target) throw new Error('Request not found.')

    // If personnel required, assignedPersonnel must be provided
    if (target.requiresPersonnel && !(payload.assignedPersonnel && String(payload.assignedPersonnel).trim())) {
      throw new Error('Assigned personnel is required for this request.')
    }

    // Verify availability for each equipment item for the request's schedule
    for (const item of target.equipmentItems || []) {
      const equipment = db.equipment.find(e => e.id === item.equipmentId && !e.isDeleted)
      if (!equipment) throw new Error('Selected equipment no longer exists.')

      // compute reserved quantity overlapping the schedule excluding the target request itself
      const reservedStatuses = new Set(['pending', 'approved'])
      const reserved = db.requests
        .filter(r => reservedStatuses.has(r.status) && r.id !== target.id)
        .filter(r => {
          const a = Date.parse(r.startAt)
          const b = Date.parse(r.endAt)
          const x = Date.parse(target.startAt)
          const y = Date.parse(target.endAt)
          return Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(x) && Number.isFinite(y) && a < y && b > x
        })
        .flatMap(r => r.equipmentItems || [])
        .filter(i => i.equipmentId === equipment.id)
        .reduce((s, i) => s + Number(i.quantity || 0), 0)

      const available = Math.max(0, Number(equipment.totalQuantity || 0) - reserved)
      if (Number(item.quantity || 0) > available) {
        throw new Error(`Not enough availability for ${equipment.name} during the selected schedule.`)
      }
    }

    // Approve the target
    db.requests = db.requests.map(request => (request.id === requestId ? { ...request, status: 'approved', assignedPersonnel: payload.assignedPersonnel || '', processedByAdminId: session?.userId || request.processedByAdminId, processedAt: new Date().toISOString() } : request))

    // After approving, auto-reject other pending requests that now cannot be satisfied
    const now = new Date().toISOString()
    db.requests = db.requests.map(request => {
      if (request.id === requestId) return request
      if (request.status !== 'pending') return request

      // check if this pending request can still be fulfilled
      let canFulfill = true
      for (const item of request.equipmentItems || []) {
        const equipment = db.equipment.find(e => e.id === item.equipmentId && !e.isDeleted)
        if (!equipment) { canFulfill = false; break }

        const reservedStatuses = new Set(['pending', 'approved'])
        const reserved = db.requests
          .filter(r => reservedStatuses.has(r.status))
          .filter(r => {
            const a = Date.parse(r.startAt)
            const b = Date.parse(r.endAt)
            const x = Date.parse(request.startAt)
            const y = Date.parse(request.endAt)
            return Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(x) && Number.isFinite(y) && a < y && b > x
          })
          .flatMap(r => r.equipmentItems || [])
          .filter(i => i.equipmentId === equipment.id)
          .reduce((s, i) => s + Number(i.quantity || 0), 0)

        const available = Math.max(0, Number(equipment.totalQuantity || 0) - reserved)
        if (Number(item.quantity || 0) > available) { canFulfill = false; break }
      }

      if (!canFulfill) {
        return { ...request, status: 'rejected', processedByAdminId: session?.userId || request.processedByAdminId, processedAt: now }
      }

      return request
    })

    return db
  })

  return delay(enrichRequest(updated, updated.requests.find(request => request.id === requestId)))
}

export async function rejectRequest(requestId) {
  const session = readSession()
  const updated = updateDb(db => {
    db.requests = db.requests.map(request => (request.id === requestId ? { ...request, status: 'rejected', processedByAdminId: session?.userId || request.processedByAdminId, processedAt: new Date().toISOString() } : request))
    return db
  })

  return delay(enrichRequest(updated, updated.requests.find(request => request.id === requestId)))
}

export async function resetRequestToPending(requestId) {
  const session = readSession()
  const updated = updateDb(db => {
    db.requests = db.requests.map(request => {
      if (request.id !== requestId) return request
      if (request.processedByAdminId && session?.userId && request.processedByAdminId !== session.userId) return request

      return {
        ...request,
        status: 'pending',
        assignedPersonnel: '',
        completionRemarks: '',
        processedByAdminId: null,
        processedAt: null,
        completedByAdminId: null,
        completedAt: null,
      }
    })
    return db
  })

  return delay(enrichRequest(updated, updated.requests.find(request => request.id === requestId)))
}

export async function completeRequest(requestId, completionRemarks) {
  const session = readSession()
  const updated = updateDb(db => {
    db.requests = db.requests.map(request => (request.id === requestId ? { ...request, status: 'completed', completionRemarks: completionRemarks || '', completedByAdminId: session?.userId || request.completedByAdminId, completedAt: new Date().toISOString() } : request))
    return db
  })

  return delay(enrichRequest(updated, updated.requests.find(request => request.id === requestId)))
}
