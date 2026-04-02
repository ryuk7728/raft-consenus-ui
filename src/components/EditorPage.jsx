import React from 'react'
import { useRaftSimulation } from '../hooks/useRaftSimulation'
import RoomHeader            from './panels/RoomHeader'
import DocumentEditor        from './editor/DocumentEditor'
import ClusterVisualization  from './raft/ClusterVisualization'
import ElectionNarrator      from './raft/ElectionNarrator'
import LogsPanel             from './panels/LogsPanel'
import ControlsPanel         from './panels/ControlsPanel'

export default function EditorPage({ roomCode: initialCode, username, onLeave }) {
  const raft = useRaftSimulation({ roomCode: initialCode, username })
  const displayCode = raft.roomCode || initialCode

  const handleLeave = () => {
    raft.leaveRoom()
    onLeave()
  }

  return (
    <div
      style={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#06091a',
        overflow: 'hidden',
      }}
    >
      {/* Top header bar */}
      <div style={{ padding: '8px 10px', flexShrink: 0 }}>
        <RoomHeader
          roomCode={displayCode}
          connectedUsers={raft.connectedUsers}
          nodes={raft.nodes}
          scenario={raft.scenario}
          username={username}
          onLeave={handleLeave}
        />
      </div>

      {/* Main layout */}
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1fr 420px',
          gap: 10,
          padding: '0 10px 10px',
          minHeight: 0,
          overflow: 'hidden',
        }}
      >
        {/* ── LEFT: Document Editor ────────────────────────────────── */}
        <div
          className="raft-card"
          style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
        >
          <DocumentEditor
            document={raft.document}
            users={raft.users}
            username={username}
            onEdit={raft.onDocumentEdit}
            isConnecting={raft.isConnecting}
          />
        </div>

        {/* ── RIGHT: Raft Dashboard ─────────────────────────────────── */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            overflow: 'hidden',
            minHeight: 0,
          }}
        >
          {raft.error && (
            <div
              className="raft-card"
              style={{
                padding: '10px 12px',
                color: '#ff9f43',
                border: '1px solid rgba(255,159,67,0.25)',
                background: 'rgba(255,159,67,0.08)',
                fontFamily: 'JetBrains Mono',
                fontSize: 11,
              }}
            >
              {raft.error}
            </div>
          )}

          {/* Cluster Visualization */}
          <ClusterVisualization
            nodes={raft.nodes}
            messages={raft.messages}
            scenario={raft.scenario}
            electionStepIndex={raft.electionStepIndex}
            electionSteps={raft.electionSteps}
          />

          {/* Election Narrator */}
          <ElectionNarrator
            scenario={raft.scenario}
            electionStepIndex={raft.electionStepIndex}
            electionSteps={raft.electionSteps}
          />

          {/* Scrollable lower section */}
          <div
            style={{
              flex: 1,
              display: 'grid',
              gridTemplateRows: '1fr auto',
              gap: 8,
              minHeight: 0,
              overflow: 'hidden',
            }}
          >
            {/* Logs */}
            <div style={{ minHeight: 0, display: 'flex', flexDirection: 'column' }}>
              <LogsPanel logs={raft.logs} />
            </div>

            {/* Controls */}
            <ControlsPanel
              scenario={raft.scenario}
              nodes={raft.nodes}
              onLeaderFailure={raft.simulateLeaderFailure}
              onPartition={raft.simulateNetworkPartition}
              onRecover={raft.recoverCluster}
              onAddNode={raft.addNode}
              onHeartbeat={raft.sendHeartbeat}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
