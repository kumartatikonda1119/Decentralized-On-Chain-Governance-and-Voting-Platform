"use client";

import { create } from "zustand";
import { BrowserProvider, JsonRpcSigner, Contract } from "ethers";
import { GOVERNANCE_TOKEN_ABI, GOVERNOR_ABI } from "../lib/contracts";

interface WalletState {
  provider: BrowserProvider | null;
  signer: JsonRpcSigner | null;
  address: string | null;
  chainId: number | null;
  tokenBalance: bigint;
  votingPower: bigint;
  isConnecting: boolean;
  error: string | null;
  tokenContract: Contract | null;
  governorContract: Contract | null;

  connect: () => Promise<void>;
  disconnect: () => void;
  refreshBalance: () => Promise<void>;
  setContracts: (tokenAddress: string, governorAddress: string) => void;
}

// Contract addresses (will be set after deployment)
let TOKEN_ADDRESS = "";
let GOVERNOR_ADDRESS = "";

export const useWalletStore = create<WalletState>((set, get) => ({
  provider: null,
  signer: null,
  address: null,
  chainId: null,
  tokenBalance: 0n,
  votingPower: 0n,
  isConnecting: false,
  error: null,
  tokenContract: null,
  governorContract: null,

  setContracts: (tokenAddress: string, governorAddress: string) => {
    TOKEN_ADDRESS = tokenAddress;
    GOVERNOR_ADDRESS = governorAddress;
  },

  connect: async () => {
    if (typeof window === "undefined" || !window.ethereum) {
      set({ error: "Please install MetaMask or another Web3 wallet" });
      return;
    }

    set({ isConnecting: true, error: null });

    try {
      const provider = new BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      const signer = await provider.getSigner();
      const network = await provider.getNetwork();
      const address = accounts[0];

      let tokenContract: Contract | null = null;
      let governorContract: Contract | null = null;
      let tokenBalance = 0n;
      let votingPower = 0n;

      if (TOKEN_ADDRESS && GOVERNOR_ADDRESS) {
        tokenContract = new Contract(
          TOKEN_ADDRESS,
          GOVERNANCE_TOKEN_ABI,
          signer,
        );
        governorContract = new Contract(GOVERNOR_ADDRESS, GOVERNOR_ABI, signer);

        try {
          tokenBalance = await tokenContract.balanceOf(address);
          votingPower = await tokenContract.getVotes(address);
        } catch (e) {
          console.error("Error fetching balances:", e);
        }
      }

      set({
        provider,
        signer,
        address,
        chainId: Number(network.chainId),
        tokenContract,
        governorContract,
        tokenBalance,
        votingPower,
        isConnecting: false,
      });

      // Listen for account changes
      window.ethereum.on("accountsChanged", (newAccounts: string[]) => {
        if (newAccounts.length === 0) {
          get().disconnect();
        } else {
          set({ address: newAccounts[0] });
          get().refreshBalance();
        }
      });

      // Listen for chain changes
      window.ethereum.on("chainChanged", () => {
        window.location.reload();
      });
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to connect wallet";
      set({ error: errorMessage, isConnecting: false });
    }
  },

  disconnect: () => {
    set({
      provider: null,
      signer: null,
      address: null,
      chainId: null,
      tokenBalance: 0n,
      votingPower: 0n,
      tokenContract: null,
      governorContract: null,
    });
  },

  refreshBalance: async () => {
    const { tokenContract, address } = get();
    if (!tokenContract || !address) return;

    try {
      const tokenBalance = await tokenContract.balanceOf(address);
      const votingPower = await tokenContract.getVotes(address);
      set({ tokenBalance, votingPower });
    } catch (error) {
      console.error("Error refreshing balance:", error);
    }
  },
}));

// Extend Window interface for TypeScript
declare global {
  interface Window {
    ethereum?: {
      request: (args: {
        method: string;
        params?: unknown[];
      }) => Promise<unknown>;
      on: (event: string, handler: (...args: unknown[]) => void) => void;
      removeListener: (
        event: string,
        handler: (...args: unknown[]) => void,
      ) => void;
    };
  }
}
