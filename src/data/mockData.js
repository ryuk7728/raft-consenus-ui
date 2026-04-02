export const INITIAL_NODES = [
  { id: 1, label: 'N1', role: 'leader',   term: 3, logIndex: 7, health: 'healthy', voted: false },
  { id: 2, label: 'N2', role: 'follower', term: 3, logIndex: 7, health: 'healthy', voted: false },
  { id: 3, label: 'N3', role: 'follower', term: 3, logIndex: 7, health: 'healthy', voted: false },
  { id: 4, label: 'N4', role: 'follower', term: 3, logIndex: 6, health: 'healthy', voted: false },
  { id: 5, label: 'N5', role: 'follower', term: 3, logIndex: 7, health: 'healthy', voted: false },
]

export const INITIAL_LOGS = [
  { id: 1, index: 1, term: 1, operation: 'INSERT "# Raft-OT Project"',   committed: true,  timestamp: '10:00:01' },
  { id: 2, index: 2, term: 1, operation: 'INSERT "\\n\\nBy: Pranay"',      committed: true,  timestamp: '10:00:02' },
  { id: 3, index: 3, term: 2, operation: 'INSERT "\\n\\n## Introduction"', committed: true,  timestamp: '10:00:15' },
  { id: 4, index: 4, term: 2, operation: 'DELETE [chars 32–38]',         committed: true,  timestamp: '10:00:22' },
  { id: 5, index: 5, term: 3, operation: 'INSERT "Raft ensures"',        committed: true,  timestamp: '10:01:05' },
  { id: 6, index: 6, term: 3, operation: 'INSERT " consistency"',        committed: true,  timestamp: '10:01:08' },
  { id: 7, index: 7, term: 3, operation: 'INSERT " across all nodes"',   committed: false, timestamp: '10:01:12' },
]

export const ELECTION_STEPS = [
  {
    id: 1,
    phase: 'failure',
    icon: '💥',
    title: 'Heartbeat Timeout',
    description:
      'Node N1 (current Leader, Term 3) stops responding. After an election timeout of ~150ms, followers detect no heartbeat.',
    highlightNodes: [1],
    highlightColor: 'failed',
    messages: [],
  },
  {
    id: 2,
    phase: 'candidate',
    icon: '⏰',
    title: 'Election Initiated',
    description:
      'N3 times out first. It increments the term to 4, transitions to Candidate state, and votes for itself (1/5 votes).',
    highlightNodes: [3],
    highlightColor: 'candidate',
    messages: [],
  },
  {
    id: 3,
    phase: 'vote_request',
    icon: '📡',
    title: 'RequestVote RPCs Broadcast',
    description:
      'Candidate N3 broadcasts RequestVote RPC to all other reachable nodes (N2, N4, N5). Message: {term:4, candidateId:3, lastLogIndex:7, lastLogTerm:3}.',
    highlightNodes: [3],
    highlightColor: 'candidate',
    messages: [
      { from: 3, to: 2, type: 'vote_req' },
      { from: 3, to: 4, type: 'vote_req' },
      { from: 3, to: 5, type: 'vote_req' },
    ],
  },
  {
    id: 4,
    phase: 'vote_grant',
    icon: '✅',
    title: 'Votes Granted',
    description:
      'N2, N4, and N5 each verify: term 4 > their current term, and N3\'s log is at least as up-to-date. All grant their vote. Total: 4/5 votes.',
    highlightNodes: [2, 4, 5],
    highlightColor: 'candidate',
    messages: [
      { from: 2, to: 3, type: 'vote_grant' },
      { from: 4, to: 3, type: 'vote_grant' },
      { from: 5, to: 3, type: 'vote_grant' },
    ],
  },
  {
    id: 5,
    phase: 'election_win',
    icon: '🏆',
    title: 'Majority Achieved — N3 Elected',
    description:
      'N3 has received 4 votes (≥ ⌊5/2⌋+1 = 3). It transitions to Leader for Term 4 and immediately sends AppendEntries heartbeats to establish authority.',
    highlightNodes: [3],
    highlightColor: 'leader',
    messages: [
      { from: 3, to: 2, type: 'heartbeat' },
      { from: 3, to: 4, type: 'heartbeat' },
      { from: 3, to: 5, type: 'heartbeat' },
    ],
  },
  {
    id: 6,
    phase: 'log_replicate',
    icon: '📋',
    title: 'Log Replication Resumes',
    description:
      'New leader N3 sends AppendEntries RPCs with pending log entries. Followers acknowledge, entries are committed once a majority responds.',
    highlightNodes: [3],
    highlightColor: 'leader',
    messages: [
      { from: 3, to: 2, type: 'append' },
      { from: 3, to: 4, type: 'append' },
      { from: 3, to: 5, type: 'append' },
    ],
  },
  {
    id: 7,
    phase: 'stable',
    icon: '🟢',
    title: 'Cluster Stabilized',
    description:
      'All followers acknowledge the new leader N3 (Term 4). Log indices synchronized across the cluster. N1 remains offline.',
    highlightNodes: [2, 3, 4, 5],
    highlightColor: 'leader',
    messages: [],
  },
]

export const MOCK_USERS = [
  { id: 1, name: 'Pranay', color: '#00e5a0', active: true },
  { id: 2, name: 'Ritika', color: '#4db3ff', active: true },
  { id: 3, name: 'Arjun',  color: '#f5c518', active: false },
]

export const PARTITION_STEPS = [
  {
    id: 1,
    icon: '⚡',
    title: 'Network Partition Triggered',
    description: 'Simulating a network split: N4 and N5 are isolated from N1, N2, N3.',
    highlightNodes: [4, 5],
    highlightColor: 'partition',
  },
  {
    id: 2,
    icon: '🔀',
    title: 'Split Brain Scenario',
    description: 'Majority partition (N1, N2, N3) retains the leader. Minority (N4, N5) cannot elect a new leader (need ≥3 votes).',
    highlightNodes: [4, 5],
    highlightColor: 'partition',
  },
  {
    id: 3,
    icon: '🛡️',
    title: 'Raft Safety Preserved',
    description: 'Minority partition rejects writes. Only the majority partition can commit new log entries. No split-brain writes possible.',
    highlightNodes: [1, 2, 3],
    highlightColor: 'leader',
  },
]

export const INITIAL_DOCUMENT = `# Raft-OT Collaborative Document

## Introduction

This document demonstrates the Raft Consensus Algorithm applied to
Operational Transformation for real-time collaborative editing.

Raft ensures consistency across all replica nodes by electing a single
leader responsible for serializing all edit operations.

## How It Works

1. Every edit is proposed as a log entry to the leader node.
2. The leader replicates the entry to a majority of followers.
3. Once a majority acknowledges, the entry is committed.
4. Committed entries are applied to the document state in order.

## Key Properties

- **Safety**: No two nodes commit different values at the same log index.
- **Liveness**: As long as a majority is available, progress is made.
- **Leader Completeness**: The leader always has all committed entries.

Try editing this document — watch the log panel on the right!
`
