class RaftNode {
  constructor(nodeId, options = {}) {
    this.nodeId = nodeId;
    this.label = `N${nodeId}`;
    this.role = options.role || 'follower';
    this.term = options.term || 1;
    this.log = options.log ? options.log.map((entry) => ({ ...entry })) : [];
    this.commitIndex = options.commitIndex || 0;
    this.lastApplied = options.lastApplied || 0;
    this.votedFor = options.votedFor || null;
    this.health = options.health || 'healthy';
    this.partitionGroup = options.partitionGroup || 'main';
    this.matchIndex = options.matchIndex || this.log.length;
    this.nextIndex = options.nextIndex || this.log.length + 1;
    this.voted = false;
  }

  cloneLogFrom(entries) {
    this.log = entries.map((entry) => ({ ...entry }));
    this.matchIndex = this.log.length;
    this.nextIndex = this.log.length + 1;
  }

  getDisplayState() {
    return {
      id: this.nodeId,
      label: this.label,
      role: this.role,
      term: this.term,
      logIndex: this.log.length,
      health: this.health,
      voted: this.voted,
      commitIndex: this.commitIndex,
      lastApplied: this.lastApplied,
      votedFor: this.votedFor,
    };
  }
}

module.exports = RaftNode;
