import React from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Box, ClipboardList, Clock3, LogOut, RotateCcw, Users, User, X, BookOpen } from 'lucide-react'
import { getCurrentUser, logout } from '../../fake-backend/api.js'

const navConfigs = {
  'system-admin': [
    { label: 'Admin Directory', icon: Users, path: '/system-admin/directory' },
    { label: 'Audit Logs', icon: ClipboardList, path: '/system-admin/audit-logs' },
  ],
  'multimedia-admin': [
    { label: 'Pending Requests', icon: Clock3, path: '/multimedia-admin/pending' },
    { label: 'Requests', icon: ClipboardList, path: '/multimedia-admin/requests' },
  ],
  'equipment-admin': [
    { label: 'Requests', icon: ClipboardList, path: '/equipment-admin/requests' },
    { label: 'Return Equipment', icon: RotateCcw, path: '/equipment-admin/return' },
    { label: 'Equipment', icon: Box, path: '/equipment-admin/equipment' },
    { label: 'History', icon: Clock3, path: '/equipment-admin/history' },
  ],
}

export default function Sidebar({ role }) {
  const navigate = useNavigate()
  const location = useLocation()
  const navItems = navConfigs[role] || []
  const [user, setUser] = React.useState({ username: 'admin', roleLabel: 'Admin', avatar: 'AA' })
  const [showLogoutConfirm, setShowLogoutConfirm] = React.useState(false)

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

  const handleLogoutClick = () => {
    setShowLogoutConfirm(true)
  }

  const confirmLogout = async () => {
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
        {role === 'system-admin' && (
          <button
            className="nav-item"
            onClick={() => navigate('/system-admin/directory?openCourses=1')}
          >
            <BookOpen />
            Course & Section
          </button>
        )}
        <button
          className="nav-item"
          onClick={handleLogoutClick}
        >
          <LogOut />
          Log Out
        </button>
      </nav>

      <div className="sidebar-footer">
        <button className="sidebar-profile-button" onClick={() => navigate('/profile')}>
          <div className="sidebar-user-avatar" aria-hidden="true">
            <User />
          </div>
          <div className="sidebar-user-meta">
            <div className="sidebar-user-name">{user.username}</div>
            <div className="sidebar-user-role">{user.roleLabel}</div>
          </div>
        </button>
      </div>

      {showLogoutConfirm && (
        <div className="modal-overlay">
          <div className="modal modal-small">
            <div className="modal-header">
              <div className="modal-header-left danger-text">Log Out</div>
              <button className="icon-btn" onClick={() => setShowLogoutConfirm(false)}><X /></button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to log out?</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowLogoutConfirm(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={confirmLogout}>Log Out</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
