import React, { useEffect, useMemo, useRef, useState } from 'react'

const USER_COLORS = ['#00e5a0', '#4db3ff', '#f5c518', '#ff9f43', '#a78bfa', '#ff6b81', '#2ed573']

function downloadText(text, filename) {
  const blob = new Blob([text], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

function getUserColor(index) {
  return USER_COLORS[index % USER_COLORS.length]
}

export default function DocumentEditor({
  document,
  users,
  username,
  onEdit,
  isConnecting,
}) {
  const [title, setTitle] = useState(document?.title || 'Raft-OT Project Report')
  const [content, setContent] = useState(document?.content || '')
  const [saved, setSaved] = useState(true)
  const [editingTitle, setEditingTitle] = useState(false)

  const saveTimer = useRef(null)

  useEffect(() => {
    setTitle(document?.title || 'Raft-OT Project Report')
    setContent(document?.content || '')
    setSaved(true)
  }, [document?.content, document?.title])

  useEffect(() => () => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current)
    }
  }, [])

  const collaboratorUsers = useMemo(() => (
    Array.isArray(users)
      ? users.map((user, index) => ({
          ...user,
          color: getUserColor(index),
        }))
      : []
  ), [users])

  const scheduleSave = (nextTitle, nextContent) => {
    setSaved(false)
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      onEdit({
        title: nextTitle,
        content: nextContent,
      })
    }, 500)
  }

  const handleContentChange = (event) => {
    const nextContent = event.target.value
    setContent(nextContent)
    scheduleSave(title, nextContent)
  }

  const commitTitleChange = () => {
    setEditingTitle(false)
    scheduleSave(title, content)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 0 }}>
      <div
        style={{
          padding: '10px 16px',
          borderBottom: '1px solid #162442',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#09112a',
          borderRadius: '10px 10px 0 0',
          flexShrink: 0,
        }}
      >
        <div style={{ flex: 1 }}>
          {editingTitle ? (
            <input
              autoFocus
              value={title}
              onChange={event => setTitle(event.target.value)}
              onBlur={commitTitleChange}
              onKeyDown={event => {
                if (event.key === 'Enter') {
                  commitTitleChange()
                }
              }}
              style={{
                background: 'transparent',
                border: 'none',
                borderBottom: '1px solid #4db3ff',
                color: '#e2e8f5',
                fontFamily: 'Syne, sans-serif',
                fontSize: 16,
                fontWeight: 700,
                outline: 'none',
                width: '100%',
                maxWidth: 320,
              }}
            />
          ) : (
            <div
              style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'text' }}
              onClick={() => setEditingTitle(true)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#7a8fb8" strokeWidth="2">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" />
                <polyline points="14,2 14,8 20,8" />
              </svg>
              <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 15, color: '#e2e8f5' }}>
                {title}
              </span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#3d5078" strokeWidth="2">
                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {collaboratorUsers.map((user, index) => (
              <div
                key={user.socketId}
                title={user.username}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  background: user.color,
                  border: '2px solid #09112a',
                  marginLeft: index > 0 ? -8 : 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#07091a',
                  zIndex: collaboratorUsers.length - index,
                  position: 'relative',
                }}
              >
                {user.username[0]?.toUpperCase() || 'U'}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: saved ? '#00e5a0' : '#f5c518' }}>
            {saved ? (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M5 12l5 5L20 7" />
                </svg>
                <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11 }}>
                  {isConnecting ? 'Connecting…' : 'Committed'}
                </span>
              </>
            ) : (
              <>
                <div
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: '#f5c518',
                    animation: 'pulse2 1s ease-in-out infinite',
                  }}
                />
                <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11 }}>Replicating…</span>
              </>
            )}
          </div>

          <button
            onClick={() => downloadText(content, `${title.replace(/\s+/g, '_') || 'raft_document'}.txt`)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'rgba(77,179,255,0.10)',
              border: '1px solid rgba(77,179,255,0.3)',
              borderRadius: 7,
              color: '#4db3ff',
              fontSize: 12,
              padding: '6px 12px',
              cursor: 'pointer',
              fontFamily: 'Plus Jakarta Sans',
              fontWeight: 500,
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
              <polyline points="7,10 12,15 17,10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Download
          </button>
        </div>
      </div>

      <div
        style={{
          height: 24,
          background: '#09112a',
          padding: '0 16px',
          display: 'flex',
          alignItems: 'center',
          flexShrink: 0,
          borderBottom: '1px solid #0f1e38',
        }}
      >
        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: '#3d5078' }}>
          {isConnecting
            ? 'Waiting for room state...'
            : `${content.length} chars · ${content.split('\n').length} lines · ${collaboratorUsers.length} collaborator${collaboratorUsers.length === 1 ? '' : 's'} online`}
        </span>
      </div>

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          background: '#080c1e',
          borderRadius: '0 0 10px 10px',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <div style={{ display: 'flex', height: '100%' }}>
          <div
            style={{
              width: 40,
              background: '#070a18',
              borderRight: '1px solid #0f1e38',
              padding: '16px 0',
              flexShrink: 0,
              overflow: 'hidden',
              userSelect: 'none',
            }}
          >
            {content.split('\n').map((_, index) => (
              <div
                key={index}
                style={{
                  fontFamily: 'JetBrains Mono',
                  fontSize: 12,
                  lineHeight: '1.75',
                  color: '#3d5078',
                  textAlign: 'right',
                  paddingRight: 10,
                }}
              >
                {index + 1}
              </div>
            ))}
          </div>

          <textarea
            className="raft-editor"
            value={content}
            onChange={handleContentChange}
            spellCheck={false}
            style={{
              flex: 1,
              border: 'none',
              borderRadius: 0,
              padding: '16px 18px',
              lineHeight: '1.75',
              fontSize: 14,
            }}
          />
        </div>

        <div
          style={{
            position: 'absolute',
            bottom: 12,
            right: 16,
            display: 'flex',
            gap: 8,
          }}
        >
          {collaboratorUsers
            .filter(user => user.username !== username)
            .map(user => (
              <div
                key={user.socketId}
                style={{
                  fontFamily: 'JetBrains Mono',
                  fontSize: 10,
                  padding: '3px 8px',
                  borderRadius: 4,
                  background: `${user.color}22`,
                  border: `1px solid ${user.color}44`,
                  color: user.color,
                }}
              >
                {user.username}
              </div>
            ))}
        </div>
      </div>
    </div>
  )
}
