"use client";

import React, { useEffect, useRef, useState } from "react";
import { UserRole } from "../types/tradenova";

interface PlayfulAuthProps {
  authMode: "login" | "register";
  setAuthMode: (mode: "login" | "register") => void;
  registerRole: UserRole;
  setRegisterRole: (role: UserRole) => void;
  adminCode: string;
  setAdminCode: (v: string) => void;
  fullName: string;
  setFullName: (v: string) => void;
  mobile: string;
  setMobile: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  authError: string;
  setAuthError: (v: string) => void;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onBack: () => void;
}

const CHEEKY_MESSAGES = [
  "Fill all fields first! 😏",
  "Too slow! Complete the form ⚡",
  "Nice try! Enter your details 🔒",
  "Catch me after filling inputs 🏃‍♂️",
  "Vault locked until fields are ready!",
];

export default function PlayfulAuth({
  authMode,
  setAuthMode,
  registerRole,
  setRegisterRole,
  adminCode,
  setAdminCode,
  fullName,
  setFullName,
  mobile,
  setMobile,
  email,
  setEmail,
  password,
  setPassword,
  authError,
  setAuthError,
  loading,
  onSubmit,
  onBack,
}: PlayfulAuthProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [dodgePos, setDodgePos] = useState({ x: 0, y: 0 });
  const [ghostPos, setGhostPos] = useState<{ x: number; y: number } | null>(null);
  const [dodgeCount, setDodgeCount] = useState(0);
  const [cheekyMsg, setCheekyMsg] = useState("");
  const [shakeFields, setShakeFields] = useState(false);
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [livePrice, setLivePrice] = useState(2648.4);

  const cardRef = useRef<HTMLDivElement | null>(null);
  const chartCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const isFormReady =
    authMode === "login"
      ? email.trim().length > 3 && email.includes("@") && password.trim().length >= 1
      : fullName.trim().length > 1 &&
        mobile.trim().length >= 6 &&
        email.trim().length > 3 &&
        email.includes("@") &&
        password.trim().length >= 1 &&
        (registerRole === "USER" || adminCode.trim().length >= 1);

  useEffect(() => {
    if (isFormReady) {
      setDodgePos({ x: 0, y: 0 });
      setGhostPos(null);
      setCheekyMsg("");
    }
  }, [isFormReady, authMode]);

  // Live XAUUSD Canvas Chart Animation
  useEffect(() => {
    const canvas = chartCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const points: number[] = [];
    let val = 2642;
    for (let i = 0; i < 48; i++) {
      val += (Math.random() - 0.46) * 2.4;
      points.push(val);
    }

    let animId = 0;
    let tick = 0;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        if (canvas.width !== Math.floor(rect.width * dpr)) {
          canvas.width = Math.floor(rect.width * dpr);
          canvas.height = Math.floor(rect.height * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const w = rect.width;
        const h = rect.height;

        ctx.clearRect(0, 0, w, h);

        // Subtle horizontal grid lines
        ctx.strokeStyle = "rgba(236, 232, 225, 0.06)";
        ctx.lineWidth = 1;
        for (let g = 1; g <= 3; g++) {
          const gy = (h / 4) * g;
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(w, gy);
          ctx.stroke();
        }

        const min = Math.min(...points) - 2;
        const max = Math.max(...points) + 2;
        const range = max - min || 1;

        const getX = (i: number) => (i / (points.length - 1)) * (w - 14) + 4;
        const getY = (v: number) => h - ((v - min) / range) * (h - 24) - 12;

        // Area gradient fill
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, "rgba(255, 90, 31, 0.28)");
        grad.addColorStop(1, "rgba(255, 90, 31, 0.0)");

        ctx.beginPath();
        ctx.moveTo(getX(0), h);
        points.forEach((p, i) => ctx.lineTo(getX(i), getY(p)));
        ctx.lineTo(getX(points.length - 1), h);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Glowing Ignition Orange line
        ctx.beginPath();
        points.forEach((p, i) => {
          const x = getX(i);
          const y = getY(p);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = "#FF5A1F";
        ctx.lineWidth = 2.2;
        ctx.shadowColor = "rgba(255, 90, 31, 0.65)";
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Pulsing live head dot
        const lastX = getX(points.length - 1);
        const lastY = getY(points[points.length - 1]);
        const pulseR = 4 + Math.sin(tick * 0.12) * 2;
        ctx.beginPath();
        ctx.arc(lastX, lastY, pulseR + 3, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 90, 31, 0.25)";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(lastX, lastY, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = "#ECE8E1";
        ctx.fill();
      }

      tick++;
      if (tick % 32 === 0) {
        const last = points[points.length - 1];
        const next = Math.max(2625, Math.min(2675, last + (Math.random() - 0.47) * 2.2));
        points.shift();
        points.push(next);
        setLivePrice(Number(next.toFixed(2)));
      }
      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, []);

  const playTone = (freq: number, endFreq: number, duration = 0.12) => {
    if (!soundOn || typeof window === "undefined") return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + duration);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {}
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (e.clientX - cx) / (rect.width / 2);
    const dy = (e.clientY - cy) / (rect.height / 2);
    setEyeOffset({
      x: Math.max(-6, Math.min(6, dx * 6)),
      y: Math.max(-4, Math.min(4, dy * 4)),
    });
    setTilt({
      rx: Math.max(-5, Math.min(5, -dy * 4)),
      ry: Math.max(-5, Math.min(5, dx * 4)),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
    setEyeOffset({ x: 0, y: 0 });
  };

  const triggerDodge = () => {
    if (isFormReady || loading) return;
    setGhostPos({ ...dodgePos });
    setTimeout(() => setGhostPos(null), 260);

    const nextX =
      dodgePos.x <= 0
        ? Math.floor(Math.random() * 55) + 55
        : -(Math.floor(Math.random() * 55) + 55);
    const nextY = (Math.random() > 0.5 ? 1 : -1) * (Math.floor(Math.random() * 14) + 6);

    setDodgePos({ x: nextX, y: nextY });
    setDodgeCount((c) => c + 1);
    setCheekyMsg(CHEEKY_MESSAGES[dodgeCount % CHEEKY_MESSAGES.length]);
    setShakeFields(true);
    setTimeout(() => setShakeFields(false), 380);
    playTone(320, 140, 0.11);
  };

  const getStrength = () => {
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  };
  const strength = getStrength();

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormReady) {
      triggerDodge();
      return;
    }
    playTone(440, 880, 0.16);
    onSubmit(e);
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="min-h-screen bg-[#17181B] text-[#ECE8E1] relative overflow-hidden selection:bg-[#FF5A1F] selection:text-[#17181B]"
    >
      <style>{`
        @keyframes tn-shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-6px); }
          50% { transform: translateX(6px); }
          75% { transform: translateX(-4px); }
        }
        .tn-shake { animation: tn-shake 0.34s ease-in-out; }
        @keyframes tn-spin-beam {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .tn-beam { animation: tn-spin-beam 4.5s linear infinite; }
        .tn-rim-spin { animation: tn-spin-beam 9s linear infinite; }
        @keyframes tn-draw {
          from { stroke-dashoffset: 180; }
          to { stroke-dashoffset: 0; }
        }
        .tn-draw {
          stroke-dasharray: 180;
          animation: tn-draw 1.4s ease-out forwards;
        }
      `}</style>

      {/* Subtle Institutional Grid Background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #ECE8E1 1px, transparent 1px), linear-gradient(to bottom, #ECE8E1 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* Ambient Ignition Orange Glow */}
      <div
        className={`pointer-events-none absolute top-1/2 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full blur-3xl transition-all duration-700 ${
          isFormReady ? "bg-[#FF5A1F]/22 opacity-100" : "bg-[#FF5A1F]/10 opacity-80"
        }`}
      />

      {/* Split Screen Layout: Left Brand & Chart (54%) | Right Auth Card (46%) */}
      <div className="relative z-10 min-h-screen max-w-7xl mx-auto px-5 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* ==================== LEFT PANEL: OBSIDIAN SQUIRCLE MONOGRAM + LIVE XAUUSD CANVAS ==================== */}
        <div className="hidden lg:flex lg:col-span-7 flex-col justify-between h-full py-6 pr-8 space-y-8">
          {/* Top Bar */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-bold text-[#ECE8E1]/80 transition"
            >
              ← Back to Home
            </button>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FF5A1F]/12 border border-[#FF5A1F]/30 text-[#FF5A1F] text-[11px] font-bold uppercase tracking-widest">
              <span className="w-2 h-2 rounded-full bg-[#FF5A1F] animate-pulse" />
              INSTITUTIONAL TERMINAL
            </span>
          </div>

          {/* Center Obsidian-Glass Squircle Monogram + Headline */}
          <div className="flex flex-col items-start space-y-6">
            <div className="flex items-center gap-6">
              {/* Obsidian-Glass Squircle Monogram with Conic Rim */}
              <div className="relative w-28 h-28 rounded-[28px] p-[2px] overflow-hidden shadow-[0_0_50px_rgba(255,90,31,0.3)] shrink-0">
                <div
                  className="pointer-events-none absolute -inset-[80%] tn-rim-spin"
                  style={{
                    background:
                      "conic-gradient(from 0deg, transparent 0deg, transparent 210deg, #FF5A1F 300deg, #ECE8E1 345deg, transparent 360deg)",
                  }}
                />
                <div className="relative z-10 w-full h-full rounded-[26px] bg-gradient-to-br from-[#22252C] via-[#17181B] to-[#111215] border border-white/10 flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-20 h-20">
                    <defs>
                      <linearGradient id="tnVoltGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#FF5A1F" />
                        <stop offset="100%" stopColor="#FF9E66" />
                      </linearGradient>
                    </defs>
                    {/* Crisp Bone-White 'T' Pillar */}
                    <path
                      d="M18 28 H54 M36 28 V76"
                      fill="none"
                      stroke="#ECE8E1"
                      strokeWidth="7.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="tn-draw"
                    />
                    {/* Ascending Ignition Orange 'N' Breakout Vector */}
                    <path
                      d="M50 76 V42 L76 74 V26"
                      fill="none"
                      stroke="url(#tnVoltGrad)"
                      strokeWidth="7.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="tn-draw"
                    />
                    {/* Apex Nova Star */}
                    <path
                      d="M76 11 L78.5 17.5 L85 20 L78.5 22.5 L76 29 L73.5 22.5 L67 20 L73.5 17.5 Z"
                      fill="#FF5A1F"
                    />
                  </svg>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-black tracking-[0.28em] uppercase text-[#FF5A1F]">
                  TRADENOVA GOLD SUITE
                </p>
                <h2 className="text-4xl xl:text-5xl font-black uppercase tracking-tight leading-[1.02] text-[#ECE8E1]">
                  PRECISION AT <br />
                  <span className="text-[#FF5A1F]">FULL SPEED.</span>
                </h2>
              </div>
            </div>

            <p className="text-sm text-[#ECE8E1]/65 max-w-xl leading-relaxed">
              Structured XAUUSD setups with exact entry zones, Stop Loss, TP1/TP2 targets, live Saturday Google Meet masterclasses, and instant Telegram execution alerts.
            </p>

            {/* Live XAUUSD Canvas Chart Card */}
            <div className="w-full rounded-3xl bg-[#1E2025]/90 border border-white/10 p-5 shadow-2xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1 rounded-lg bg-[#FF5A1F]/15 text-[#FF5A1F] text-xs font-black tracking-wider">
                    XAUUSD
                  </span>
                  <span className="text-xs text-[#ECE8E1]/55 font-medium">
                    Spot Gold • Live Feed
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-lg font-black font-mono text-[#ECE8E1]">
                    ${livePrice.toFixed(2)}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[11px] font-bold">
                    +1.42%
                  </span>
                </div>
              </div>
              <div className="w-full h-36 rounded-2xl bg-[#17181B] border border-white/5 overflow-hidden">
                <canvas ref={chartCanvasRef} className="w-full h-full block" />
              </div>
            </div>
          </div>

          {/* 3 Minimalist Feature Pills */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "SIGNALS", val: "XAUUSD Live" },
              { label: "MASTERCLASS", val: "Sat 11:00 AM" },
              { label: "ALERTS", val: "24/7 Telegram" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl bg-[#1E2025]/70 border border-white/10 px-4 py-3"
              >
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#FF5A1F]">
                  {item.label}
                </p>
                <p className="text-xs font-black text-[#ECE8E1] mt-0.5">{item.val}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ==================== RIGHT PANEL: PLAYFUL AUTH CARD ==================== */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-end justify-center w-full">
          {/* Top Controls */}
          <div className="w-full max-w-md flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={onBack}
              className="lg:hidden px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-bold text-[#ECE8E1]/80 transition"
            >
              ← Back
            </button>
            <span className="hidden lg:inline-block text-[11px] font-bold uppercase tracking-widest text-[#ECE8E1]/50">
              VAULT AUTHENTICATION
            </span>
            <button
              type="button"
              onClick={() => setSoundOn(!soundOn)}
              className="px-3 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-bold text-[#ECE8E1]/75 transition"
              title="Toggle UI Sound Effects"
            >
              {soundOn ? "🔊 Sound On" : "🔇 Muted"}
            </button>
          </div>

          {/* 3D Tilt + Glowing Border Beam Wrapper */}
          <div
            ref={cardRef}
            style={{
              transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: "transform 0.18s ease-out",
            }}
            className={`relative w-full max-w-md rounded-3xl p-[2px] overflow-hidden transition-shadow duration-500 ${
              isFormReady
                ? "shadow-[0_0_55px_rgba(255,90,31,0.45)]"
                : "shadow-2xl"
            }`}
          >
            {/* Rotating Conic Border Beam */}
            <div
              className={`pointer-events-none absolute -inset-[120%] tn-beam transition-opacity duration-500 ${
                isFormReady ? "opacity-100" : "opacity-25"
              }`}
              style={{
                background:
                  "conic-gradient(from 0deg, transparent 0deg, transparent 220deg, #FF5A1F 300deg, #ECE8E1 340deg, transparent 360deg)",
              }}
            />

            {/* Inner Card */}
            <div className="relative z-10 bg-[#1E2025] rounded-[22px] p-6 sm:p-8 border border-white/10">
              {/* Header + Vault Scanner Eye */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="relative w-12 h-12 rounded-2xl bg-[#17181B] border border-white/15 flex items-center justify-center overflow-hidden shadow-inner">
                    <div
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors duration-300 ${
                        isFormReady ? "border-[#FF5A1F]" : "border-[#ECE8E1]/40"
                      }`}
                    >
                      <div
                        style={{
                          transform: `translate(${eyeOffset.x}px, ${eyeOffset.y}px)`,
                          transition: "transform 0.08s linear",
                        }}
                        className={`w-2.5 h-2.5 rounded-full transition-colors ${
                          isFormReady
                            ? "bg-[#FF5A1F] shadow-[0_0_10px_#FF5A1F]"
                            : "bg-[#ECE8E1]"
                        }`}
                      />
                    </div>
                    <div
                      className={`absolute inset-x-0 top-0 bg-[#272A30] border-b border-[#FF5A1F]/60 transition-all duration-300 ${
                        passwordFocused && !showPassword
                          ? "h-full"
                          : passwordFocused && showPassword
                          ? "h-1/3"
                          : "h-0"
                      }`}
                    />
                  </div>

                  <div>
                    <h1 className="text-xl font-black tracking-widest uppercase text-[#ECE8E1]">
                      TRADE<span className="text-[#FF5A1F]">NOVA</span>
                    </h1>
                    <p className="text-[11px] text-[#ECE8E1]/55">
                      {isFormReady
                        ? "● Vault Unlocked — Ready to Enter"
                        : "Institutional Gold Terminal"}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border transition-all ${
                    isFormReady
                      ? "bg-[#FF5A1F] text-[#17181B] border-[#FF5A1F]"
                      : "bg-white/[0.05] text-[#ECE8E1]/60 border-white/10"
                  }`}
                >
                  {isFormReady ? "READY" : "LOCKED"}
                </span>
              </div>

              {/* Login / Register Toggle */}
              <div className="grid grid-cols-2 gap-1.5 bg-[#17181B] p-1 rounded-xl mb-5 border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setAuthError("");
                  }}
                  className={`py-2 text-xs font-black uppercase tracking-wider rounded-lg transition ${
                    authMode === "login"
                      ? "bg-[#FF5A1F] text-[#17181B]"
                      : "text-[#ECE8E1]/60 hover:text-[#ECE8E1]"
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("register");
                    setAuthError("");
                  }}
                  className={`py-2 text-xs font-black uppercase tracking-wider rounded-lg transition ${
                    authMode === "register"
                      ? "bg-[#FF5A1F] text-[#17181B]"
                      : "text-[#ECE8E1]/60 hover:text-[#ECE8E1]"
                  }`}
                >
                  Register
                </button>
              </div>

              <form onSubmit={handleFormSubmit} className="space-y-3.5">
                {authMode === "register" && (
                  <>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#ECE8E1]/60 mb-1.5">
                        Account Type
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setRegisterRole("USER")}
                          className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                            registerRole === "USER"
                              ? "bg-[#FF5A1F]/15 border-[#FF5A1F] text-[#FF5A1F]"
                              : "bg-[#17181B] border-white/10 text-[#ECE8E1]/60"
                          }`}
                        >
                          Trader (USER)
                        </button>
                        <button
                          type="button"
                          onClick={() => setRegisterRole("ADMIN")}
                          className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                            registerRole === "ADMIN"
                              ? "bg-[#FF5A1F]/15 border-[#FF5A1F] text-[#FF5A1F]"
                              : "bg-[#17181B] border-white/10 text-[#ECE8E1]/60"
                          }`}
                        >
                          Admin (ADMIN)
                        </button>
                      </div>
                    </div>

                    {registerRole === "ADMIN" && (
                      <div className={shakeFields && !adminCode.trim() ? "tn-shake" : ""}>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#FF5A1F] mb-1">
                          Admin Invite Secret Code
                        </label>
                        <input
                          type="password"
                          value={adminCode}
                          onChange={(e) => setAdminCode(e.target.value)}
                          placeholder="Enter admin secret code"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#17181B] border border-[#FF5A1F]/40 text-sm text-[#ECE8E1] focus:outline-none focus:border-[#FF5A1F]"
                        />
                      </div>
                    )}

                    <div className={shakeFields && !fullName.trim() ? "tn-shake" : ""}>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#ECE8E1]/60 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#17181B] border border-white/10 text-sm text-[#ECE8E1] focus:outline-none focus:border-[#FF5A1F]"
                      />
                    </div>

                    <div className={shakeFields && !mobile.trim() ? "tn-shake" : ""}>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#ECE8E1]/60 mb-1">
                        Mobile Number
                      </label>
                      <input
                        type="text"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="Enter mobile number"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#17181B] border border-white/10 text-sm text-[#ECE8E1] focus:outline-none focus:border-[#FF5A1F]"
                      />
                    </div>
                  </>
                )}

                <div className={shakeFields && (!email.trim() || !email.includes("@")) ? "tn-shake" : ""}>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#ECE8E1]/60 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#17181B] border border-white/10 text-sm text-[#ECE8E1] focus:outline-none focus:border-[#FF5A1F]"
                  />
                </div>

                <div className={shakeFields && !password.trim() ? "tn-shake" : ""}>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#ECE8E1]/60 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onFocus={() => setPasswordFocused(true)}
                      onBlur={() => setPasswordFocused(false)}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 pr-11 rounded-xl bg-[#17181B] border border-white/10 text-sm text-[#ECE8E1] focus:outline-none focus:border-[#FF5A1F]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs opacity-70 hover:opacity-100"
                      title="Show/Hide Password"
                    >
                      {showPassword ? "🙈" : "👁️"}
                    </button>
                  </div>

                  {password.length > 0 && (
                    <div className="grid grid-cols-4 gap-1.5 mt-2">
                      {[1, 2, 3, 4].map((seg) => (
                        <div
                          key={seg}
                          className={`h-1 rounded-full transition-all duration-300 ${
                            strength >= seg
                              ? strength >= 3
                                ? "bg-emerald-400"
                                : "bg-[#FF5A1F]"
                              : "bg-white/10"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {authError && (
                  <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl p-2.5">
                    {authError}
                  </p>
                )}

                <div className="h-5 flex items-center justify-center">
                  {cheekyMsg && !isFormReady && (
                    <span className="text-[11px] font-bold text-[#FF5A1F]">
                      {cheekyMsg}
                    </span>
                  )}
                </div>

                <div className="relative h-14 flex items-center justify-center">
                  {ghostPos && (
                    <div
                      style={{
                        transform: `translate(${ghostPos.x}px, ${ghostPos.y}px)`,
                      }}
                      className="pointer-events-none absolute w-48 py-2.5 rounded-full bg-[#FF5A1F]/25 border border-[#FF5A1F]/50 text-center text-xs font-black text-[#FF5A1F]/60 blur-[1px]"
                    >
                      Sign In 🔒
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    onMouseEnter={triggerDodge}
                    onTouchStart={triggerDodge}
                    style={{
                      transform: `translate(${dodgePos.x}px, ${dodgePos.y}px)`,
                      transition: "transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1)",
                    }}
                    className={`px-7 py-3 rounded-full text-xs font-black uppercase tracking-wider transition-colors ${
                      isFormReady
                        ? "w-full bg-[#FF5A1F] hover:bg-[#ff6d38] text-[#17181B] shadow-lg shadow-[#FF5A1F]/40 cursor-pointer"
                        : "bg-white/[0.08] border border-white/15 text-[#ECE8E1]/80 cursor-not-allowed"
                    }`}
                  >
                    {loading
                      ? "Authenticating..."
                      : authMode === "login"
                      ? isFormReady
                        ? "Sign In →"
                        : "Sign In 🔒"
                      : isFormReady
                      ? `Create ${registerRole} Account →`
                      : `Create ${registerRole} 🔒`}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
