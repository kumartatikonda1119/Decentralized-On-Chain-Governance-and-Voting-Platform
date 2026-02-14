"use client";

import { useState } from "react";
import {
  Proposal,
  ProposalState,
  VotingType,
  VoteSupport,
  getStateColor,
  getStateString,
} from "@/types/governance";
import { useWalletStore } from "@/hooks/useWallet";

interface VotingInterfaceProps {
  proposal: Proposal;
  onVote: (proposalId: string, support: VoteSupport) => Promise<string>;
  onQuadraticVote: (
    proposalId: string,
    support: VoteSupport,
    numVotes: bigint,
  ) => Promise<string>;
  onClose: () => void;
  currentBlock: number;
}

export function VotingInterface({
  proposal,
  onVote,
  onQuadraticVote,
  onClose,
  currentBlock,
}: VotingInterfaceProps) {
  const { votingPower } = useWalletStore();
  const [voting, setVoting] = useState(false);
  const [quadraticVotes, setQuadraticVotes] = useState("1");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const stateColor = getStateColor(proposal.state);
  const stateString = getStateString(proposal.state);
  const isActive = proposal.state === ProposalState.Active;
  const isQuadratic = proposal.votingType === VotingType.Quadratic;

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
  const abstainPercentage =
    totalVotes > 0n ? Number((proposal.abstainVotes * 100n) / totalVotes) : 0;

  // Calculate quadratic voting cost
  const numVotes = parseInt(quadraticVotes) || 0;
  const quadraticCost = BigInt(numVotes * numVotes) * BigInt(1e18);
  const canAffordQuadratic =
    votingPower !== null && quadraticCost <= votingPower;

  const handleVote = async (support: VoteSupport) => {
    if (!isActive || proposal.hasVoted) return;

    setVoting(true);
    setError(null);
    setSuccess(null);

    try {
      if (isQuadratic) {
        await onQuadraticVote(proposal.id, support, BigInt(numVotes));
      } else {
        await onVote(proposal.id, support);
      }
      setSuccess("Vote cast successfully!");
    } catch (e: any) {
      setError(e.message || "Failed to cast vote");
    } finally {
      setVoting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-700">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-white">
                {proposal.title}
              </h2>
              <div className="flex gap-2 mt-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${stateColor}`}
                >
                  {stateString}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-600 text-white">
                  {isQuadratic ? "Quadratic Voting" : "One Token One Vote"}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors text-2xl"
            >
              ×
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Description */}
          <div>
            <h3 className="text-sm font-medium text-gray-400 mb-2">
              Description
            </h3>
            <p className="text-white whitespace-pre-wrap">
              {proposal.description}
            </p>
          </div>

          {/* Proposal Details */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-400">Proposal ID:</span>
              <p className="text-white font-mono text-xs mt-1 break-all">
                {proposal.id}
              </p>
            </div>
            <div>
              <span className="text-gray-400">Proposer:</span>
              <p className="text-white font-mono text-xs mt-1 break-all">
                {proposal.proposer}
              </p>
            </div>
            <div>
              <span className="text-gray-400">Snapshot Block:</span>
              <p className="text-white">{proposal.snapshotBlock?.toString()}</p>
            </div>
            <div>
              <span className="text-gray-400">Deadline Block:</span>
              <p className="text-white">{proposal.deadline.toString()}</p>
            </div>
          </div>

          {/* Vote Results */}
          <div>
            <h3 className="text-sm font-medium text-gray-400 mb-3">
              Current Results
            </h3>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-green-400">For</span>
                  <span className="text-white">
                    {formatVotes(proposal.forVotes)} ({forPercentage.toFixed(1)}
                    %)
                  </span>
                </div>
                <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="bg-green-500 h-full"
                    style={{ width: `${forPercentage}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-red-400">Against</span>
                  <span className="text-white">
                    {formatVotes(proposal.againstVotes)} (
                    {againstPercentage.toFixed(1)}%)
                  </span>
                </div>
                <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="bg-red-500 h-full"
                    style={{ width: `${againstPercentage}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-400">Abstain</span>
                  <span className="text-white">
                    {formatVotes(proposal.abstainVotes)} (
                    {abstainPercentage.toFixed(1)}%)
                  </span>
                </div>
                <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="bg-gray-500 h-full"
                    style={{ width: `${abstainPercentage}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Quadratic Voting Input */}
          {isQuadratic && isActive && !proposal.hasVoted && (
            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-400 mb-2">
                Quadratic Voting
              </h3>
              <p className="text-xs text-gray-500 mb-3">
                Cost = votes². More votes cost exponentially more tokens.
              </p>
              <div className="flex items-center gap-4">
                <div>
                  <label className="text-sm text-gray-400 block mb-1">
                    Number of Votes
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={quadraticVotes}
                    onChange={(e) => setQuadraticVotes(e.target.value)}
                    className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white w-24"
                  />
                </div>
                <div>
                  <span className="text-sm text-gray-400 block mb-1">Cost</span>
                  <span className="text-white">
                    {numVotes * numVotes} tokens
                  </span>
                </div>
                <div>
                  <span className="text-sm text-gray-400 block mb-1">
                    Your Power
                  </span>
                  <span
                    className={
                      canAffordQuadratic ? "text-green-400" : "text-red-400"
                    }
                  >
                    {formatVotes(votingPower || 0n)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Voting Buttons */}
          {isActive && !proposal.hasVoted && (
            <div className="flex gap-4">
              <button
                data-testid="vote-for-button"
                onClick={() => handleVote(VoteSupport.For)}
                disabled={voting || (isQuadratic && !canAffordQuadratic)}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-green-900 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors"
              >
                {voting ? "Voting..." : "Vote For"}
              </button>
              <button
                data-testid="vote-against-button"
                onClick={() => handleVote(VoteSupport.Against)}
                disabled={voting || (isQuadratic && !canAffordQuadratic)}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-red-900 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors"
              >
                {voting ? "Voting..." : "Vote Against"}
              </button>
              <button
                data-testid="vote-abstain-button"
                onClick={() => handleVote(VoteSupport.Abstain)}
                disabled={voting || (isQuadratic && !canAffordQuadratic)}
                className="flex-1 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-800 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors"
              >
                {voting ? "Voting..." : "Abstain"}
              </button>
            </div>
          )}

          {/* Already Voted Message */}
          {proposal.hasVoted && (
            <div className="bg-blue-900/20 border border-blue-500 rounded-lg p-4 text-blue-400 text-center">
              You have already voted on this proposal
            </div>
          )}

          {/* Not Active Message */}
          {!isActive && !proposal.hasVoted && (
            <div className="bg-gray-800 rounded-lg p-4 text-gray-400 text-center">
              Voting is not active for this proposal
            </div>
          )}

          {/* Error/Success Messages */}
          {error && (
            <div className="bg-red-900/20 border border-red-500 rounded-lg p-4 text-red-400">
              {error}
            </div>
          )}
          {success && (
            <div className="bg-green-900/20 border border-green-500 rounded-lg p-4 text-green-400">
              {success}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
