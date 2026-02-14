"use client";

import { useWalletStore } from "@/hooks/useWallet";

export function ConnectWallet() {
  const {
    address,
    connect,
    disconnect,
    isConnecting,
    tokenBalance,
    votingPower,
  } = useWalletStore();

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const formatBalance = (balance: bigint | null) => {
    if (balance === null) return "0";
    return (Number(balance) / 1e18).toLocaleString(undefined, {
      maximumFractionDigits: 2,
    });
  };

  if (!address) {
    return (
      <button
        data-testid="connect-wallet-button"
        onClick={connect}
        disabled={isConnecting}
        className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200"
      >
        {isConnecting ? "Connecting..." : "Connect Wallet"}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-4">
      <div className="text-sm text-gray-400">
        <span className="block">
          Balance: {formatBalance(tokenBalance)} GOV
        </span>
        <span className="block">
          Voting Power: {formatBalance(votingPower)}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span
          data-testid="user-address"
          className="bg-gray-800 px-3 py-2 rounded-lg text-white font-mono text-sm"
        >
          {formatAddress(address)}
        </span>
        <button
          onClick={disconnect}
          className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-3 rounded-lg transition-colors duration-200 text-sm"
        >
          Disconnect
        </button>
      </div>
    </div>
  );
}
