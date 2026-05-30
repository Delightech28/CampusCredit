import React, { useState } from 'react';
import { ShieldCheck, Award, Zap, Users, ArrowRight, Wallet, BookOpen } from 'lucide-react';
import { SCORE_BANDS } from '../types.js';

interface LandingViewProps {
  onStartOnboarding: () => void;
  onOpenLogin: () => void;
}

export default function LandingView({ onStartOnboarding, onOpenLogin }: LandingViewProps) {
  const [estGigs, setEstGigs] = useState(1);
  const [estVouches, setEstVouches] = useState(1);
  const [academicLevel, setAcademicLevel] = useState("300");

  // Approximate a credit score estimation for are pre-calculator
  const baseLevelPoints = academicLevel === "100" ? 20 : academicLevel === "200" ? 25 : academicLevel === "300" ? 28 : academicLevel === "400" ? 32 : 35;
  const estimatedScore = Math.min(
    baseLevelPoints + 
    (estGigs === 0 ? 0 : 10 + Math.min(estGigs * 5, 15) + Math.min(estGigs * 2, 10)) + 
    (10 + Math.min(estVouches * 6, 20)),
    100
  );

  let bracket = 'CampusBronze';
  let loanMax = 10000;
  if (estimatedScore >= 75) {
    bracket = 'CampusGold';
    loanMax = 50000;
  } else if (estimatedScore >= 50) {
    bracket = 'CampusSilver';
    loanMax = 25000;
  } else if (estimatedScore < 25) {
    bracket = 'CampusNew';
    loanMax = 0;
  }

  const formatNaira = (num: number) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(num);
  };

  return (
    <div id="landing-hero" className="relative min-h-[92vh] flex flex-col items-center bg-[#0A0A0A] font-sans text-slate-100 selection:bg-[#00D4AA]/30 overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-[#00D4AA]/5 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 w-[250px] h-[250px] bg-amber-500/5 blur-[100px] rounded-full pointer-events-none" />

      {/* Main Container */}
      <div className="w-full max-w-6xl px-6 py-12 md:py-20 flex flex-col lg:flex-row items-center gap-12 z-10">
        
        {/* Left column: Value Proposition */}
        <div className="flex-1 text-center lg:text-left">
          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] sm:text-xs text-[#00D4AA] font-mono mb-6 justify-center lg:justify-start max-w-full">
            <span className="flex h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-[#00D4AA] animate-pulse shrink-0" />
            <span className="text-left leading-normal">Empowering Nigerian University Students</span>
          </div>
          
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-6">
            Your first credit. <br />
            <span className="text-[#00D4AA] bg-gradient-to-r from-[#00D4AA] to-teal-400 bg-clip-text text-transparent">
              Built on who you are.
            </span>
          </h1>
          
          <p className="text-base md:text-lg text-white/40 max-w-lg mb-8 mx-auto lg:mx-0 leading-relaxed font-light font-sans">
            Skip the bank collateral. CampusCredit turns your course consistency, freelance gig earnings, and peer vouches into a real-time credit score. Get instant micro-loans disbursed directly to your OPay wallet.
          </p>
          
          <div className="flex flex-col sm:flex-row justify-center lg:justify-start gap-4 mb-10">
            <button
              id="btn-get-started"
              onClick={onStartOnboarding}
              className="px-8 py-4 rounded-xl bg-[#00D4AA] text-slate-950 font-bold hover:bg-[#00D4AA]/90 active:scale-95 transition-all text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#00D4AA]/10 cursor-pointer"
            >
              Get Your Score Now
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              id="btn-login-opt"
              onClick={onOpenLogin}
              className="px-8 py-4 rounded-xl bg-[#111111] border border-white/10 text-slate-300 font-medium hover:bg-white/5 active:scale-95 transition-all text-sm justify-center flex items-center cursor-pointer"
            >
              Sign In with Student Handle
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-6 pt-8 border-t border-white/10 max-w-md mx-auto lg:mx-0 font-mono">
            <div>
              <div className="text-lg xs:text-xl sm:text-2xl font-bold text-white whitespace-nowrap">₦50,000</div>
              <div className="text-[9px] sm:text-[10px] text-white/40 uppercase tracking-wider font-light mt-1 whitespace-nowrap">Max Limit</div>
            </div>
            <div>
              <div className="text-lg xs:text-xl sm:text-2xl font-bold text-white">60s</div>
              <div className="text-[9px] sm:text-[10px] text-white/40 uppercase tracking-wider font-light mt-1 whitespace-nowrap">OPay Send</div>
            </div>
            <div>
              <div className="text-lg xs:text-xl sm:text-2xl font-bold text-white">0%</div>
              <div className="text-[9px] sm:text-[10px] text-white/40 uppercase tracking-wider font-light mt-1 whitespace-nowrap">Hidden Fees</div>
            </div>
          </div>
        </div>        {/* Right column: Interactive pre-calculator Bracket Widget */}
        <div className="flex-1 w-full max-w-md">
          <div className="bg-[#111111] p-6 md:p-8 rounded-2xl border border-white/10 backdrop-blur-md shadow-2xl relative">
            <div className="absolute top-4 right-4 py-1 px-3.5 rounded-full bg-[#0A0A0A] text-[10px] font-mono border border-white/10 text-white/40">
              Interactive Estimator
            </div>
            
            <h2 className="text-lg font-bold text-white mb-6 font-sans">Estimate Your Credit Status</h2>
            
            <div className="space-y-6">
              {/* SLIDER 1: Gigs */}
              <div>
                <div className="flex justify-between text-xs mb-2 font-mono uppercase tracking-wider text-[10px]">
                  <span className="text-white/60 flex items-center gap-1.5 font-light font-sans">
                    <Zap className="w-3.5 h-3.5 text-[#00D4AA]" />
                    Completed Gigs (Term)
                  </span>
                  <span className="text-[#00D4AA] font-bold font-mono">{estGigs} jobs</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="6"
                  value={estGigs}
                  onChange={(e) => setEstGigs(Number(e.target.value))}
                  className="w-full accent-[#00D4AA] h-1 bg-[#0A0A0A] border border-white/5 rounded-lg cursor-pointer"
                />
              </div>

              {/* SLIDER 2: Vouches */}
              <div>
                <div className="flex justify-between text-xs mb-2 font-mono uppercase tracking-wider text-[10px]">
                  <span className="text-white/60 flex items-center gap-1.5 font-light font-sans">
                    <Users className="w-3.5 h-3.5 text-amber-500" />
                    Trusted Peer Vouches
                  </span>
                  <span className="text-amber-500 font-bold font-mono">{estVouches} friends</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="4"
                  value={estVouches}
                  onChange={(e) => setEstVouches(Number(e.target.value))}
                  className="w-full accent-amber-500 h-1 bg-[#0A0A0A] border border-white/5 rounded-lg cursor-pointer"
                />
              </div>

              {/* LEVEL RADIO SELECTION */}
              <div>
                <span className="block text-xs text-white/60 mb-2 font-light font-sans">Academic Year Level</span>
                <div className="grid grid-cols-5 gap-2 font-mono">
                  {["100", "200", "300", "400", "500"].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setAcademicLevel(lvl)}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        academicLevel === lvl
                          ? 'bg-[#00D4AA]/15 border-[#00D4AA] text-[#00D4AA]'
                          : 'bg-[#0A0A0A] border-white/10 text-white/40 hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* REFINED ESTIMATE SCORE DISPLAY */}
              <div className="p-3.5 sm:p-4 bg-[#0A0A0A] rounded-xl border border-white/10 flex flex-row items-center justify-between gap-3 sm:gap-4 mt-8">
                <div className="shrink-0">
                  <div className="text-[9px] sm:text-[10px] text-white/45 font-mono uppercase tracking-wider">Estimated Score</div>
                  <div className="flex items-baseline gap-1 sm:gap-2 mt-0.5">
                    <span className="text-2xl sm:text-3xl font-extrabold font-mono text-white leading-none">{estimatedScore}</span>
                    <span className="text-[10px] sm:text-xs text-white/40 font-mono leading-none">/ 100</span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className={`inline-block px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded text-[8px] sm:text-[10px] font-bold tracking-wider mb-1 font-mono whitespace-nowrap ${
                    bracket === 'CampusGold' ? 'bg-[#00D4AA]/20 text-[#00D4AA] border border-[#00D4AA]/20' :
                    bracket === 'CampusSilver' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/15' :
                    bracket === 'CampusBronze' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/15' :
                    'bg-[#111111] border border-white/10 text-slate-400'
                  }`}>
                    {bracket === 'CampusGold' ? '🥇 GOLD' :
                     bracket === 'CampusSilver' ? '🥈 SILVER' :
                     bracket === 'CampusBronze' ? '🥉 BRONZE' :
                     '🚫 NEW'}
                  </span>
                  <div className="text-[11px] sm:text-sm font-semibold text-[#00D4AA] font-mono whitespace-nowrap">
                    {loanMax > 0 ? `Up to ${formatNaira(loanMax)}` : "No Active Loans"}
                  </div>
                </div>
              </div>

              <button
                id="btn-calc-get-started"
                onClick={onStartOnboarding}
                className="w-full py-3 sm:py-3.5 px-3 sm:px-4 rounded-xl bg-white hover:bg-white/90 text-slate-950 text-[10px] sm:text-xs font-extrabold transition-all mt-4 flex items-center justify-center gap-1.5 cursor-pointer font-mono uppercase tracking-normal sm:tracking-wider text-center"
              >
                <span className="text-center">Claim This Score & Lock Limit</span>
                <ArrowRight className="w-3 h-3 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Pillars Section */}
      <div className="w-full border-t border-white/10 bg-[#0A0A0A]/80 py-16 px-6 z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-md mx-auto mb-12">
            <h2 className="text-2xl font-bold text-white mb-3">The Three Pillars of Trust</h2>
            <p className="text-xs text-white/40 leading-relaxed font-light">
              We leverage alternative structural indicators that bypass mainstream bank metrics to paint an accurate, dynamic risk profile of college students.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 bg-[#111111] border border-white/10 rounded-xl">
              <div className="h-10 w-10 rounded-lg bg-[#00D4AA]/10 flex items-center justify-center text-[#00D4AA] mb-4">
                <BookOpen className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white mb-2 font-mono uppercase tracking-wider text-xs">1. Academic Consistency</h3>
              <p className="text-xs text-white/50 leading-relaxed font-light font-sans mt-2">
                Progress checks that verify clean enrollment logs without failure backlogs. Stable academic progressions are a stellar proxy for consistent execution behavior.
              </p>
            </div>

            <div className="p-6 bg-[#111111] border border-white/10 rounded-xl">
              <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500 mb-4">
                <Wallet className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white mb-2 font-mono uppercase tracking-wider text-xs">2. Gig & Earned Income</h3>
              <p className="text-xs text-white/50 leading-relaxed font-light font-sans mt-2">
                Continuous logging of verified campus jobs, tech freelancing logs, or tutor payrolls dynamically mapped into your wallet liquidity parameters over the term.
              </p>
            </div>

            <div className="p-6 bg-[#111111] border border-white/10 rounded-xl">
              <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400 mb-4">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white mb-2 font-mono uppercase tracking-wider text-xs">3. Social Trust Networks</h3>
              <p className="text-xs text-white/50 leading-relaxed font-light font-sans mt-2">
                Guaranteed co-vouching networks. Leverage social capital to guarantee peer microloans while maintaining absolute skin-in-the-game to enforce repayment compliance.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
