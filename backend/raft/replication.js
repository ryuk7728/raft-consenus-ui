function cloneEntry(entry) {
  return {
    ...entry,
    command: {
      ...entry.command,
      document: entry.command && entry.command.document
        ? { ...entry.command.document }
        : entry.command.document,
    },
  };
}

function ensureNodeMatchesLeader(node, leaderLog) {
  const nextLog = leaderLog.slice(0, node.log.length).map(cloneEntry);
  node.log = nextLog;
  node.matchIndex = node.log.length;
  node.nextIndex = node.log.length + 1;
}

function appendEntryToFollower(node, entry, leaderLog) {
  if (node.log.length !== entry.index - 1) {
    ensureNodeMatchesLeader(node, leaderLog);
  }

  const alreadyPresent = node.log.some((logEntry) => logEntry.index === entry.index);

  if (!alreadyPresent) {
    node.log.push(cloneEntry(entry));
  }

  node.matchIndex = Math.max(node.matchIndex, entry.index);
  node.nextIndex = node.log.length + 1;
}

function commitEntry(node, entryIndex) {
  node.commitIndex = Math.max(node.commitIndex, entryIndex);
  node.lastApplied = Math.max(node.lastApplied, entryIndex);

  node.log = node.log.map((entry) => (
    entry.index <= entryIndex
      ? { ...entry, committed: true }
      : entry
  ));
}

module.exports = {
  appendEntryToFollower,
  cloneEntry,
  commitEntry,
  ensureNodeMatchesLeader,
};
