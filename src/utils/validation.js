export function normalizeValidationErrors(payload, fallback = 'Request failed.') {
  const result = { _general: null, fields: {} }
  const fieldAliases = {
    equipment_name: 'name',
    equipment_type: 'type',
    equipment_total_quantity: 'total_quantity',
    new_password: 'new_password',
    confirm_password: 'confirm_password',
  }
  if (!payload) {
    result._general = fallback
    return result
  }

  if (typeof payload === 'string') {
    result._general = payload || fallback
    return result
  }

  function processItem(item) {
    if (!item) return
    if (typeof item === 'string') {
      if (!result._general) result._general = item
      return
    }

    // Pydantic style: {loc: ['body','field'], msg: '...'}
    if (item.loc) {
      const loc = Array.isArray(item.loc) ? item.loc : [item.loc]
      const rawField = String(loc[loc.length - 1] || loc[0] || '')
      const field = fieldAliases[rawField] || rawField
      if (item.msg) {
        if (!result.fields[field]) result.fields[field] = item.msg
        return
      }
    }

    if (typeof item.msg === 'string') {
      if (!result._general) result._general = item.msg
      return
    }

    if (typeof item.detail === 'string') {
      if (!result._general) result._general = item.detail
      return
    }
  }

  if (Array.isArray(payload)) {
    payload.forEach(processItem)
  } else if (Array.isArray(payload.detail)) {
    payload.detail.forEach(processItem)
  } else if (typeof payload.detail === 'string') {
    result._general = payload.detail
  } else if (payload.detail && typeof payload.detail === 'object') {
    processItem(payload.detail)
  } else if (payload.message && typeof payload.message === 'string') {
    result._general = payload.message
  } else if (payload.errors && typeof payload.errors === 'object') {
    Object.entries(payload.errors).forEach(([k, v]) => {
      const field = fieldAliases[k] || k
      if (Array.isArray(v)) result.fields[field] = v.map(x => (typeof x === 'string' ? x : x?.msg || '')).filter(Boolean).join(', ')
      else if (typeof v === 'string') result.fields[field] = v
    })
  }

  if (!result._general && Object.keys(result.fields).length === 0) result._general = fallback
  return result
}

export default normalizeValidationErrors
