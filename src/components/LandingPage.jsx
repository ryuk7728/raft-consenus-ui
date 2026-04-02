import React, { useMemo, useState } from 'react'
import { getSocket } from '../lib/socket'

export default function LandingPage({ onEnterRoom }) {
  const socket = useMemo(() => getSocket(), [])
  const [joinCode, setJoinCode] = useState('')
  const [username, setUsername] = useState('')
  const [mode, setMode] = useState(null) // 'create' | 'join'
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleCreate = () => {
    if (!username.trim()) { setError('Enter your name first'); return }
    setSubmitting(true)
    socket.emit('createRoom', { username: username.trim() }, (response) => {
      setSubmitting(false)
      if (!response?.ok) {
        setError(response?.error || 'Could not create room')
        return
      }

      onEnterRoom({ roomCode: response.roomId, username: username.trim(), isCreator: true })
    })
  }

  const handleJoin = () => {
    if (!username.trim()) { setError('Enter your name first'); return }
    if (joinCode.trim().length < 4) { setError('Enter a valid room code'); return }
    setSubmitting(true)
    socket.emit('joinRoom', { roomId: joinCode.trim().toUpperCase(), username: username.trim() }, (response) => {
      setSubmitting(false)
      if (!response?.ok) {
        setError(response?.error || 'Could not join room')
        return
      }

      onEnterRoom({ roomCode: joinCode.trim().toUpperCase(), username: username.trim(), isCreator: false })
    })
  }

  return (
    <div className="min-h-screen grid-pattern relative overflow-hidden flex items-center justify-center">
      {/* Scanline */}
      <div className="scanline" />

      {/* Background glows */}
      <div className="hero-glow" style={{ top: '-200px', left: '50%', transform: 'translateX(-50%)' }} />
      <div
        style={{
          position: 'absolute', width: '400px', height: '400px',
          background: 'radial-gradient(ellipse at center, rgba(77,179,255,0.05) 0%, transparent 70%)',
          bottom: '-100px', right: '10%', borderRadius: '50%', pointerEvents: 'none',
        }}
      />

      <div className="relative z-10 w-full max-w-2xl px-6 py-12 flex flex-col items-center gap-8 animate-fadeIn">
        {/* Logo / Title */}
        <div className="flex flex-col items-center gap-3">
          <div className="flex items-center gap-3 mb-1">
            <div
              style={{
                width: 44, height: 44, borderRadius: 10,
                background: 'linear-gradient(135deg, #00e5a0 0%, #4db3ff 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 0 20px rgba(0,229,160,0.35)',
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="5" cy="12" r="3" fill="white" />
                <circle cx="19" cy="5"  r="3" fill="white" />
                <circle cx="19" cy="19" r="3" fill="white" />
                <path d="M8 12 L16 6M8 12 L16 18" stroke="white" strokeWidth="1.5" />
              </svg>
            </div>
            <span
              style={{ fontFamily: 'Syne, sans-serif', fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em' }}
              className="text-white"
            >
              Raft
              <span style={{ color: '#00e5a0' }}>-OT</span>
            </span>
          </div>
          <p style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: 14, color: '#7a8fb8', textAlign: 'center', maxWidth: 400 }}>
            Raft Consensus–based Collaborative Document Editing.
            <br />A Distributed Computing demonstration — SWE4003
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap gap-2 mt-2 justify-center">
            {['Leader Election', 'Log Replication', 'Fault Tolerance', 'OT Editing'].map(f => (
              <span
                key={f}
                className="badge"
                style={{
                  background: 'rgba(77,179,255,0.08)',
                  borderColor: 'rgba(77,179,255,0.2)',
                  color: '#4db3ff',
                  fontSize: 11,
                }}
              >
                {f}
              </span>
            ))}
          </div>
        </div>

        {/* Main card */}
        <div className="raft-card w-full p-7" style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
          {/* Username first */}
          <div className="mb-6">
            <label style={{ fontSize: 12, fontFamily: 'JetBrains Mono', color: '#7a8fb8', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Your Name
            </label>
            <input
              className="raft-input mt-2"
              placeholder="e.g. Pranay"
              value={username}
              onChange={e => { setUsername(e.target.value); setError('') }}
              onKeyDown={e => e.key === 'Enter' && mode === 'create' && handleCreate()}
            />
          </div>

          {!mode && (
            <div className="flex flex-col gap-3">
              <button
                onClick={() => setMode('create')}
                style={{
                  background: 'linear-gradient(135deg, rgba(0,229,160,0.15) 0%, rgba(0,229,160,0.05) 100%)',
                  border: '1px solid rgba(0,229,160,0.4)',
                  borderRadius: 9,
                  padding: '14px 20px',
                  color: '#00e5a0',
                  fontFamily: 'Plus Jakarta Sans, sans-serif',
                  fontWeight: 600,
                  fontSize: 15,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,229,160,0.2)'}
                onMouseLeave={e => e.currentTarget.style.background = 'linear-gradient(135deg, rgba(0,229,160,0.15) 0%, rgba(0,229,160,0.05) 100%)'}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Create New Room
              </button>
              <button
                onClick={() => setMode('join')}
                style={{
                  background: 'rgba(77,179,255,0.08)',
                  border: '1px solid rgba(77,179,255,0.3)',
                  borderRadius: 9,
                  padding: '14px 20px',
                  color: '#4db3ff',
                  fontFamily: 'Plus Jakarta Sans, sans-serif',
                  fontWeight: 600,
                  fontSize: 15,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(77,179,255,0.15)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(77,179,255,0.08)'}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 12l2 2 4-4" /><path d="M21 12c0 4.97-4.03 9-9 9S3 16.97 3 12 7.03 3 12 3s9 4.03 9 9z" />
                </svg>
                Join Existing Room
              </button>
            </div>
          )}

          {mode === 'create' && (
            <div className="animate-slideUp">
              <p style={{ fontSize: 13, color: '#7a8fb8', marginBottom: 16 }}>
                A unique room code will be generated. Share it with collaborators.
              </p>
              <div className="flex gap-3">
              <button
                onClick={handleCreate}
                disabled={submitting}
                style={{
                  background: 'linear-gradient(135deg, #00e5a0 0%, #00c98a 100%)',
                  border: 'none',
                    borderRadius: 8,
                    padding: '12px 22px',
                    color: '#07091a',
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                    fontWeight: 700,
                  fontSize: 14,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  opacity: submitting ? 0.7 : 1,
                  flex: 1,
                }}
              >
                  {submitting ? 'Creating…' : 'Create Room →'}
                </button>
                <button
                  onClick={() => { setMode(null); setError('') }}
                  style={{
                    background: 'transparent',
                    border: '1px solid #162442',
                    borderRadius: 8,
                    padding: '12px 16px',
                    color: '#7a8fb8',
                    fontSize: 14,
                    cursor: 'pointer',
                  }}
                >
                  Back
                </button>
              </div>
            </div>
          )}

          {mode === 'join' && (
            <div className="animate-slideUp">
              <label style={{ fontSize: 12, fontFamily: 'JetBrains Mono', color: '#7a8fb8', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                Room Code
              </label>
              <input
                className="raft-input mt-2 mb-4"
                placeholder="e.g. RAFT42"
                value={joinCode}
                onChange={e => { setJoinCode(e.target.value.toUpperCase()); setError('') }}
                onKeyDown={e => e.key === 'Enter' && handleJoin()}
                style={{ textTransform: 'uppercase', letterSpacing: '0.15em', fontSize: 18 }}
              />
              <div className="flex gap-3">
              <button
                onClick={handleJoin}
                disabled={submitting}
                style={{
                  background: 'linear-gradient(135deg, #4db3ff 0%, #2d9fef 100%)',
                  border: 'none',
                    borderRadius: 8,
                    padding: '12px 22px',
                    color: '#07091a',
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                    fontWeight: 700,
                  fontSize: 14,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  opacity: submitting ? 0.7 : 1,
                  flex: 1,
                }}
              >
                  {submitting ? 'Joining…' : 'Join Room →'}
                </button>
                <button
                  onClick={() => { setMode(null); setError('') }}
                  style={{
                    background: 'transparent',
                    border: '1px solid #162442',
                    borderRadius: 8,
                    padding: '12px 16px',
                    color: '#7a8fb8',
                    fontSize: 14,
                    cursor: 'pointer',
                  }}
                >
                  Back
                </button>
              </div>
            </div>
          )}

          {error && (
            <p style={{ color: '#ff3d5a', fontSize: 13, marginTop: 12, fontFamily: 'JetBrains Mono' }}>
              ⚠ {error}
            </p>
          )}
        </div>

        {/* Tech stack note */}
        <p style={{ fontSize: 12, color: '#3d5078', fontFamily: 'JetBrains Mono', textAlign: 'center' }}>
          SWE4003 · Distributed Computing · Raft Consensus + OT
        </p>
      </div>
    </div>
  )
}
