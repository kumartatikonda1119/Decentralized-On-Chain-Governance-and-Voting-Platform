"use client";

import { useState } from "react";
import { VotingType } from "@/types/governance";
import { useWalletStore } from "@/hooks/useWallet";

interface CreateProposalFormProps {
  onSubmit: (
    title: string,
    description: string,
    votingType: VotingType,
    targets: string[],
    values: bigint[],
    calldatas: string[],
  ) => Promise<string>;
  onClose: () => void;
}

export function CreateProposalForm({
  onSubmit,
  onClose,
}: CreateProposalFormProps) {
  const { tokenContract, address } = useWalletStore();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [votingType, setVotingType] = useState<VotingType>(VotingType.Standard);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !description.trim()) {
      setError("Title and description are required");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // Create a simple proposal that transfers 0 tokens (no-op)
      // In a real app, you'd let users specify actual actions
      const targets = [tokenContract?.target || address];
      const values = [0n];
      const calldatas = ["0x"];

      await onSubmit(
        title,
        description,
        votingType,
        targets as string[],
        values,
        calldatas,
      );
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (e: any) {
      setError(e.message || "Failed to create proposal");
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
        <div className="bg-gray-900 rounded-2xl max-w-lg w-full p-8 text-center">
          <div className="text-green-400 text-6xl mb-4">✓</div>
          <h2 className="text-2xl font-bold text-white mb-2">
            Proposal Created!
          </h2>
          <p className="text-gray-400">
            Your proposal has been submitted to the blockchain.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-700 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-white">Create Proposal</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors text-2xl"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter proposal title"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your proposal in detail"
              rows={5}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>

          {/* Voting Type */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Voting Type
            </label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setVotingType(VotingType.Standard)}
                className={`p-4 rounded-lg border-2 transition-all ${
                  votingType === VotingType.Standard
                    ? "border-blue-500 bg-blue-500/20"
                    : "border-gray-700 bg-gray-800 hover:border-gray-600"
                }`}
              >
                <h4 className="text-white font-semibold mb-1">Standard</h4>
                <p className="text-gray-400 text-xs">
                  One Token = One Vote (1T1V)
                </p>
              </button>
              <button
                type="button"
                onClick={() => setVotingType(VotingType.Quadratic)}
                className={`p-4 rounded-lg border-2 transition-all ${
                  votingType === VotingType.Quadratic
                    ? "border-purple-500 bg-purple-500/20"
                    : "border-gray-700 bg-gray-800 hover:border-gray-600"
                }`}
              >
                <h4 className="text-white font-semibold mb-1">Quadratic</h4>
                <p className="text-gray-400 text-xs">
                  Cost = Votes² (reduces whale power)
                </p>
              </button>
            </div>
          </div>

          {/* Info Box */}
          <div className="bg-gray-800 rounded-lg p-4 text-sm text-gray-400">
            <p className="mb-2">
              <strong className="text-white">Note:</strong> You need at least
              10,000 GOV tokens to create a proposal.
            </p>
            <p>
              After creation, there is a 1 block delay before voting starts.
              Voting lasts for 50 blocks.
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-900/20 border border-red-500 rounded-lg p-4 text-red-400">
              {error}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-900 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors"
          >
            {submitting ? "Creating Proposal..." : "Create Proposal"}
          </button>
        </form>
      </div>
    </div>
  );
}
