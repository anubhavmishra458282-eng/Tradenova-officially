"use client";

import React, { useState } from "react";
import {
  UserProfile,
  ManagedUser,
  SignalStats,
  Signal,
} from "../types/tradenova";
import StatsBar from "./StatsBar";
import AdminClassesBrokers from "./AdminClassesBrokers";

interface AdminProps {
  apiBase: string;
  token: string;
  me: UserProfile;
  stats: SignalStats | null;
  signals: Signal[];
  users: ManagedUser[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
  onLogout: () => void;
}

export default function AdminDashboard({
  apiBase,
  token,
  me,
  stats,
  signals,
  users,
  onRefresh,
  onToast,
  onLogout,
}: AdminProps) {
  const [tab, setTab] = useState<"signals" | "users" | "classes" | "brokers">("signals");
  const [showPostForm, setShowPostForm] = useState(false);
  const [customPips, setCustomPips] = useState<Record<string, string>>({});
  const [sigForm, setSigForm] = useState({
    symbol: "",
    direction: "BUY",
    entry_zone: "",
    stop_loss: "",
    tp1: "",
    tp2: "",
    risk_reward: "1:2.5",
    timeframe: "1H",
    analysis: "",
  });

  const handleCreateSignal = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${apiBase}/signals`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        symbol: sigForm.symbol,
        direction: sigForm.direction,
        entry_zone: sigForm.entry_zone,
        stop_loss: parseFloat(sigForm.stop_loss),
        tp1: parseFloat(sigForm.tp1),
        tp2: sigForm.tp2 ? parseFloat(sigForm.tp2) : null,
        risk_reward: sigForm.risk_reward,
        timeframe: sigForm.timeframe,
        analysis: sigForm.analysis || null,
      }),
    });
    if (res.ok) {
      setShowPostForm(false);
      setSigForm({
        symbol: "",
        direction: "BUY",
        entry_zone: "",
        stop_loss: "",
        tp1: "",
        tp2: "",
        risk_reward: "1:2.5",
        timeframe: "1H",
        analysis: "",
      });
      onToast("Signal published & broadcasted to PRO users!");
      await onRefresh();
    } else {
      const err = await res.json();
      onToast(err.detail || "Failed to create signal");
    }
  };

  const handleUpdateOutcome = async (
    signalId: string,
    status: string,
    defaultPips: number
  ) => {
    const rawVal = customPips[signalId];
    const pips =
      rawVal !== undefined && rawVal.trim() !== ""
        ? parseFloat(rawVal)
        : defaultPips;

    const res = await fetch(`${apiBase}/signals/${signalId}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status, pips_gained: pips }),
    });
    if (res.ok) {
      onToast(`Signal updated to ${status} (${pips > 0 ? `+${pips}` : pips} pips)`);
      await onRefresh();
    } else {
      onToast("Failed to update signal");
    }
  };

  const handleRoleToggle = async (targetUser: ManagedUser) => {
    const nextRole = targetUser.role === "ADMIN" ? "USER" : "ADMIN";
    const res = await fetch(`${apiBase}/admin/users/${targetUser.id}/role`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ role: nextRole }),
    });
    if (res.ok) {
      onToast(`${targetUser.full_name} is now ${nextRole}`);
      await onRefresh();
    } else {
      onToast("Role update failed");
    }
  };

  return (
    <div className="min-h-screen bg-[#17181B] text-[#ECE8E1]">
      <header className="border-b border-white/10 bg-[#1E2025]/80 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl font-bold text-[#FF5A1F]">
              TradeNova Admin
            </span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#FF5A1F]/15 text-amber-300 border border-amber-500/30 font-semibold">
              ADMIN CONTROL PANEL
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-slate-400">
              {me.full_name} ({me.email})
            </span>
            <button
              onClick={onLogout}
              className="px-3 py-1.5 rounded-xl text-xs bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <StatsBar stats={stats} />

        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex gap-2 bg-[#1E2025] p-1 rounded-xl border border-white/10">
            <button
              onClick={() => setTab("signals")}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                tab === "signals"
                  ? "bg-[#FF5A1F] text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Manage Signals ({signals.length})
            </button>
            <button
              onClick={() => setTab("users")}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                tab === "users"
                  ? "bg-[#FF5A1F] text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Manage Users ({users.length})
            </button>
            <button
              onClick={() => setTab("classes")}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                tab === "classes"
                  ? "bg-[#FF5A1F] text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Trading Classes
            </button>
            <button
              onClick={() => setTab("brokers")}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                tab === "brokers"
                  ? "bg-[#FF5A1F] text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Broker Links
            </button>
          </div>

          {tab === "signals" && (
            <button
              onClick={() => setShowPostForm(!showPostForm)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A1F] text-slate-950 hover:bg-[#ff6d38]"
            >
              {showPostForm ? "Close Publisher" : "+ Publish New Signal"}
            </button>
          )}
        </div>

        {(tab === "classes" || tab === "brokers") ? (
          <AdminClassesBrokers apiBase={apiBase} token={token} mode={tab} onToast={onToast} />
        ) : tab === "signals" ? (
          <div className="space-y-6">
            {showPostForm && (
              <form
                onSubmit={handleCreateSignal}
                className="bg-[#1E2025] border border-white/10 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-3 gap-4"
              >
                <input
                  placeholder="Symbol (e.g. XAUUSD, NIFTY)"
                  value={sigForm.symbol}
                  onChange={(e) =>
                    setSigForm({ ...sigForm, symbol: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-[#17181B] border border-white/10 text-xs"
                  required
                />
                <select
                  value={sigForm.direction}
                  onChange={(e) =>
                    setSigForm({ ...sigForm, direction: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-[#17181B] border border-white/10 text-xs"
                >
                  <option value="BUY">BUY</option>
                  <option value="SELL">SELL</option>
                </select>
                <input
                  placeholder="Timeframe (e.g. 15M, 1H, 4H)"
                  value={sigForm.timeframe}
                  onChange={(e) =>
                    setSigForm({ ...sigForm, timeframe: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-[#17181B] border border-white/10 text-xs"
                  required
                />
                <input
                  placeholder="Entry Zone (e.g. 2650.0 - 2653.0)"
                  value={sigForm.entry_zone}
                  onChange={(e) =>
                    setSigForm({ ...sigForm, entry_zone: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-[#17181B] border border-white/10 text-xs"
                  required
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Stop Loss"
                  value={sigForm.stop_loss}
                  onChange={(e) =>
                    setSigForm({ ...sigForm, stop_loss: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-[#17181B] border border-white/10 text-xs"
                  required
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Target 1 (TP1)"
                  value={sigForm.tp1}
                  onChange={(e) =>
                    setSigForm({ ...sigForm, tp1: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-[#17181B] border border-white/10 text-xs"
                  required
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Target 2 (Optional)"
                  value={sigForm.tp2}
                  onChange={(e) =>
                    setSigForm({ ...sigForm, tp2: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-[#17181B] border border-white/10 text-xs"
                />
                <input
                  placeholder="Risk/Reward (e.g. 1:2.5)"
                  value={sigForm.risk_reward}
                  onChange={(e) =>
                    setSigForm({ ...sigForm, risk_reward: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-[#17181B] border border-white/10 text-xs"
                />
                <input
                  placeholder="Technical Analysis / Setup Notes"
                  value={sigForm.analysis}
                  onChange={(e) =>
                    setSigForm({ ...sigForm, analysis: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-[#17181B] border border-white/10 text-xs sm:col-span-3"
                />
                <button
                  type="submit"
                  className="sm:col-span-3 py-2.5 rounded-xl bg-[#FF5A1F] text-slate-950 font-semibold text-xs hover:bg-[#ff6d38]"
                >
                  Publish Signal & Trigger n8n PRO Broadcast
                </button>
              </form>
            )}

            {signals.length === 0 ? (
              <div className="bg-[#1E2025] border border-white/10 rounded-2xl p-10 text-center text-sm text-slate-400">
                No signals published yet. Click{" "}
                <span className="text-emerald-400 font-semibold">
                  + Publish New Signal
                </span>{" "}
                to broadcast your first trade call.
              </div>
            ) : (
              <div className="space-y-4">
                {signals.map((sig) => (
                  <div
                    key={sig.id}
                    className="bg-[#1E2025] border border-white/10 rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="text-base font-bold">{sig.symbol}</span>
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-md ${
                            sig.direction === "BUY"
                              ? "bg-[#FF5A1F]/15 text-emerald-400"
                              : "bg-rose-500/15 text-rose-400"
                          }`}
                        >
                          {sig.direction}
                        </span>
                        <span className="text-xs text-slate-400 bg-[#17181B] px-2 py-0.5 rounded border border-white/10">
                          {sig.timeframe}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                            sig.status === "TP1_HIT" || sig.status === "TP2_HIT"
                              ? "bg-[#FF5A1F]/20 text-emerald-300"
                              : sig.status === "SL_HIT"
                              ? "bg-rose-500/20 text-rose-300"
                              : "bg-sky-500/20 text-sky-300"
                          }`}
                        >
                          {sig.status}
                          {sig.pips_gained !== 0
                            ? ` (${
                                sig.pips_gained > 0
                                  ? `+${sig.pips_gained}`
                                  : sig.pips_gained
                              } pips)`
                            : ""}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400">
                        R:R {sig.risk_reward || "—"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="bg-[#17181B] p-3 rounded-xl border border-white/10">
                        <span className="text-slate-400 block">Entry Zone</span>
                        <span className="font-semibold text-white mt-0.5 block">
                          {sig.entry_zone}
                        </span>
                      </div>
                      <div className="bg-[#17181B] p-3 rounded-xl border border-white/10">
                        <span className="text-slate-400 block">Stop Loss</span>
                        <span className="font-semibold text-rose-400 mt-0.5 block">
                          {sig.stop_loss}
                        </span>
                      </div>
                      <div className="bg-[#17181B] p-3 rounded-xl border border-white/10">
                        <span className="text-slate-400 block">Target 1</span>
                        <span className="font-semibold text-emerald-400 mt-0.5 block">
                          {sig.tp1}
                        </span>
                      </div>
                      <div className="bg-[#17181B] p-3 rounded-xl border border-white/10">
                        <span className="text-slate-400 block">Target 2</span>
                        <span className="font-semibold text-emerald-400 mt-0.5 block">
                          {sig.tp2 ?? "—"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10/80">
                      <input
                        type="number"
                        step="any"
                        placeholder="Custom Pips"
                        value={customPips[sig.id] || ""}
                        onChange={(e) =>
                          setCustomPips({
                            ...customPips,
                            [sig.id]: e.target.value,
                          })
                        }
                        className="w-28 px-2.5 py-1 rounded-lg bg-[#17181B] border border-white/10 text-xs"
                      />
                      <button
                        onClick={() =>
                          handleUpdateOutcome(sig.id, "TP1_HIT", 45)
                        }
                        className="px-3 py-1 rounded-lg text-xs font-medium bg-[#FF5A1F]/15 text-emerald-400 hover:bg-[#FF5A1F]/25"
                      >
                        TP1 Hit (+45p)
                      </button>
                      <button
                        onClick={() =>
                          handleUpdateOutcome(sig.id, "TP2_HIT", 90)
                        }
                        className="px-3 py-1 rounded-lg text-xs font-medium bg-[#FF5A1F]/15 text-emerald-300 hover:bg-[#FF5A1F]/25"
                      >
                        TP2 Hit (+90p)
                      </button>
                      <button
                        onClick={() =>
                          handleUpdateOutcome(sig.id, "SL_HIT", -30)
                        }
                        className="px-3 py-1 rounded-lg text-xs font-medium bg-rose-500/15 text-rose-400 hover:bg-rose-500/25"
                      >
                        SL Hit (-30p)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-[#1E2025] border border-white/10 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#17181B] text-slate-400 border-b border-white/10">
                <tr>
                  <th className="p-4">Name</th>
                  <th className="p-4">Email & Mobile</th>
                  <th className="p-4">Subscription</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="p-4 font-semibold text-white">
                      {u.full_name}
                    </td>
                    <td className="p-4 text-slate-300">
                      <div>{u.email}</div>
                      <div className="text-slate-500">{u.mobile}</div>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-semibold ${
                          u.sub_status === "ACTIVE"
                            ? "bg-[#FF5A1F]/15 text-emerald-400"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {u.plan} • {u.sub_status}
                      </span>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-semibold ${
                          u.role === "ADMIN"
                            ? "bg-[#FF5A1F]/15 text-amber-300"
                            : "bg-sky-500/15 text-sky-300"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="p-4">
                      {u.id !== me.id ? (
                        <button
                          onClick={() => handleRoleToggle(u)}
                          className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                        >
                          Make {u.role === "ADMIN" ? "USER" : "ADMIN"}
                        </button>
                      ) : (
                        <span className="text-slate-500">Current Session</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
