import React from 'react'

const roleColors = {
  normal:    { bg: 'rgba(0,229,160,0.12)',  border: 'rgba(0,229,160,0.3)',  text: '#00e5a0', dot: '#00e5a0'  },
  election:  { bg: 'rgba(245,197,24,0.12)', border: 'rgba(245,197,24,0.3)', text: '#f5c518', dot: '#f5c518' },
  partition: { bg: 'rgba(255,159,67,0.12)', border: 'rgba(255,159,67,0.3)', text: '#ff9f43', dot: '#ff9f43' },
  recovery:  { bg: 'rgba(0,229,160,0.12)',  border: 'rgba(0,229,160,0.3)',  text: '#00e5a0', dot: '#00e5a0'  },
}

const scenarioLabels = {
  normal:    'Cluster Healthy',
  election:  'Election in Progress',
  partition: 'Network Partitioned',
  recovery:  'Recovering',
}

export default function RoomHeader({ roomCode, connectedUsers, nodes, scenario, username, onLeave }) {
  const leader = nodes.find(n => n.role === 'leader')
  const term   = leader?.term ?? nodes[0]?.term ?? '—'
  const c      = roleColors[scenario] || roleColors.normal

  return (
    <div
      className="raft-card flex items-center justify-between px-4 py-3"
      style={{ flexShrink: 0 }}
    >
      {/* Left: logo + room code */}
      <div className="flex items-center gap-3">
        <div
          style={{
            width: 30, height: 30, borderRadius: 7,
            background: 'linear-gradient(135deg, #00e5a0 0%, #4db3ff 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <circle cx="5" cy="12" r="2.5" fill="white" />
            <circle cx="19" cy="5"  r="2.5" fill="white" />
            <circle cx="19" cy="19" r="2.5" fill="white" />
            <path d="M7.5 12 L16.5 6M7.5 12 L16.5 18" stroke="white" strokeWidth="2" />
          </svg>
        </div>
        <div>
          <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 15, color: '#e2e8f5' }}>
            Raft-OT
          </span>
          <span style={{ marginLeft: 10, fontFamily: 'JetBrains Mono', fontSize: 12, color: '#7a8fb8' }}>
            #{roomCode}
          </span>
        </div>
      </div>

      {/* Center: cluster status chips */}
      <div className="flex items-center gap-3">
        {/* Scenario badge */}
        <div
          className="badge flex items-center gap-2"
          style={{ background: c.bg, borderColor: c.border, color: c.text }}
        >
          <span
            className="status-dot"
            style={{
              background: c.dot,
              boxShadow: `0 0 6px ${c.dot}`,
              animation: 'pulse2 2s ease-in-out infinite',
            }}
          />
          {scenarioLabels[scenario] || 'Healthy'}
        </div>

        <div className="badge" style={{ background: 'rgba(77,179,255,0.08)', borderColor: 'rgba(77,179,255,0.2)', color: '#4db3ff' }}>
          Term {term}
        </div>

        <div className="badge" style={{ background: 'rgba(77,179,255,0.08)', borderColor: 'rgba(77,179,255,0.2)', color: '#4db3ff' }}>
          {nodes.filter(n => n.health === 'healthy').length}/{nodes.length} nodes
        </div>
      </div>

      {/* Right: user + leave */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#7a8fb8" strokeWidth="2">
            <circle cx="12" cy="7" r="4" /><path d="M5 21a7 7 0 0114 0" />
          </svg>
          <span style={{ fontSize: 13, color: '#7a8fb8', fontFamily: 'Plus Jakarta Sans' }}>
            {connectedUsers} online
          </span>
        </div>

        <div
          style={{
            width: 28, height: 28, borderRadius: '50%',
            background: 'linear-gradient(135deg, #00e5a0, #4db3ff)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, fontWeight: 700, color: '#07091a', flexShrink: 0,
          }}
        >
          {username ? username[0].toUpperCase() : 'U'}
        </div>

        <button
          onClick={onLeave}
          style={{
            background: 'rgba(255,61,90,0.08)',
            border: '1px solid rgba(255,61,90,0.2)',
            borderRadius: 6,
            color: '#ff3d5a',
            fontSize: 12,
            padding: '5px 10px',
            cursor: 'pointer',
            fontFamily: 'Plus Jakarta Sans',
          }}
        >
          Leave
        </button>
      </div>
    </div>
  )
}
