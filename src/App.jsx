import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

// Public pages
import MakeRequest from './pages/MakeRequest.jsx'
import Landing from './pages/Landing.jsx'
import Profile from './pages/Profile.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import RequireRole from './components/RequireRole.jsx'

// Auth
import Login from './pages/Login.jsx'

// System Admin pages
import AdminDirectory from './pages/system-admin/AdminDirectory.jsx'
import AuditLogs from './pages/system-admin/AuditLogs.jsx'

// Multimedia Admin pages
import PendingRequests from './pages/multimedia-admin/PendingRequests.jsx'
import MultimediaRequests from './pages/multimedia-admin/MultimediaRequests.jsx'
import HandledRequests from './pages/multimedia-admin/HandledRequests.jsx'

// Equipment Admin pages
import EquipmentPendingRequests from './pages/equipment-admin/PendingRequests.jsx'
import EquipmentAdminRequests from './pages/equipment-admin/EquipmentAdminRequests.jsx'
import EquipmentAdminHistory from './pages/equipment-admin/EquipmentAdminHistory.jsx'
import ReturnEquipment from './pages/equipment-admin/ReturnEquipment.jsx'
import Equipment from './pages/equipment-admin/Equipment.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/" element={<Landing />} />
        <Route path="/request" element={<MakeRequest />} />

        {/* Auth */}
        <Route path="/login" element={<Login />} />
        <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />

        {/* System Admin */}
        <Route path="/system-admin/directory" element={<RequireAuth><RequireRole allowed={["system-admin"]}><AdminDirectory /></RequireRole></RequireAuth>} />
        <Route path="/system-admin/audit-logs" element={<RequireAuth><RequireRole allowed={["system-admin"]}><AuditLogs /></RequireRole></RequireAuth>} />

        {/* Multimedia Admin */}
        <Route path="/multimedia-admin/pending" element={<RequireAuth><RequireRole allowed={["multimedia-admin"]}><PendingRequests /></RequireRole></RequireAuth>} />
        <Route path="/multimedia-admin/requests" element={<RequireAuth><RequireRole allowed={["multimedia-admin"]}><MultimediaRequests /></RequireRole></RequireAuth>} />
        <Route path="/multimedia-admin/handled" element={<RequireAuth><RequireRole allowed={["multimedia-admin"]}><HandledRequests /></RequireRole></RequireAuth>} />

        {/* Equipment Admin */}
        <Route path="/equipment-admin/pending" element={<RequireAuth><RequireRole allowed={["equipment-admin"]}><EquipmentPendingRequests /></RequireRole></RequireAuth>} />
        <Route path="/equipment-admin/requests" element={<RequireAuth><RequireRole allowed={["equipment-admin"]}><EquipmentAdminRequests /></RequireRole></RequireAuth>} />
        <Route path="/equipment-admin/history" element={<RequireAuth><RequireRole allowed={["equipment-admin"]}><EquipmentAdminHistory /></RequireRole></RequireAuth>} />
        <Route path="/equipment-admin/return" element={<RequireAuth><RequireRole allowed={["equipment-admin"]}><ReturnEquipment /></RequireRole></RequireAuth>} />
        <Route path="/equipment-admin/equipment" element={<RequireAuth><RequireRole allowed={["equipment-admin"]}><Equipment /></RequireRole></RequireAuth>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
