import React, { useState } from 'react';
import { ShieldCheck, BookOpen, Wallet, Image, ArrowRight, ArrowLeft, Loader2 } from 'lucide-react';
import { UNIVERSITIES, DEPARTMENTS, LEVELS } from '../types.js';

interface OnboardingWizardProps {
  onComplete: (studentData: any) => void;
  onCancel: () => void;
}

export default function OnboardingWizard({ onComplete, onCancel }: OnboardingWizardProps) {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [university, setUniversity] = useState(UNIVERSITIES[0]);
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [level, setLevel] = useState("300");
  const [opayWalletId, setOpayWalletId] = useState('');
  const [studentIdUrl, setStudentIdUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);

  // Simple file read simulating student ID capture
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setStudentIdUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setStudentIdUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleNext = () => {
    setErrorMsg('');
    if (step === 1) {
      if (!fullName.trim() || !email.trim() || !phone.trim()) {
        setErrorMsg('Please pre-fill all personal contact fields.');
        return;
      }
      if (!email.includes('@')) {
        setErrorMsg('Please supply a valid student academic or personal email.');
        return;
      }
    } else if (step === 2) {
      if (!university || !department || !level) {
        setErrorMsg('Please confirm your active academics record.');
        return;
      }
    } else if (step === 3) {
      if (!opayWalletId.trim()) {
        setErrorMsg('Please specify your active OPay registered mobile wallet number.');
        return;
      }
      if (opayWalletId.length < 10) {
        setErrorMsg('Wallet numbers must be at least 10 digits.');
        return;
      }
    }
    setStep(prev => prev + 1);
  };

  const handleBack = () => {
    setErrorMsg('');
    setStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          university,
          department,
          level,
          studentIdUrl,
          opayWalletId
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Server rejected registration logs.');
      }

      // Successful registration
      setTimeout(() => {
        setIsSubmitting(false);
        onComplete(data);
      }, 1500); // realistic score calculation loader

    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMsg(err.message || 'Onboarding error. Please review input specifications.');
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto px-4 py-8">
      {/* Steps Banner */}
      <div className="flex items-center justify-between mb-8 px-4">
        {[1, 2, 3, 4].map((s) => (
          <React.Fragment key={s}>
            <div className="flex flex-col items-center">
              <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs font-mono transition-all ${
                s === step
                  ? 'bg-[#00D4AA] text-slate-950 shadow-lg shadow-[#00D4AA]/20'
                  : s < step
                  ? 'bg-white/5 border border-[#00D4AA]/30 text-[#00D4AA]'
                  : 'bg-[#0A0A0A] border border-white/10 text-white/30'
              }`}>
                {s}
              </div>
              <span className="text-[10px] text-white/40 font-light mt-1.5 hidden sm:block">
                {s === 1 ? 'Personal' : s === 2 ? 'Academics' : s === 3 ? 'OPay Connect' : 'Verify ID'}
              </span>
            </div>
            {s < 4 && (
              <div className={`flex-1 h-[2px] mx-2 ${s < step ? 'bg-[#00D4AA]/40' : 'bg-white/5'}`} />
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="bg-[#111111] rounded-2xl border border-white/10 p-6 md:p-8 backdrop-blur-md shadow-2xl">
        <h2 className="text-xl font-bold text-white mb-2">
          {step === 1 && 'Let’s Get You Verified'}
          {step === 2 && 'Academic Verification'}
          {step === 3 && 'OPay Wallet Connection'}
          {step === 4 && 'Student ID Clearance'}
        </h2>
        <p className="text-xs text-white/40 leading-relaxed font-light mb-6 font-sans">
          {step === 1 && 'We require basic student profiling fields to initialize your risk record.'}
          {step === 2 && 'Your school standing acts as academic consistency. High seniority maps to pristine trust scales.'}
          {step === 3 && 'Microloans are disbursed instantly to OPay. Provide your OPay linked mobile handle.'}
          {step === 4 && 'A snap photograph of your ID card clears identity fraud. Let the algorithm run.'}
        </p>

        {errorMsg && (
          <div id="ob-error" className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs leading-relaxed font-mono">
            {errorMsg}
          </div>
        )}

        {/* STEP 1 FIELDS: Personal Info */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-white/50 font-light mb-1.5">Full Legal Name</label>
              <input
                id="input-fullname"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Delight Babalola"
                className="w-full px-4 py-3 bg-[#0A0A0A] border border-white/10 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none focus:border-[#00D4AA]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-white/50 font-light mb-1.5">Active Personal Email</label>
                <input
                  id="input-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. delight@coou.edu.ng"
                  className="w-full px-4 py-3 bg-[#0A0A0A] border border-white/10 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none focus:border-[#00D4AA]"
                />
              </div>

              <div>
                <label className="block text-xs text-white/50 font-light mb-1.5">Mobile Phone Number</label>
                <input
                  id="input-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 08033221100"
                  className="w-full px-4 py-3 bg-[#0A0A0A] border border-white/10 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none focus:border-[#00D4AA]"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 FIELDS: Academics */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-white/50 font-light mb-1.5">Your University</label>
              <select
                id="select-uni"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="w-full px-4 py-3 bg-[#0A0A0A] border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#00D4AA]"
              >
                {UNIVERSITIES.map((u) => (
                  <option key={u} value={u} className="bg-neutral-950 text-white">{u}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-white/50 font-light mb-1.5">Department / Faculty</label>
              <select
                id="select-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-4 py-3 bg-[#0A0A0A] border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#00D4AA]"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d} className="bg-neutral-950 text-white">{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-white/50 font-light mb-1.5 font-mono text-[10px] uppercase tracking-wider">Current Level of Study</label>
              <div className="grid grid-cols-5 gap-2 font-mono">
                {LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevel(lvl)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      level === lvl
                        ? 'bg-[#00D4AA]/15 border-[#00D4AA] text-[#00D4AA]'
                        : 'bg-[#0A0A0A] border-white/10 text-white/40 hover:text-white'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3 FIELDS: OPay Connected */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-white/50 font-light mb-1.5">Linked OPay Account Wallet Number</label>
              <input
                id="input-opay"
                type="tel"
                required
                value={opayWalletId}
                onChange={(e) => setOpayWalletId(e.target.value)}
                placeholder="e.g. 08033221100"
                className="w-full px-4 py-3 bg-[#0A0A0A] border border-white/10 rounded-xl text-sm font-mono text-white focus:outline-none focus:border-[#00D4AA]"
              />
            </div>

            <div className="p-4 bg-[#0A0A0A] rounded-xl border border-white/10 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#00D4AA] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white mb-0.5">Automated KYC Matching</h4>
                <p className="text-[10px] text-white/50 leading-relaxed font-light">
                  CampusCredit performs real-time matching with OPay registry servers to confirm that the wallet name records correlate fully with your student ID information.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4 FIELDS: Image Verification */}
        {step === 4 && (
          <div className="space-y-4">
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-8 text-center flex flex-col items-center justify-center cursor-pointer transition-all min-h-[160px] ${
                dragActive ? 'border-[#00D4AA] bg-[#00D4AA]/5' : 'border-white/10 hover:border-white/25 bg-[#0A0A0A]'
              }`}
            >
              {studentIdUrl ? (
                <div className="relative w-full max-w-[200px] aspect-[3/2] rounded-lg overflow-hidden border border-white/10">
                  <img src={studentIdUrl} alt="Student ID Card Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setStudentIdUrl('')}
                    className="absolute top-1 right-1 h-5 w-5 rounded-full bg-[#0A0A0A]/80 hover:bg-[#0A0A0A] text-white flex items-center justify-center text-[10px] cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ) : (
                <>
                  <Image className="w-8 h-8 text-white/30 mb-2" />
                  <span className="block text-xs font-bold text-white/70">Drag student ID snapshot here</span>
                  <span className="block text-[10px] text-white/30 mt-1 font-light font-mono">Supported formats: JPG, PNG, WEBP</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                    id="file-upload"
                  />
                  <label htmlFor="file-upload" className="mt-3 px-3 py-1.5 rounded-lg bg-[#111111] border border-white/10 text-[10px] font-bold text-[#00D4AA] hover:bg-white/5 cursor-pointer font-mono">
                    Browse Files
                  </label>
                </>
              )}
            </div>

            <div className="p-3 bg-[#0a231d] border border-[#00D4AA]/10 rounded-xl text-[10px] text-[#00D4AA] leading-relaxed font-light font-mono">
              💡 <strong>Tip for Demo Testing:</strong> A real ID upload is simulated and verified automatically. You may upload a placeholder picture or proceed with our automated student profile default seal.
            </div>
          </div>
        )}

        {/* Navigation Actions */}
        <div className="flex justify-between items-center mt-8 pt-6 border-t border-white/10">
          <button
            type="button"
            onClick={step === 1 ? onCancel : handleBack}
            className="px-5 py-2.5 rounded-xl border border-white/10 text-white/60 hover:text-white hover:bg-white/5 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-2.5 rounded-xl bg-[#00D4AA] hover:bg-[#00D4AA]/90 text-slate-950 text-xs font-bold flex items-center gap-1 shadow-lg shadow-[#00D4AA]/10 cursor-pointer"
            >
              Continue
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmit}
              className="px-7 py-2.5 rounded-xl bg-[#00D4AA] hover:bg-[#00D4AA]/90 disabled:bg-[#00D4AA]/30 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-[#00D4AA]/10 animate-pulse cursor-pointer font-mono uppercase tracking-wider"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Calculating AI Score...
                </>
              ) : (
                <>
                  Unlock My Score
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
