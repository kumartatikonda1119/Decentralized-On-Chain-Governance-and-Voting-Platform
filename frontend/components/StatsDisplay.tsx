"use client";

import { Proposal, ProposalState } from "@/types/governance";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";

interface StatsDisplayProps {
  proposals: Proposal[];
  currentBlock: number;
}

export function StatsDisplay({ proposals, currentBlock }: StatsDisplayProps) {
  // Calculate proposal state distribution
  const stateDistribution = proposals.reduce((acc, p) => {
    const stateName = ProposalState[p.state] || "Unknown";
    acc[stateName] = (acc[stateName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const pieData = Object.entries(stateDistribution).map(([name, value]) => ({
    name,
    value,
  }));

  const COLORS = {
    Pending: "#f59e0b",
    Active: "#3b82f6",
    Canceled: "#6b7280",
    Defeated: "#ef4444",
    Succeeded: "#10b981",
    Queued: "#8b5cf6",
    Expired: "#f97316",
    Executed: "#22c55e",
  };

  // Calculate total votes per proposal
  const voteData = proposals.slice(0, 5).map((p) => ({
    name: p.title.slice(0, 15) + (p.title.length > 15 ? "..." : ""),
    for: Number(p.forVotes) / 1e18,
    against: Number(p.againstVotes) / 1e18,
    abstain: Number(p.abstainVotes) / 1e18,
  }));

  // Summary stats
  const totalProposals = proposals.length;
  const activeProposals = proposals.filter(
    (p) => p.state === ProposalState.Active,
  ).length;
  const succeededProposals = proposals.filter(
    (p) => p.state === ProposalState.Succeeded,
  ).length;
  const totalVotes = proposals.reduce(
    (sum, p) => sum + p.forVotes + p.againstVotes + p.abstainVotes,
    0n,
  );

  const formatLargeNumber = (num: bigint) => {
    const value = Number(num) / 1e18;
    if (value >= 1e6) return (value / 1e6).toFixed(1) + "M";
    if (value >= 1e3) return (value / 1e3).toFixed(1) + "K";
    return value.toFixed(0);
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gray-800 rounded-xl p-4">
          <span className="text-gray-400 text-sm block mb-1">
            Total Proposals
          </span>
          <span className="text-2xl font-bold text-white">
            {totalProposals}
          </span>
        </div>
        <div className="bg-gray-800 rounded-xl p-4">
          <span className="text-gray-400 text-sm block mb-1">Active</span>
          <span className="text-2xl font-bold text-blue-400">
            {activeProposals}
          </span>
        </div>
        <div className="bg-gray-800 rounded-xl p-4">
          <span className="text-gray-400 text-sm block mb-1">Succeeded</span>
          <span className="text-2xl font-bold text-green-400">
            {succeededProposals}
          </span>
        </div>
        <div className="bg-gray-800 rounded-xl p-4">
          <span className="text-gray-400 text-sm block mb-1">Total Votes</span>
          <span className="text-2xl font-bold text-white">
            {formatLargeNumber(totalVotes)}
          </span>
        </div>
      </div>

      {/* Charts */}
      {proposals.length > 0 && (
        <div className="grid md:grid-cols-2 gap-6">
          {/* Proposal State Distribution */}
          <div className="bg-gray-800 rounded-xl p-4">
            <h3 className="text-white font-semibold mb-4">Proposal States</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          COLORS[entry.name as keyof typeof COLORS] || "#6b7280"
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Vote Distribution */}
          {voteData.length > 0 && (
            <div className="bg-gray-800 rounded-xl p-4">
              <h3 className="text-white font-semibold mb-4">
                Recent Proposal Votes
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={voteData}>
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#9ca3af", fontSize: 10 }}
                    />
                    <YAxis tick={{ fill: "#9ca3af" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1f2937",
                        border: "1px solid #374151",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend />
                    <Bar dataKey="for" stackId="a" fill="#22c55e" name="For" />
                    <Bar
                      dataKey="against"
                      stackId="a"
                      fill="#ef4444"
                      name="Against"
                    />
                    <Bar
                      dataKey="abstain"
                      stackId="a"
                      fill="#6b7280"
                      name="Abstain"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Current Block */}
      <div className="text-center text-gray-400 text-sm">
        Current Block:{" "}
        <span className="text-white font-mono">{currentBlock}</span>
      </div>
    </div>
  );
}
