import React from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Box, ClipboardList, Clock3, LogOut, RotateCcw, Users } from 'lucide-react'
import { getCurrentUser, logout } from '../../fake-backend/api.js'

const navConfigs = {
  'system-admin': [
    { label: 'Admin Directory', icon: Users, path: '/system-admin/directory' },
  ],
  'multimedia-admin': [
    { label: 'Pending Requests', icon: Clock3, path: '/multimedia-admin/pending' },
    { label: 'Requests', icon: ClipboardList, path: '/multimedia-admin/requests' },
  ],
  'equipment-admin': [
    { label: 'Requests', icon: ClipboardList, path: '/equipment-admin/requests' },
    { label: 'Return Equipment', icon: RotateCcw, path: '/equipment-admin/return' },
    { label: 'Equipment', icon: Box, path: '/equipment-admin/equipment' },
  ],
}

export default function Sidebar({ role }) {
  const navigate = useNavigate()
  const location = useLocation()
  const navItems = navConfigs[role] || []
  const [user, setUser] = React.useState({ fullName: 'Admin', roleLabel: 'Admin', avatar: 'AA' })

  React.useEffect(() => {
    let mounted = true
    getCurrentUser().then(currentUser => {
      if (!mounted || !currentUser) return
      setUser(currentUser)
    })

    return () => {
      mounted = false
    }
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="sidebar">
      <div className="sidebar-logo">LendIT</div>

      <nav className="sidebar-nav">
        {navItems.map(item => {
          const isActive = location.pathname === item.path
          return (
            <button
              key={item.path}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <item.icon />
              {item.label}
            </button>
          )
        })}
        <button
          className="nav-item"
          onClick={handleLogout}
        >
          <LogOut />
          Log Out
        </button>
      </nav>

      <div className="sidebar-footer">
        <button className="sidebar-profile-button" onClick={() => navigate('/profile')}>
          <div className="sidebar-user-avatar">
            {user.avatar}
          </div>
          <div className="sidebar-user-meta">
            <div className="sidebar-user-name">{user.fullName}</div>
            <div className="sidebar-user-role">{user.roleLabel}</div>
          </div>
        </button>
      </div>
    </div>
  )
}
