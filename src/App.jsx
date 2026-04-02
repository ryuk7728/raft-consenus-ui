import React, { useState } from 'react'
import LandingPage from './components/LandingPage'
import EditorPage  from './components/EditorPage'

export default function App() {
  const [session, setSession] = useState(null)
  // session: { roomCode, username, isCreator }

  if (!session) {
    return <LandingPage onEnterRoom={setSession} />
  }

  return (
    <EditorPage
      roomCode={session.roomCode}
      username={session.username}
      onLeave={() => setSession(null)}
    />
  )
}
