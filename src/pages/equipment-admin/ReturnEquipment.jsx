import React from 'react'
import RequestBoard from '../../components/RequestBoard.jsx'

export default function ReturnEquipment() {
  return <RequestBoard title="Return Equipment" mode="return" scope="approved" sidebarRole="equipment-admin" />
}
