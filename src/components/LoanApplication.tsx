import React, { useState, useEffect } from 'react';
import { HelpCircle, Sparkles, Send, ShieldAlert, BadgeCheck, Loader2 } from 'lucide-react';
import { CreditProfile, Loan, SCORE_BANDS } from '../types.js';

interface LoanApplicationProps {
  userId: string;
  profile: CreditProfile;
  activeLoan: Loan | null;
  onLoanDisbursed: () => void;
}

export default function LoanApplication({ userId, profile, activeLoan, onLoanDisbursed }: LoanApplicationProps) {
  // Compute max allowed credit based on band
  const maxAllowed = SCORE_BANDS[profile.band]?.maxLoan || 0;

  // Loan Settings state
  const [loanAmount, setLoanAmount] = useState(Math.min(10000, maxAllowed));
  const [repaymentPeriod, setRepaymentPeriod] = useState<'2 weeks' | '4 weeks' | '6 weeks'>('4 weeks');
  const [showOtpScreen, setShowOtpScreen] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [isApplying, setIsApplying] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // AI Advisor Chat State
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'gemini'; text: string }>>([
    { sender: 'gemini', text: `Hello! I am your AI campus finance advisor. Ask me questions like "Can I take N15,000 loan right now?" or "How can I raise my ceiling to CampusGold?"` }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Re-adjust slider if tier eligibility changes
  useEffect(() => {
    setLoanAmount(Math.min(10000, maxAllowed));
  }, [profile.band, maxAllowed]);

  // Compute fee details
  let interestRate = 0.05; // 2 weeks default
  if (repaymentPeriod === '4 weeks') interestRate = 0.08;
  else if (repaymentPeriod === '6 weeks') interestRate = 0.12;

  const totalInterest = Math.round(loanAmount * interestRate);
  const totalRepayment = loanAmount + totalInterest;

  // Format dynamic dates
  const getDueDate = () => {
    let weekSpan = 2;
    if (repaymentPeriod === '4 weeks') weekSpan = 4;
    else if (repaymentPeriod === '6 weeks') weekSpan = 6;
    const due = new Date(Date.now() + weekSpan * 7 * 24 * 60 * 60 * 1000);
    return due.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const handleApplyTrigger = () => {
    if (activeLoan) return;
    setOtpError('');
    setOtpCode('');
    setShowOtpScreen(true);
  };

  const handleVerifyOtp = async () => {
    setOtpError('');
    if (otpCode !== '1234') {
      setOtpError('Invalid OTP code. Please enter the simulated digit code "1234".');
      return;
    }

    setIsApplying(true);
    setStatusMsg('Running Gemini fraud behavioral and anomaly checks...');

    try {
      const response = await fetch('/api/loans/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          amount: loanAmount,
          repaymentPeriod
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Loan submission failed.');
      }

      setStatusMsg('OPay instant wallet gateway authorized. Disbursing funds...');
      
      setTimeout(() => {
        setIsApplying(false);
        setShowOtpScreen(false);
        onLoanDisbursed(); // trigger dashboard refresh
      }, 2000);

    } catch (err: any) {
      setIsApplying(false);
      setOtpError(err.message || 'Verification failed. Please retry.');
    }
  };

  const handleSendChat = async (presetText?: string) => {
    const textToSend = presetText || chatInput;
    if (!textToSend.trim()) return;

    // Add user message
    setChatMessages(prev => [...prev, { sender: 'user', text: textToSend }]);
    if (!presetText) setChatInput('');
    setIsChatLoading(true);

    try {
      const response = await fetch('/api/ai/advise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, message: textToSend })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Advisory engine offline.');
      }

      setChatMessages(prev => [...prev, { sender: 'gemini', text: data.answer }]);
    } catch (err: any) {
      setChatMessages(prev => [...prev, { sender: 'gemini', text: "Forgive me, my server engine is currently refreshing. Double check your Gemini secrets configuration!" }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const formatNaira = (num: number) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(num);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      
      {/* LEFT COLUMN: Loan Calculator Controls */}
      <div className="lg:col-span-3 bg-[#111111] border border-white/10 p-6 rounded-2xl backdrop-blur-md">
        <h3 className="text-lg font-bold text-white mb-6">Select Your Micro Loan</h3>

        {activeLoan ? (
          <div className="p-6 rounded-xl bg-orange-500/10 border border-orange-500/20 text-center">
            <ShieldAlert className="w-10 h-10 text-orange-400 mx-auto mb-3" />
            <h4 className="text-sm font-bold text-white mb-1">Active Loan Restriction</h4>
            <p className="text-xs text-white/60 font-light max-w-sm mx-auto leading-relaxed">
              You are currently holding an outstanding credit balance of <strong>{formatNaira(activeLoan.amount)}</strong>. Please repay your active loan using the repay action card on the dashboard to qualify for further disbursals.
            </p>
          </div>
        ) : profile.band === 'CampusNew' ? (
          <div className="p-6 rounded-xl bg-rose-500/10 border border-rose-500/20 text-center">
            <ShieldAlert className="w-10 h-10 text-rose-400 mx-auto mb-3" />
            <h4 className="text-sm font-bold text-white mb-1">Score Too Low to Apply</h4>
            <p className="text-xs text-white/60 font-light max-w-sm mx-auto leading-relaxed">
              New accounts start blockaded until basic reputation indicators are logged. Vouch at least 2 peers or complete your first gig job on the dashboard to register your first score bracket.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Amount Slider */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs text-white/40 font-mono uppercase tracking-wider">Borrow Amount</span>
                <span className="text-xl font-extrabold font-mono text-[#00D4AA]">{formatNaira(loanAmount)}</span>
              </div>
              <input
                id="slider-loan-amount"
                type="range"
                min="2000"
                max={maxAllowed}
                step="500"
                value={loanAmount}
                onChange={(e) => setLoanAmount(Number(e.target.value))}
                className="w-full accent-[#00D4AA] h-1.5 bg-[#000] rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-white/40 mt-1.5 font-mono">
                <span>Min: ₦2,000</span>
                <span>Max Allowed: {formatNaira(maxAllowed)}</span>
              </div>
            </div>

            {/* Repayment Period Radios */}
            <div>
              <span className="block text-xs text-white/40 font-mono uppercase tracking-wider mb-3">Repayment Period</span>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: '2 weeks', rate: '5%' },
                  { label: '4 weeks', rate: '8%' },
                  { label: '6 weeks', rate: '12%' },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setRepaymentPeriod(item.label as any)}
                    className={`p-3.5 rounded-xl border flex flex-col items-center focus:outline-none transition-all cursor-pointer ${
                      repaymentPeriod === item.label
                        ? 'bg-[#00D4AA]/10 border-[#00D4AA] text-[#00D4AA]'
                        : 'bg-[#0A0A0A] border-white/10 text-white/40 hover:text-white/80'
                    }`}
                  >
                    <span className="text-xs font-bold">{item.label}</span>
                    <span className="text-[10px] text-white/40 mt-1 font-mono font-bold">{item.rate} flat</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Price breakdown and calculations */}
            <div className="p-4 bg-[#0A0A0A] rounded-xl border border-white/10 space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-white/40 font-light font-mono uppercase tracking-wider text-[10px]">Principal Base</span>
                <span className="font-mono text-white/85">{formatNaira(loanAmount)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-white/40 font-light font-mono uppercase tracking-wider text-[10px]">Interest Charge ({repaymentPeriod === '2 weeks' ? '5%' : repaymentPeriod === '4 weeks' ? '8%' : '12%'})</span>
                <span className="font-mono text-white/85">+{formatNaira(totalInterest)}</span>
              </div>
              <div className="flex justify-between text-xs pb-2 border-b border-white/10">
                <span className="text-white/40 font-light font-mono uppercase tracking-wider text-[10px]">Transaction/Lending fees</span>
                <span className="font-mono text-[#00D4AA]">Free</span>
              </div>
              <div className="flex justify-between items-center pt-1">
                <div>
                  <span className="block text-xs font-bold text-white">Total Repayable</span>
                  <span className="text-[10px] text-white/40 font-light">Due date: {getDueDate()}</span>
                </div>
                <span className="text-base font-extrabold font-mono text-white">{formatNaira(totalRepayment)}</span>
              </div>
            </div>

            <button
              id="btn-apply-submit"
              onClick={handleApplyTrigger}
              className="w-full py-4 rounded-xl bg-[#00D4AA] hover:bg-[#00D4AA]/90 text-slate-950 font-extrabold text-sm transition-all focus:outline-none flex items-center justify-center gap-1.5 shadow-lg shadow-[#00D4AA]/10 cursor-pointer animate-pulse"
            >
              Confirm Micro Disbursal
            </button>
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: Gemini Financial Advisor Chat Widget */}
      <div className="lg:col-span-2 bg-[#111111] border border-white/10 p-5 rounded-2xl flex flex-col justify-between max-h-[420px] backdrop-blur-md">
        <div>
          <div className="flex items-center justify-between pb-3.5 border-b border-white/10 mb-3.5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4.5 h-4.5 text-[#00D4AA]" />
              <h4 className="text-xs font-bold text-white font-mono uppercase tracking-wider text-[10px]">Gemini Loan Advisor</h4>
            </div>
            <span className="text-[9px] font-mono font-bold tracking-widest text-[#00D4AA] uppercase animate-pulse bg-[#00D4AA]/10 px-1.5 py-0.5 rounded">
              Flash 2.0 AI
            </span>
          </div>

          {/* Quick Preset Buttons */}
          <div className="flex flex-wrap gap-1.5 mb-3">
            {[
              "Can I get a loan?",
              "Why is my level important?",
              "Improve score fast"
            ].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleSendChat(preset)}
                className="px-2.5 py-1 rounded bg-[#0A0A0A] hover:bg-white/5 text-[10px] text-white/60 border border-white/10 transition-all text-left cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>

          {/* Message Stack */}
          <div className="space-y-3 overflow-y-auto max-h-[200px] pr-1 scrollbar-thin text-xs">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`p-2.5 rounded-xl max-w-[90%] leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-[#00D4AA]/10 border border-[#00D4AA]/20 text-white ml-auto font-mono'
                    : 'bg-[#0A0A0A] text-white/80 border border-white/5 font-sans'
                }`}
              >
                {msg.text}
              </div>
            ))}
            {isChatLoading && (
              <div className="flex items-center gap-2 text-white/40 p-2 text-xs">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Thinking...
              </div>
            )}
          </div>
        </div>

        {/* Chat input box */}
        <div className="flex gap-2 mt-4 pt-4 border-t border-white/10">
          <input
            id="input-ai-phrase"
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
            placeholder="Ask credit questions..."
            className="flex-1 px-3 py-2 bg-[#0A0A0A] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00D4AA]"
          />
          <button
            type="button"
            onClick={() => handleSendChat()}
            className="p-2 bg-white/5 hover:bg-white/10 text-[#00D4AA] rounded-lg transition-all border border-white/10 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* OTP OVERLAY MODAL SIMULATION */}
      {showOtpScreen && (
        <div id="otp-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0a0a]/85 backdrop-blur-md px-4">
          <div className="bg-[#111111] border border-white/10 p-6 md:p-8 rounded-3xl max-w-sm w-full shadow-2xl relative text-center">
            <h4 className="text-base font-bold text-white mb-2">OPay Wallet Authorization OTP</h4>
            <p className="text-xs text-white/40 leading-relaxed font-light mb-6">
              A simulated SMS verification passcode was pushed to your connected mobile number. Please supply PIN code <strong>1234</strong> to confirm disbursement.
            </p>

            {otpError && (
              <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] leading-snug font-mono">
                {otpError}
              </div>
            )}

            {isApplying ? (
              <div className="py-6 space-y-4 flex flex-col items-center">
                <Loader2 className="h-8 w-8 text-[#00D4AA] animate-spin" />
                <span className="text-xs text-white/60">{statusMsg}</span>
              </div>
            ) : (
              <div className="space-y-4">
                <input
                  id="input-otp"
                  type="password"
                  maxLength={4}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="• • • •"
                  className="w-32 mx-auto text-center px-4 py-3 bg-[#0A0A0A] border border-white/10 rounded-xl text-lg tracking-[0.5em] text-[#00D4AA] focus:outline-none focus:border-[#00D4AA] font-mono"
                />

                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowOtpScreen(false)}
                    className="flex-1 py-2.5 rounded-xl border border-white/10 text-white/60 hover:text-white text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    id="btn-confirm-otp"
                    type="button"
                    onClick={handleVerifyOtp}
                    className="flex-1 py-2.5 rounded-xl bg-[#00D4AA] hover:bg-[#00D4AA]/80 text-slate-950 text-xs font-extrabold shadow-lg shadow-[#00D4AA]/10 cursor-pointer"
                  >
                    Disburse Cash
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
