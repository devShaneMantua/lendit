export const roleRoutes = {
  'system-admin': '/system-admin/directory',
  'multimedia-admin': '/multimedia-admin/pending',
  'equipment-admin': '/equipment-admin/requests',
}

export function getRoleRoute(roleKey, fallback = '/profile') {
  return roleRoutes[roleKey] || fallback
}