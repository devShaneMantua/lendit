import React from 'react'
import RequestBoard from '../../components/RequestBoard.jsx'

export default function PendingRequests() {
  return <RequestBoard title="Pending Requests" mode="pending" scope="pending" sidebarRole="multimedia-admin" />
}
