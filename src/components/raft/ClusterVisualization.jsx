import React, { useMemo } from 'react'

// ─── Node positions (pentagon layout) ────────────────────────────────────────
function getNodePositions(count, cx, cy, r) {
  const positions = []
  for (let i = 0; i < count; i++) {
    const angle = (-Math.PI / 2) + (2 * Math.PI * i) / count
    positions.push({
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    })
  }
  return positions
}

const NODE_RADIUS = 30
const SVG_W = 480
const SVG_H = 340

// Colors by role/health
function getNodeStyle(node) {
  if (node.health === 'failed')      return { stroke: '#ff3d5a', fill: 'rgba(255,61,90,0.12)',  text: '#ff3d5a',  glow: '#ff3d5a' }
  if (node.health === 'partitioned') return { stroke: '#ff9f43', fill: 'rgba(255,159,67,0.12)', text: '#ff9f43',  glow: '#ff9f43' }
  if (node.role === 'leader')        return { stroke: '#00e5a0', fill: 'rgba(0,229,160,0.12)',  text: '#00e5a0',  glow: '#00e5a0' }
  if (node.role === 'candidate')     return { stroke: '#f5c518', fill: 'rgba(245,197,24,0.12)', text: '#f5c518',  glow: '#f5c518' }
  return                                    { stroke: '#4db3ff', fill: 'rgba(77,179,255,0.10)', text: '#4db3ff',  glow: '#4db3ff' }
}

const MSG_COLORS = {
  heartbeat:  '#00e5a0',
  append:     '#a78bfa',
  vote_req:   '#f5c518',
  vote_grant: '#00e5a0',
}

const MSG_LABELS = {
  heartbeat:  '♥',
  append:     '⊕',
  vote_req:   '?',
  vote_grant: '✓',
}

// Get edge points between two node centers
function edgePoints(p1, p2, r) {
  const dx = p2.x - p1.x
  const dy = p2.y - p1.y
  const len = Math.sqrt(dx * dx + dy * dy)
  if (len === 0) return { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y }
  const ux = dx / len, uy = dy / len
  return {
    x1: p1.x + ux * r,
    y1: p1.y + uy * r,
    x2: p2.x - ux * r,
    y2: p2.y - uy * r,
  }
}

export default function ClusterVisualization({ nodes, messages, scenario, electionStepIndex, electionSteps }) {
  const cx = SVG_W / 2
  const cy = SVG_H / 2 - 10
  const radius = Math.min(cx, cy) - NODE_RADIUS - 20

  const positions = useMemo(() => {
    const base = getNodePositions(Math.min(nodes.length, 7), cx, cy, radius)
    return base
  }, [nodes.length, cx, cy, radius])

  const currentStep = scenario === 'election' ? electionSteps[electionStepIndex] : null

  return (
    <div className="raft-card p-3" style={{ background: '#08101f' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4, padding: '0 4px' }}>
        <span style={{ fontFamily: 'Syne', fontSize: 13, fontWeight: 700, color: '#7a8fb8', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          Cluster Topology
        </span>
        <div className="flex gap-3" style={{ fontSize: 11, fontFamily: 'JetBrains Mono', color: '#3d5078' }}>
          <span style={{ color: '#00e5a0' }}>● Leader</span>
          <span style={{ color: '#4db3ff' }}>● Follower</span>
          <span style={{ color: '#f5c518' }}>● Candidate</span>
          <span style={{ color: '#ff3d5a' }}>● Failed</span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Glow filters */}
          <filter id="glow-green" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="glow-blue" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="glow-red" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <marker id="arrowhead" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L0,6 L8,3 z" fill="#1d2e52" />
          </marker>
        </defs>

        {/* Background lines between all nodes */}
        {nodes.map((n1, i) =>
          nodes.map((n2, j) => {
            if (j <= i) return null
            const p1 = positions[i], p2 = positions[j]
            if (!p1 || !p2) return null
            const { x1, y1, x2, y2 } = edgePoints(p1, p2, NODE_RADIUS + 2)
            const isPartitioned =
              (n1.health === 'partitioned' || n2.health === 'partitioned') && scenario === 'partition'
            return (
              <line
                key={`edge-${i}-${j}`}
                x1={x1} y1={y1} x2={x2} y2={y2}
                stroke={isPartitioned ? 'rgba(255,159,67,0.15)' : 'rgba(29,46,82,0.7)'}
                strokeWidth={1}
                strokeDasharray={isPartitioned ? '4,4' : ''}
              />
            )
          })
        )}

        {/* Animated messages */}
        {messages.map(msg => {
          const fromIdx = nodes.findIndex(n => n.id === msg.from)
          const toIdx   = nodes.findIndex(n => n.id === msg.to)
          if (fromIdx < 0 || toIdx < 0) return null
          const p1 = positions[fromIdx], p2 = positions[toIdx]
          if (!p1 || !p2) return null
          const { x1, y1, x2, y2 } = edgePoints(p1, p2, NODE_RADIUS + 4)
          const color = MSG_COLORS[msg.type] || '#ffffff'
          const label = MSG_LABELS[msg.type] || '·'
          const pathId = `msg-path-${msg.id}`
          const dur    = msg.type === 'heartbeat' ? '1.2s' : '1.5s'

          return (
            <g key={msg.id}>
              {/* Faint travel line */}
              <line
                x1={x1} y1={y1} x2={x2} y2={y2}
                stroke={color}
                strokeWidth={1}
                strokeOpacity={0.2}
                strokeDasharray="3,3"
              />
              {/* Hidden path for animateMotion */}
              <path id={pathId} d={`M ${x1} ${y1} L ${x2} ${y2}`} fill="none" stroke="none" />
              {/* Animated dot */}
              <circle r="5" fill={color} style={{ filter: `drop-shadow(0 0 4px ${color})` }}>
                <animateMotion dur={dur} begin="0s" fill="freeze" path={`M ${x1} ${y1} L ${x2} ${y2}`} />
                <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur={dur} begin="0s" fill="freeze" />
              </circle>
              {/* Label on dot — appears at midpoint */}
              <text
                style={{
                  fontFamily: 'JetBrains Mono',
                  fontSize: 9,
                  fill: color,
                  opacity: 0.7,
                }}
              >
                <animateMotion
                  dur={dur}
                  begin="0s"
                  fill="freeze"
                  path={`M ${x1 - 4} ${y1 - 10} L ${x2 - 4} ${y2 - 10}`}
                />
                <animate attributeName="opacity" values="0;0.7;0.7;0" keyTimes="0;0.1;0.85;1" dur={dur} begin="0s" fill="freeze" />
                {label}
              </text>
            </g>
          )
        })}

        {/* Nodes */}
        {nodes.map((node, i) => {
          const pos = positions[i]
          if (!pos) return null
          const style = getNodeStyle(node)
          const isHighlighted = currentStep?.highlightNodes?.includes(node.id)
          const isLeader = node.role === 'leader'
          const isFailed = node.health === 'failed'
          const isPartitioned = node.health === 'partitioned'

          return (
            <g key={node.id}>
              {/* Leader pulse ring */}
              {isLeader && (
                <circle
                  cx={pos.x} cy={pos.y}
                  fill="none"
                  stroke="#00e5a0"
                  strokeWidth="1"
                  strokeOpacity="0"
                  r="30"
                >
                  <animate attributeName="r"       values="30;50"    dur="2s" begin="0s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.6;0"    dur="2s" begin="0s" repeatCount="indefinite" />
                </circle>
              )}

              {/* Highlight ring for election step */}
              {isHighlighted && (
                <circle
                  cx={pos.x} cy={pos.y}
                  fill="none"
                  stroke={style.stroke}
                  strokeWidth="2"
                  strokeDasharray="5,3"
                  r="38"
                  strokeOpacity="0.6"
                >
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    from={`0 ${pos.x} ${pos.y}`}
                    to={`360 ${pos.x} ${pos.y}`}
                    dur="4s"
                    repeatCount="indefinite"
                  />
                </circle>
              )}

              {/* Node circle */}
              <circle
                cx={pos.x}
                cy={pos.y}
                r={NODE_RADIUS}
                fill={style.fill}
                stroke={style.stroke}
                strokeWidth={isHighlighted ? 2 : 1.5}
                style={{ filter: `drop-shadow(0 0 ${isLeader ? 8 : 4}px ${style.glow})` }}
              />

              {/* Partition strikethrough */}
              {isPartitioned && (
                <>
                  <line x1={pos.x - 20} y1={pos.y - 20} x2={pos.x + 20} y2={pos.y + 20} stroke="#ff9f43" strokeWidth="1.5" />
                  <line x1={pos.x + 20} y1={pos.y - 20} x2={pos.x - 20} y2={pos.y + 20} stroke="#ff9f43" strokeWidth="1.5" />
                </>
              )}

              {/* Failed X */}
              {isFailed && (
                <>
                  <line x1={pos.x - 14} y1={pos.y - 14} x2={pos.x + 14} y2={pos.y + 14} stroke="#ff3d5a" strokeWidth="2.5" />
                  <line x1={pos.x + 14} y1={pos.y - 14} x2={pos.x - 14} y2={pos.y + 14} stroke="#ff3d5a" strokeWidth="2.5" />
                </>
              )}

              {/* Node label */}
              {!isFailed && !isPartitioned && (
                <text
                  x={pos.x}
                  y={pos.y + 1}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  style={{
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: 14,
                    fontWeight: 600,
                    fill: style.text,
                  }}
                >
                  {node.label}
                </text>
              )}

              {/* Role label below node */}
              <text
                x={pos.x}
                y={pos.y + NODE_RADIUS + 14}
                textAnchor="middle"
                style={{
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: 10,
                  fill: style.text,
                  opacity: 0.8,
                }}
              >
                {isFailed ? 'FAILED' : isPartitioned ? 'PARTITION' : node.role === 'leader' ? 'LEADER' : node.role === 'candidate' ? 'CANDID' : 'FOLLOWER'}
              </text>

              {/* Term badge */}
              <text
                x={pos.x}
                y={pos.y + NODE_RADIUS + 25}
                textAnchor="middle"
                style={{
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: 9,
                  fill: '#3d5078',
                }}
              >
                T{node.term} · L{node.logIndex}
              </text>
            </g>
          )
        })}
      </svg>

      {/* Legend row */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginTop: 2, paddingBottom: 2 }}>
        {[
          { color: '#00e5a0', label: '♥ Heartbeat' },
          { color: '#a78bfa', label: '⊕ AppendEntries' },
          { color: '#f5c518', label: '? RequestVote' },
          { color: '#00e5a0', label: '✓ VoteGranted' },
        ].map(({ color, label }) => (
          <span key={label} style={{ fontSize: 10, fontFamily: 'JetBrains Mono', color }}>
            {label}
          </span>
        ))}
      </div>
    </div>
  )
}
