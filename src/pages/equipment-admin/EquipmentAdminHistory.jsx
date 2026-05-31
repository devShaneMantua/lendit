import React from 'react'
import RequestBoard from '../../components/RequestBoard.jsx'

export default function EquipmentAdminHistory() {
  return <RequestBoard title="All Requests / History" mode="history" scope="all" sidebarRole="equipment-admin" enablePagination />
}