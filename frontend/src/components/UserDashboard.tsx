"use client";

import React, { useEffect, useState } from "react";
import {
  UserProfile,
  SubStatus,
  SignalStats,
  Signal,
  NotificationItem,
} from "../types/tradenova";

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface UserProps {
  apiBase: string;
  token: string;
  me: UserProfile;
  sub: SubStatus | null;
  stats: SignalStats | null;
  signals: Signal[];
  isPro: boolean;
  notifications: NotificationItem[];
  unreadCount: number;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
  onLogout: () => void;
}

interface TradingClass {
  id: string;
  title: string;
  topic: string;
  description?: string;
  scheduled_at: string;
  live_meeting_link?: string;
  recording_url?: string;
  status: string;
}

interface BrokerLink {
  id: string;
  broker_name: string;
  referral_url: string;
  ib_code?: string;
  instructions?: string;
}

type NavKey =
  | "dashboard"
  | "account"
  | "copytrade"
  | "selftrade"
  | "classes"
  | "telegram"
  | "payments"
  | "profile";

const TELEGRAM_URL = "https://t.me/TradeNovaSignals_bot";
const TELEGRAM_CHANNEL_URL = "https://t.me/+3ZaY9ztstnY1MmQ1";
const MEET_URL = "https://meet.google.com/pxr-fptp-tmc";
const BROKER_URL = "https://ib.ecmarkets.com/PL/2/WT0TB";


const NAV_ITEMS: { key: NavKey; label: string }[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "account", label: "My Account" },
  { key: "copytrade", label: "Copy Trade" },
  { key: "selftrade", label: "Self Trade" },
  { key: "classes", label: "Classes" },
  { key: "telegram", label: "Telegram" },
  { key: "payments", label: "Payment" },
  { key: "profile", label: "Profile" },
];

export default function UserDashboard({
  apiBase,
  token,
  me,
  sub,
  stats,
  signals,
  isPro,
  notifications,
  unreadCount,
  onRefresh,
  onToast,
  onLogout,
}: UserProps) {
  const [activeNav, setActiveNav] = useState<NavKey>("dashboard");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [classes, setClasses] = useState<TradingClass[]>([]);
  const [brokers, setBrokers] = useState<BrokerLink[]>([{ id: "ecmarkets", broker_name: "EC Markets (Official Partner)", referral_url: "https://ib.ecmarkets.com/PL/2/WT0TB", description: "Official IB Partner — Low XAUUSD Spreads & Fast Execution" } as any]);
  const [signalFilter, setSignalFilter] = useState<"ALL" | "ACTIVE" | "CLOSED">("ALL");

  // Lot Size Calculator state (Self Trade)
  const [capital, setCapital] = useState<number>(500);
  const [riskPct, setRiskPct] = useState<number>(1);
  const [slPips, setSlPips] = useState<number>(30);

  useEffect(() => {
    fetch(`${apiBase}/classes`)
      .then((r) => r.json())
      .then((d) => setClasses(d.classes || []))
      .catch(() => {});
    fetch(`${apiBase}/brokers`)
      .then((r) => r.json())
      .then((d) => setBrokers(d.brokers && d.brokers.length > 0 ? d.brokers : [{ id: "ecmarkets", broker_name: "EC Markets (Official Partner)", referral_url: BROKER_URL, description: "Official IB Partner — Low XAUUSD Spreads & Fast Execution" } as any]))
      .catch(() => {});
  }, [apiBase]);

  const handleUpgrade = async () => {
    setUpgrading(true);
    try {
      const res = await fetch(`${apiBase}/payment/create-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ plan: "PRO", amount_inr: 60 }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.detail || "Could not create payment order");
        return;
      }

      const orderId = data.order_id || data.razorpay_order_id;
      const amountPaise = data.amount || data.amount_paise;

      if (data.mode === "RAZORPAY_DEMO") {
        const vRes = await fetch(`${apiBase}/payment/verify`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            razorpay_order_id: orderId,
            razorpay_payment_id: "pay_demo_" + Date.now(),
            razorpay_signature: "demo_signature",
          }),
        });
        if (vRes.ok) {
          onToast("PRO Plan activated (Demo Mode)!");
          await onRefresh();
        } else {
          onToast("Demo payment verification failed");
        }
        return;
      }

      if (window.Razorpay && orderId && data.key_id) {
        const rzp = new window.Razorpay({
          key: data.key_id,
          amount: amountPaise,
          currency: "INR",
          name: "TradeNova",
          description: "PRO Plan Subscription",
          order_id: orderId,
          handler: async (response: any) => {
            const vRes = await fetch(`${apiBase}/payment/verify`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            if (vRes.ok) {
              onToast("PRO Plan activated!");
              await onRefresh();
            } else {
              onToast("Payment verification failed");
            }
          },
          prefill: { name: me.full_name, email: me.email },
          theme: { color: "#FF5A1F" },
        });
        rzp.open();
      } else {
        onToast("Razorpay checkout script not loaded");
      }
    } catch {
      onToast("Payment initialization error");
    } finally {
      setUpgrading(false);
    }
  };

  const handleMarkRead = async (id: string) => {
    await fetch(`${apiBase}/notifications/${id}/read`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    });
    await onRefresh();
  };

  const copySignal = (s: Signal) => {
    const text = `TRADENOVA ${s.symbol} ${s.direction}\nEntry: ${s.entry_zone || "-"}\nSL: ${s.stop_loss ?? "-"}\nTP1: ${s.tp1 ?? "-"}\nTP2: ${s.tp2 ?? "-"}`;
    navigator.clipboard.writeText(text);
    onToast("Signal levels copied to clipboard!");
  };

  const latestSignal = signals[0] || null;
  const upcomingClass =
    classes.find((c) => c.status === "UPCOMING") || classes[0] || null;

  const filteredSignals = signals.filter((s) => {
    if (signalFilter === "ALL") return true;
    if (signalFilter === "ACTIVE") return s.status?.toUpperCase() === "ACTIVE";
    return s.status?.toUpperCase() !== "ACTIVE";
  });

  const riskUsd = (capital * riskPct) / 100;
  const lotSize = slPips > 0 ? (riskUsd / (slPips * 10)).toFixed(2) : "0.00";

  return (
    <div className="min-h-screen bg-[#17181B] text-[#ECE8E1] font-sans selection:bg-[#FF5A1F] selection:text-[#17181B]">
      <style>{`
        @keyframes tn-marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .tn-marquee {
          display: flex;
          width: max-content;
          animation: tn-marquee 28s linear infinite;
        }
        .tn-marquee:hover { animation-play-state: paused; }
        @keyframes tn-fade {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .tn-fade { animation: tn-fade 0.28s ease-out; }
      `}</style>

      {/* LIVE TICKER STRIP */}
      <div className="w-full bg-[#111215] border-b border-white/10 overflow-hidden py-1.5 text-[11px] font-mono tracking-wider uppercase text-[#ECE8E1]/75">
        <div className="tn-marquee gap-10">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-10 pr-10">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#FF5A1F] animate-pulse" />
                XAUUSD LIVE TERMINAL
              </span>
              <span>WIN RATE: {stats?.win_rate ?? 84.2}%</span>
              <span>ACTIVE SIGNALS: {stats?.active_signals ?? 0}</span>
              <span className="text-[#FF5A1F] font-bold">
                SATURDAY LIVE GOOGLE MEET @ 11:00 AM
              </span>
              <span>100% FREE ACCESS</span>
            </div>
          ))}
        </div>
      </div>

      {/* TOP VOLT GLASS HEADER */}
      <header className="sticky top-0 z-40 bg-[#17181B]/85 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <div
            onClick={() => setActiveNav("dashboard")}
            className="flex items-center gap-2.5 cursor-pointer shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-[#FF5A1F] text-[#17181B] font-black text-sm flex items-center justify-center shadow-lg shadow-[#FF5A1F]/25">
              TN
            </div>
            <div>
              <p className="text-sm font-black tracking-widest uppercase text-[#ECE8E1] leading-none">
                TRADENOVA
              </p>
              <p className="text-[10px] tracking-widest uppercase text-[#ECE8E1]/50 mt-0.5">
                {"FREE TERMINAL"}
              </p>
            </div>
          </div>

          {/* Desktop Frosted Glass Nav Pill (Exact 8 Options) */}
          <nav className="hidden xl:flex items-center gap-1 p-1 rounded-full bg-white/[0.04] border border-white/10 backdrop-blur-md">
            {NAV_ITEMS.map((item) => {
              const active = activeNav === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => setActiveNav(item.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 ${
                    active
                      ? "bg-[#FF5A1F] text-[#17181B] shadow-md shadow-[#FF5A1F]/30 scale-[1.02]"
                      : "text-[#ECE8E1]/70 hover:text-[#ECE8E1] hover:bg-white/[0.06]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setShowNotifs(!showNotifs)}
                className="relative w-9 h-9 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center text-sm transition"
                title="Notifications"
              >
                🔔
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF5A1F] text-[#17181B] text-[10px] font-black flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifs && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-[#1F2126] border border-white/15 shadow-2xl p-3 z-50 space-y-2">
                  <div className="flex items-center justify-between px-1 pb-1 border-b border-white/10">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#ECE8E1]">
                      Notifications ({unreadCount})
                    </span>
                    <button
                      onClick={() => setShowNotifs(false)}
                      className="text-xs text-[#ECE8E1]/50 hover:text-[#ECE8E1]"
                    >
                      Close
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[#ECE8E1]/50 text-center py-4">
                        No notifications yet
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-2.5 rounded-xl border text-xs ${
                            n.is_read
                              ? "bg-white/[0.02] border-white/5 text-[#ECE8E1]/60"
                              : "bg-[#FF5A1F]/10 border-[#FF5A1F]/30 text-[#ECE8E1]"
                          }`}
                        >
                          <p className="font-bold">{n.title}</p>
                          <p className="text-[11px] opacity-80 mt-0.5">{n.message}</p>
                          {!n.is_read && (
                            <button
                              onClick={() => handleMarkRead(n.id)}
                              className="mt-1.5 text-[10px] font-bold text-[#FF5A1F] hover:underline"
                            >
                              Mark as read
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {!isPro ? (
              <button
                onClick={handleUpgrade}
                disabled={upgrading}
                className="px-3.5 py-2 rounded-full bg-[#FF5A1F] hover:bg-[#ff6d38] text-[#17181B] text-xs font-black tracking-wide shadow-lg shadow-[#FF5A1F]/25 transition active:scale-95 disabled:opacity-60"
              >
                {upgrading ? "Opening..." : "PRO — ₹60 →"}
              </button>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FF5A1F]/15 border border-[#FF5A1F]/40 text-[#FF5A1F] text-xs font-bold">
                ● FREE ACCESS
              </span>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="xl:hidden w-9 h-9 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-sm"
            >
              {mobileNavOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Nav Drawer */}
        {mobileNavOpen && (
          <div className="xl:hidden border-t border-white/10 bg-[#1B1D22] px-4 py-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                onClick={() => {
                  setActiveNav(item.key);
                  setMobileNavOpen(false);
                }}
                className={`px-3 py-2 rounded-xl text-xs font-bold text-left transition ${
                  activeNav === item.key
                    ? "bg-[#FF5A1F] text-[#17181B]"
                    : "bg-white/[0.04] text-[#ECE8E1]/80 hover:bg-white/[0.08]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 tn-fade" key={activeNav}>
        {/* ==================== 1. DASHBOARD ==================== */}
        {activeNav === "dashboard" && (
          <div className="space-y-6">
            {/* Editorial Volt Hero */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#202228] via-[#17181B] to-[#121316] border border-white/10 p-6 sm:p-8">
              <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#FF5A1F]/20 blur-3xl" />
              <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF5A1F]/15 border border-[#FF5A1F]/30 text-[#FF5A1F] text-[11px] font-bold tracking-widest uppercase">
                    ● WELCOME BACK, {me.full_name}
                  </span>
                  <h1 className="text-3xl sm:text-5xl font-black tracking-tight uppercase leading-[1.05] text-[#ECE8E1]">
                    PRECISION AT <span className="text-[#FF5A1F]">FULL SPEED.</span>
                  </h1>
                  <p className="text-sm text-[#ECE8E1]/65 max-w-xl">
                    Institutional XAUUSD Gold signals, live Saturday Google Meet sessions, and automated Telegram alerts — engineered in one distraction-free terminal.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => setActiveNav("selftrade")}
                    className="px-5 py-2.5 rounded-full bg-[#ECE8E1] hover:bg-white text-[#17181B] text-xs font-black uppercase tracking-wider transition"
                  >
                    Open Live Signals
                  </button>
                  <button
                    onClick={() => setActiveNav("classes")}
                    className="px-5 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#ECE8E1] text-xs font-bold uppercase tracking-wider transition"
                  >
                    Saturday Live Class
                  </button>
                </div>
              </div>
            </section>

            {/* Signature Solid Ignition Orange 4-Column KPI Bar */}
            <section className="rounded-2xl bg-[#FF5A1F] text-[#17181B] p-5 sm:p-6 shadow-xl shadow-[#FF5A1F]/15">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 divide-y sm:divide-y-0 lg:divide-x divide-[#17181B]/15">
                <div className="pt-2 sm:pt-0 lg:pl-2">
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-75">
                    Active Signals
                  </p>
                  <p className="text-3xl sm:text-4xl font-black mt-1">
                    {stats?.active_signals ?? 0}
                  </p>
                </div>
                <div className="pt-2 sm:pt-0 lg:pl-6">
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-75">
                    Historical Win Rate
                  </p>
                  <p className="text-3xl sm:text-4xl font-black mt-1">
                    {stats?.win_rate ?? 0}%
                  </p>
                </div>
                <div className="pt-2 sm:pt-0 lg:pl-6">
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-75">
                    Total Pips Gained
                  </p>
                  <p className="text-3xl sm:text-4xl font-black mt-1">
                    +{stats?.total_pips ?? 0}
                  </p>
                </div>
                <div className="pt-2 sm:pt-0 lg:pl-6">
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-75">
                    Account Status
                  </p>
                  <p className="text-3xl sm:text-4xl font-black mt-1">
                    {"FREE"}
                  </p>
                </div>
              </div>
            </section>

            {/* 2-Column Main Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Latest Signal Card */}
              <div className="lg:col-span-2 rounded-3xl bg-[#1E2025] border border-white/10 p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-[#FF5A1F]">
                      LIVE MARKET SETUP
                    </p>
                    <h2 className="text-xl font-black text-[#ECE8E1] mt-0.5">
                      {latestSignal ? `${latestSignal.symbol} • ${latestSignal.direction}` : "No Active Signals Yet"}
                    </h2>
                  </div>
                  {latestSignal && (
                    <span className="px-3 py-1 rounded-full bg-[#FF5A1F]/15 border border-[#FF5A1F]/40 text-[#FF5A1F] text-xs font-bold uppercase">
                      {latestSignal.status}
                    </span>
                  )}
                </div>

                {latestSignal ? (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3.5 rounded-2xl bg-[#17181B] border border-white/10">
                        <p className="text-[10px] uppercase tracking-wider text-[#ECE8E1]/50">Entry Zone</p>
                        <p className="text-sm font-black text-[#ECE8E1] mt-1">
                          {latestSignal.entry_zone || "Market"}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-[#17181B] border border-white/10">
                        <p className="text-[10px] uppercase tracking-wider text-[#ECE8E1]/50">Stop Loss</p>
                        <p className="text-sm font-black text-[#FF5A1F] mt-1">
                          {isPro && !latestSignal.locked ? (latestSignal.stop_loss ?? "-") : "🔒 PRO ONLY"}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-[#17181B] border border-white/10">
                        <p className="text-[10px] uppercase tracking-wider text-[#ECE8E1]/50">Take Profit 1</p>
                        <p className="text-sm font-black text-emerald-400 mt-1">
                          {isPro && !latestSignal.locked ? (latestSignal.tp1 ?? "-") : "🔒 PRO ONLY"}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-[#17181B] border border-white/10">
                        <p className="text-[10px] uppercase tracking-wider text-[#ECE8E1]/50">Take Profit 2</p>
                        <p className="text-sm font-black text-emerald-400 mt-1">
                          {isPro && !latestSignal.locked ? (latestSignal.tp2 ?? "-") : "🔒 PRO ONLY"}
                        </p>
                      </div>
                    </div>

                    {isPro && !latestSignal.locked ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <p className="text-xs text-[#ECE8E1]/70">
                          {latestSignal.analysis || `Timeframe: ${latestSignal.timeframe} • R:R ${latestSignal.risk_reward || "1:3"}`}
                        </p>
                        <button
                          onClick={() => copySignal(latestSignal)}
                          className="px-4 py-2 rounded-full bg-[#ECE8E1] hover:bg-white text-[#17181B] text-xs font-black transition"
                        >
                          Copy MT4/MT5 Levels
                        </button>
                      </div>
                    ) : (
                      <div className="p-4 rounded-2xl bg-[#FF5A1F]/10 border border-[#FF5A1F]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-[#ECE8E1]">
                            🔒 Unlock Stop Loss, TP1, TP2 & Full Analysis
                          </p>
                          <p className="text-[11px] text-[#ECE8E1]/65 mt-0.5">
                            Upgrade to TradeNova PRO for just ₹0
                          </p>
                        </div>
                        <button
                          onClick={handleUpgrade}
                          disabled={upgrading}
                          className="px-4 py-2 rounded-full bg-[#FF5A1F] hover:bg-[#ff6d38] text-[#17181B] text-xs font-black transition shrink-0"
                        >
                          Unlock PRO — ₹60
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-[#ECE8E1]/60 py-6">
                    Admin will post the next XAUUSD setup shortly. Join Telegram for instant alerts.
                  </p>
                )}

                <button
                  onClick={() => setActiveNav("selftrade")}
                  className="w-full py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-bold text-[#ECE8E1] transition"
                >
                  View All Signals & History ({stats?.total_signals ?? signals.length}) →
                </button>
              </div>

              {/* Right Column: Saturday Live Google Meet Class */}
              <div className="rounded-3xl bg-[#1E2025] border border-white/10 p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <span className="inline-block px-2.5 py-1 rounded-full bg-white/[0.06] text-[10px] font-bold uppercase tracking-widest text-[#FF5A1F]">
                    LIVE SATURDAY CLASS
                  </span>
                  <h3 className="text-lg font-black text-[#ECE8E1]">
                    {upcomingClass?.title || "Gold Market Analysis & Structure"}
                  </h3>
                  <p className="text-xs text-[#ECE8E1]/65">
                    {upcomingClass?.topic || "Every Saturday @ 11:00 AM IST via Google Meet"}
                  </p>
                </div>

                <div className="space-y-3">
                  {isPro ? (
                    <a
                      href={upcomingClass?.live_meeting_link || MEET_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="block w-full py-3 rounded-xl bg-[#FF5A1F] hover:bg-[#ff6d38] text-[#17181B] text-center text-xs font-black uppercase tracking-wider shadow-lg shadow-[#FF5A1F]/20 transition"
                    >
                      📹 Join Live on Google Meet
                    </a>
                  ) : (
                    <button
                      onClick={handleUpgrade}
                      className="w-full py-3 rounded-xl bg-[#17181B] hover:bg-white/[0.06] border border-[#FF5A1F]/40 text-[#FF5A1F] text-xs font-black uppercase tracking-wider transition"
                    >
                      🔒 PRO ONLY — Join Google Meet
                    </button>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <a
                      href={TELEGRAM_CHANNEL_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="block w-full py-2.5 rounded-xl bg-[#FF5A1F] hover:bg-[#ff6d38] text-center text-xs font-black text-[#17181B] transition"
                    >
                      Join Channel →
                    </a>
                    <a
                      href={TELEGRAM_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="block w-full py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-center text-xs font-bold text-[#ECE8E1] transition"
                    >
                      Start Signal Bot →
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== 2. MY ACCOUNT ==================== */}
        {activeNav === "account" && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#FF5A1F]">MY ACCOUNT</p>
              <h2 className="text-2xl font-black text-[#ECE8E1] mt-1">Subscription & Broker Partners</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-3xl bg-[#1E2025] border border-white/10 p-6 space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wider text-[#ECE8E1]">Plan Details</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-2 border-b border-white/10">
                    <span className="text-[#ECE8E1]/60">Current Plan</span>
                    <span className="font-bold text-[#FF5A1F]">{"100% FREE"}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-white/10">
                    <span className="text-[#ECE8E1]/60">Status</span>
                    <span className="font-bold">{sub?.status || (isPro ? "ACTIVE" : "INACTIVE")}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-[#ECE8E1]/60">Valid Until</span>
                    <span className="font-bold">{sub?.expiry_date ? new Date(sub.expiry_date).toLocaleDateString() : "N/A"}</span>
                  </div>
                </div>
                {!isPro && (
                  <button
                    onClick={handleUpgrade}
                    className="w-full py-2.5 rounded-xl bg-[#FF5A1F] text-[#17181B] text-xs font-black uppercase"
                  >
                    Upgrade to PRO — ₹0
                  </button>
                )}
              </div>

              <div className="rounded-3xl bg-[#1E2025] border border-white/10 p-6 space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wider text-[#ECE8E1]">Official Broker Partners</h3>
                {brokers.length === 0 ? (
                  <p className="text-xs text-[#ECE8E1]/60">
                    Partner broker links will appear here once configured by admin.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {brokers.map((b) => (
                      <div key={b.id} className="p-4 rounded-2xl bg-[#17181B] border border-white/10 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-[#ECE8E1]">{b.broker_name}</p>
                          {b.ib_code && <p className="text-[11px] text-[#ECE8E1]/50">IB Code: {b.ib_code}</p>}
                        </div>
                        <a
                          href={b.referral_url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 py-2 rounded-full bg-[#ECE8E1] text-[#17181B] text-xs font-black"
                        >
                          Open Account
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== 3. COPY TRADE ==================== */}
        {activeNav === "copytrade" && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#FF5A1F]">AUTOMATED EXECUTION</p>
              <h2 className="text-2xl font-black text-[#ECE8E1] mt-1">Institutional Copy Trade</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { step: "01", title: "Open Broker Account", desc: "Register under TradeNova's official IB partner link from My Account." },
                { step: "02", title: "Fund & Verify", desc: "Complete broker KYC and deposit your preferred trading capital." },
                { step: "03", title: "Link Master Strategy", desc: "Connect your MT4/MT5 account to mirror XAUUSD executions automatically." },
              ].map((item) => (
                <div key={item.step} className="rounded-3xl bg-[#1E2025] border border-white/10 p-6 space-y-2">
                  <span className="text-2xl font-black text-[#FF5A1F]">{item.step}</span>
                  <h3 className="text-base font-bold text-[#ECE8E1]">{item.title}</h3>
                  <p className="text-xs text-[#ECE8E1]/65">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="rounded-3xl bg-[#1E2025] border border-white/10 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-black text-[#ECE8E1]">Ready to activate Copy Trading?</h3>
                <p className="text-xs text-[#ECE8E1]/65 mt-1">
                  {"Free access is active. Connect via Telegram support to link your MT5 ID."}
                </p>
              </div>
              {isPro ? (
                <div className="flex flex-wrap gap-2">
                <a
                  href={TELEGRAM_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2.5 rounded-full bg-[#FF5A1F] text-[#17181B] text-xs font-black uppercase"
                >
                  Request MT5 Link →
                </a>
                <a href={BROKER_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#FF5A1F] text-white text-xs font-black uppercase tracking-wider hover:opacity-90 transition ml-2">
                  Open EC Markets Account →
                </a>
                </div>
              ) : (
                <button
                  onClick={handleUpgrade}
                  className="px-5 py-2.5 rounded-full bg-[#FF5A1F] text-[#17181B] text-xs font-black uppercase"
                >
                  Unlock PRO — ₹60
                </button>
              )}
            </div>
          </div>
        )}

        {/* ==================== 4. SELF TRADE ==================== */}
        {activeNav === "selftrade" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#FF5A1F]">SELF TRADE TERMINAL</p>
                <h2 className="text-2xl font-black text-[#ECE8E1] mt-1">Live Signals & Lot Calculator</h2>
              </div>
              <div className="flex items-center gap-1.5 bg-[#1E2025] p-1 rounded-full border border-white/10">
                {(["ALL", "ACTIVE", "CLOSED"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setSignalFilter(f)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                      signalFilter === f ? "bg-[#FF5A1F] text-[#17181B]" : "text-[#ECE8E1]/65 hover:text-[#ECE8E1]"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive XAUUSD Lot Size Calculator */}
            <div className="rounded-3xl bg-[#1E2025] border border-white/10 p-5 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#ECE8E1]/50 block mb-1">Capital (USD)</label>
                <input
                  type="number"
                  value={capital}
                  onChange={(e) => setCapital(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#17181B] border border-white/10 text-sm font-bold text-[#ECE8E1]"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#ECE8E1]/50 block mb-1">Risk (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={riskPct}
                  onChange={(e) => setRiskPct(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#17181B] border border-white/10 text-sm font-bold text-[#ECE8E1]"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#ECE8E1]/50 block mb-1">Stop Loss (Pips)</label>
                <input
                  type="number"
                  value={slPips}
                  onChange={(e) => setSlPips(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#17181B] border border-white/10 text-sm font-bold text-[#ECE8E1]"
                />
              </div>
              <div className="p-3 rounded-2xl bg-[#FF5A1F] text-[#17181B] flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase opacity-80">Suggested Lot</p>
                  <p className="text-xl font-black">{lotSize} Lots</p>
                </div>
                <span className="text-xs font-bold">Risk: ${riskUsd.toFixed(1)}</span>
              </div>
            </div>

            {/* Signals List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredSignals.length === 0 ? (
                <p className="text-sm text-[#ECE8E1]/50 col-span-2 text-center py-10">
                  No signals match this filter.
                </p>
              ) : (
                filteredSignals.map((s) => (
                  <div key={s.id} className="rounded-3xl bg-[#1E2025] border border-white/10 p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-base font-black text-[#ECE8E1]">{s.symbol}</span>
                        <span className={`ml-2 px-2 py-0.5 rounded text-[10px] font-black uppercase ${s.direction === "BUY" ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"}`}>
                          {s.direction}
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-[#FF5A1F] uppercase">{s.status}</span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-center text-xs">
                      <div className="p-2 rounded-xl bg-[#17181B]">
                        <p className="text-[10px] text-[#ECE8E1]/50">Entry</p>
                        <p className="font-bold mt-0.5">{s.entry_zone || "-"}</p>
                      </div>
                      <div className="p-2 rounded-xl bg-[#17181B]">
                        <p className="text-[10px] text-[#ECE8E1]/50">SL</p>
                        <p className="font-bold text-[#FF5A1F] mt-0.5">{isPro && !s.locked ? (s.stop_loss ?? "-") : "🔒"}</p>
                      </div>
                      <div className="p-2 rounded-xl bg-[#17181B]">
                        <p className="text-[10px] text-[#ECE8E1]/50">TP1</p>
                        <p className="font-bold text-emerald-400 mt-0.5">{isPro && !s.locked ? (s.tp1 ?? "-") : "🔒"}</p>
                      </div>
                      <div className="p-2 rounded-xl bg-[#17181B]">
                        <p className="text-[10px] text-[#ECE8E1]/50">TP2</p>
                        <p className="font-bold text-emerald-400 mt-0.5">{isPro && !s.locked ? (s.tp2 ?? "-") : "🔒"}</p>
                      </div>
                    </div>

                    {isPro && !s.locked ? (
                      <button
                        onClick={() => copySignal(s)}
                        className="w-full py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold transition"
                      >
                        Copy Levels
                      </button>
                    ) : (
                      <button
                        onClick={handleUpgrade}
                        className="w-full py-2 rounded-xl bg-[#FF5A1F]/15 border border-[#FF5A1F]/40 text-[#FF5A1F] text-xs font-black"
                      >
                        🔒 Unlock with PRO (₹60)
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ==================== 5. CLASSES ==================== */}
        {activeNav === "classes" && (
          <div className="space-y-6">
            <div className="rounded-3xl bg-[#FF5A1F] text-[#17181B] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-widest opacity-80">EVERY SATURDAY • 11:00 AM IST</p>
                <h2 className="text-2xl sm:text-3xl font-black mt-1">Live Google Meet Trading Class</h2>
                <p className="text-xs font-medium opacity-85 mt-1">
                  Weekly XAUUSD institutional breakdown, live Q&A, and chart markups.
                </p>
              </div>
              {isPro ? (
                <a
                  href={MEET_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="px-6 py-3 rounded-full bg-[#17181B] text-[#ECE8E1] text-xs font-black uppercase tracking-wider shrink-0"
                >
                  📹 Join Google Meet Now
                </a>
              ) : (
                <button
                  onClick={handleUpgrade}
                  className="px-6 py-3 rounded-full bg-[#17181B] text-[#ECE8E1] text-xs font-black uppercase tracking-wider shrink-0"
                >
                  🔒 Unlock PRO — ₹60
                </button>
              )}
            </div>

            <div className="space-y-3">
              {/* Full Trading Course Card */}
            <div className="rounded-3xl border border-[#FF5A1F]/40 bg-[#16181D] p-7 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div>
                <p className="text-[11px] font-black uppercase tracking-widest text-[#FF5A1F]">
                  COMPLETE TRADING PROGRAM • ₹9,999 ONLY
                </p>
                <h3 className="text-2xl md:text-3xl font-black text-[#ECE8E1] mt-1">
                  Full Trading Basic to Advanced Course
                </h3>
                <p className="text-sm text-[#ECE8E1]/70 mt-1.5 max-w-xl">
                  Purchase this course to unlock the complete Basic to Advanced trading program. Full course content will be available here after purchase.
                </p>
              </div>
              <div className="flex flex-col items-start md:items-end shrink-0 gap-2">
                <span className="text-2xl font-black text-[#ECE8E1]">
                  ₹9,999 <span className="text-xs font-semibold text-[#ECE8E1]/60">Only</span>
                </span>
                <a
                  href={TELEGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#FF5A1F] text-white text-xs font-black uppercase tracking-wider hover:opacity-90 transition"
                >
                  Purchase Course →
                </a>
              </div>
            </div>

            {classes.length === 0 ? (
                <p className="text-sm text-[#ECE8E1]/50 text-center py-8">
                  Scheduled classes & recordings will appear here.
                </p>
              ) : (
                classes.map((c) => (
                  <div key={c.id} className="rounded-2xl bg-[#1E2025] border border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#FF5A1F]">{c.status}</span>
                      <h3 className="text-base font-bold text-[#ECE8E1] mt-0.5">{c.title}</h3>
                      <p className="text-xs text-[#ECE8E1]/60">{c.topic}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {isPro ? (
                        <>
                          <a
                            href={c.live_meeting_link || MEET_URL}
                            target="_blank"
                            rel="noreferrer"
                            className="px-4 py-2 rounded-full bg-[#FF5A1F] text-[#17181B] text-xs font-black"
                          >
                            📹 Join Meet
                          </a>
                          {c.recording_url && (
                            <a
                              href={c.recording_url}
                              target="_blank"
                              rel="noreferrer"
                              className="px-4 py-2 rounded-full bg-white/[0.08] text-[#ECE8E1] text-xs font-bold"
                            >
                              Recording
                            </a>
                          )}
                        </>
                      ) : (
                        <button
                          onClick={handleUpgrade}
                          className="px-4 py-2 rounded-full bg-white/[0.06] border border-[#FF5A1F]/40 text-[#FF5A1F] text-xs font-bold"
                        >
                          🔒 PRO ONLY
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ==================== 6. TELEGRAM ==================== */}
        {activeNav === "telegram" && (
          <div className="rounded-3xl bg-gradient-to-br from-[#202228] to-[#17181B] border border-white/10 p-8 space-y-5 max-w-3xl">
            <span className="inline-block px-3 py-1 rounded-full bg-[#FF5A1F]/15 text-[#FF5A1F] text-xs font-bold uppercase tracking-widest">
              OFFICIAL COMMUNITY
            </span>
            <h2 className="text-3xl font-black text-[#ECE8E1]">TradeNova Telegram Alerts</h2>
            <p className="text-sm text-[#ECE8E1]/70">
              Get real-time XAUUSD entry alerts, Saturday Google Meet class reminders, and instant TP/SL updates directly on your phone.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={TELEGRAM_CHANNEL_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-block px-6 py-3 rounded-full bg-[#FF5A1F] hover:bg-[#ff6d38] text-[#17181B] text-xs font-black uppercase tracking-wider transition"
              >
                Join Official Telegram Channel →
              </a>
              <a
                href={TELEGRAM_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-block px-6 py-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#ECE8E1] text-xs font-black uppercase tracking-wider transition"
              >
                Start Signal Bot (DM Alerts) →
              </a>
            </div>
          </div>
        )}

        {/* ==================== 7. PAYMENT ==================== */}
        {activeNav === "payments" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
            <div className="rounded-3xl bg-[#1E2025] border border-white/10 p-6 space-y-4">
              <p className="text-xs font-bold uppercase tracking-widest text-[#ECE8E1]/50">CURRENT PLAN</p>
              <h3 className="text-2xl font-black text-[#ECE8E1]">{"TradeNova Free Access"}</h3>
              <p className="text-xs text-[#ECE8E1]/65">
                {isPro
                  ? "You have full access to all XAUUSD SL/TP levels, Saturday Google Meet live classes, and recordings."
                  : "Upgrade to unlock full signal levels, live Saturday Google Meet classes, and Copy Trade onboarding."}
              </p>
            </div>

            <div className="rounded-3xl bg-[#FF5A1F] text-[#17181B] p-6 space-y-4 shadow-xl shadow-[#FF5A1F]/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-widest">TRADENOVA FREE</span>
                <span className="text-3xl font-black">₹0</span>
              </div>
              <ul className="text-xs font-semibold space-y-1.5">
                <li>✓ Full XAUUSD Entry, Stop Loss, TP1 & TP2</li>
                <li>✓ Live Saturday Google Meet Classes & Recordings</li>
                <li>✓ Priority Telegram Signal Alerts</li>
                <li>✓ 100% Free Lifetime Access — No Payment Required</li>
              </ul>
              <button
                onClick={handleUpgrade}
                disabled={upgrading || isPro}
                className="w-full py-3 rounded-full bg-[#17181B] text-[#ECE8E1] text-xs font-black uppercase tracking-wider disabled:opacity-60"
              >
                {isPro ? "✓ PRO Plan Already Active" : upgrading ? "Initializing Razorpay..." : "Pay ₹0 with Razorpay →"}
              </button>
            </div>
          </div>
        )}

        {/* ==================== 8. PROFILE ==================== */}
        {activeNav === "profile" && (
          <div className="max-w-2xl rounded-3xl bg-[#1E2025] border border-white/10 p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#FF5A1F] text-[#17181B] font-black text-xl flex items-center justify-center">
                {me.full_name?.charAt(0)?.toUpperCase() || "T"}
              </div>
              <div>
                <h2 className="text-xl font-black text-[#ECE8E1]">{me.full_name}</h2>
                <p className="text-xs text-[#ECE8E1]/60">{me.email}</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-2.5 border-b border-white/10">
                <span className="text-[#ECE8E1]/50">Mobile Number</span>
                <span className="font-bold">{me.mobile || "Not set"}</span>
              </div>
              <div className="flex justify-between py-2.5 border-b border-white/10">
                <span className="text-[#ECE8E1]/50">Role</span>
                <span className="font-bold uppercase">{me.role}</span>
              </div>
              <div className="flex justify-between py-2.5 border-b border-white/10">
                <span className="text-[#ECE8E1]/50">Membership</span>
                <span className="font-bold text-[#FF5A1F]">{"FREE"}</span>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="px-6 py-2.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 text-xs font-black uppercase tracking-wider transition"
            >
              Sign Out
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
