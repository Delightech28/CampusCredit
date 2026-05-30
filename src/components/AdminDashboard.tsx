import React, { useState, useEffect } from 'react';
import { Download, AlertOctagon, RefreshCw, Send, ShieldCheck, HelpCircle, Loader2 } from 'lucide-react';
import { Loan } from '../types.js';

interface AdminDashboardProps {
  onRecalculateTrigger: () => void;
}

export default function AdminDashboard({ onRecalculateTrigger }: AdminDashboardProps) {
  const [metrics, setMetrics] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [bcSuccess, setBcSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchAdminData = async () => {
    setIsLoading(true);
    try {
      const resp1 = await fetch('/api/admin/metrics');
      const data1 = await resp1.json();
      if (resp1.ok) setMetrics(data1);

      const resp2 = await fetch('/api/admin/students');
      const data2 = await resp2.json();
      if (resp2.ok) setStudents(data2.students || []);
    } catch (err) {
      console.error("Admin data loading error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleApprovePending = async (loanId: string) => {
    setActionLoading(loanId);
    try {
      const resp = await fetch(`/api/admin/loans/${loanId}/approve`, { method: 'POST' });
      if (resp.ok) {
        fetchAdminData();
        onRecalculateTrigger(); // sync user details
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleTriggerDefault = async (loanId: string) => {
    setActionLoading(loanId);
    try {
      const resp = await fetch(`/api/admin/loans/${loanId}/default`, { method: 'POST' });
      if (resp.ok) {
        fetchAdminData();
        onRecalculateTrigger(); // sync user details
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setBcSuccess('');
    if (!broadcastMessage.trim()) return;

    try {
      const resp = await fetch('/api/admin/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: broadcastMessage })
      });
      if (resp.ok) {
        setBcSuccess(`Broadcast alert successfully pushed to all registered OPay wallets!`);
        setBroadcastMessage('');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleExportCSV = () => {
    if (students.length === 0) return;
    const headers = ["Full Name", "Email", "Phone", "University", "Level", "OPay Wallet ID", "Handle", "Credit Score", "Tier Band", "Active Debt (NGN)"];
    const rows = students.map(s => [
      s.fullName,
      s.email,
      s.phone,
      s.university,
      s.level,
      s.opayWalletId,
      s.handle,
      s.score,
      s.band,
      s.activeAmount
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `campus_credit_repayment_data_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatNaira = (num: number) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(num);
  };

  if (isLoading && !metrics) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-400">
        <Loader2 className="w-8 h-8 text-[#00D4AA] animate-spin" />
        <span>Loading Administrative Compliance Logs...</span>
      </div>
    );
  }

  const activeReviewLoans = metrics?.recentLoans?.filter((l: Loan) => l.status === 'pending') || [];
  const standardActiveLoans = metrics?.recentLoans?.filter((l: Loan) => l.status === 'active') || [];

  return (
    <div className="space-y-8">
      
      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        
        <div className="p-3.5 sm:p-5 bg-[#111111] border border-white/10 rounded-2xl backdrop-blur-md">
          <span className="text-[9px] sm:text-[10px] text-white/40 font-mono tracking-wider uppercase">Active Enrollment</span>
          <div className="text-lg xs:text-xl sm:text-2xl lg:text-3xl font-extrabold text-white mt-1 sm:mt-1.5 font-mono">{metrics?.totalStudents || 0}</div>
          <p className="text-[10px] sm:text-[11px] text-white/40 mt-1 font-light">Verified students onboarded</p>
        </div>

        <div className="p-3.5 sm:p-5 bg-[#111111] border border-white/10 rounded-2xl backdrop-blur-md">
          <span className="text-[9px] sm:text-[10px] text-white/40 font-mono tracking-wider uppercase">Cumulative Disbursed</span>
          <div className="text-lg xs:text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#00D4AA] mt-1 sm:mt-1.5 font-mono whitespace-nowrap">{formatNaira(metrics?.totalDisbursed || 0)}</div>
          <p className="text-[10px] sm:text-[11px] text-white/40 mt-1 font-light">Authorized to linked wallets</p>
        </div>

        <div className="p-3.5 sm:p-5 bg-[#111111] border border-white/10 rounded-2xl backdrop-blur-md">
          <span className="text-[9px] sm:text-[10px] text-white/40 font-mono tracking-wider uppercase">Active Outstanding</span>
          <div className="text-lg xs:text-xl sm:text-2xl lg:text-3xl font-extrabold text-amber-500 mt-1 sm:mt-1.5 font-mono whitespace-nowrap">{formatNaira(metrics?.totalOutstanding || 0)}</div>
          <p className="text-[10px] sm:text-[11px] text-white/40 mt-1 font-light">Subject to auto-debits</p>
        </div>

        <div className="p-3.5 sm:p-5 bg-[#111111] border border-white/10 rounded-2xl backdrop-blur-md">
          <span className="text-[9px] sm:text-[10px] text-white/40 font-mono tracking-wider uppercase">System Default Rate</span>
          <div className="text-lg xs:text-xl sm:text-2xl lg:text-3xl font-extrabold text-red-400 mt-1 sm:mt-1.5 font-mono">{metrics?.defaultRate || 0}%</div>
          <p className="text-[10px] sm:text-[11px] text-white/40 mt-1 font-light">Current skin-interest risk index</p>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* HIGH RISK PENDING REVIEWS TABLE (Gemini Anomaly Blockade list) */}
        <div className="lg:col-span-3 bg-[#111111] border border-white/10 p-6 rounded-2xl backdrop-blur-md">
          <div className="flex justify-between items-center mb-4 pb-2 border-b border-white/10">
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-1.5 font-mono uppercase tracking-wider text-[11px]">
                <AlertOctagon className="w-4.5 h-4.5 text-rose-500" />
                Gemini Anomaly Flags Review ({activeReviewLoans.length})
              </h4>
              <p className="text-[10px] text-white/40 font-light mt-0.5">Highly flagged applications awaiting manual administrator override checks.</p>
            </div>
            <button type="button" onClick={fetchAdminData} className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-white transition-all cursor-pointer">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {activeReviewLoans.length === 0 ? (
            <div className="py-12 text-center bg-[#0A0A0A] rounded-xl border border-dashed border-white/10">
              <ShieldCheck className="w-8 h-8 text-[#00D4AA] mx-auto mb-2" />
              <span className="text-xs text-white/40 font-light font-mono">Pristine checks. Zero highly flagged student loan proposals pending review.</span>
            </div>
          ) : (
            <div className="space-y-4">
              {activeReviewLoans.map((loan: any) => {
                const s = students.find(x => x.id === loan.userId);
                return (
                  <div key={loan.id} className="p-4 bg-[#0A0A0A] rounded-xl border border-white/10 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-xs font-bold text-white/90">{s?.fullName} ({s?.handle})</span>
                        <span className="block text-[9px] text-white/40 font-mono uppercase mt-0.5">{loan.repaymentPeriod} span • Proposed: {formatNaira(loan.amount)}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[8px] font-bold bg-red-500/10 text-red-400 border border-red-500/15">
                        {loan.riskFlag} RISK TRIGGERED
                      </span>
                    </div>

                    <p className="text-[10px] text-white/75 leading-relaxed bg-[#111111] p-2.5 rounded-lg border border-white/10 font-mono">
                      <strong>AI Flag Report:</strong> {loan.riskReason}
                    </p>

                    <div className="flex justify-end gap-2.5 pt-1">
                      {actionLoading === loan.id ? (
                        <Loader2 className="w-4 h-4 text-[#00D4AA] animate-spin" />
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleApprovePending(loan.id)}
                          className="px-3.5 py-1.5 bg-[#00D4AA]/10 hover:bg-[#00D4AA]/25 text-[#00D4AA] text-[10px] font-extrabold rounded-lg border border-[#00D4AA]/20 cursor-pointer"
                        >
                          Manual Disbursement Override
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* BRACKET OVERRIDES AND DEFAULT SIMULATOR */}
        <div className="lg:col-span-2 bg-[#111111] border border-white/10 p-6 rounded-2xl backdrop-blur-md flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-white/10">
              <h4 className="text-sm font-bold text-white">Lending Sandbox Simulator</h4>
              <button onClick={handleExportCSV} className="text-[#00D4AA] hover:text-[#00D4AA]/80 text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer font-mono">
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>

            {/* Default Trigger Simulator */}
            <div className="space-y-4">
              <div>
                <span className="block text-xs font-semibold text-white mb-1.5 font-mono uppercase tracking-wider text-[10px]">Simulate Student Payment Default</span>
                {standardActiveLoans.length === 0 ? (
                  <span className="block text-[10px] text-white/40 italic font-light font-mono">No active student loans holding standard parameters right now.</span>
                ) : (
                  <div className="space-y-2">
                    {standardActiveLoans.map((l: any) => {
                      const stud = students.find(s => s.id === l.userId);
                      return (
                        <div key={l.id} className="p-2.5 bg-[#0A0A0A] rounded-xl border border-white/10 flex items-center justify-between gap-3 text-xs">
                          <div>
                            <span className="font-bold text-white">{stud?.fullName}</span>
                            <span className="block text-[9px] text-white/40 font-mono mt-0.5">{formatNaira(l.amount)} balance</span>
                          </div>
                          {actionLoading === l.id ? (
                            <Loader2 className="w-3.5 h-3.5 text-red-400 animate-spin" />
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleTriggerDefault(l.id)}
                              className="px-2 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-[10px] font-bold rounded-lg border border-red-500/15 cursor-pointer font-mono"
                            >
                              Simulate Default
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* SMS Broadcaster Console */}
              <form onSubmit={handleSendBroadcast} className="pt-4 border-t border-white/10 space-y-2.5">
                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5 font-mono uppercase tracking-wider text-[10px]">Push SMS Compliance Alerts</label>
                  <input
                    type="text"
                    required
                    value={broadcastMessage}
                    onChange={(e) => setBroadcastMessage(e.target.value)}
                    placeholder="Friendly reminder: Repay active credit..."
                    className="w-full px-3 py-2 bg-[#0A0A0A] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00D4AA]"
                  />
                </div>
                {bcSuccess && (
                  <span className="block text-[10px] text-[#00D4AA] font-light leading-snug">{bcSuccess}</span>
                )}
                <button
                  type="submit"
                  className="w-full py-2 bg-white/5 hover:bg-[#00D4AA]/10 border border-white/10 hover:text-[#00D4AA] text-[10px] font-extrabold text-white/60 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer font-mono uppercase"
                >
                  <Send className="w-3.5 h-3.5" />
                  Push Alert to OPay Wallets
                </button>
              </form>
            </div>
          </div>

          <div className="text-[10px] text-white/40 pt-4 border-t border-white/10 leading-relaxed font-light mt-6">
            💡 <strong>Sandbox Tip:</strong> Trigger default overrides skin-in-the-game co-signer networks. The voucher's score drops dynamically, and its effects can be verified instantly by switching views!
          </div>
        </div>

      </div>

      {/* University credit Analytics panel */}
      <div className="bg-[#111111] border border-white/10 p-6 rounded-2xl backdrop-blur-md">
        <h4 className="text-sm font-bold text-white mb-6 font-mono uppercase tracking-wider text-[11px]">University-Level Compliance Index</h4>
        
        <div className="space-y-5">
          {metrics?.universityAnalytics && metrics.universityAnalytics.map((u: any, idx: number) => (
            <div key={idx} className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-white/80 font-bold">{u.name} ({u.count} active)</span>
                <span className="text-white/40 font-light">Avg Credit Score: <span className="text-[#00D4AA] font-bold font-mono">{u.avgScore}</span> • Defaults: <span className="text-red-400 font-bold font-mono">{u.defaults}</span> ({u.defaultRate}%)</span>
              </div>
              <div className="w-full bg-[#0A0A0A] border border-white/5 h-2.5 rounded-full overflow-hidden flex">
                <div className="bg-[#00D4AA] h-full rounded-l-full" style={{ width: `${u.avgScore}%` }} />
                <div className="bg-red-500/80 h-full rounded-r-full" style={{ width: `${u.defaultRate}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
