import React from 'react'
import RequestBoard from '../../components/RequestBoard.jsx'

export default function EquipmentAdminRequests() {
  return (
    <RequestBoard
      title="Approved Requests"
      mode="history"
      scope="approved"
      sidebarRole="equipment-admin"
      hideSortToggle
      fixedSort={{ key: 'createdAt', label: 'Oldest First', direction: 'asc' }}
    />
  )
}
