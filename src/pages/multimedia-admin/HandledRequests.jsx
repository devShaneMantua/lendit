import React from 'react'
import RequestBoard from '../../components/RequestBoard.jsx'

export default function HandledRequests() {
  return (
    <RequestBoard
      title="My Handled Requests"
      mode="history"
      scope="handled"
      sidebarRole="multimedia-admin"
      enablePagination
    />
  )
}
