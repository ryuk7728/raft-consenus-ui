import React from 'react'

const PHASE_COLORS = {
  failure:       { bg: 'rgba(255,61,90,0.1)',   border: 'rgba(255,61,90,0.3)',   text: '#ff3d5a' },
  candidate:     { bg: 'rgba(245,197,24,0.1)',  border: 'rgba(245,197,24,0.3)',  text: '#f5c518' },
  vote_request:  { bg: 'rgba(245,197,24,0.1)',  border: 'rgba(245,197,24,0.3)',  text: '#f5c518' },
  vote_grant:    { bg: 'rgba(0,229,160,0.08)',  border: 'rgba(0,229,160,0.25)',  text: '#00e5a0' },
  election_win:  { bg: 'rgba(0,229,160,0.12)',  border: 'rgba(0,229,160,0.4)',   text: '#00e5a0' },
  log_replicate: { bg: 'rgba(167,139,250,0.1)', border: 'rgba(167,139,250,0.3)', text: '#a78bfa' },
  stable:        { bg: 'rgba(0,229,160,0.08)',  border: 'rgba(0,229,160,0.25)',  text: '#00e5a0' },
}

export default function ElectionNarrator({
  scenario,
  electionStepIndex,
  electionSteps = [],
}) {
  const isActive = scenario === 'election'
  const totalSteps = electionSteps.length

  if (!isActive || totalSteps === 0) {
    return (
      <div className="raft-card p-4" style={{ opacity: 0.5 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#7a8fb8" strokeWidth="2">
            <circle cx="12" cy="12" r="10" /><path d="M12 8v4l3 3" />
          </svg>
          <span style={{ fontFamily: 'Syne', fontSize: 13, fontWeight: 700, color: '#7a8fb8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Election Walkthrough
          </span>
        </div>
        <p style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 12, color: '#3d5078', marginTop: 6 }}>
          Trigger a leader failure to watch the backend drive a real election sequence.
        </p>
      </div>
    )
  }

  return (
    <div className="raft-card p-4" style={{ background: '#08101f' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f5c518" strokeWidth="2">
            <circle cx="12" cy="12" r="10" /><path d="M12 8v4l3 3" />
          </svg>
          <span style={{ fontFamily: 'Syne', fontSize: 13, fontWeight: 700, color: '#f5c518', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Election Walkthrough
          </span>
        </div>
        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: '#7a8fb8' }}>
          {Math.min(electionStepIndex + 1, totalSteps)} / {totalSteps}
        </span>
      </div>

      <div style={{ height: 3, background: '#162442', borderRadius: 2, marginBottom: 14, overflow: 'hidden' }}>
        <div
          style={{
            height: '100%',
            width: `${((Math.min(electionStepIndex + 1, totalSteps)) / totalSteps) * 100}%`,
            background: 'linear-gradient(90deg, #f5c518, #00e5a0)',
            borderRadius: 2,
            transition: 'width 0.4s ease',
          }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 0, maxHeight: 300, overflowY: 'auto' }}>
        {electionSteps.map((step, idx) => {
          const isPast = idx < electionStepIndex
          const isCurrent = idx === electionStepIndex
          const isFuture = idx > electionStepIndex
          const colors = PHASE_COLORS[step.phase] || PHASE_COLORS.stable

          return (
            <div
              key={step.id}
              className="narration-step"
              style={{
                opacity: isFuture ? 0.3 : 1,
                transition: 'opacity 0.3s',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 2,
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  border: `2px solid ${isCurrent ? colors.text : '#162442'}`,
                  background: isCurrent ? colors.bg : isPast ? 'rgba(0,229,160,0.05)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 10,
                  zIndex: 1,
                  boxShadow: isCurrent ? `0 0 8px ${colors.text}` : 'none',
                  transition: 'all 0.3s',
                }}
              >
                {isPast ? (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#00e5a0" strokeWidth="3">
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                ) : (
                  <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: isCurrent ? colors.text : '#3d5078' }}>
                    {step.id}
                  </span>
                )}
              </div>

              <div
                style={{
                  padding: isCurrent ? '8px 10px' : '4px 0',
                  borderRadius: 7,
                  background: isCurrent ? colors.bg : 'transparent',
                  border: isCurrent ? `1px solid ${colors.border}` : '1px solid transparent',
                  transition: 'all 0.35s',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: isCurrent ? 5 : 0 }}>
                  <span style={{ fontSize: isCurrent ? 14 : 11 }}>{step.icon}</span>
                  <span style={{
                    fontFamily: 'Plus Jakarta Sans',
                    fontSize: isCurrent ? 13 : 11,
                    fontWeight: isCurrent ? 600 : 400,
                    color: isCurrent ? colors.text : isPast ? '#4db3ff' : '#3d5078',
                  }}>
                    {step.title}
                  </span>
                </div>

                {isCurrent && (
                  <p style={{
                    fontFamily: 'Plus Jakarta Sans',
                    fontSize: 12,
                    color: '#7a8fb8',
                    lineHeight: 1.6,
                    margin: 0,
                  }}>
                    {step.description}
                  </p>
                )}

                {isCurrent && step.highlightNodes?.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11, color: '#3d5078', fontFamily: 'JetBrains Mono' }}>Nodes:</span>
                    {step.highlightNodes.map(nodeId => (
                      <span
                        key={nodeId}
                        style={{
                          fontFamily: 'JetBrains Mono',
                          fontSize: 11,
                          padding: '2px 7px',
                          borderRadius: 4,
                          background: colors.bg,
                          border: `1px solid ${colors.border}`,
                          color: colors.text,
                        }}
                      >
                        N{nodeId}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div
        style={{
          marginTop: 12,
          borderTop: '1px solid #162442',
          paddingTop: 10,
          fontFamily: 'JetBrains Mono',
          fontSize: 10,
          color: '#3d5078',
        }}
      >
        Steps advance automatically from backend election events.
      </div>
    </div>
  )
}
