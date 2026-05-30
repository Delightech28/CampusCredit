import React, { useState, useEffect } from 'react';
import { Award, ShieldAlert, Sparkles, BookOpen, LogOut, User, RefreshCw, Layers, Wallet, Users, LayoutDashboard, Database, HelpCircle, Settings, Eye, EyeOff } from 'lucide-react';
import LandingView from './components/LandingView.js';
import OnboardingWizard from './components/OnboardingWizard.js';
import DashboardMain from './components/DashboardMain.js';
import ScoreBreakdown from './components/ScoreBreakdown.js';
import LoanApplication from './components/LoanApplication.js';
import VouchingManager from './components/VouchingManager.js';
import AdminDashboard from './components/AdminDashboard.js';

import { User as UserType, CreditProfile, Loan, GigRecord, Transaction } from './types.js';

export default function App() {
  // Session State
  const [currentUser, setCurrentUser] = useState<UserType | null>(() => {
    const cached = localStorage.getItem('campus_credit_user');
    return cached ? JSON.parse(cached) : null;
  });
  
  const [currentProfile, setCurrentProfile] = useState<CreditProfile | null>(() => {
    const cached = localStorage.getItem('campus_credit_profile');
    return cached ? JSON.parse(cached) : null;
  });

    // Navigation Panel state
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard', 'pillars', 'apply', 'vouch', 'admin'
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginHandle, setLoginHandle] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Ongoing Student Data
  const [gigs, setGigs] = useState<GigRecord[]>([]);
  const [vouches, setVouches] = useState<any[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [activeLoan, setActiveLoan] = useState<Loan | null>(null);

  // General App Control State
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Sync state data on load or account swap
  const syncStudentProfile = async () => {
    if (!currentUser) return;
    setIsRefreshing(true);
    try {
      const response = await fetch(`/api/student/${currentUser.id}/profile`);
      const data = await response.json();
      if (response.ok) {
        // Set state values
        setCurrentProfile(data.profile);
        setGigs(data.gigs || []);
        setVouches(data.vouches || []);
        setLoans(data.loans || []);
        
        // Find if they are holding an active loan
        const outstanding = data.loans?.find((l: Loan) => l.status === 'active' || l.status === 'defaulted' || l.status === 'pending') || null;
        setActiveLoan(outstanding);

        // Cache update
        localStorage.setItem('campus_credit_profile', JSON.stringify(data.profile));
      }
    } catch (err) {
      console.error("Profile data sync error:", err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      syncStudentProfile();
    }
  }, [currentUser]);

  // Handle Login submission
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!loginHandle.trim()) {
      setLoginError('Please enter your @ student handle.');
      return;
    }

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handle: loginHandle, password: loginPassword })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }

      // Successful login
      setCurrentUser(data.user);
      setCurrentProfile(data.profile);
      localStorage.setItem('campus_credit_user', JSON.stringify(data.user));
      localStorage.setItem('campus_credit_profile', JSON.stringify(data.profile));
      setShowLoginModal(false);
      setLoginHandle('');
      setLoginPassword('');
    } catch (err: any) {
      setLoginError(err.message || 'Login failed. Handle search failed.');
    }
  };

  // Sign out user session
  const handleSignOut = () => {
    setCurrentUser(null);
    setCurrentProfile(null);
    setLoans([]);
    setGigs([]);
    setActiveLoan(null);
    localStorage.removeItem('campus_credit_user');
    localStorage.removeItem('campus_credit_profile');
    setActiveTab('dashboard');
    setShowOnboarding(false);
    setLoginPassword('');
  };

  // Callback when registration onboarding completes
  const handleOnboardingComplete = (data: { user: UserType; profile: CreditProfile }) => {
    setCurrentUser(data.user);
    setCurrentProfile(data.profile);
    localStorage.setItem('campus_credit_user', JSON.stringify(data.user));
    localStorage.setItem('campus_credit_profile', JSON.stringify(data.profile));
    setShowOnboarding(false);
    setActiveTab('dashboard');
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] font-sans text-white selection:bg-[#00D4AA]/30 flex flex-col md:flex-row relative">
      
      {/* GLOW DECORATIONS */}
      <div className="absolute top-0 right-0 w-[450px] h-[250px] bg-[#00D4AA]/2 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-[350px] h-[220px] bg-indigo-500/2 blur-[120px] rounded-full pointer-events-none" />

      {/* SIDEBAR NAVIGATION (Desktop - Visible for logged-in students) */}
      {currentUser && (
        <aside className="hidden md:flex w-64 bg-[#111111] border-r border-white/10 flex-col p-6 shrink-0 z-20 justify-between relative">
          <div className="flex flex-col">
            <div className="flex items-center gap-3 mb-10">
              <div className="w-8 h-8 bg-[#00D4AA] rounded-lg flex items-center justify-center font-bold text-black font-mono">C</div>
              <span className="text-xl font-bold tracking-tight text-[#00D4AA]">CampusCredit</span>
            </div>
            
            <nav className="space-y-2">
              <button
                id="sidebar-tab-dashboard"
                onClick={() => setActiveTab('dashboard')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'dashboard'
                    ? 'bg-[#00D4AA]/10 text-[#00D4AA] border border-[#00D4AA]/20'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <LayoutDashboard className="w-5 h-5 text-current" />
                Dashboard
              </button>
              
              <button
                id="sidebar-tab-pillars"
                onClick={() => setActiveTab('pillars')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'pillars'
                    ? 'bg-[#00D4AA]/10 text-[#00D4AA] border border-[#00D4AA]/20'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <BookOpen className="w-5 h-5 text-current" />
                Score Pillars
              </button>

              <button
                id="sidebar-tab-apply"
                onClick={() => setActiveTab('apply')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'apply'
                    ? 'bg-[#00D4AA]/10 text-[#00D4AA] border border-[#00D4AA]/20'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <Wallet className="w-5 h-5 text-current" />
                Borrow Cash
              </button>

              <button
                id="sidebar-tab-vouch"
                onClick={() => setActiveTab('vouch')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'vouch'
                    ? 'bg-[#00D4AA]/10 text-[#00D4AA] border border-[#00D4AA]/20'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <Users className="w-5 h-5 text-current" />
                Peer Vouchings
              </button>

              {currentUser.role === 'admin' && (
                <button
                  id="sidebar-tab-admin"
                  onClick={() => setActiveTab('admin')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                    activeTab === 'admin'
                      ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      : 'text-white/60 hover:text-amber-400 hover:bg-white/5'
                  }`}
                >
                  <Database className="w-5 h-5 text-current" />
                  Admin Command
                </button>
              )}

              <button
                id="sidebar-tab-settings"
                onClick={() => setActiveTab('settings')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'settings'
                    ? 'bg-[#00D4AA]/10 text-[#00D4AA] border border-[#00D4AA]/20'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <Settings className="w-5 h-5 text-current" />
                Settings
              </button>
            </nav>
          </div>

          <div className="mt-auto p-4 bg-white/5 rounded-2xl border border-white/10">
            <div className="flex items-center gap-3 justify-between">
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#00D4AA] to-indigo-500 flex items-center justify-center font-bold text-white uppercase text-sm shrink-0">
                  {currentUser.fullName ? currentUser.fullName[0] : 'U'}
                </div>
                <div className="truncate">
                  <p className="text-sm font-semibold truncate text-white">{currentUser.fullName.split(' ')[0]}</p>
                  <p className="text-xs text-white/40 truncate">{currentUser.handle}</p>
                </div>
              </div>
              
              <button
                type="button"
                onClick={handleSignOut}
                className="p-1 px-1.5 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0"
                title="Log Out Student Profile"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
            {currentProfile && (
              <>
                <div className="h-1 bg-white/10 rounded-full overflow-hidden mt-3.5">
                  <div className="h-full bg-[#00D4AA]" style={{ width: `${currentProfile.totalScore}%` }}></div>
                </div>
                <p className="text-[10px] text-white/40 mt-1.5 uppercase font-mono tracking-wider">
                  Tier: <span className="text-[#00D4AA] font-bold">{currentProfile.band}</span>
                </p>
              </>
            )}
          </div>
        </aside>
      )}

      {/* Main Viewport */}
      <div className="flex-grow flex flex-col min-h-screen relative overflow-hidden">
        
        {/* HEADER NAVIGATION (Shown on Mobile always, and on Desktop only when NOT logged in) */}
        <header className={`${currentUser ? 'md:hidden' : 'flex'} sticky top-0 z-40 w-full border-b border-white/10 bg-[#0A0A0A]/85 backdrop-blur-md px-3 sm:px-6 py-2.5 sm:py-4 flex items-center justify-between transition-all`}>
          <div className="flex items-center gap-1.5 sm:gap-2.5 cursor-pointer" onClick={() => !currentUser && setShowOnboarding(false)}>
            <div className="h-8 w-8 sm:h-9 sm:w-9 bg-[#00D4AA]/10 rounded-xl border border-[#00D4AA]/25 flex items-center justify-center text-[#00D4AA] shrink-0">
              <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <span className="text-xs sm:text-sm md:text-base font-extrabold tracking-tight text-white font-mono whitespace-nowrap">
                Campus<span className="text-[#00D4AA]">Credit</span>
              </span>
              <span className="block text-[7px] sm:text-[8px] font-mono font-bold tracking-widest text-white/45 mt-0.5">NIGERIA PLATFORM</span>
            </div>
          </div>

          {!currentUser && (
            <div className="flex items-center gap-1.5 sm:gap-3">
              <button
                id="btn-nav-login"
                onClick={() => setShowLoginModal(true)}
                className="text-[11px] sm:text-xs font-bold text-white/60 hover:text-white px-2 sm:px-3 py-1.5"
              >
                Sign In
              </button>
              <button
                id="btn-nav-register"
                onClick={() => { setShowOnboarding(true); setActiveTab('dashboard'); }}
                className="px-2.5 sm:px-4 py-1.5 sm:py-2 bg-[#00D4AA] hover:bg-[#00D4AA]/85 transition-all text-slate-950 text-[11px] sm:text-xs font-extrabold rounded-lg shadow-lg shadow-[#00D4AA]/10 whitespace-nowrap"
              >
                Get First Score
              </button>
            </div>
          )}
        </header>

        {/* MOBILE INTERACTIVE TAB REGISTRY (mobile only, visible when logged in) */}
        {currentUser && (
          <div className="md:hidden flex overflow-x-auto gap-1 border-b border-white/10 bg-[#0A0A0A] p-2 scrollbar-none sticky top-[73px] z-40">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'pillars', label: 'Score Pillars', icon: BookOpen },
              { id: 'apply', label: 'Borrow Cash', icon: Wallet },
              { id: 'vouch', label: 'Vouching', icon: Users },
              ...(currentUser.role === 'admin' ? [{ id: 'admin', label: 'Admin Panel', icon: Database }] : []),
              { id: 'settings', label: 'Settings', icon: Settings },
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-1.5 px-3.5 bg-white/5 rounded-lg text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                    activeTab === tab.id
                      ? 'bg-[#00D4AA]/10 text-[#00D4AA] border border-[#00D4AA]/15'
                      : 'text-white/40 hover:text-white/85'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {/* DESKTOP EXCLUSIVE TOP PANEL FOR LOGGED-IN USERS (Takes place of traditional header) */}
        {currentUser && (
          <header className="hidden md:flex justify-between items-center px-8 pt-8 pb-3 bg-transparent shrink-0">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white font-sans">Welcome back, {currentUser.fullName.split(' ')[0]}</h1>
              <p className="text-white/40 text-xs font-light mt-0.5">{currentUser.university} • {currentUser.level ? (currentUser.level.endsWith('00') ? currentUser.level : (currentUser.level === "5" ? "PG" : `${currentUser.level}00`)) : "N/A"} Level</p>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="bg-[#111111] border border-white/10 px-4 py-2.5 rounded-xl flex items-center gap-3">
                <span className="text-[10px] text-white/40 font-bold uppercase tracking-wider">OPay Wallet ID</span>
                <span className="text-base font-bold text-[#00D4AA] font-mono">{currentUser.opayWalletId}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={syncStudentProfile}
                  disabled={isRefreshing}
                  className="p-2 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-xl border border-white/10 transition-colors flex items-center justify-center shrink-0"
                  title="Synchronize Student Profile"
                >
                  <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#00D4AA]' : ''}`} />
                </button>
              </div>
            </div>
          </header>
        )}

        {/* BODY CONTENT SCREEN */}
        <main className="w-full max-w-6xl mx-auto px-6 py-6 md:py-8 pb-16 flex-grow">
          
          {/* Scenario 1: Onboarding Mode */}
          {showOnboarding && !currentUser ? (
            <OnboardingWizard
              onComplete={handleOnboardingComplete}
              onCancel={() => setShowOnboarding(false)}
            />
          ) : !currentUser ? (
            
            /* Scenario 2: Landing Page View */
            <LandingView
              onStartOnboarding={() => setShowOnboarding(true)}
              onOpenLogin={() => setShowLoginModal(true)}
            />
          ) : (
            
            /* Scenario 3: Logged-In Student Views */
            <div>
              {activeTab === 'dashboard' && currentProfile && (
                <DashboardMain
                  user={currentUser}
                  profile={currentProfile}
                  gigs={gigs}
                  loans={loans}
                  activeLoan={activeLoan}
                  onRefreshData={syncStudentProfile}
                  onNavigateToTab={setActiveTab}
                />
              )}

              {activeTab === 'pillars' && currentProfile && (
                <ScoreBreakdown profile={currentProfile} />
              )}

              {activeTab === 'apply' && currentProfile && (
                <LoanApplication
                  userId={currentUser.id}
                  profile={currentProfile}
                  activeLoan={activeLoan}
                  onLoanDisbursed={syncStudentProfile}
                />
              )}

              {activeTab === 'vouch' && (
                <VouchingManager
                  userId={currentUser.id}
                  onVouchUpdated={syncStudentProfile}
                />
              )}

              {activeTab === 'admin' && currentUser.role === 'admin' && (
                <AdminDashboard
                  onRecalculateTrigger={syncStudentProfile}
                />
              )}

              {activeTab === 'settings' && (
                <div className="space-y-6 max-w-2xl mx-auto">
                  <div className="bg-[#111111] border border-white/10 rounded-2xl p-6 md:p-8 relative overflow-hidden">
                    {/* Visual accent */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#00D4AA]/5 blur-2xl rounded-full pointer-events-none" />
                    
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-white/10">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#00D4AA] to-indigo-500 flex items-center justify-center font-bold text-white uppercase text-2xl">
                          {currentUser.fullName ? currentUser.fullName[0] : 'U'}
                        </div>
                        <div>
                          <h2 className="text-xl font-bold text-white">{currentUser.fullName}</h2>
                          <p className="text-xs text-[#00D4AA] font-mono mt-0.5">{currentUser.handle}</p>
                        </div>
                      </div>
                      
                      <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase border max-w-max ${
                        currentUser.role === 'admin' 
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/25' 
                          : 'bg-[#00D4AA]/15 text-[#00D4AA] border-[#00D4AA]/25'
                      }`}>
                        🛡️ {currentUser.role === 'admin' ? 'Administrator' : 'Student'} Account
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 font-sans">
                      <div>
                        <span className="block text-[10px] text-white/40 uppercase tracking-widest font-mono mb-1">University / Institution</span>
                        <p className="text-white text-sm font-semibold">{currentUser.university || "N/A"}</p>
                      </div>

                      <div>
                        <span className="block text-[10px] text-white/40 uppercase tracking-widest font-mono mb-1">Academic Department</span>
                        <p className="text-white text-sm font-semibold">{currentUser.department || "N/A"}</p>
                      </div>

                      <div>
                        <span className="block text-[10px] text-white/40 uppercase tracking-widest font-mono mb-1">Current Academic Level</span>
                        <p className="text-white text-sm font-semibold">{currentUser.level ? (currentUser.level.endsWith('00') ? `${currentUser.level} Level` : `${currentUser.level}00 Level`) : "N/A"}</p>
                      </div>

                      <div>
                        <span className="block text-[10px] text-white/40 uppercase tracking-widest font-mono mb-1">Email Address</span>
                        <p className="text-white text-sm font-mono">{currentUser.email || "N/A"}</p>
                      </div>

                      <div>
                        <span className="block text-[10px] text-white/40 uppercase tracking-widest font-mono mb-1">Phone Number</span>
                        <p className="text-white text-sm font-mono">{currentUser.phone || "N/A"}</p>
                      </div>

                      <div>
                        <span className="block text-[10px] text-white/40 uppercase tracking-widest font-mono mb-1">OPay Wallet ID</span>
                        <p className="text-[#00D4AA] text-sm font-mono font-bold">{currentUser.opayWalletId || "N/A"}</p>
                      </div>
                    </div>

                    <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="text-xs text-white/40">
                        Registered on {new Date(currentUser.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                      </div>

                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="w-full sm:w-auto px-6 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/25 hover:border-red-500/50 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        <LogOut className="w-4 h-4" />
                        Log Out Student Profile
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        {/* BOTTOM LEGAL AND CREDIT POLICY INFO FOOTER */}
        <footer className="w-full py-8 text-center text-[10px] text-white/40 border-t border-white/10 mt-20 relative bg-[#0A0A0A] font-light z-10">
          <div className="max-w-6xl mx-auto px-6 space-y-2">
            <p>© 2026 CampusCredit Nigeria Platform. Licensed micro credit simulations with instant integrated OPay Wallet systems.</p>
            <p className="max-w-md mx-auto text-white/30 leading-normal">This interface incorporates automated alternative credit index evaluations utilizing deep semantic AI reasoning models. Standard co-guarantor financial responsibilities apply.</p>
          </div>
        </footer>
      </div>

      {/* LOGIN MODAL OVERLAY */}
      {showLoginModal && (
        <div id="login-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0a0a]/80 backdrop-blur-md px-4">
          <div className="bg-[#111111] border border-white/10 p-6 md:p-8 rounded-3xl max-w-sm w-full shadow-2xl relative">
            <button
              type="button"
              onClick={() => { setShowLoginModal(false); setLoginError(''); setShowPassword(false); }}
              className="absolute top-4 right-4 text-white/40 hover:text-white text-sm"
            >
              ×
            </button>

            <h3 className="text-base font-bold text-white mb-2 text-center text-lg">Sign In to CampusCredit</h3>
            <p className="text-xs text-white/40 leading-relaxed font-light mb-6 text-center">
              Sign back in securely using your personalized unique student OPay identifier or generated handle.
            </p>

            {loginError && (
              <div id="login-error" className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] leading-snug">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-white/60 font-medium mb-1.5">Unique Handles Identifier</label>
                <input
                  id="input-login-handle"
                  type="text"
                  required
                  value={loginHandle}
                  onChange={(e) => setLoginHandle(e.target.value)}
                  placeholder="e.g. @josh_unilag"
                  className="w-full px-4 py-3 bg-[#0A0A0A] border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#00D4AA] font-mono"
                />
              </div>

              {loginHandle.trim().toLowerCase().includes('admin') && (
                <div>
                  <label className="block text-xs text-white/60 font-medium mb-1.5">Admin Security Password</label>
                  <div className="relative">
                    <input
                      id="input-login-password"
                      type={showPassword ? "text" : "password"}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter Admin Password"
                      className="w-full pl-4 pr-10 py-3 bg-[#0A0A0A] border border-white/10 rounded-xl text-xs text-amber-400 focus:outline-none focus:border-amber-500 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80 focus:outline-none p-1.5 cursor-pointer"
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4 text-amber-400/80" /> : <Eye className="w-4 h-4 text-amber-400/80" />}
                    </button>
                  </div>
                </div>
              )}

              <button
                id="btn-login-submit"
                type="submit"
                className="w-full py-3 bg-[#00D4AA] hover:bg-[#00D4AA]/90 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-lg shadow-[#00D4AA]/10"
              >
                Open My Wallet Dashboard
              </button>
            </form>


          </div>
        </div>
      )}

    </div>
  );
}
