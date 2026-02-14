export enum ProposalState {
  Pending = 0,
  Active = 1,
  Canceled = 2,
  Defeated = 3,
  Succeeded = 4,
  Queued = 5,
  Expired = 6,
  Executed = 7,
}

export enum VotingType {
  Standard = 0,
  Quadratic = 1,
}

export enum VoteSupport {
  Against = 0,
  For = 1,
  Abstain = 2,
}

export interface Proposal {
  id: string;
  title: string;
  description: string;
  proposer: string;
  state: ProposalState;
  votingType: VotingType;
  forVotes: bigint;
  againstVotes: bigint;
  abstainVotes: bigint;
  snapshotBlock: bigint;
  deadline: bigint;
  hasVoted: boolean;
}

export interface ProposalFormData {
  title: string;
  description: string;
  votingType: VotingType;
  targetAddress: string;
  value: string;
  calldata: string;
}

export const getProposalStateString = (state: ProposalState): string => {
  const stateStrings: Record<ProposalState, string> = {
    [ProposalState.Pending]: "Pending",
    [ProposalState.Active]: "Active",
    [ProposalState.Canceled]: "Canceled",
    [ProposalState.Defeated]: "Defeated",
    [ProposalState.Succeeded]: "Succeeded",
    [ProposalState.Queued]: "Queued",
    [ProposalState.Expired]: "Expired",
    [ProposalState.Executed]: "Executed",
  };
  return stateStrings[state] || "Unknown";
};

export const getProposalStateColor = (state: ProposalState): string => {
  const stateColors: Record<ProposalState, string> = {
    [ProposalState.Pending]: "bg-yellow-500",
    [ProposalState.Active]: "bg-blue-500",
    [ProposalState.Canceled]: "bg-gray-500",
    [ProposalState.Defeated]: "bg-red-500",
    [ProposalState.Succeeded]: "bg-green-500",
    [ProposalState.Queued]: "bg-purple-500",
    [ProposalState.Expired]: "bg-gray-500",
    [ProposalState.Executed]: "bg-green-700",
  };
  return stateColors[state] || "bg-gray-500";
};

// Alias exports for backwards compatibility
export const getStateColor = getProposalStateColor;
export const getStateString = getProposalStateString;
