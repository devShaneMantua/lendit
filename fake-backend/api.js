import { computeAvailability, clearSession, readDb, readSession, updateDb, writeSession } from './store.js'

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
        username: payload.username?.trim() || admin.username,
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
      recoveryCode: existing?.recoveryCode || `TMP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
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

export async function saveEquipment(payload) {
  const updated = updateDb(db => {
    const existing = payload.id ? db.equipment.find(item => item.id === payload.id) : null
    const nextItem = {
      id: existing?.id || Date.now(),
      itemId: existing?.itemId || `EQ${String(db.equipment.filter(item => !item.isDeleted).length + 1).padStart(3, '0')}`,
      name: payload.name?.trim() || existing?.name || '',
      type: payload.type || existing?.type || 'photo_video_equipment',
      imageUrl: payload.imageUrl ?? existing?.imageUrl ?? '',
      totalQuantity: Number(payload.totalQuantity || existing?.totalQuantity || 1),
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
    const inUse = db.requests.some(request => (request.equipmentItems || []).some(item => item.equipmentId === itemId))
    if (inUse) {
      throw new Error('This equipment cannot be deleted because it is referenced by a request.')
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

    for (const item of selectedItems) {
      const equipment = db.equipment.find(entry => entry.id === item.equipmentId && !entry.isDeleted)
      if (!equipment) {
        throw new Error('Selected equipment no longer exists.')
      }

      const available = computeAvailability(db, equipment.id)
      if (Number(item.quantity || 0) > available) {
        throw new Error(`Not enough availability for ${equipment.name}.`)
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
    db.requests = db.requests.map(request => (request.id === requestId ? { ...request, status: 'approved', assignedPersonnel: payload.assignedPersonnel || '', processedByAdminId: session?.userId || request.processedByAdminId, processedAt: new Date().toISOString() } : request))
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
