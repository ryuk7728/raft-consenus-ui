function majority(totalNodes) {
  return Math.floor(totalNodes / 2) + 1;
}

function getLastLogInfo(node) {
  const lastEntry = node.log[node.log.length - 1];

  return {
    lastLogIndex: lastEntry ? lastEntry.index : 0,
    lastLogTerm: lastEntry ? lastEntry.term : 0,
  };
}

function isCandidateLogUpToDate(candidate, voter) {
  const candidateInfo = getLastLogInfo(candidate);
  const voterInfo = getLastLogInfo(voter);

  if (candidateInfo.lastLogTerm !== voterInfo.lastLogTerm) {
    return candidateInfo.lastLogTerm > voterInfo.lastLogTerm;
  }

  return candidateInfo.lastLogIndex >= voterInfo.lastLogIndex;
}

function buildElectionSteps({
  candidateId,
  failedLeaderId,
  grantedVoterIds,
  term,
  totalNodes,
  won,
}) {
  const quorum = majority(totalNodes);
  const voteCount = 1 + grantedVoterIds.length;

  const steps = [
    {
      id: 1,
      phase: 'failure',
      icon: '💥',
      title: failedLeaderId
        ? `Leader N${failedLeaderId} Stops Responding`
        : 'Heartbeat Timeout Detected',
      description: failedLeaderId
        ? `Followers stop receiving heartbeats from N${failedLeaderId} and begin waiting for an election timeout.`
        : 'A follower does not receive heartbeats in time and prepares to start a new election.',
      highlightNodes: failedLeaderId ? [failedLeaderId] : [candidateId],
      messages: [],
    },
    {
      id: 2,
      phase: 'candidate',
      icon: '⏰',
      title: `N${candidateId} Becomes Candidate`,
      description: `N${candidateId} increments the term to ${term}, votes for itself, and starts a new election.`,
      highlightNodes: [candidateId],
      messages: [],
    },
    {
      id: 3,
      phase: 'vote_request',
      icon: '📡',
      title: 'RequestVote RPC Broadcast',
      description: `Candidate N${candidateId} asks reachable peers for votes in term ${term}.`,
      highlightNodes: [candidateId],
      messages: grantedVoterIds.map((targetId) => ({
        from: candidateId,
        to: targetId,
        type: 'vote_req',
      })),
    },
    {
      id: 4,
      phase: 'vote_grant',
      icon: '✅',
      title: 'Votes Are Collected',
      description: grantedVoterIds.length > 0
        ? `Nodes ${grantedVoterIds.map((nodeId) => `N${nodeId}`).join(', ')} grant votes after confirming the candidate is up to date.`
        : 'No reachable voters grant a vote in this round.',
      highlightNodes: grantedVoterIds,
      messages: grantedVoterIds.map((voterId) => ({
        from: voterId,
        to: candidateId,
        type: 'vote_grant',
      })),
    },
  ];

  if (won) {
    steps.push(
      {
        id: 5,
        phase: 'election_win',
        icon: '🏆',
        title: `N${candidateId} Wins The Election`,
        description: `N${candidateId} reaches ${voteCount}/${totalNodes} votes, crossing the quorum of ${quorum}, and becomes leader for term ${term}.`,
        highlightNodes: [candidateId],
        messages: grantedVoterIds.map((targetId) => ({
          from: candidateId,
          to: targetId,
          type: 'heartbeat',
        })),
      },
      {
        id: 6,
        phase: 'log_replicate',
        icon: '📋',
        title: 'Leader Re-establishes Authority',
        description: 'The new leader sends AppendEntries heartbeats so followers adopt the current term and stay synchronized.',
        highlightNodes: [candidateId],
        messages: grantedVoterIds.map((targetId) => ({
          from: candidateId,
          to: targetId,
          type: 'append',
        })),
      },
      {
        id: 7,
        phase: 'stable',
        icon: '🟢',
        title: 'Cluster Stabilized',
        description: `A leader is active again in term ${term}, and the cluster can continue processing edits.`,
        highlightNodes: [candidateId, ...grantedVoterIds],
        messages: [],
      },
    );
  } else {
    steps.push({
      id: 5,
      phase: 'stable',
      icon: '⚠️',
      title: 'Election Failed To Reach Quorum',
      description: `N${candidateId} only gathered ${voteCount}/${totalNodes} votes, which is below the quorum of ${quorum}. Another timeout will be needed.`,
      highlightNodes: [candidateId],
      messages: [],
    });
  }

  return steps;
}

module.exports = {
  buildElectionSteps,
  getLastLogInfo,
  isCandidateLogUpToDate,
  majority,
};
