"use client";

import { Proposal } from "@/types/governance";
import { ProposalCard } from "./ProposalCard";

interface ProposalListProps {
  proposals: Proposal[];
  loading: boolean;
  error: string | null;
  onSelectProposal: (proposal: Proposal) => void;
  currentBlock: number;
}

export function ProposalList({
  proposals,
  loading,
  error,
  onSelectProposal,
  currentBlock,
}: ProposalListProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/20 border border-red-500 rounded-lg p-4 text-red-400">
        {error}
      </div>
    );
  }

  if (proposals.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p className="text-lg">No proposals yet</p>
        <p className="text-sm mt-2">
          Create the first proposal to get started!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {proposals.map((proposal) => (
        <ProposalCard
          key={proposal.id}
          proposal={proposal}
          onSelect={onSelectProposal}
          currentBlock={currentBlock}
        />
      ))}
    </div>
  );
}
