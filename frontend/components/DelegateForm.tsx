"use client";

import { useState } from "react";
import { useWalletStore } from "@/hooks/useWallet";

interface DelegateFormProps {
  onDelegate: (delegatee: string) => Promise<string>;
  onClose: () => void;
}

export function DelegateForm({ onDelegate, onClose }: DelegateFormProps) {
  const { address, tokenBalance, votingPower } = useWalletStore();
  const [delegatee, setDelegatee] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const formatBalance = (balance: bigint | null) => {
    if (balance === null) return "0";
    return (Number(balance) / 1e18).toLocaleString(undefined, {
      maximumFractionDigits: 2,
    });
  };

  const handleSelfDelegate = () => {
    if (address) {
      setDelegatee(address);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!delegatee.trim()) {
      setError("Delegatee address is required");
      return;
    }

    if (!/^0x[a-fA-F0-9]{40}$/.test(delegatee)) {
      setError("Invalid Ethereum address");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await onDelegate(delegatee);
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (e: any) {
      setError(e.message || "Failed to delegate");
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
            Delegation Successful!
          </h2>
          <p className="text-gray-400">Your voting power has been delegated.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl max-w-lg w-full">
        <div className="p-6 border-b border-gray-700 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-white">
            Delegate Voting Power
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors text-2xl"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Current Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-800 rounded-lg p-4">
              <span className="text-sm text-gray-400 block mb-1">
                Token Balance
              </span>
              <span className="text-xl font-bold text-white">
                {formatBalance(tokenBalance)}
              </span>
            </div>
            <div className="bg-gray-800 rounded-lg p-4">
              <span className="text-sm text-gray-400 block mb-1">
                Current Voting Power
              </span>
              <span className="text-xl font-bold text-white">
                {formatBalance(votingPower)}
              </span>
            </div>
          </div>

          {/* Delegatee Input */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Delegate To Address
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={delegatee}
                onChange={(e) => setDelegatee(e.target.value)}
                placeholder="0x..."
                className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white font-mono text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={handleSelfDelegate}
                className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-3 rounded-lg transition-colors text-sm"
              >
                Self
              </button>
            </div>
          </div>

          {/* Info Box */}
          <div className="bg-gray-800 rounded-lg p-4 text-sm text-gray-400">
            <p className="mb-2">
              <strong className="text-white">What is delegation?</strong>
            </p>
            <p className="mb-2">
              Delegation allows you to give your voting power to another address
              without transferring your tokens.
            </p>
            <p>
              To vote yourself, delegate to your own address (click "Self").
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
            {submitting ? "Delegating..." : "Delegate"}
          </button>
        </form>
      </div>
    </div>
  );
}
