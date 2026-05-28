import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

// Public pages
import MakeRequest from './pages/MakeRequest.jsx'
import Landing from './pages/Landing.jsx'
import Profile from './pages/Profile.jsx'

// Auth
import Login from './pages/Login.jsx'

// System Admin pages
import AdminDirectory from './pages/system-admin/AdminDirectory.jsx'
import AuditLogs from './pages/system-admin/AuditLogs.jsx'

// Multimedia Admin pages
import PendingRequests from './pages/multimedia-admin/PendingRequests.jsx'
import MultimediaRequests from './pages/multimedia-admin/MultimediaRequests.jsx'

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
        <Route path="/profile" element={<Profile />} />

        {/* System Admin */}
        <Route path="/system-admin/directory" element={<AdminDirectory />} />
        <Route path="/system-admin/audit-logs" element={<AuditLogs />} />

        {/* Multimedia Admin */}
        <Route path="/multimedia-admin/pending" element={<PendingRequests />} />
        <Route path="/multimedia-admin/requests" element={<MultimediaRequests />} />

        {/* Equipment Admin */}
        <Route path="/equipment-admin/pending" element={<EquipmentPendingRequests />} />
        <Route path="/equipment-admin/requests" element={<EquipmentAdminRequests />} />
        <Route path="/equipment-admin/history" element={<EquipmentAdminHistory />} />
        <Route path="/equipment-admin/return" element={<ReturnEquipment />} />
        <Route path="/equipment-admin/equipment" element={<Equipment />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
