const CONTEXT_MESSAGES = {
  default: 'Something went wrong. Please try again.',
  loadRequests: 'Unable to load requests right now.',
  loadEquipment: 'Unable to load equipment right now.',
  loadAdmins: 'Unable to load admin accounts right now.',
  loadAuditLogs: 'Unable to load audit logs right now.',
  saveEquipment: 'Unable to save equipment.',
  deleteEquipment: 'Unable to delete equipment.',
  saveAdmin: 'Unable to save the admin account.',
  deleteAdmin: 'Unable to remove the admin account.',
  resetPassword: 'Unable to reset the password.',
  recoveryCode: 'Unable to generate a recovery code.',
  updateProfile: 'Unable to update your profile.',
  changePassword: 'Unable to change your password.',
  login: 'Unable to sign in right now.',
  recoverAccount: 'Account recovery failed.',
  clearAuditLogs: 'Unable to clear audit logs.',
  approveRequest: 'Unable to approve this request.',
  rejectRequest: 'Unable to reject this request.',
  completeRequest: 'Unable to mark this request as returned.',
  sendOtp: 'Unable to send the verification code.',
  submitRequest: 'Unable to submit your request.',
}

export function isHtmlOrMarkup(text) {
  if (typeof text !== 'string') return false
  const sample = text.trim().slice(0, 4000).toLowerCase()
  if (!sample) return false
  if (sample.startsWith('<!doctype') || sample.startsWith('<html')) return true
  if (/<html[\s>]/i.test(sample) || /<head[\s>]/i.test(sample) || /<body[\s>]/i.test(sample)) return true
  if (/<div[\s>]/i.test(sample) && /\bclass=["'][^"']*["']/.test(sample)) return true
  if (/<script[\s>]/i.test(sample) && (sample.includes('vite') || sample.includes('type="module"'))) return true
  return false
}

/** Strip HTML/proxy pages and other non-user-facing error text. */
export function sanitizeUserMessage(text) {
  if (text == null) return ''
  if (typeof text !== 'string') {
    if (typeof text === 'object' && typeof text.message === 'string') {
      return sanitizeUserMessage(text.message)
    }
    return ''
  }

  const trimmed = text.trim()
  if (!trimmed) return ''
  if (isHtmlOrMarkup(trimmed)) return ''
  if (trimmed.length > 320 && /<[a-z][\s/>]/i.test(trimmed)) return ''
  return trimmed
}

function extractApiMessage(payload) {
  if (!payload) return ''
  if (typeof payload === 'string') return sanitizeUserMessage(payload)
  if (Array.isArray(payload)) {
    return payload.map(item => extractApiMessage(item)).filter(Boolean).join(', ')
  }
  if (typeof payload.detail === 'string') return payload.detail
  if (typeof payload.message === 'string') return payload.message
  if (Array.isArray(payload.detail)) {
    return payload.detail
      .map(item => {
        if (typeof item === 'string') return item
        if (item && typeof item.msg === 'string') return item.msg
        return extractApiMessage(item)
      })
      .filter(Boolean)
      .join(', ')
  }
  return ''
}

export function isNetworkError(err) {
  if (!err) return false
  if (err.isNetworkError === true) return true
  const message = String(err.message || '').toLowerCase()
  return (
    message.includes('failed to fetch')
    || message.includes('networkerror')
    || message.includes('network request failed')
    || message.includes('load failed')
    || message.includes('econnrefused')
    || message.includes('err_connection_refused')
    || message.includes('proxy error')
  )
}

function isTechnicalMessage(message) {
  const text = sanitizeUserMessage(message)
  if (!text) return true
  return (
    /^request failed with status \d+/i.test(text)
    || /^failed to fetch$/i.test(text)
    || /^networkerror/i.test(text)
  )
}

export function getFriendlyErrorMessage(err, context = 'default') {
  if (!err) return CONTEXT_MESSAGES[context] || CONTEXT_MESSAGES.default

  if (isNetworkError(err)) {
    return "Can't reach the server. Check your connection and try again."
  }

  const status = err.status
  const apiMessage = extractApiMessage(err.payload)
    || (isTechnicalMessage(err.message) ? '' : sanitizeUserMessage(err.message))

  if (status === 401) {
    return apiMessage || 'Your session has expired. Please sign in again.'
  }
  if (status === 403) {
    return apiMessage || "You don't have permission to do that."
  }
  if (status === 404) {
    return apiMessage || 'The requested item was not found. It may have been removed.'
  }
  if (status === 409 && apiMessage) {
    return apiMessage
  }
  if (status === 422 && apiMessage) {
    return apiMessage
  }
  if (status >= 500) {
    return apiMessage || 'Something went wrong on our side. Please try again in a moment.'
  }

  if (apiMessage) return apiMessage

  return CONTEXT_MESSAGES[context] || CONTEXT_MESSAGES.default
}
