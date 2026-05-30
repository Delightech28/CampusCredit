import React from 'react';
import { BookOpen, Briefcase, Users, HelpCircle, CheckCircle, TrendingUp } from 'lucide-react';
import { CreditProfile } from '../types.js';

interface ScoreBreakdownProps {
  profile: CreditProfile;
}

export default function ScoreBreakdown({ profile }: ScoreBreakdownProps) {
  const getBandLabel = (band: string) => {
    switch(band) {
      case 'CampusGold': return { label: '💎 Campus Gold', desc: 'Elite score. eligible for microloans up to ₦50,000.', text: 'text-[#00D4AA]', bg: 'bg-[#00D4AA]/15', border: 'border-[#00D4AA]/25' };
      case 'CampusSilver': return { label: '🥈 Campus Silver', desc: 'Highly trustworthy student. Eligible up to ₦25,000.', text: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/20' };
      case 'CampusBronze': return { label: '🥉 Campus Bronze', desc: 'Standard entry trust index. Limit up to ₦10,000.', text: 'text-orange-400', bg: 'bg-orange-400/10', border: 'border-orange-400/20' };
      default: return { label: '🚫 Campus New', desc: 'New student account. Vouch or log 1 gig before loan requests.', text: 'text-rose-400', bg: 'bg-rose-400/10', border: 'border-rose-400/20' };
    }
  };

  const bandConfig = getBandLabel(profile.band);

  return (
    <div className="space-y-6">
      {/* Tier Overview Card */}
      <div className={`p-6 rounded-2xl border ${bandConfig.bg} ${bandConfig.border} flex flex-col md:flex-row items-start md:items-center justify-between gap-4 backdrop-blur-md`}>
        <div>
          <span className={`text-xs font-mono font-bold tracking-wider uppercase ${bandConfig.text}`}>
            Your Verified Score tier
          </span>
          <h3 className="text-2xl font-extrabold text-white mt-1 mb-1">{bandConfig.label}</h3>
          <p className="text-xs text-white/60 font-light max-w-lg">{bandConfig.desc}</p>
        </div>
        <div className="bg-[#0A0A0A] font-mono text-center px-6 py-4 rounded-xl border border-white/10 shrink-0">
          <span className="block text-[10px] text-white/40 font-light uppercase tracking-wider">CampusCredit Score</span>
          <div className="flex items-baseline justify-center gap-1.5 mt-0.5">
            <span className="text-4xl font-extrabold text-white">{profile.totalScore}</span>
            <span className="text-xs text-white/40">/ 100</span>
          </div>
        </div>
      </div>

      {/* Credit Pillars Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* PILLAR 1: Academic Consistency */}
        <div className="bg-[#111111] p-5 rounded-2xl border border-white/10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="h-9 w-9 bg-teal-500/10 rounded-lg flex items-center justify-center text-[#00D4AA]">
                <BookOpen className="w-4.5 h-4.5" />
              </div>
              <span className="text-xs font-mono font-bold text-[#00D4AA]">{profile.academicScore} <span className="text-white/40 font-light">/ 35 pts</span></span>
            </div>
            
            <h4 className="text-sm font-bold text-white mb-2">1. Academic Consistency</h4>
            <p className="text-xs text-white/60 leading-relaxed font-light mb-4">
              Calculates current academic year status vs standard expectations. Positive seniority progression locks maximum values as a reliable indicator of task execution.
            </p>
          </div>

          <div className="space-y-2 mt-4 pt-4 border-t border-white/10">
            <div className="w-full bg-[#0A0A0A] h-2 rounded-full overflow-hidden border border-white/5">
              <div className="bg-[#00D4AA] h-full rounded-full" style={{ width: `${(profile.academicScore / 35) * 100}%` }} />
            </div>
            <div className="flex justify-between text-[10px] text-white/40">
              <span>Standard Baseline: 20</span>
              <span className="font-bold">Score: {Math.round((profile.academicScore / 35) * 100)}%</span>
            </div>
          </div>
        </div>

        {/* PILLAR 2: Freelance / Gig Worker History */}
        <div className="bg-[#111111] p-5 rounded-2xl border border-white/10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="h-9 w-9 bg-amber-500/10 rounded-lg flex items-center justify-center text-amber-500">
                <Briefcase className="w-4.5 h-4.5" />
              </div>
              <span className="text-xs font-mono font-bold text-amber-500">{profile.gigScore} <span className="text-white/40 font-light">/ 35 pts</span></span>
            </div>
            
            <h4 className="text-sm font-bold text-white mb-2">2. Gig & Income History</h4>
            <p className="text-xs text-white/60 leading-relaxed font-light mb-4">
              Evaluates real-time completed freelance work, digital gig accounts, and peer contracts validated over the platform. Regular transactions demonstrate liquidity.
            </p>
          </div>

          <div className="space-y-2 mt-4 pt-4 border-t border-white/10">
            <div className="w-full bg-[#0A0A0A] h-2 rounded-full overflow-hidden border border-white/5">
              <div className="bg-amber-400 h-full rounded-full" style={{ width: `${(profile.gigScore / 35) * 100}%` }} />
            </div>
            <div className="flex justify-between text-[10px] text-white/40">
              <span>No Income: 0</span>
              <span className="font-bold">Score: {Math.round((profile.gigScore / 35) * 100)}%</span>
            </div>
          </div>
        </div>

        {/* PILLAR 3: Social Trust Signals */}
        <div className="bg-[#111111] p-5 rounded-2xl border border-white/10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="h-9 w-9 bg-blue-500/10 rounded-lg flex items-center justify-center text-blue-400">
                <Users className="w-4.5 h-4.5" />
              </div>
              <span className="text-xs font-mono font-bold text-blue-400">{profile.trustScore} <span className="text-white/40 font-light">/ 30 pts</span></span>
            </div>
            
            <h4 className="text-sm font-bold text-white mb-2">3. Social Trust Signals</h4>
            <p className="text-xs text-white/60 leading-relaxed font-light mb-4">
              Vouchers who back your microloans. Peer co-sign networks operate on skin-in-the-game algorithms: defaults penalize the guarantor score by 5 rating points.
            </p>
          </div>

          <div className="space-y-2 mt-4 pt-4 border-t border-white/10">
            <div className="w-full bg-[#0A0A0A] h-2 rounded-full overflow-hidden border border-white/5">
              <div className="bg-blue-400 h-full rounded-full" style={{ width: `${(profile.trustScore / 30) * 100}%` }} />
            </div>
            <div className="flex justify-between text-[10px] text-white/40">
              <span>No Vouch: 5</span>
              <span className="font-bold">Score: {Math.round((profile.trustScore / 30) * 100)}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Gemini Score Reasoning Explanation Section */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        
        {/* Detailed Explanation */}
        <div className="lg:col-span-3 bg-[#111111] p-6 rounded-2xl border border-white/10">
          <div className="flex items-center gap-2 mb-4">
            <div className="bg-[#00D4AA]/10 p-1 rounded-md text-[#00D4AA]">
              <TrendingUp className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-white">Gemini AI Credit Analyst Report</h4>
          </div>
          <p className="text-xs text-white/80 leading-relaxed font-light whitespace-pre-line font-mono">
            {profile.explanation}
          </p>
        </div>

        {/* Key Improvement Recommendations */}
        <div className="lg:col-span-2 bg-[#111111] p-6 rounded-2xl border border-white/10 flex flex-col justify-between">
          <div>
            <h4 className="text-sm font-bold text-white mb-4">Action Plan to Raise Limit</h4>
            <div className="space-y-3.5">
              {profile.improvementTips && profile.improvementTips.map((tip, idx) => (
                <div key={idx} className="flex items-start gap-2.5">
                  <CheckCircle className="w-4 h-4 text-[#00D4AA] shrink-0 mt-0.5" />
                  <span className="text-xs text-white/60 font-light leading-snug">{tip}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10 text-[10px] text-white/40 leading-relaxed">
            🎓 CampusCredit score updates dynamically. Secure vouches or verify your completed freelance gigs to see instant rating updates.
          </div>
        </div>
      </div>
    </div>
  );
}
