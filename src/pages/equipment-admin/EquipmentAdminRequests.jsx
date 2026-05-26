import React from 'react'
import RequestBoard from '../../components/RequestBoard.jsx'

export default function EquipmentAdminRequests() {
  return <RequestBoard title="All Requests" mode="history" scope="all" sidebarRole="equipment-admin" />
}
