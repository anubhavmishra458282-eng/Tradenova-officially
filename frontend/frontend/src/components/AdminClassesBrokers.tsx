"use client";

import React, { useEffect, useState } from "react";

interface Props {
  apiBase: string;
  token: string;
  mode: "classes" | "brokers";
  onToast: (msg: string) => void;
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
  is_active: boolean;
}

export default function AdminClassesBrokers({ apiBase, token, mode, onToast }: Props) {
  const [classes, setClasses] = useState<TradingClass[]>([]);
  const [brokers, setBrokers] = useState<BrokerLink[]>([]);
  const [loading, setLoading] = useState(false);

  const [clsForm, setClsForm] = useState({
    title: "",
    topic: "",
    description: "",
    scheduled_at: "",
    live_meeting_link: "",
    recording_url: "",
    status: "UPCOMING",
  });

  const [brkForm, setBrkForm] = useState({
    broker_name: "",
    referral_url: "",
    ib_code: "",
    instructions: "",
    is_active: true,
  });

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      if (mode === "classes") {
        const res = await fetch(`${apiBase}/classes`);
        const data = await res.json();
        setClasses(data.classes || []);
      } else {
        const res = await fetch(`${apiBase}/admin/brokers`, { headers });
        const data = await res.json();
        setBrokers(data.brokers || []);
      }
    } catch {
      onToast("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [mode]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${apiBase}/admin/classes`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        ...clsForm,
        scheduled_at: new Date(clsForm.scheduled_at).toISOString(),
      }),
    });
    if (res.ok) {
      onToast("Trading class created!");
      setClsForm({
        title: "",
        topic: "",
        description: "",
        scheduled_at: "",
        live_meeting_link: "",
        recording_url: "",
        status: "UPCOMING",
      });
      fetchData();
    } else {
      onToast("Error creating class");
    }
  };

  const handleUpdateRecording = async (c: TradingClass) => {
    const url = window.prompt("Enter Recording URL (YouTube/Drive/Zoom):", c.recording_url || "");
    if (url === null) return;
    const res = await fetch(`${apiBase}/admin/classes/${c.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ recording_url: url, status: url ? "COMPLETED" : c.status }),
    });
    if (res.ok) {
      onToast("Recording updated!");
      fetchData();
    }
  };

  const handleDeleteClass = async (id: string) => {
    if (!window.confirm("Delete this class?")) return;
    const res = await fetch(`${apiBase}/admin/classes/${id}`, {
      method: "DELETE",
      headers,
    });
    if (res.ok) {
      onToast("Class deleted");
      fetchData();
    }
  };

  const handleCreateBroker = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${apiBase}/admin/brokers`, {
      method: "POST",
      headers,
      body: JSON.stringify(brkForm),
    });
    if (res.ok) {
      onToast("Broker link added!");
      setBrkForm({ broker_name: "", referral_url: "", ib_code: "", instructions: "", is_active: true });
      fetchData();
    } else {
      onToast("Error adding broker");
    }
  };

  const handleToggleBroker = async (b: BrokerLink) => {
    const res = await fetch(`${apiBase}/admin/brokers/${b.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ is_active: !b.is_active }),
    });
    if (res.ok) {
      onToast(`Broker ${!b.is_active ? "activated" : "deactivated"}`);
      fetchData();
    }
  };

  const handleEditBrokerUrl = async (b: BrokerLink) => {
    const url = window.prompt("Update Referral URL:", b.referral_url);
    if (!url) return;
    const res = await fetch(`${apiBase}/admin/brokers/${b.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ referral_url: url }),
    });
    if (res.ok) {
      onToast("Broker URL updated!");
      fetchData();
    }
  };

  if (mode === "classes") {
    return (
      <div className="space-y-6">
        <form onSubmit={handleCreateClass} className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-900/70 border border-slate-800">
          <h3 className="md:col-span-2 text-sm font-semibold text-amber-400">Schedule New Trading Class</h3>
          <input required placeholder="Class Title (e.g., Saturday Gold Masterclass)" value={clsForm.title} onChange={(e) => setClsForm({ ...clsForm, title: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />
          <input required placeholder="Topic (e.g., XAUUSD Liquidity & Entries)" value={clsForm.topic} onChange={(e) => setClsForm({ ...clsForm, topic: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />
          <input required type="datetime-local" value={clsForm.scheduled_at} onChange={(e) => setClsForm({ ...clsForm, scheduled_at: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />
          <input placeholder="Live Meeting Link (Zoom / Google Meet)" value={clsForm.live_meeting_link} onChange={(e) => setClsForm({ ...clsForm, live_meeting_link: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />
          <input placeholder="Recording URL (optional)" value={clsForm.recording_url} onChange={(e) => setClsForm({ ...clsForm, recording_url: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />
          <input placeholder="Short Description" value={clsForm.description} onChange={(e) => setClsForm({ ...clsForm, description: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />
          <button type="submit" className="md:col-span-2 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs">
            + Publish Class
          </button>
        </form>

        <div className="space-y-3">
          {loading && <p className="text-xs text-slate-400">Loading classes...</p>}
          {!loading && classes.length === 0 && <p className="text-xs text-slate-400">No classes scheduled yet.</p>}
          {classes.map((c) => (
            <div key={c.id} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">{c.title}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${c.status === "UPCOMING" ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-700 text-slate-300"}`}>
                    {c.status}
                  </span>
                </div>
                <p className="text-xs text-amber-300 mt-0.5">{c.topic}</p>
                <p className="text-[11px] text-slate-400 mt-1">{new Date(c.scheduled_at).toLocaleString()}</p>
                {c.recording_url && <p className="text-[11px] text-sky-400 mt-1 truncate">Recording: {c.recording_url}</p>}
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => handleUpdateRecording(c)} className="px-3 py-1.5 rounded-lg bg-sky-500/20 text-sky-300 hover:bg-sky-500/30 text-xs">
                  Add/Edit Recording
                </button>
                <button onClick={() => handleDeleteClass(c.id)} className="px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 text-xs">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreateBroker} className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-900/70 border border-slate-800">
        <h3 className="md:col-span-2 text-sm font-semibold text-amber-400">Add Broker / IB Link</h3>
        <input required placeholder="Broker Name (e.g., Exness, XM)" value={brkForm.broker_name} onChange={(e) => setBrkForm({ ...brkForm, broker_name: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />
        <input required placeholder="Referral URL (https://...)" value={brkForm.referral_url} onChange={(e) => setBrkForm({ ...brkForm, referral_url: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />
        <input placeholder="IB / Partner Code (optional)" value={brkForm.ib_code} onChange={(e) => setBrkForm({ ...brkForm, ib_code: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />
        <input placeholder="Instructions for users" value={brkForm.instructions} onChange={(e) => setBrkForm({ ...brkForm, instructions: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />
        <button type="submit" className="md:col-span-2 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs">
          + Save Broker Link
        </button>
      </form>

      <div className="space-y-3">
        {loading && <p className="text-xs text-slate-400">Loading brokers...</p>}
        {brokers.map((b) => (
          <div key={b.id} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">{b.broker_name}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${b.is_active ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-700 text-slate-400"}`}>
                  {b.is_active ? "ACTIVE" : "HIDDEN"}
                </span>
                {b.ib_code && <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300">IB: {b.ib_code}</span>}
              </div>
              <p className="text-xs text-sky-400 mt-1 break-all">{b.referral_url}</p>
              {b.instructions && <p className="text-[11px] text-slate-400 mt-1">{b.instructions}</p>}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => handleEditBrokerUrl(b)} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 text-xs">
                Edit URL
              </button>
              <button onClick={() => handleToggleBroker(b)} className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 text-xs">
                {b.is_active ? "Disable" : "Enable"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
