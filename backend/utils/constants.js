const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const DEFAULT_DOCUMENT = {
  title: 'Raft-OT Project Report',
  content: `# Raft-OT Collaborative Document

## Introduction

This document demonstrates the Raft Consensus Algorithm applied to
real-time collaborative editing with a single leader ordering edits.

Each user edit becomes a Raft log entry. The leader replicates the
entry to followers, waits for a majority, and only then commits it.

## Why This Demo Exists

- Visualize leader election
- Visualize log replication
- Simulate node failure and recovery
- Keep a shared document synchronized across users

Try editing this document and watch the cluster react in real time.
`,
};

const DEFAULT_NODE_COUNT = 5;
const MAX_NODE_COUNT = 7;
const HEARTBEAT_INTERVAL_MS = 1200;
const ELECTION_TIMEOUT_MIN_MS = 2400;
const ELECTION_TIMEOUT_MAX_MS = 4200;
const ELECTION_STEP_DELAY_MS = 500;
const REPLICATION_DELAY_MS = 450;

function generateRoomCode() {
  let code = '';

  for (let index = 0; index < 6; index += 1) {
    const nextChar = ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
    code += nextChar;
  }

  return code;
}

module.exports = {
  DEFAULT_DOCUMENT,
  DEFAULT_NODE_COUNT,
  ELECTION_STEP_DELAY_MS,
  ELECTION_TIMEOUT_MAX_MS,
  ELECTION_TIMEOUT_MIN_MS,
  HEARTBEAT_INTERVAL_MS,
  MAX_NODE_COUNT,
  REPLICATION_DELAY_MS,
  generateRoomCode,
};
