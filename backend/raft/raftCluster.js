const RaftNode = require('./node');
const {
  buildElectionSteps,
  isCandidateLogUpToDate,
  majority,
} = require('./election');
const {
  appendEntryToFollower,
  cloneEntry,
  commitEntry,
  ensureNodeMatchesLeader,
} = require('./replication');
const {
  DEFAULT_DOCUMENT,
  DEFAULT_NODE_COUNT,
  ELECTION_STEP_DELAY_MS,
  ELECTION_TIMEOUT_MAX_MS,
  ELECTION_TIMEOUT_MIN_MS,
  HEARTBEAT_INTERVAL_MS,
  MAX_NODE_COUNT,
  REPLICATION_DELAY_MS,
} = require('../utils/constants');
const { getTimestamp } = require('../utils/time');

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function summarizeDocumentEdit(previousDocument, nextDocument, authorName) {
  const previousText = previousDocument.content || '';
  const nextText = nextDocument.content || '';
  const titleChanged = previousDocument.title !== nextDocument.title;

  if (titleChanged && previousText === nextText) {
    return `UPDATE title "${String(nextDocument.title || '').slice(0, 24)}"`;
  }

  if (nextText.length > previousText.length) {
    const appended = nextText.slice(previousText.length).trim() || nextText.trim();
    return `INSERT "${appended.slice(0, 24)}"${authorName ? ` by ${authorName}` : ''}`;
  }

  if (nextText.length < previousText.length) {
    return `DELETE [${previousText.length - nextText.length} chars]${authorName ? ` by ${authorName}` : ''}`;
  }

  return `UPDATE document${authorName ? ` by ${authorName}` : ''}`;
}

class RaftCluster {
  constructor(roomId, broadcast) {
    this.roomId = roomId;
    this.broadcast = broadcast;
    this.users = new Map();
    this.document = { ...DEFAULT_DOCUMENT };
    this.nodes = [];
    this.displayLogs = [];
    this.scenario = 'normal';
    this.electionSteps = [];
    this.electionStepIndex = 0;
    this.electionInProgress = false;
    this.pendingElectionTimeouts = [];
    this.electionTimers = new Map();
    this.heartbeatTimer = null;
    this.lastFailedLeaderId = null;
    this.nextDisplayLogId = 1;
    this.nextEntryId = 1;
    this.nextMessageId = 1;

    this.initializeCluster();
    this.startHeartbeatLoop();
    this.resetFollowerElectionTimers();
  }

  initializeCluster() {
    for (let nodeId = 1; nodeId <= DEFAULT_NODE_COUNT; nodeId += 1) {
      this.nodes.push(new RaftNode(nodeId, {
        role: nodeId === 1 ? 'leader' : 'follower',
        term: 1,
      }));
    }

    const bootstrapEntry = this.createRaftEntry({
      term: 1,
      operation: 'INIT collaborative document',
      document: this.document,
      author: 'system',
    });

    for (const node of this.nodes) {
      node.log.push(cloneEntry({ ...bootstrapEntry, committed: true }));
      node.commitIndex = 1;
      node.lastApplied = 1;
      node.matchIndex = 1;
      node.nextIndex = 2;
    }

    this.displayLogs.push({
      id: this.nextDisplayLogId++,
      index: bootstrapEntry.index,
      term: bootstrapEntry.term,
      operation: bootstrapEntry.operation,
      committed: true,
      timestamp: bootstrapEntry.timestamp,
      kind: 'raft',
    });
  }

  destroy() {
    this.stopHeartbeatLoop();
    this.clearElectionTimers();
    this.clearPendingElectionSequence();
  }

  addUser(socketId, username) {
    const existingUser = this.users.get(socketId);

    if (existingUser) {
      existingUser.username = username;
      return existingUser;
    }

    const user = {
      socketId,
      username,
      joinedAt: Date.now(),
    };

    this.users.set(socketId, user);
    this.emitClusterSnapshot();
    return user;
  }

  removeUser(socketId) {
    this.users.delete(socketId);
    this.emitClusterSnapshot();
  }

  hasUsers() {
    return this.users.size > 0;
  }

  getSnapshot() {
    return {
      roomId: this.roomId,
      users: this.getUsers(),
      connectedUsers: this.users.size,
      document: { ...this.document },
      nodes: this.getDisplayNodes(),
      logs: this.getDisplayLogs(),
      scenario: this.scenario,
      term: this.getCurrentTerm(),
      leaderId: this.getLeader() ? this.getLeader().nodeId : null,
      electionSteps: this.electionSteps.map((step) => ({ ...step })),
      electionStepIndex: this.electionStepIndex,
    };
  }

  getUsers() {
    return Array.from(this.users.values()).map((user) => ({
      socketId: user.socketId,
      username: user.username,
    }));
  }

  getDisplayNodes() {
    return this.nodes.map((node) => node.getDisplayState());
  }

  getDisplayLogs() {
    return this.displayLogs.map((entry) => ({ ...entry }));
  }

  getLeader() {
    return this.nodes.find((node) => node.role === 'leader' && node.health === 'healthy' && node.partitionGroup === 'main') || null;
  }

  getCurrentTerm() {
    return this.nodes.reduce((maxTerm, node) => Math.max(maxTerm, node.term), 1);
  }

  getNode(nodeId) {
    return this.nodes.find((node) => node.nodeId === nodeId) || null;
  }

  canCommunicate(sourceNode, targetNode) {
    if (!sourceNode || !targetNode) {
      return false;
    }

    if (sourceNode.health === 'failed' || targetNode.health === 'failed') {
      return false;
    }

    return sourceNode.partitionGroup === targetNode.partitionGroup;
  }

  createRaftEntry({ term, operation, document, author }) {
    const leader = this.getLeader();
    const index = leader ? leader.log.length + 1 : 1;

    return {
      entryId: this.nextEntryId++,
      index,
      term,
      operation,
      timestamp: getTimestamp(),
      committed: false,
      command: {
        type: 'set_document',
        document: {
          title: document.title,
          content: document.content,
        },
        author,
      },
    };
  }

  addDisplayLog(operation, options = {}) {
    const entry = {
      id: this.nextDisplayLogId++,
      index: options.index || this.displayLogs.filter((log) => log.kind === 'raft').length + 1,
      term: options.term || this.getCurrentTerm(),
      operation,
      committed: options.committed !== false,
      timestamp: options.timestamp || getTimestamp(),
      kind: options.kind || 'event',
    };

    this.displayLogs.push(entry);
    this.emitLogs();
    return entry;
  }

  updateDisplayLogCommit(index, committed) {
    this.displayLogs = this.displayLogs.map((entry) => (
      entry.index === index && entry.kind === 'raft'
        ? { ...entry, committed }
        : entry
    ));
    this.emitLogs();
  }

  emitClusterSnapshot(messages = []) {
    this.broadcast('clusterUpdate', {
      roomId: this.roomId,
      nodes: this.getDisplayNodes(),
      users: this.getUsers(),
      connectedUsers: this.users.size,
      scenario: this.scenario,
      messages,
      electionStepIndex: this.electionStepIndex,
      electionSteps: this.electionSteps.map((step) => ({ ...step })),
    });
  }

  emitLogs() {
    this.broadcast('logUpdate', {
      roomId: this.roomId,
      logs: this.getDisplayLogs(),
    });
  }

  emitDocument() {
    this.broadcast('documentUpdate', {
      roomId: this.roomId,
      document: { ...this.document },
    });
  }

  emitLeader() {
    const leader = this.getLeader();

    this.broadcast('leaderUpdate', {
      roomId: this.roomId,
      leaderId: leader ? leader.nodeId : null,
      term: leader ? leader.term : this.getCurrentTerm(),
    });
  }

  emitElectionStep() {
    this.broadcast('electionStep', {
      roomId: this.roomId,
      scenario: this.scenario,
      electionStepIndex: this.electionStepIndex,
      electionSteps: this.electionSteps.map((step) => ({ ...step })),
    });
  }

  emitRoomJoined(targetSocketId) {
    this.broadcast('roomJoined', this.getSnapshot(), targetSocketId);
  }

  clearElectionTimers() {
    for (const timeoutId of this.electionTimers.values()) {
      clearTimeout(timeoutId);
    }

    this.electionTimers.clear();
  }

  clearPendingElectionSequence() {
    for (const timeoutId of this.pendingElectionTimeouts) {
      clearTimeout(timeoutId);
    }

    this.pendingElectionTimeouts = [];
  }

  scheduleElectionTimer(node) {
    if (!node || node.role === 'leader' || node.health !== 'healthy' || node.partitionGroup !== 'main') {
      return;
    }

    const existingTimer = this.electionTimers.get(node.nodeId);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    const timeoutMs = randomBetween(ELECTION_TIMEOUT_MIN_MS, ELECTION_TIMEOUT_MAX_MS);
    const timeoutId = setTimeout(() => {
      this.electionTimers.delete(node.nodeId);
      this.handleElectionTimeout(node.nodeId);
    }, timeoutMs);

    this.electionTimers.set(node.nodeId, timeoutId);
  }

  resetFollowerElectionTimers() {
    for (const node of this.nodes) {
      this.scheduleElectionTimer(node);
    }
  }

  resetReachableFollowersFromLeader() {
    const leader = this.getLeader();

    if (!leader) {
      return;
    }

    for (const node of this.nodes) {
      if (node.nodeId === leader.nodeId) {
        const existingTimer = this.electionTimers.get(node.nodeId);
        if (existingTimer) {
          clearTimeout(existingTimer);
          this.electionTimers.delete(node.nodeId);
        }
        continue;
      }

      if (this.canCommunicate(leader, node)) {
        this.scheduleElectionTimer(node);
      }
    }
  }

  handleElectionTimeout(nodeId) {
    if (this.electionInProgress) {
      return;
    }

    const node = this.getNode(nodeId);
    const leader = this.getLeader();

    if (!node || node.health !== 'healthy' || node.partitionGroup !== 'main') {
      return;
    }

    if (leader && this.canCommunicate(leader, node)) {
      this.scheduleElectionTimer(node);
      return;
    }

    this.startElection(nodeId);
  }

  startElection(candidateId) {
    const candidate = this.getNode(candidateId);

    if (!candidate || candidate.health !== 'healthy') {
      return;
    }

    this.electionInProgress = true;
    this.clearPendingElectionSequence();
    this.stopHeartbeatLoop();

    candidate.term += 1;
    candidate.role = 'candidate';
    candidate.votedFor = candidate.nodeId;
    candidate.voted = true;

    const currentTerm = candidate.term;
    const reachablePeers = this.nodes.filter((node) => (
      node.nodeId !== candidate.nodeId
      && node.health === 'healthy'
      && this.canCommunicate(candidate, node)
    ));

    const grantedVoterIds = [];

    for (const peer of reachablePeers) {
      const canGrantVote = (
        (peer.votedFor === null || peer.votedFor === candidate.nodeId)
        && currentTerm >= peer.term
        && isCandidateLogUpToDate(candidate, peer)
      );

      if (canGrantVote) {
        peer.term = currentTerm;
        peer.votedFor = candidate.nodeId;
        peer.voted = true;
        grantedVoterIds.push(peer.nodeId);
      }
    }

    const won = 1 + grantedVoterIds.length >= majority(this.nodes.length);
    this.electionSteps = buildElectionSteps({
      candidateId,
      failedLeaderId: this.lastFailedLeaderId,
      grantedVoterIds,
      term: currentTerm,
      totalNodes: this.nodes.length,
      won,
    });
    this.electionStepIndex = 0;
    this.scenario = 'election';

    const stepActions = [
      () => {
        this.electionStepIndex = 0;
        this.emitClusterSnapshot();
        this.emitElectionStep();
      },
      () => {
        this.electionStepIndex = 1;
        for (const node of this.nodes) {
          if (node.nodeId !== candidateId && node.health === 'healthy' && node.partitionGroup === 'main') {
            node.role = 'follower';
            node.voted = node.votedFor === candidateId;
            node.term = Math.max(node.term, currentTerm);
          }
        }
        this.emitClusterSnapshot();
        this.emitElectionStep();
      },
      () => {
        this.electionStepIndex = 2;
        this.emitClusterSnapshot(this.electionSteps[2].messages.map((message) => ({
          ...message,
          id: this.nextMessageId++,
        })));
        this.emitElectionStep();
      },
      () => {
        this.electionStepIndex = 3;
        this.emitClusterSnapshot(this.electionSteps[3].messages.map((message) => ({
          ...message,
          id: this.nextMessageId++,
        })));
        this.emitElectionStep();
      },
      () => {
        this.electionStepIndex = 4;

        if (!won) {
          candidate.role = 'candidate';
          candidate.voted = true;
          this.emitClusterSnapshot();
          this.emitElectionStep();
          this.electionInProgress = false;
          this.scheduleElectionTimer(candidate);
          return;
        }

        for (const node of this.nodes) {
          if (node.health !== 'healthy' || node.partitionGroup !== 'main') {
            continue;
          }

          node.role = node.nodeId === candidateId ? 'leader' : 'follower';
          node.term = currentTerm;
          node.votedFor = node.nodeId === candidateId ? candidateId : null;
          node.voted = false;
        }

        this.addDisplayLog(`LEADER ELECTED — N${candidateId} is leader for term ${currentTerm}`, {
          committed: true,
          term: currentTerm,
        });
        this.emitClusterSnapshot(this.electionSteps[4].messages.map((message) => ({
          ...message,
          id: this.nextMessageId++,
        })));
        this.emitLeader();
        this.emitElectionStep();
      },
      () => {
        if (!won || !this.electionSteps[5]) {
          return;
        }

        this.electionStepIndex = 5;
        this.emitClusterSnapshot(this.electionSteps[5].messages.map((message) => ({
          ...message,
          id: this.nextMessageId++,
        })));
        this.emitElectionStep();
      },
      () => {
        if (!won || !this.electionSteps[6]) {
          this.scenario = this.hasPartitionedNodes() ? 'partition' : 'normal';
          this.emitClusterSnapshot();
          return;
        }

        this.electionStepIndex = 6;
        this.scenario = this.hasPartitionedNodes() ? 'partition' : 'normal';
        this.electionInProgress = false;
        this.lastFailedLeaderId = null;
        this.startHeartbeatLoop();
        this.resetFollowerElectionTimers();
        this.emitClusterSnapshot();
        this.emitElectionStep();
      },
    ];

    stepActions.forEach((action, index) => {
      const timeoutId = setTimeout(action, index * ELECTION_STEP_DELAY_MS);
      this.pendingElectionTimeouts.push(timeoutId);
    });
  }

  startHeartbeatLoop() {
    this.stopHeartbeatLoop();

    this.heartbeatTimer = setInterval(() => {
      this.resetReachableFollowersFromLeader();
    }, HEARTBEAT_INTERVAL_MS);
  }

  stopHeartbeatLoop() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  submitEdit(document, authorName) {
    const leader = this.getLeader();

    if (!leader) {
      return {
        ok: false,
        error: 'No active leader is available right now. Wait for election to finish.',
      };
    }

    const nextDocument = {
      title: String(document.title || '').trim() || DEFAULT_DOCUMENT.title,
      content: typeof document.content === 'string' ? document.content : '',
    };

    const term = leader.term;
    const operation = summarizeDocumentEdit(this.document, nextDocument, authorName);
    const entry = this.createRaftEntry({
      term,
      operation,
      document: nextDocument,
      author: authorName,
    });

    leader.log.push(cloneEntry(entry));
    leader.matchIndex = entry.index;
    leader.nextIndex = entry.index + 1;

    this.displayLogs.push({
      id: this.nextDisplayLogId++,
      index: entry.index,
      term: entry.term,
      operation: entry.operation,
      committed: false,
      timestamp: entry.timestamp,
      kind: 'raft',
    });
    this.emitLogs();

    const followerAcks = [];

    for (const follower of this.nodes) {
      if (follower.nodeId === leader.nodeId) {
        continue;
      }

      if (!this.canCommunicate(leader, follower)) {
        continue;
      }

      appendEntryToFollower(follower, entry, leader.log);
      followerAcks.push(follower.nodeId);
    }

    this.emitClusterSnapshot(followerAcks.map((followerId) => ({
      id: this.nextMessageId++,
      from: leader.nodeId,
      to: followerId,
      type: 'append',
    })));

    const ackCount = 1 + followerAcks.length;
    const reachedMajority = ackCount >= majority(this.nodes.length);

    if (!reachedMajority) {
      return {
        ok: false,
        error: 'Edit was appended on the leader but could not reach a majority.',
      };
    }

    setTimeout(() => {
      for (const node of this.nodes) {
        const hasEntry = node.log.some((logEntry) => logEntry.index === entry.index);

        if (hasEntry) {
          commitEntry(node, entry.index);
        }
      }

      this.document = {
        title: nextDocument.title,
        content: nextDocument.content,
      };
      this.updateDisplayLogCommit(entry.index, true);
      this.emitDocument();
      this.emitClusterSnapshot();
    }, REPLICATION_DELAY_MS);

    return {
      ok: true,
      index: entry.index,
    };
  }

  simulateLeaderFailure() {
    const leader = this.getLeader();

    if (!leader) {
      return {
        ok: false,
        error: 'There is no healthy leader to fail right now.',
      };
    }

    leader.health = 'failed';
    leader.role = 'follower';
    leader.voted = false;
    leader.votedFor = null;
    this.lastFailedLeaderId = leader.nodeId;
    this.scenario = 'election';
    this.stopHeartbeatLoop();
    this.clearElectionTimers();
    this.addDisplayLog(`LEADER FAILURE — N${leader.nodeId} is offline`, {
      committed: true,
      term: leader.term,
    });
    this.emitClusterSnapshot();
    this.emitLeader();

    for (const node of this.nodes) {
      if (node.health === 'healthy' && node.partitionGroup === 'main') {
        this.scheduleElectionTimer(node);
      }
    }

    return { ok: true };
  }

  simulatePartition(nodeIds) {
    const targets = Array.isArray(nodeIds) && nodeIds.length > 0
      ? nodeIds
      : this.nodes
        .filter((node) => node.nodeId !== 1)
        .slice(-2)
        .map((node) => node.nodeId);

    const affected = [];

    for (const nodeId of targets) {
      const node = this.getNode(nodeId);

      if (!node || node.health === 'failed') {
        continue;
      }

      node.health = 'partitioned';
      node.partitionGroup = 'isolated';
      node.role = 'follower';
      node.voted = false;
      node.votedFor = null;
      affected.push(nodeId);

      const existingTimer = this.electionTimers.get(nodeId);
      if (existingTimer) {
        clearTimeout(existingTimer);
        this.electionTimers.delete(nodeId);
      }
    }

    if (affected.length === 0) {
      return {
        ok: false,
        error: 'No nodes were available to partition.',
      };
    }

    this.scenario = 'partition';
    this.addDisplayLog(`NET PARTITION — ${affected.map((nodeId) => `N${nodeId}`).join(', ')} isolated`, {
      committed: true,
    });
    this.emitClusterSnapshot();
    return { ok: true, affected };
  }

  hasPartitionedNodes() {
    return this.nodes.some((node) => node.health === 'partitioned');
  }

  recoverNode(nodeId) {
    const leader = this.getLeader();
    const targets = typeof nodeId === 'number'
      ? [this.getNode(nodeId)].filter(Boolean)
      : this.nodes.filter((node) => node.health === 'failed' || node.health === 'partitioned');

    if (targets.length === 0) {
      return {
        ok: false,
        error: 'No failed or partitioned nodes were found.',
      };
    }

    for (const node of targets) {
      node.health = 'healthy';
      node.partitionGroup = 'main';
      node.role = 'follower';
      node.voted = false;
      node.votedFor = null;

      if (leader) {
        node.term = leader.term;
        ensureNodeMatchesLeader(node, leader.log);
        node.commitIndex = leader.commitIndex;
        node.lastApplied = leader.lastApplied;
      }
    }

    this.scenario = this.hasPartitionedNodes() ? 'partition' : 'normal';
    this.addDisplayLog(`CLUSTER HEALED — ${targets.map((node) => node.label).join(', ')} rejoined`, {
      committed: true,
    });

    if (leader) {
      this.emitClusterSnapshot(targets.map((node) => ({
        id: this.nextMessageId++,
        from: leader.nodeId,
        to: node.nodeId,
        type: 'append',
      })));
    } else {
      this.emitClusterSnapshot();
    }

    this.resetFollowerElectionTimers();
    return { ok: true };
  }

  addNode() {
    if (this.nodes.length >= MAX_NODE_COUNT) {
      return {
        ok: false,
        error: `Cluster already has the maximum of ${MAX_NODE_COUNT} nodes.`,
      };
    }

    const leader = this.getLeader();
    const nodeId = this.nodes.reduce((maxId, node) => Math.max(maxId, node.nodeId), 0) + 1;
    const newNode = new RaftNode(nodeId, {
      role: 'follower',
      term: leader ? leader.term : this.getCurrentTerm(),
    });

    if (leader) {
      ensureNodeMatchesLeader(newNode, leader.log);
      newNode.commitIndex = leader.commitIndex;
      newNode.lastApplied = leader.lastApplied;
    }

    this.nodes.push(newNode);
    this.scheduleElectionTimer(newNode);
    this.addDisplayLog(`NODE ADDED — N${nodeId} joined the cluster`, {
      committed: true,
    });

    if (leader) {
      this.emitClusterSnapshot([{
        id: this.nextMessageId++,
        from: leader.nodeId,
        to: newNode.nodeId,
        type: 'append',
      }]);
    } else {
      this.emitClusterSnapshot();
    }

    return {
      ok: true,
      nodeId,
    };
  }

  sendHeartbeat() {
    const leader = this.getLeader();

    if (!leader) {
      return {
        ok: false,
        error: 'No healthy leader is available to send heartbeats.',
      };
    }

    this.resetReachableFollowersFromLeader();

    const targets = this.nodes
      .filter((node) => node.nodeId !== leader.nodeId && this.canCommunicate(leader, node))
      .map((node) => ({
        id: this.nextMessageId++,
        from: leader.nodeId,
        to: node.nodeId,
        type: 'heartbeat',
      }));

    this.emitClusterSnapshot(targets);

    return {
      ok: true,
    };
  }
}

module.exports = RaftCluster;
