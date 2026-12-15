import React from "react";
import { SignalStats } from "../types/tradenova";

export default function StatsBar({ stats }: { stats: SignalStats | null }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <span className="text-xs text-slate-400">Total Signals</span>
        <p className="text-2xl font-bold text-white mt-1">
          {stats?.total_signals ?? 0}
        </p>
      </div>
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <span className="text-xs text-slate-400">Win Rate</span>
        <p className="text-2xl font-bold text-emerald-400 mt-1">
          {stats?.win_rate ?? 0}%
        </p>
        <span className="text-[11px] text-slate-500">
          {stats?.wins ?? 0}W / {stats?.losses ?? 0}L closed
        </span>
      </div>
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <span className="text-xs text-slate-400">Net Pips Gained</span>
        <p
          className={`text-2xl font-bold mt-1 ${
            (stats?.total_pips ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400"
          }`}
        >
          {(stats?.total_pips ?? 0) > 0
            ? `+${stats?.total_pips}`
            : stats?.total_pips ?? 0}
        </p>
      </div>
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <span className="text-xs text-slate-400">Active Setups</span>
        <p className="text-2xl font-bold text-sky-400 mt-1">
          {stats?.active_signals ?? 0}
        </p>
      </div>
    </div>
  );
}
