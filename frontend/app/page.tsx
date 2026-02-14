"use client";

import { useState } from "react";
import { ConnectWallet } from "@/components/ConnectWallet";
import { ProposalList } from "@/components/ProposalList";
import { VotingInterface } from "@/components/VotingInterface";
import { CreateProposalForm } from "@/components/CreateProposalForm";
import { DelegateForm } from "@/components/DelegateForm";
import { StatsDisplay } from "@/components/StatsDisplay";
import { useWalletStore } from "@/hooks/useWallet";
import { useGovernance } from "@/hooks/useGovernance";
import { Proposal } from "@/types/governance";

export default function Home() {
  const { address, chainId } = useWalletStore();
  const {
    proposals,
    loading,
    error,
    currentBlock,
    createProposal,
    castVote,
    castQuadraticVote,
    delegateVotingPower,
    refreshProposals,
  } = useGovernance();

  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(
    null,
  );
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showDelegateForm, setShowDelegateForm] = useState(false);
  const [activeTab, setActiveTab] = useState<"proposals" | "stats">(
    "proposals",
  );

  // Check if connected to correct network
  const isCorrectNetwork =
    chainId === 31337 || chainId === 1 || chainId === 11155111;

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🏛️</span>
              <h1 className="text-xl font-bold text-white">Governance DAO</h1>
            </div>
            <ConnectWallet />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 flex-1">
        {!address ? (
          // Not Connected State
          <div className="text-center py-20">
            <div className="text-6xl mb-6">🔗</div>
            <h2 className="text-3xl font-bold text-white mb-4">
              Connect Your Wallet
            </h2>
            <p className="text-gray-400 mb-8 max-w-md mx-auto">
              Connect your wallet to participate in governance. Create
              proposals, vote on decisions, and delegate your voting power.
            </p>
            <ConnectWallet />
          </div>
        ) : !isCorrectNetwork ? (
          // Wrong Network State
          <div className="text-center py-20">
            <div className="text-6xl mb-6">⚠️</div>
            <h2 className="text-3xl font-bold text-white mb-4">
              Wrong Network
            </h2>
            <p className="text-gray-400 mb-8">
              Please switch to Hardhat Local (31337), Mainnet, or Sepolia.
            </p>
          </div>
        ) : (
          // Connected State
          <>
            {/* Action Buttons */}
            <div className="flex flex-wrap gap-4 mb-8">
              <button
                onClick={() => setShowCreateForm(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
              >
                + Create Proposal
              </button>
              <button
                onClick={() => setShowDelegateForm(true)}
                className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
              >
                Delegate Votes
              </button>
              <button
                onClick={refreshProposals}
                disabled={loading}
                className="bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
              >
                {loading ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-4 mb-6 border-b border-gray-700">
              <button
                onClick={() => setActiveTab("proposals")}
                className={`pb-2 px-2 font-medium transition-colors ${
                  activeTab === "proposals"
                    ? "text-blue-400 border-b-2 border-blue-400"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Proposals
              </button>
              <button
                onClick={() => setActiveTab("stats")}
                className={`pb-2 px-2 font-medium transition-colors ${
                  activeTab === "stats"
                    ? "text-blue-400 border-b-2 border-blue-400"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Statistics
              </button>
            </div>

            {/* Tab Content */}
            {activeTab === "proposals" ? (
              <ProposalList
                proposals={proposals}
                loading={loading}
                error={error}
                onSelectProposal={setSelectedProposal}
                currentBlock={currentBlock}
              />
            ) : (
              <StatsDisplay proposals={proposals} currentBlock={currentBlock} />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-gray-800 border-t border-gray-700 py-6">
        <div className="container mx-auto px-4 text-center text-gray-400 text-sm">
          <p>Decentralized On-Chain Governance Platform</p>
          <p className="mt-1">Built with Hardhat, OpenZeppelin, Next.js</p>
        </div>
      </footer>

      {/* Modals */}
      {selectedProposal && (
        <VotingInterface
          proposal={selectedProposal}
          onVote={castVote}
          onQuadraticVote={castQuadraticVote}
          onClose={() => setSelectedProposal(null)}
          currentBlock={currentBlock}
        />
      )}

      {showCreateForm && (
        <CreateProposalForm
          onSubmit={createProposal}
          onClose={() => setShowCreateForm(false)}
        />
      )}

      {showDelegateForm && (
        <DelegateForm
          onDelegate={delegateVotingPower}
          onClose={() => setShowDelegateForm(false)}
        />
      )}
    </div>
  );
}
