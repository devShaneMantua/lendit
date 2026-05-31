const requestDateFormatter = new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' })
const requestDateTimeFormatter = new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit', year: '2-digit', hour: 'numeric', minute: '2-digit' })

export function formatDateShort(value) {
  if (!value) return '--'
  return requestDateFormatter.format(new Date(value))
}

export function formatDateLong(value) {
  if (!value) return '--'
  const date = new Date(value)
  const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(date)
  const day = requestDateFormatter.format(date)
  return `${time} - ${day}`
}

export function toDateInputValue(value) {
  if (!value) return ''
  return new Date(value).toISOString().slice(0, 10)
}

export function fromDateInputValue(value, endOfDay = false) {
  if (!value) return null
  return new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`)
}

export function requestStatusClass(status) {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'pending') return 'status-pending'
  if (normalized === 'approved') return 'status-approved'
  if (normalized === 'rejected') return 'status-rejected'
  if (normalized === 'completed') return 'status-completed'
  if (normalized === 'available') return 'status-available'
  if (normalized === 'borrowed') return 'status-borrowed'
  if (normalized === 'reserved') return 'status-reserved'
  return ''
}

export function requestStatusLabel(status) {
  const normalized = String(status || '')
  return normalized ? normalized.charAt(0).toUpperCase() + normalized.slice(1) : '--'
}

export function matchRequestSearch(request, search) {
  const term = search.trim().toLowerCase()
  if (!term) return true

  return [request.applicantName, request.applicantIdNumber, request.applicantCourseSection, request.applicantEmail, request.requestId, request.reason, requestStatusLabel(request.status)]
    .some(value => String(value || '').toLowerCase().includes(term))
}

export function withinDateRange(request, range) {
  const start = range.start ? fromDateInputValue(range.start, false) : null
  const end = range.end ? fromDateInputValue(range.end, true) : null
  const requestDate = request.startAt ? new Date(request.startAt) : null

  if (!requestDate) return true
  if (start && requestDate < start) return false
  if (end && requestDate > end) return false
  return true
}

export function sortRequests(requests, sortKey, sortDir) {
  const direction = sortDir === 'desc' ? -1 : 1
  return [...requests].sort((left, right) => {
    if (sortKey === 'applicantName') {
      return left.applicantName.localeCompare(right.applicantName) * direction
    }

    const leftValue = new Date(left[sortKey] || 0).getTime()
    const rightValue = new Date(right[sortKey] || 0).getTime()
    return (leftValue - rightValue) * direction
  })
}

export function equipmentTypeLabel(type) {
  const labels = {
    light_equipment: 'Light Equipment',
    photo_video_equipment: 'Photo & Video',
    computer_equipment: 'Computer Equipment',
    multimedia_accessories: 'Multimedia Accessories',
    audio_equipment: 'Audio Equipment',
  }

  return labels[type] || type
}