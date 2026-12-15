"use client";

import React, { useEffect, useState } from "react";

interface Props {
  apiBase: string;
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

export default function UserClassesBrokers({ apiBase }: Props) {
  const [classes, setClasses] = useState<TradingClass[]>([]);
  const [brokers, setBrokers] = useState<BrokerLink[]>([]);

  useEffect(() => {
    fetch(`${apiBase}/classes`).then((r) => r.json()).then((d) => setClasses(d.classes || [])).catch(() => {});
    fetch(`${apiBase}/brokers`).then((r) => r.json()).then((d) => setBrokers(d.brokers || [])).catch(() => {});
  }, [apiBase]);

  const upcoming = classes.filter((c) => c.status === "UPCOMING");
  const recordings = classes.filter((c) => c.recording_url);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
      {/* Trading Classes Section */}
      <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white">Trading Classes (Live & Recordings)</h3>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300">Saturday Sessions</span>
        </div>

        {upcoming.length > 0 ? (
          <div className="space-y-2.5">
            {upcoming.map((c) => (
              <div key={c.id} className="p-3.5 rounded-xl bg-slate-950/80 border border-emerald-500/30">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">{c.title}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">UPCOMING</span>
                </div>
                <p className="text-xs text-amber-300 mt-1">{c.topic}</p>
                <p className="text-[11px] text-slate-400 mt-1">{new Date(c.scheduled_at).toLocaleString()}</p>
                {c.live_meeting_link && (
                  <a href={c.live_meeting_link} target="_blank" rel="noreferrer" className="inline-block mt-2.5 px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs">
                    Join Live Class
                  </a>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400">Next live class schedule will appear here soon.</p>
        )}

        {recordings.length > 0 && (
          <div className="pt-2 border-t border-slate-800 space-y-2">
            <h4 className="text-xs font-semibold text-slate-300">Previous Class Recordings</h4>
            {recordings.map((c) => (
              <div key={c.id} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
                <div>
                  <p className="text-xs font-medium text-white">{c.title}</p>
                  <p className="text-[11px] text-slate-400">{c.topic}</p>
                </div>
                <a href={c.recording_url} target="_blank" rel="noreferrer" className="px-3 py-1 rounded-lg bg-sky-500/20 text-sky-300 hover:bg-sky-500/30 text-xs font-medium">
                  Watch
                </a>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* My Account / Broker Links Section */}
      <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white">My Trading Account (Broker Links)</h3>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300">Official Partner</span>
        </div>

        {brokers.length === 0 ? (
          <p className="text-xs text-slate-400">No active broker links configured yet.</p>
        ) : (
          <div className="space-y-3">
            {brokers.map((b) => (
              <div key={b.id} className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">{b.broker_name}</span>
                  {b.ib_code && (
                    <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-mono">
                      IB Code: {b.ib_code}
                    </span>
                  )}
                </div>
                {b.instructions && <p className="text-xs text-slate-400">{b.instructions}</p>}
                <a href={b.referral_url} target="_blank" rel="noreferrer" className="inline-block mt-1 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs">
                  Create / Connect Trading Account →
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
