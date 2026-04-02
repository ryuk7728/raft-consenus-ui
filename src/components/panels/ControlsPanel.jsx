import React from 'react'

function CtrlBtn({ label, sub, variant, onClick, disabled, icon }) {
  return (
    <button
      className={`btn-base ${variant}`}
      onClick={onClick}
      disabled={disabled}
      title={sub}
    >
      <span style={{ fontSize: 16, flexShrink: 0 }}>{icon}</span>
      <div style={{ textAlign: 'left', flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 500 }}>{label}</div>
        {sub && <div style={{ fontSize: 10, opacity: 0.6, fontFamily: 'JetBrains Mono', marginTop: 1 }}>{sub}</div>}
      </div>
    </button>
  )
}

export default function ControlsPanel({
  scenario,
  nodes,
  onLeaderFailure,
  onPartition,
  onRecover,
  onAddNode,
  onHeartbeat,
}) {
  const hasLeader      = nodes.some(n => n.role === 'leader')
  const hasFailedNodes = nodes.some(n => n.health === 'failed' || n.health === 'partitioned')
  const isElection     = scenario === 'election'
  const isPartition    = scenario === 'partition'
  const nodeCount      = nodes.length

  return (
    <div className="raft-card p-3" style={{ background: '#08101f' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, padding: '0 2px' }}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#7a8fb8" strokeWidth="2">
          <rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" />
        </svg>
        <span style={{ fontFamily: 'Syne', fontSize: 12, fontWeight: 700, color: '#7a8fb8', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
          Simulation Controls
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <CtrlBtn
          icon="💥"
          label="Simulate Leader Failure"
          sub="Triggers leader election"
          variant="btn-danger"
          onClick={onLeaderFailure}
          disabled={!hasLeader || isElection || isPartition}
        />
        <CtrlBtn
          icon="⚡"
          label="Simulate Network Partition"
          sub="Isolates N4 & N5"
          variant="btn-warn"
          onClick={onPartition}
          disabled={isElection || isPartition}
        />
        <CtrlBtn
          icon="🔧"
          label="Recover / Heal Cluster"
          sub="Reconnects failed nodes"
          variant="btn-success"
          onClick={onRecover}
          disabled={!hasFailedNodes && !isPartition}
        />
        <CtrlBtn
          icon="➕"
          label="Add Node"
          sub={nodeCount >= 7 ? 'Max 7 nodes' : `Cluster will have ${nodeCount + 1} nodes`}
          variant="btn-info"
          onClick={onAddNode}
          disabled={nodeCount >= 7 || isElection}
        />
        <CtrlBtn
          icon="♥"
          label="Send Heartbeat"
          sub="Leader → followers"
          variant="btn-success"
          onClick={onHeartbeat}
          disabled={!hasLeader || isElection}
        />
      </div>

      {/* Node status mini grid */}
      <div style={{ marginTop: 12, padding: '8px', background: '#06091a', borderRadius: 7, border: '1px solid #162442' }}>
        <div style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: '#3d5078', marginBottom: 7, letterSpacing: '0.06em' }}>
          NODE STATUS
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {nodes.map(node => {
            let color = '#4db3ff'
            if (node.role === 'leader')        color = '#00e5a0'
            if (node.role === 'candidate')     color = '#f5c518'
            if (node.health === 'failed')      color = '#ff3d5a'
            if (node.health === 'partitioned') color = '#ff9f43'

            return (
              <div
                key={node.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 3,
                  padding: '5px 8px',
                  borderRadius: 6,
                  background: `${color}0f`,
                  border: `1px solid ${color}30`,
                  minWidth: 44,
                }}
              >
                <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, fontWeight: 600, color }}>
                  {node.label}
                </span>
                <span style={{ fontSize: 8, fontFamily: 'JetBrains Mono', color: `${color}aa`, textAlign: 'center' }}>
                  {node.health === 'failed' ? 'FAIL' : node.health === 'partitioned' ? 'PART' : node.role === 'leader' ? 'LDR' : node.role === 'candidate' ? 'CAND' : 'FLWR'}
                </span>
                <span style={{ fontSize: 8, fontFamily: 'JetBrains Mono', color: '#3d5078' }}>
                  T{node.term}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
