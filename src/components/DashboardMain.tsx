import React, { useState } from 'react';
import { Award, Wallet, CheckSquare, Users, Sparkles, TrendingUp, AlertCircle, PlayCircle, Loader2 } from 'lucide-react';
import { User, CreditProfile, Loan, GigRecord, SCORE_BANDS } from '../types.js';

interface DashboardMainProps {
  user: User;
  profile: CreditProfile;
  gigs: GigRecord[];
  loans: Loan[];
  activeLoan: Loan | null;
  onRefreshData: () => void;
  onNavigateToTab: (tab: string) => void;
}

export default function DashboardMain({ user, profile, gigs, loans, activeLoan, onRefreshData, onNavigateToTab }: DashboardMainProps) {
  const [gigTitle, setGigTitle] = useState('');
  const [gigPlatform, setGigPlatform] = useState('CampusGig');
  const [gigAmount, setGigAmount] = useState('');
  
  const [isLoggingGig, setIsLoggingGig] = useState(false);
  const [isRepaying, setIsRepaying] = useState(false);
  const [addGigSuccess, setAddGigSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Settle active loan
  const handleRepay = async () => {
    if (!activeLoan) return;
    setIsRepaying(true);
    setErrorMsg('');

    try {
      const resp = await fetch(`/api/loans/${activeLoan.id}/repay`, {
        method: 'POST'
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to settle loan balance.');
      }
      onRefreshData(); // refresh active profile
    } catch (err: any) {
      setErrorMsg(err.message || 'Payment processing failed.');
    } finally {
      setIsRepaying(false);
    }
  };

  // Log freelance task
  const handleLogGigSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setAddGigSuccess(false);

    if (!gigTitle.trim() || !gigAmount) {
      setErrorMsg('Please pre-fill gig specs.');
      return;
    }

    setIsLoggingGig(true);

    try {
      const resp = await fetch(`/api/student/${user.id}/gig`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: gigPlatform,
          gigTitle,
          amountEarned: Number(gigAmount)
        })
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Gig submission logs rejected.');
      }

      setAddGigSuccess(true);
      setGigTitle('');
      setGigAmount('');
      
      // Let success state blink for 1s
      setTimeout(() => {
        setAddGigSuccess(false);
        onRefreshData(); // updates ratings dynamically
      }, 1000);

    } catch (err: any) {
      setErrorMsg(err.message || 'Error occurred logging gig work.');
    } finally {
      setIsLoggingGig(false);
    }
  };

  const formatNaira = (num: number) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(num);
  };

  // Circular gauge math parameters
  const circleRadius = 50;
  const strokeDash = 2 * Math.PI * circleRadius;
  const strokeOffset = strokeDash - (profile.totalScore / 100) * strokeDash;

  // Next milestone calculator
  let milestoneMsg = "You are in our top credit bracket!";
  if (profile.band === 'CampusBronze') {
    milestoneMsg = `Add ${2 - gigs.length > 0 ? 2 - gigs.length : 1} gigs or secure 1 more vouch to reach CampusSilver!`;
  } else if (profile.band === 'CampusSilver') {
    milestoneMsg = "Get 2 more Gold peer vouchers to reach CampusGold!";
  } else if (profile.band === 'CampusNew') {
    milestoneMsg = "Log your first gig work or get one vouch to build your micro credit limit.";
  }

  return (
    <div className="space-y-6">
      
      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        {/* Metric 1 */}
        <div className="p-5 bg-[#111111] border border-white/10 rounded-2xl flex items-center gap-4 backdrop-blur-md">
          <div className="h-10 w-10 bg-[#00D4AA]/10 rounded-xl flex items-center justify-center text-[#00D4AA] shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-white/40 font-medium font-mono uppercase tracking-wider">Active Borrow Balance</span>
            <div className="text-xl font-extrabold text-white mt-0.5 font-mono">
              {activeLoan ? formatNaira(activeLoan.amount) : '₦0'}
            </div>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="p-5 bg-[#111111] border border-white/10 rounded-2xl flex items-center gap-4 backdrop-blur-md">
          <div className="h-10 w-10 bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-500 shrink-0">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-white/40 font-medium font-mono uppercase tracking-wider">Completed Gigs (Term)</span>
            <div className="text-xl font-extrabold text-white mt-0.5 font-mono">
              {gigs.length} logs
            </div>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="p-5 bg-[#111111] border border-white/10 rounded-2xl flex items-center gap-4 backdrop-blur-md">
          <div className="h-10 w-10 bg-blue-500/10 rounded-xl flex items-center justify-center text-blue-400 shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-white/40 font-medium font-mono uppercase tracking-wider">Social Trust Circles</span>
            <div className="text-xl font-extrabold text-white mt-0.5 font-mono">
              {loans.filter(l => l.status === 'repaid').length + 1} circles
            </div>
          </div>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        
        {/* LEFT COMPONENT: Score Gauge Visualization */}
        <div className="lg:col-span-2 bg-[#111111] border border-white/10 p-6 rounded-2xl backdrop-blur-md flex flex-col items-center justify-center relative min-h-[300px]">
          
          <h3 className="text-[8px] sm:text-[9px] font-mono font-bold text-white/40 tracking-wider absolute top-4 left-4 uppercase">
            AI TRUST INDEX
          </h3>

          {/* CIRCULAR SVG GAUGE */}
          <div className="relative h-44 w-44 flex items-center justify-center mt-4">
            <svg className="absolute inset-0 h-full w-full -rotate-90">
              <circle
                cx="88"
                cy="88"
                r={circleRadius}
                stroke="rgba(255,255,255,0.05)"
                strokeWidth="12"
                fill="transparent"
              />
              <circle
                id="svg-gauge-fill"
                cx="88"
                cy="88"
                r={circleRadius}
                stroke="#00D4AA"
                strokeWidth="12"
                fill="transparent"
                strokeDasharray={strokeDash}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="text-center z-10">
              <span className="text-3xl sm:text-4xl font-extrabold text-white font-mono">{profile.totalScore}</span>
              <span className="block text-[9px] text-white/40 font-mono mt-0.5">/ 100</span>
            </div>
          </div>

          <span className={`px-3 py-1 bg-[#0A0A0A] rounded-full text-[10px] font-bold border border-white/10 tracking-wider mt-4 uppercase ${
            profile.band === 'CampusGold' ? 'text-[#00D4AA]' :
            profile.band === 'CampusSilver' ? 'text-amber-400' :
            profile.band === 'CampusBronze' ? 'text-orange-400' :
            'text-red-400'
          }`}>
            {profile.band === 'CampusGold' ? '🥇 CAMPUS GOLD' :
             profile.band === 'CampusSilver' ? '🥈 CAMPUS SILVER' :
             profile.band === 'CampusBronze' ? '🥉 CAMPUS BRONZE' :
             '🚫 CAMPUS NEW'}
          </span>

          {/* Next milestone box */}
          <div className="w-full mt-6 p-3 rounded-xl bg-[#0A0A0A] border border-white/10 text-center flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-[#00D4AA] shrink-0" />
            <p className="text-[10px] text-white/60 leading-snug font-light">{milestoneMsg}</p>
          </div>

        </div>

        {/* RIGHT COMPONENT: Active loans / Quick gig logging */}
        <div className="lg:col-span-3 space-y-6">

          {/* Active microloan section */}
          <div className="bg-[#111111] border border-white/10 p-6 rounded-2xl backdrop-blur-md relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-[#00D4AA]/3 blur-2xl pointer-events-none rounded-full" />
            <span className="block text-[10px] text-white/40 font-mono uppercase tracking-wider mb-2">My Active Micro Credit</span>

            {activeLoan ? (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold text-white font-mono">{formatNaira(activeLoan.amount)}</span>
                    <span className="text-[10px] text-white/45">({activeLoan.repaymentPeriod})</span>
                  </div>

                  <div className="grid grid-cols-2 gap-x-4 mt-3 text-[10px] text-white/40">
                    <div>
                      <span>Due date:</span>
                      <span className="block font-semibold text-white/80">{new Date(activeLoan.dueDate).toLocaleDateString('en-NG')}</span>
                    </div>
                    <div>
                      <span>OPay Linked Account:</span>
                      <span className="block font-semibold text-white/80">{user.opayWalletId}</span>
                    </div>
                  </div>
                </div>

                <div className="w-full sm:w-auto text-right">
                  <div className="text-[10px] text-red-400 mb-1.5 bg-red-500/10 border border-red-500/15 py-1 px-2.5 rounded-lg flex items-center justify-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Auto-repayment active
                  </div>
                  {isRepaying ? (
                    <button type="button" disabled className="w-full sm:w-auto px-5 py-2.5 bg-[#00D4AA]/20 text-[#00D4AA] text-xs font-bold rounded-xl flex items-center justify-center gap-1 border border-[#00D4AA]/15">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Paying Out...
                    </button>
                  ) : (
                    <button
                      id="btn-repay-loan"
                      type="button"
                      onClick={handleRepay}
                      className="w-full sm:w-auto px-5 py-2.5 bg-[#00D4AA] hover:bg-[#00D4AA]/90 text-slate-950 text-xs font-extrabold rounded-xl transition-all shadow-lg shadow-[#00D4AA]/15 cursor-pointer"
                    >
                      Instant Repay via OPay
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-white mb-1">Zero Outstanding Balance</h4>
                  <p className="text-xs text-white/40 font-light max-w-sm">
                    Connect more peer co-signers or check your latest eligibility parameters to take microloans instantly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateToTab('apply')}
                  className="px-5 py-3 rounded-xl bg-[#0A0A0A] border border-white/10 hover:border-[#00D4AA]/30 text-[#00D4AA] text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#00D4AA]" />
                  Request Loan
                </button>
              </div>
            )}
          </div>

          {/* Quick Gig Work Logger */}
          <div className="bg-[#111111] border border-white/10 p-6 rounded-2xl backdrop-blur-md">
            <h4 className="text-sm font-bold text-white mb-2">Log Freelance / Gig Task</h4>
            <p className="text-xs text-white/40 font-light mb-4">
              Submit proof of completed freelance labor contracts. AI credit scorer matches dynamic earnings indices to elevate limits.
            </p>

            {addGigSuccess && (
              <div className="mb-4 p-2.5 bg-[#00D4AA]/10 border border-[#00D4AA]/25 rounded-lg text-center text-[#00D4AA] text-xs font-bold animate-pulse">
                ✓ Gig earnings validated! Recalculating score...
              </div>
            )}

            {errorMsg && (
              <div className="mb-4 p-2.5 bg-red-500/10 border border-red-500/20 rounded-lg text-center text-red-400 text-xs font-bold">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleLogGigSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <input
                    id="input-gig-title"
                    type="text"
                    required
                    value={gigTitle}
                    onChange={(e) => setGigTitle(e.target.value)}
                    placeholder="Freelance Task Title (e.g. Design app)"
                    className="w-full px-3 py-2 bg-[#0A0A0A] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00D4AA]"
                  />
                </div>
                <div>
                  <select
                    id="select-gig-plat"
                    value={gigPlatform}
                    onChange={(e) => setGigPlatform(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0A] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00D4AA]"
                  >
                    <option value="CampusGig">CampusGig</option>
                    <option value="OPay Services">OPay Freelancer</option>
                    <option value="Upwork">Upwork</option>
                    <option value="Fiverr">Fiverr</option>
                    <option value="Local campus text">Local contract</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="input-gig-amt"
                  type="number"
                  required
                  value={gigAmount}
                  onChange={(e) => setGigAmount(e.target.value)}
                  placeholder="Earnings amount (e.g. 5000 NGN)"
                  className="w-full sm:flex-1 px-3 py-2 bg-[#0A0A0A] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00D4AA] font-mono"
                />
                <button
                  id="btn-add-gig"
                  type="submit"
                  disabled={isLoggingGig}
                  className="w-full sm:w-auto px-5 py-2.5 bg-[#00D4AA] hover:bg-[#00D4AA]/95 disabled:bg-[#00D4AA]/20 disabled:text-[#00D4AA]/40 text-slate-950 text-xs font-bold rounded-lg transition-all cursor-pointer shadow-lg shadow-[#00D4AA]/5 shrink-0"
                >
                  {isLoggingGig ? 'Verifying...' : 'Log Income'}
                </button>
              </div>
            </form>
          </div>

        </div>

      </div>
    </div>
  );
}
