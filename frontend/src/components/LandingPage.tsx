"use client";

import React from "react";
import Link from "next/link";

interface LandingProps {
  onOpenAuth: () => void;
}

export default function LandingPage({ onOpenAuth }: LandingProps) {
  return (
    <div className="min-h-screen bg-[#17181B] text-[#ECE8E1] flex flex-col selection:bg-[#FF5A1F] selection:text-[#17181B]">
      {/* VOLT GLASS NAVBAR */}
      <header className="sticky top-0 z-40 bg-[#17181B]/85 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FF5A1F] text-[#17181B] flex items-center justify-center font-black text-sm shadow-lg shadow-[#FF5A1F]/25">
              TN
            </div>
            <span className="text-base font-black tracking-widest uppercase text-[#ECE8E1]">
              TRADE<span className="text-[#FF5A1F]">NOVA</span>
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-1 p-1 rounded-full bg-white/[0.04] border border-white/10">
            <a href="#features" className="px-4 py-1.5 rounded-full text-xs font-semibold text-[#ECE8E1]/75 hover:text-[#ECE8E1] hover:bg-white/[0.06] transition">
              Features
            </a>
            <a href="#pricing" className="px-4 py-1.5 rounded-full text-xs font-semibold text-[#ECE8E1]/75 hover:text-[#ECE8E1] hover:bg-white/[0.06] transition">
              Pricing
            </a>
            <a href="#faq" className="px-4 py-1.5 rounded-full text-xs font-semibold text-[#ECE8E1]/75 hover:text-[#ECE8E1] hover:bg-white/[0.06] transition">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={onOpenAuth}
              className="px-4 py-2 rounded-full text-xs font-bold text-[#ECE8E1]/80 hover:text-[#ECE8E1] transition"
            >
              Login
            </button>
            <button
              onClick={onOpenAuth}
              className="px-5 py-2 rounded-full bg-[#FF5A1F] hover:bg-[#ff6d38] text-[#17181B] text-xs font-black uppercase tracking-wider shadow-lg shadow-[#FF5A1F]/25 transition active:scale-95"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden py-16 sm:py-24 px-5">
        <div className="pointer-events-none absolute -top-32 right-0 w-96 h-96 rounded-full bg-[#FF5A1F]/15 blur-3xl" />
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FF5A1F]/15 border border-[#FF5A1F]/30 text-[#FF5A1F] text-[11px] font-bold uppercase tracking-widest">
              ● Live Gold (XAUUSD) Institutional Setups
            </span>
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight uppercase leading-[1.03] text-[#ECE8E1]">
              Trade Gold with <span className="text-[#FF5A1F]">Precision</span> & Structure.
            </h1>
            <p className="text-sm sm:text-base text-[#ECE8E1]/70 max-w-xl leading-relaxed">
              Get real-time XAUUSD self-trade signals with exact entry zones, SL & TP targets, Saturday live market classes, and instant Telegram alerts — all inside one clean terminal.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                onClick={onOpenAuth}
                className="px-7 py-3.5 rounded-full bg-[#FF5A1F] hover:bg-[#ff6d38] text-[#17181B] text-xs font-black uppercase tracking-wider shadow-xl shadow-[#FF5A1F]/25 transition"
              >
                Access Dashboard →
              </button>
              <a
                href="#pricing"
                className="px-7 py-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#ECE8E1] text-xs font-bold uppercase tracking-wider transition"
              >
                View Plans
              </a>
            </div>
          </div>

          {/* LIVE SIGNAL PREVIEW CARD */}
          <div className="lg:col-span-5 rounded-3xl bg-[#1E2025] border border-white/10 p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#FF5A1F]">
                  Live Signal Preview
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xl font-black text-[#ECE8E1]">XAUUSD</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase">
                    BUY
                  </span>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#FF5A1F]/15 border border-[#FF5A1F]/40 text-[#FF5A1F] text-[10px] font-black uppercase">
                ● ACTIVE
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#17181B] border border-white/10">
                <p className="text-[10px] uppercase tracking-wider text-[#ECE8E1]/50">Entry Zone</p>
                <p className="text-sm font-black text-[#ECE8E1] mt-1">2645.50 - 2648.00</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#17181B] border border-white/10">
                <p className="text-[10px] uppercase tracking-wider text-[#ECE8E1]/50">Stop Loss</p>
                <p className="text-sm font-black text-[#FF5A1F] mt-1">SL: 2635.00</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#17181B] border border-white/10">
                <p className="text-[10px] uppercase tracking-wider text-[#ECE8E1]/50">Take Profit 1</p>
                <p className="text-sm font-black text-emerald-400 mt-1">TP1: 2662.00</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#17181B] border border-white/10">
                <p className="text-[10px] uppercase tracking-wider text-[#ECE8E1]/50">Take Profit 2</p>
                <p className="text-sm font-black text-emerald-400 mt-1">TP2: 2680.00</p>
              </div>
            </div>

            <p className="text-[11px] text-[#ECE8E1]/50 text-center">
              Example setup. Sign in to the dashboard for 100% free live entries.
            </p>
          </div>
        </div>
      </section>

      {/* SIGNATURE VOLT IGNITION ORANGE STRIP */}
      <section className="px-5">
        <div className="max-w-7xl mx-auto rounded-2xl bg-[#FF5A1F] text-[#17181B] p-6 grid grid-cols-1 sm:grid-cols-3 gap-6 divide-y sm:divide-y-0 sm:divide-x divide-[#17181B]/15">
          <div className="sm:pl-2">
            <p className="text-3xl font-black">XAUUSD</p>
            <p className="text-xs font-bold uppercase tracking-wider opacity-80 mt-0.5">Focused Gold Setups</p>
          </div>
          <div className="pt-4 sm:pt-0 sm:pl-6">
            <p className="text-3xl font-black">LIVE</p>
            <p className="text-xs font-bold uppercase tracking-wider opacity-80 mt-0.5">Saturday Classes</p>
          </div>
          <div className="pt-4 sm:pt-0 sm:pl-6">
            <p className="text-3xl font-black">24/7</p>
            <p className="text-xs font-bold uppercase tracking-wider opacity-80 mt-0.5">Telegram Alerts</p>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="py-20 px-5">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#FF5A1F]">CORE ECOSYSTEM</p>
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-[#ECE8E1] mt-1">
              Everything You Need to Trade Gold
            </h2>
            <p className="text-sm text-[#ECE8E1]/65 mt-2">
              Built for disciplined traders who want clear levels, structured education, and zero noise.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: "📈", title: "Self Trade Signals", desc: "Exact XAUUSD entry zone, stop loss, and multiple take-profit targets updated live." },
              { icon: "🎓", title: "Saturday Live Classes", desc: "Weekly live market breakdown sessions plus full access to previous recordings." },
              { icon: "✈", title: "Telegram Auto-Alerts", desc: "Never miss a setup — every published signal reaches our Telegram community instantly." },
              { icon: "🏦", title: "Official Broker Partner", desc: "Official EC Markets IB partner onboarding and dedicated support right from your dashboard." },
            ].map((f) => (
              <div key={f.title} className="rounded-3xl bg-[#1E2025] border border-white/10 hover:border-[#FF5A1F]/40 p-6 space-y-3 transition">
                <div className="w-11 h-11 rounded-2xl bg-[#17181B] border border-white/10 flex items-center justify-center text-xl">
                  {f.icon}
                </div>
                <h3 className="text-base font-black text-[#ECE8E1]">{f.title}</h3>
                <p className="text-xs text-[#ECE8E1]/65 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-16 px-5">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="text-center space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-[#FF5A1F]">TRANSPARENT PLANS</p>
            <h2 className="text-3xl sm:text-4xl font-black uppercase text-[#ECE8E1]">
              100% Free Access
            </h2>
            <p className="text-sm text-[#ECE8E1]/65">
              All live XAUUSD signals, Saturday classes & recordings are completely free.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Free Tier */}
            <div className="rounded-3xl bg-[#1E2025] border border-white/10 p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <p className="text-xs font-bold uppercase tracking-widest text-[#ECE8E1]/60">Free Tier</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black text-[#ECE8E1]">₹0</span>
                  <span className="text-xs text-[#ECE8E1]/50">/ forever</span>
                </div>
                <ul className="space-y-2.5 text-xs text-[#ECE8E1]/80 pt-2">
                  <li>✓ Dashboard & Live XAUUSD Terminal</li>
                  <li>✓ <a href="https://ib.ecmarkets.com/PL/2/WT0TB" target="_blank" rel="noopener noreferrer" className="underline hover:text-[#FF5A1F]">Official EC Markets Broker Partner</a></li>
                  <li>✓ Free Telegram Community Access</li>
                  <li>✓ Signal Performance & Win-Rate Stats</li>
                </ul>
              </div>
              <button
                onClick={onOpenAuth}
                className="w-full py-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-black uppercase tracking-wider text-[#ECE8E1] transition"
              >
                Create Free Account
              </button>
            </div>

            {/* Full Access */}
            <div className="rounded-3xl bg-[#FF5A1F] text-[#17181B] p-8 flex flex-col justify-between space-y-6 shadow-2xl shadow-[#FF5A1F]/20">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-black uppercase tracking-widest">Full Access</p>
                  <span className="px-3 py-1 rounded-full bg-[#17181B] text-[#ECE8E1] text-[10px] font-black uppercase">
                    MOST POPULAR
                  </span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black">₹0</span>
                  <span className="text-xs font-bold opacity-75">/ month</span>
                </div>
                <ul className="space-y-2.5 text-xs font-semibold pt-2">
                  <li>✓ Full XAUUSD Entry Zones, SL, TP1 & TP2</li>
                  <li>✓ Saturday Live Trading Masterclasses</li>
                  <li>✓ All Previous Class Recordings</li>
                  <li>✓ Priority Telegram Signal Alerts</li>
                </ul>
              </div>
              <button
                onClick={onOpenAuth}
                className="w-full py-3.5 rounded-full bg-[#17181B] hover:bg-black text-[#ECE8E1] text-xs font-black uppercase tracking-wider transition"
              >
                Get Started Free →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 px-5">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-[#FF5A1F]">QUESTIONS</p>
            <h2 className="text-3xl font-black uppercase text-[#ECE8E1] mt-1">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { q: "How do I receive XAUUSD signals?", a: "All active signals appear live inside your TradeNova dashboard and are broadcast simultaneously to Telegram." },
              { q: "When are live trading classes held?", a: "Live sessions are scheduled every Saturday. If you miss one, the recording is uploaded directly to your dashboard." },
              { q: "Is TradeNova really free?", a: "Yes! All live XAUUSD signals, Saturday Google Meet classes, and recordings are 100% free for every registered user." },
              { q: "Do I need a specific broker?", a: "You can trade on any broker, or use our official partner link under My Account for dedicated IB support." },
            ].map((item) => (
              <div key={item.q} className="rounded-2xl bg-[#1E2025] border border-white/10 p-5 space-y-2">
                <h3 className="text-sm font-black text-[#ECE8E1]">{item.q}</h3>
                <p className="text-xs text-[#ECE8E1]/65 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mt-auto border-t border-white/10 bg-[#121316] py-8 px-5 text-center space-y-2">
        <p className="text-xs text-[#ECE8E1]/70">
          © 2026 TradeNova. All rights reserved. •{" "}
          <Link href="/terms" className="text-[#FF5A1F] font-bold hover:underline">
            Terms & Conditions
          </Link>
        </p>
        <p className="text-[11px] text-[#ECE8E1]/45 max-w-2xl mx-auto">
          Risk Disclaimer: Trading Gold (XAUUSD) and Forex involves significant risk. All signals and classes are for educational purposes only.
        </p>
      </footer>
    </div>
  );
}
