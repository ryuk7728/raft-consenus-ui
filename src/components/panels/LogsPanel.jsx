import React, { useEffect, useRef } from 'react'

const OP_COLORS = {
  INSERT:         { bg: 'rgba(0,229,160,0.07)',  text: '#00e5a0', border: 'rgba(0,229,160,0.15)'  },
  DELETE:         { bg: 'rgba(255,61,90,0.07)',  text: '#ff3d5a', border: 'rgba(255,61,90,0.15)'  },
  LEADER:         { bg: 'rgba(245,197,24,0.07)', text: '#f5c518', border: 'rgba(245,197,24,0.15)' },
  LOG:            { bg: 'rgba(245,197,24,0.07)', text: '#f5c518', border: 'rgba(245,197,24,0.15)' },
  NET:            { bg: 'rgba(255,159,67,0.07)', text: '#ff9f43', border: 'rgba(255,159,67,0.15)' },
  CLUSTER:        { bg: 'rgba(0,229,160,0.07)',  text: '#00e5a0', border: 'rgba(0,229,160,0.15)'  },
  NODE:           { bg: 'rgba(77,179,255,0.07)', text: '#4db3ff', border: 'rgba(77,179,255,0.15)' },
  default:        { bg: 'rgba(77,179,255,0.05)', text: '#4db3ff', border: 'rgba(77,179,255,0.12)' },
}

function getOpStyle(operation) {
  const key = operation.split(' ')[0].toUpperCase()
  return OP_COLORS[key] || OP_COLORS.default
}

export default function LogsPanel({ logs }) {
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs.length])

  return (
    <div className="raft-card flex flex-col" style={{ minHeight: 0, background: '#08101f' }}>
      {/* Header */}
      <div
        style={{
          padding: '10px 14px',
          borderBottom: '1px solid #162442',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#7a8fb8" strokeWidth="2">
            <path d="M9 12l2 2 4-4" /><rect x="3" y="3" width="18" height="18" rx="2" />
          </svg>
          <span style={{ fontFamily: 'Syne', fontSize: 12, fontWeight: 700, color: '#7a8fb8', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
            Raft Log
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10, fontSize: 10, fontFamily: 'JetBrains Mono' }}>
          <span style={{ color: '#00e5a0' }}>● committed</span>
          <span style={{ color: '#3d5078' }}>○ pending</span>
        </div>
      </div>

      {/* Column headers */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '36px 28px 1fr 54px',
          gap: 8,
          padding: '6px 14px',
          borderBottom: '1px solid #0f1e38',
          flexShrink: 0,
        }}
      >
        {['IDX', 'T', 'OPERATION', 'TIME'].map(h => (
          <span key={h} style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: '#3d5078', letterSpacing: '0.08em' }}>
            {h}
          </span>
        ))}
      </div>

      {/* Log entries */}
      <div style={{ overflowY: 'auto', flex: 1, padding: '4px 0' }}>
        {logs.map(entry => {
          const opStyle = getOpStyle(entry.operation)
          return (
            <div
              key={entry.id}
              className={entry.isNew ? 'log-entry-new' : ''}
              style={{
                display: 'grid',
                gridTemplateColumns: '36px 28px 1fr 54px',
                gap: 8,
                padding: '5px 14px',
                borderBottom: '1px solid rgba(22,36,66,0.4)',
                alignItems: 'center',
                transition: 'background 0.2s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#0d1628'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              {/* Index */}
              <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: '#3d5078' }}>
                [{entry.index}]
              </span>

              {/* Term */}
              <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: '#1d2e52' }}>
                {entry.term}
              </span>

              {/* Operation */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden' }}>
                <span
                  style={{
                    width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
                    background: entry.committed ? '#00e5a0' : '#3d5078',
                    boxShadow: entry.committed ? '0 0 4px #00e5a0' : 'none',
                  }}
                />
                <span
                  style={{
                    fontFamily: 'JetBrains Mono',
                    fontSize: 11,
                    color: opStyle.text,
                    background: opStyle.bg,
                    border: `1px solid ${opStyle.border}`,
                    borderRadius: 4,
                    padding: '1px 6px',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '100%',
                  }}
                >
                  {entry.operation}
                </span>
              </div>

              {/* Timestamp */}
              <span style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: '#3d5078', textAlign: 'right' }}>
                {entry.timestamp}
              </span>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {/* Footer */}
      <div
        style={{
          padding: '6px 14px',
          borderTop: '1px solid #162442',
          display: 'flex',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: '#3d5078' }}>
          {logs.filter(l => l.committed).length} committed · {logs.filter(l => !l.committed).length} pending
        </span>
        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: '#3d5078' }}>
          {logs.length} entries total
        </span>
      </div>
    </div>
  )
}
