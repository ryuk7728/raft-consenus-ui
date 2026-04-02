import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getSocket } from '../lib/socket'

const MESSAGE_LIFETIME_MS = 1800

const EMPTY_DOCUMENT = {
  title: 'Raft-OT Project Report',
  content: '',
}

function queueTransientMessages(incoming, setMessages, timeoutsRef) {
  if (!incoming || incoming.length === 0) {
    return
  }

  setMessages(prev => [...prev, ...incoming])

  const timeoutId = setTimeout(() => {
    const ids = new Set(incoming.map(message => message.id))
    setMessages(prev => prev.filter(message => !ids.has(message.id)))
  }, MESSAGE_LIFETIME_MS)

  timeoutsRef.current.push(timeoutId)
}

export function useRaftSimulation({ roomCode, username }) {
  const socket = useMemo(() => getSocket(), [])
  const messageTimeouts = useRef([])
  const joinedRoomRef = useRef('')

  const [nodes, setNodes] = useState([])
  const [logs, setLogs] = useState([])
  const [messages, setMessages] = useState([])
  const [scenario, setScenario] = useState('normal')
  const [electionStepIndex, setElectionStepIndex] = useState(0)
  const [electionSteps, setElectionSteps] = useState([])
  const [term, setTerm] = useState(1)
  const [connectedUsers, setConnectedUsers] = useState(0)
  const [document, setDocument] = useState(EMPTY_DOCUMENT)
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')
  const [isConnecting, setIsConnecting] = useState(true)

  const applySnapshot = useCallback((snapshot) => {
    setNodes(snapshot.nodes || [])
    setLogs(snapshot.logs || [])
    setScenario(snapshot.scenario || 'normal')
    setElectionStepIndex(snapshot.electionStepIndex || 0)
    setElectionSteps(snapshot.electionSteps || [])
    setTerm(snapshot.term || 1)
    setConnectedUsers(snapshot.connectedUsers || 0)
    setDocument(snapshot.document || EMPTY_DOCUMENT)
    setUsers(snapshot.users || [])
    setError('')
    setIsConnecting(false)
  }, [])

  useEffect(() => {
    const handleRoomJoined = (snapshot) => {
      applySnapshot(snapshot)
    }

    const handleClusterUpdate = (payload) => {
      setNodes(payload.nodes || [])
      setUsers(payload.users || [])
      setConnectedUsers(payload.connectedUsers || 0)
      setScenario(payload.scenario || 'normal')
      setElectionStepIndex(payload.electionStepIndex || 0)
      setElectionSteps(payload.electionSteps || [])
      queueTransientMessages(payload.messages, setMessages, messageTimeouts)
    }

    const handleLogUpdate = (payload) => {
      setLogs(payload.logs || [])
    }

    const handleDocumentUpdate = (payload) => {
      setDocument(payload.document || EMPTY_DOCUMENT)
    }

    const handleLeaderUpdate = (payload) => {
      setTerm(payload.term || 1)
    }

    const handleElectionStep = (payload) => {
      setScenario(payload.scenario || 'election')
      setElectionStepIndex(payload.electionStepIndex || 0)
      setElectionSteps(payload.electionSteps || [])
    }

    socket.on('roomJoined', handleRoomJoined)
    socket.on('clusterUpdate', handleClusterUpdate)
    socket.on('logUpdate', handleLogUpdate)
    socket.on('documentUpdate', handleDocumentUpdate)
    socket.on('leaderUpdate', handleLeaderUpdate)
    socket.on('electionStep', handleElectionStep)

    return () => {
      socket.off('roomJoined', handleRoomJoined)
      socket.off('clusterUpdate', handleClusterUpdate)
      socket.off('logUpdate', handleLogUpdate)
      socket.off('documentUpdate', handleDocumentUpdate)
      socket.off('leaderUpdate', handleLeaderUpdate)
      socket.off('electionStep', handleElectionStep)

      messageTimeouts.current.forEach(clearTimeout)
      messageTimeouts.current = []
    }
  }, [applySnapshot, socket])

  useEffect(() => {
    if (!roomCode || !username) {
      return
    }

    if (joinedRoomRef.current === roomCode) {
      return
    }

    joinedRoomRef.current = roomCode
    setIsConnecting(true)

    socket.emit('joinRoom', { roomId: roomCode, username }, (response) => {
      if (!response?.ok) {
        setError(response?.error || 'Failed to join room.')
        setIsConnecting(false)
        return
      }

      applySnapshot(response.snapshot)
    })
  }, [applySnapshot, roomCode, socket, username])

  const emitWithErrorHandling = useCallback((eventName, payload) => {
    socket.emit(eventName, payload, (response) => {
      if (!response?.ok) {
        setError(response?.error || `Unable to perform ${eventName}.`)
        return
      }

      setError('')
    })
  }, [socket])

  const onDocumentEdit = useCallback((nextDocument) => {
    if (!roomCode) {
      return
    }

    emitWithErrorHandling('edit', {
      roomId: roomCode,
      username,
      document: nextDocument,
    })
  }, [emitWithErrorHandling, roomCode, username])

  const simulateLeaderFailure = useCallback(() => {
    emitWithErrorHandling('simulateLeaderFailure', { roomId: roomCode })
  }, [emitWithErrorHandling, roomCode])

  const simulateNetworkPartition = useCallback(() => {
    emitWithErrorHandling('simulatePartition', { roomId: roomCode })
  }, [emitWithErrorHandling, roomCode])

  const recoverCluster = useCallback(() => {
    emitWithErrorHandling('recoverNode', { roomId: roomCode })
  }, [emitWithErrorHandling, roomCode])

  const addNode = useCallback(() => {
    emitWithErrorHandling('addNode', { roomId: roomCode })
  }, [emitWithErrorHandling, roomCode])

  const sendHeartbeat = useCallback(() => {
    emitWithErrorHandling('sendHeartbeat', { roomId: roomCode })
  }, [emitWithErrorHandling, roomCode])

  const leaveRoom = useCallback(() => {
    if (!roomCode) {
      return
    }

    socket.emit('leaveRoom', { roomId: roomCode })
    joinedRoomRef.current = ''
  }, [roomCode, socket])

  return {
    nodes,
    logs,
    messages,
    scenario,
    electionStepIndex,
    electionSteps,
    term,
    roomCode,
    connectedUsers,
    document,
    users,
    error,
    isConnecting,
    simulateLeaderFailure,
    simulateNetworkPartition,
    recoverCluster,
    addNode,
    onDocumentEdit,
    sendHeartbeat,
    leaveRoom,
  }
}
