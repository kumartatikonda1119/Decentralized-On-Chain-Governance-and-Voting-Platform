"use client";

import { useState, useEffect, useCallback } from "react";
import { useWalletStore } from "./useWallet";
import { Proposal, ProposalState, VotingType, VoteSupport } from "../types/governance";

export function useGovernance() {
  const { governorContract, tokenContract, address, provider } = useWalletStore();
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentBlock, setCurrentBlock] = useState<number>(0);

  // Fetch current block number
  const fetchCurrentBlock = useCallback(async () => {
    if (!provider) return;
    try {
      const block = await provider.getBlockNumber();
      setCurrentBlock(block);
    } catch (e) {
      console.error("Error fetching block:", e);
    }
  }, [provider]);

  // Fetch all proposals
  const fetchProposals = useCallback(async () => {
    if (!governorContract || !address) return;

    setLoading(true);
    setError(null);

    try {
      const proposalIds = await governorContract.getAllProposalIds();
      const proposalsData: Proposal[] = [];

      for (const id of proposalIds) {
        try {
          const [state, votes, metadata, deadline, hasVoted] = await Promise.all([
            governorContract.state(id),
            governorContract.proposalVotes(id),
            governorContract.proposalMetadata(id),
            governorContract.proposalDeadline(id),
            governorContract.hasVoted(id, address),
          ]);

          proposalsData.push({
            id: id.toString(),
            title: metadata.title || "Untitled Proposal",
            description: metadata.description || "",
            proposer: metadata.proposer,
            state: Number(state) as ProposalState,
            votingType: Number(metadata.votingType) as VotingType,
            forVotes: votes.forVotes,
            againstVotes: votes.againstVotes,
            abstainVotes: votes.abstainVotes,
            snapshotBlock: metadata.snapshotBlock,
            deadline: deadline,
            hasVoted: hasVoted,
          });
        } catch (e) {
          console.error(`Error fetching proposal ${id}:`, e);
        }
      }

      // Sort by id descending (newest first)
      proposalsData.sort((a, b) => Number(BigInt(b.id) - BigInt(a.id)));
      setProposals(proposalsData);
    } catch (e) {
      console.error("Error fetching proposals:", e);
      setError("Failed to fetch proposals");
    } finally {
      setLoading(false);
    }
  }, [governorContract, address]);

  // Create a new proposal
  const createProposal = async (
    title: string,
    description: string,
    votingType: VotingType,
    targets: string[],
    values: bigint[],
    calldatas: string[]
  ) => {
    if (!governorContract) throw new Error("Governor contract not connected");

    try {
      const tx = await governorContract.proposeWithType(
        targets,
        values,
        calldatas,
        title,
        description,
        votingType
      );
      await tx.wait();
      await fetchProposals();
      return tx.hash;
    } catch (e) {
      console.error("Error creating proposal:", e);
      throw e;
    }
  };

  // Cast vote
  const castVote = async (proposalId: string, support: VoteSupport) => {
    if (!governorContract) throw new Error("Governor contract not connected");

    try {
      const tx = await governorContract.castVote(proposalId, support);
      await tx.wait();
      await fetchProposals();
      return tx.hash;
    } catch (e) {
      console.error("Error casting vote:", e);
      throw e;
    }
  };

  // Cast quadratic vote
  const castQuadraticVote = async (
    proposalId: string,
    support: VoteSupport,
    numVotes: bigint
  ) => {
    if (!governorContract) throw new Error("Governor contract not connected");

    try {
      const tx = await governorContract.castQuadraticVote(proposalId, support, numVotes);
      await tx.wait();
      await fetchProposals();
      return tx.hash;
    } catch (e) {
      console.error("Error casting quadratic vote:", e);
      throw e;
    }
  };

  // Delegate voting power
  const delegateVotingPower = async (delegatee: string) => {
    if (!tokenContract) throw new Error("Token contract not connected");

    try {
      const tx = await tokenContract.delegate(delegatee);
      await tx.wait();
      useWalletStore.getState().refreshBalance();
      return tx.hash;
    } catch (e) {
      console.error("Error delegating:", e);
      throw e;
    }
  };

  // Initial fetch
  useEffect(() => {
    if (governorContract && address) {
      fetchProposals();
      fetchCurrentBlock();
    }
  }, [governorContract, address, fetchProposals, fetchCurrentBlock]);

  // Refresh periodically
  useEffect(() => {
    const interval = setInterval(() => {
      if (provider) fetchCurrentBlock();
    }, 5000);
    return () => clearInterval(interval);
  }, [provider, fetchCurrentBlock]);

  return {
    proposals,
    loading,
    error,
    currentBlock,
    createProposal,
    castVote,
    castQuadraticVote,
    delegateVotingPower,
    refreshProposals: fetchProposals,
  };
}
