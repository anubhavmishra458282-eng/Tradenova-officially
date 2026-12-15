import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#17181B] text-[#ECE8E1] py-12 px-5 selection:bg-[#FF5A1F] selection:text-[#17181B]">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center justify-between border-b border-white/10 pb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FF5A1F] text-[#17181B] flex items-center justify-center font-black text-sm">
              TN
            </div>
            <span className="text-base font-black tracking-widest uppercase">
              TRADE<span className="text-[#FF5A1F]">NOVA</span>
            </span>
          </div>
          <Link
            href="/"
            className="px-4 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-bold"
          >
            ← Back to Home
          </Link>
        </div>

        <div className="rounded-3xl bg-[#1E2025] border border-white/10 p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#FF5A1F]">LEGAL & COMPLIANCE</p>
            <h1 className="text-3xl font-black uppercase mt-1">Terms & Conditions</h1>
          </div>

          <div className="space-y-4 text-xs sm:text-sm text-[#ECE8E1]/75 leading-relaxed">
            <p>
              <strong className="text-[#ECE8E1]">1. Educational Purpose Only:</strong> TradeNova provides XAUUSD (Gold) market analysis, educational signals, and Saturday live classes strictly for educational and informational purposes. We are not a SEBI-registered investment advisor.
            </p>
            <p>
              <strong className="text-[#ECE8E1]">2. Risk Disclosure:</strong> Trading Forex, Gold (XAUUSD), and leveraged derivatives carries a high level of risk and may not be suitable for all investors. You are solely responsible for your trading decisions and capital.
            </p>
            <p>
              <strong className="text-[#ECE8E1]">3. PRO Subscription & Non-Refundable Policy:</strong> The TradeNova PRO plan (₹60.00) grants instant digital access to live signal levels, Google Meet sessions, and recordings via Razorpay. Due to the instant digital nature of these services, all payments are final and non-refundable.
            </p>
            <p>
              <strong className="text-[#ECE8E1]">4. Account Usage:</strong> Sharing PRO credentials, signal screenshots, or private Google Meet links outside your account is strictly prohibited and may result in permanent suspension.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
