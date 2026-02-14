"use client";

import {
  Proposal,
  getStateColor,
  getStateString,
  VotingType,
} from "@/types/governance";

interface ProposalCardProps {
  proposal: Proposal;
  onSelect: (proposal: Proposal) => void;
  currentBlock: number;
}

export function ProposalCard({
  proposal,
  onSelect,
  currentBlock,
}: ProposalCardProps) {
  const stateColor = getStateColor(proposal.state);
  const stateString = getStateString(proposal.state);

  const formatVotes = (votes: bigint) => {
    return (Number(votes) / 1e18).toLocaleString(undefined, {
      maximumFractionDigits: 2,
    });
  };

  const totalVotes =
    proposal.forVotes + proposal.againstVotes + proposal.abstainVotes;
  const forPercentage =
    totalVotes > 0n ? Number((proposal.forVotes * 100n) / totalVotes) : 0;
  const againstPercentage =
    totalVotes > 0n ? Number((proposal.againstVotes * 100n) / totalVotes) : 0;

  const blocksRemaining = Number(proposal.deadline) - currentBlock;
  const timeRemaining =
    blocksRemaining > 0
      ? `${blocksRemaining} blocks remaining`
      : "Voting ended";

  return (
    <div
      data-testid="proposal-list-item"
      onClick={() => onSelect(proposal)}
      className="bg-gray-800 rounded-xl p-6 hover:bg-gray-750 cursor-pointer transition-all duration-200 border border-gray-700 hover:border-gray-600"
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-white mb-1">
            {proposal.title}
          </h3>
          <p className="text-gray-400 text-sm line-clamp-2">
            {proposal.description}
          </p>
        </div>
        <div className="flex gap-2 ml-4">
          <span
            className={`px-3 py-1 rounded-full text-xs font-medium ${stateColor}`}
          >
            {stateString}
          </span>
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-600 text-white">
            {proposal.votingType === VotingType.Standard ? "1T1V" : "Quadratic"}
          </span>
        </div>
      </div>

      {/* Vote Progress Bar */}
      <div className="mb-4">
        <div className="flex justify-between text-xs mb-1">
          <span className="text-green-400">
            For: {formatVotes(proposal.forVotes)}
          </span>
          <span className="text-red-400">
            Against: {formatVotes(proposal.againstVotes)}
          </span>
        </div>
        <div className="h-2 bg-gray-700 rounded-full overflow-hidden flex">
          <div
            className="bg-green-500 h-full transition-all duration-300"
            style={{ width: `${forPercentage}%` }}
          />
          <div
            className="bg-red-500 h-full transition-all duration-300"
            style={{ width: `${againstPercentage}%` }}
          />
        </div>
      </div>

      <div className="flex justify-between items-center text-xs text-gray-500">
        <span>ID: {proposal.id.slice(0, 10)}...</span>
        <span>{timeRemaining}</span>
        {proposal.hasVoted && <span className="text-blue-400">You voted</span>}
      </div>
    </div>
  );
}
