"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  UserRole,
  UserProfile,
  ManagedUser,
  SignalStats,
  Signal,
  NotificationItem,
  SubStatus,
} from "../types/tradenova";
import AdminDashboard from "../components/AdminDashboard";
import UserDashboard from "../components/UserDashboard";
import LandingPage from "../components/LandingPage";
import PlayfulAuth from "../components/PlayfulAuth";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || (typeof window !== "undefined" ? `http://${window.location.hostname}:8000` : "http://localhost:8000");

export default function TradeNovaApp() {
  const [showAuth, setShowAuth] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<UserProfile | null>(null);

  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [registerRole, setRegisterRole] = useState<UserRole>("USER");
  const [adminCode, setAdminCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);

  const [sub, setSub] = useState<SubStatus | null>(null);
  const [stats, setStats] = useState<SignalStats | null>(null);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>([]);
  const [isPro, setIsPro] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4500);
  };

  useEffect(() => {
    const saved = localStorage.getItem("tradenova_token");
    if (saved) setToken(saved);

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
  }, []);

  const fetchAllData = useCallback(async (jwt: string) => {
    const headers = { Authorization: `Bearer ${jwt}` };
    try {
      const [meRes, subRes, statsRes, sigRes, notifRes] = await Promise.all([
        fetch(`${API_BASE}/auth/me`, { headers }),
        fetch(`${API_BASE}/subscription/status`, { headers }),
        fetch(`${API_BASE}/signals/stats`, { headers }),
        fetch(`${API_BASE}/signals`, { headers }),
        fetch(`${API_BASE}/notifications`, { headers }),
      ]);

      if (meRes.status === 401 || subRes.status === 401) {
        localStorage.removeItem("tradenova_token");
        setToken(null);
        setMe(null);
        return;
      }

      const meData: UserProfile = await meRes.json();
      const subData = await subRes.json();
      const statsData = await statsRes.json();
      const sigData = await sigRes.json();
      const notifData = await notifRes.json();

      setMe(meData);
      setSub(subData);
      setStats(statsData);
      setSignals(sigData.signals || []);
      setIsPro(true);
      setNotifications(notifData.notifications || []);
      setUnreadCount(notifData.unread_count || 0);

      if (meData.role === "ADMIN") {
        const usersRes = await fetch(`${API_BASE}/admin/users`, { headers });
        if (usersRes.ok) {
          const usersData = await usersRes.json();
          setManagedUsers(usersData.users || []);
        }
      }
    } catch {
      showToast("Backend connection error. Check FastAPI server.");
    }
  }, []);

  useEffect(() => {
    if (token) fetchAllData(token);
  }, [token, fetchAllData]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setLoading(true);
    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const payload =
        authMode === "login"
          ? { email, password }
          : {
              full_name: fullName,
              email,
              mobile,
              password,
              role: registerRole,
              admin_code: registerRole === "ADMIN" ? adminCode : undefined,
            };

      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.detail || "Authentication failed");
      } else {
        localStorage.setItem("tradenova_token", data.access_token);
        setToken(data.access_token);
      }
    } catch {
      setAuthError("Unable to reach backend server.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("tradenova_token");
    setToken(null);
    setMe(null);
    setEmail("");
    setPassword("");
  };

  if (!token || !me) {
    if (!showAuth) {
      return <LandingPage onOpenAuth={() => setShowAuth(true)} />;
    }
    return (
      <PlayfulAuth
        authMode={authMode}
        setAuthMode={setAuthMode}
        registerRole={registerRole}
        setRegisterRole={setRegisterRole}
        adminCode={adminCode}
        setAdminCode={setAdminCode}
        fullName={fullName}
        setFullName={setFullName}
        mobile={mobile}
        setMobile={setMobile}
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        authError={authError}
        setAuthError={setAuthError}
        loading={loading}
        onSubmit={handleAuth}
        onBack={() => setShowAuth(false)}
      />
    );
  }

  return (
    <>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#FF5A1F] text-slate-950 font-semibold text-xs px-4 py-3 rounded-xl shadow-lg">
          {toast}
        </div>
      )}

      {me.role === "ADMIN" ? (
        <AdminDashboard
          apiBase={API_BASE}
          token={token}
          me={me}
          stats={stats}
          signals={signals}
          users={managedUsers}
          onRefresh={() => fetchAllData(token)}
          onToast={showToast}
          onLogout={handleLogout}
        />
      ) : (
        <UserDashboard
          apiBase={API_BASE}
          token={token}
          me={me}
          sub={sub}
          stats={stats}
          signals={signals}
          isPro={isPro}
          notifications={notifications}
          unreadCount={unreadCount}
          onRefresh={() => fetchAllData(token)}
          onToast={showToast}
          onLogout={handleLogout}
        />
      )}
    </>
  );
}
