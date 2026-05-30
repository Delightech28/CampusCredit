import React, { useState, useEffect } from 'react';
import { UserMinus, UserPlus, HelpCircle, Check, X, ShieldAlert, BadgeCheck, Loader2 } from 'lucide-react';
import { Vouch } from '../types.js';

interface VouchingManagerProps {
  userId: string;
  onVouchUpdated: () => void;
}

export default function VouchingManager({ userId, onVouchUpdated }: VouchingManagerProps) {
  const [incoming, setIncoming] = useState<Vouch[]>([]);
  const [outgoing, setOutgoing] = useState<Vouch[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchHandle, setSearchHandle] = useState('');
  const [vouchActionLoading, setVouchActionLoading] = useState<string | null>(null);

  // Status Alerts
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchVouches = async () => {
    setIsRefreshing(true);
    try {
      const resp = await fetch(`/api/vouches/pending/${userId}`);
      const data = await resp.json();
      if (resp.ok) {
        setIncoming(data.incoming || []);
        setOutgoing(data.outgoing || []);
      }
    } catch (err) {
      console.error("Vouch loading error:", err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchVouches();
  }, [userId]);

  const handleRequestVouch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    if (!searchHandle.trim()) {
      setErrorMsg('Please enter a student handle.');
      return;
    }

    try {
      const resp = await fetch('/api/vouches/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, targetHandle: searchHandle })
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to submit request.');
      }

      setSuccessMsg(`Vouch request pushed to ${searchHandle} successfully!`);
      setSearchHandle('');
      fetchVouches();
      onVouchUpdated(); // triggers score update
    } catch (err: any) {
      setErrorMsg(err.message || 'Error occurred requesting vouch.');
    }
  };

  const handleVouchAction = async (vouchId: string, action: 'accepted' | 'declined') => {
    setVouchActionLoading(vouchId);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const resp = await fetch(`/api/vouches/${vouchId}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to authorize action.');
      }

      setSuccessMsg(`Vouch request ${action === 'accepted' ? 'accepted' : 'declined'} successfully!`);
      fetchVouches();
      onVouchUpdated(); // updates score metrics
    } catch (err: any) {
      setErrorMsg(err.message || 'Error executing action.');
    } finally {
      setVouchActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Search and Request Form */}
      <div className="bg-[#111111] border border-white/10 p-6 rounded-2xl backdrop-blur-md">
        <h3 className="text-base font-bold text-white mb-2">Request Peer Vouch Validation</h3>
        <p className="text-xs text-white/40 font-light mb-6">
          Search for trusted students on CampusCredit to co-sign your microloans. Getting trusted co-signers raises your scoring tier limit quickly.
        </p>

        {successMsg && (
          <div className="mb-4 p-3.5 rounded-xl bg-[#00D4AA]/10 border border-[#00D4AA]/25 text-[#00D4AA] text-xs font-mono">
            {successMsg}
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-mono">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleRequestVouch} className="flex gap-3">
          <input
            id="input-vouch-handle"
            type="text"
            value={searchHandle}
            onChange={(e) => setSearchHandle(e.target.value)}
            placeholder="e.g. @josh_unilag or @chioma_unn"
            className="flex-1 px-4 py-3 bg-[#0A0A0A] border border-white/10 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none focus:border-[#00D4AA]"
          />
          <button
            id="btn-send-vouch-req"
            type="submit"
            className="px-6 py-3 bg-[#00D4AA] hover:bg-[#00D4AA]/90 text-slate-950 text-xs font-extrabold rounded-xl transition-all shadow-lg shadow-[#00D4AA]/10 cursor-pointer"
          >
            Request Vouch
          </button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2 text-[10px] text-white/40 items-center">
          <span>💡 Try seeding queries with:</span>
          <button type="button" onClick={() => setSearchHandle('@josh_unilag')} className="px-2 py-0.5 rounded bg-[#0A0A0A] hover:bg-white/5 border border-white/10 hover:text-[#00D4AA] transition-all font-mono cursor-pointer">@josh_unilag</button>
          <button type="button" onClick={() => setSearchHandle('@chioma_unn')} className="px-2 py-0.5 rounded bg-[#0A0A0A] hover:bg-white/5 border border-white/10 hover:text-[#00D4AA] transition-all font-mono cursor-pointer">@chioma_unn</button>
          <button type="button" onClick={() => setSearchHandle('@fatima_abu')} className="px-2 py-0.5 rounded bg-[#0A0A0A] hover:bg-white/5 border border-white/10 hover:text-[#00D4AA] transition-all font-mono cursor-pointer">@fatima_abu</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* INCOMING REQUESTS (VOUCH FOR OTHERS) */}
        <div className="bg-[#111111] border border-white/10 p-6 rounded-2xl backdrop-blur-md">
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-sm font-bold text-white">Incoming Support Requests ({incoming.length})</h4>
            <div className="flex h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
          </div>

          {incoming.length === 0 ? (
            <div className="py-8 text-center bg-[#0A0A0A] rounded-xl border border-white/10">
              <span className="text-[11px] text-white/40 font-light">No pending student vouch requests waiting.</span>
            </div>
          ) : (
            <div className="space-y-3.5">
              {incoming.map((v) => (
                <div key={v.id} className="p-4 bg-[#0A0A0A] rounded-xl border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-white/90">{v.recipientHandle}</span>
                    <span className="block text-[9px] text-white/40 font-light mt-0.5">Requested co-signing</span>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    {vouchActionLoading === v.id ? (
                      <Loader2 className="w-4 h-4 text-[#00D4AA] animate-spin" />
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleVouchAction(v.id, 'accepted')}
                          className="flex-1 sm:flex-none p-1.5 md:px-3 md:py-1.5 bg-[#00D4AA]/10 hover:bg-[#00D4AA]/20 text-[#00D4AA] text-[10px] font-bold rounded-lg border border-[#00D4AA]/15 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Accept Risk
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVouchAction(v.id, 'declined')}
                          className="flex-1 sm:flex-none p-1.5 md:px-3 md:py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-[10px] font-bold rounded-lg border border-red-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Decline
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Skin-in-the-game alert banner */}
          <div className="mt-4 p-4 bg-amber-500/10 border border-amber-500/25 rounded-xl flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <h5 className="text-[11px] font-bold text-amber-500 font-mono uppercase tracking-wider">Skin-in-the-Game Reputational Rules</h5>
              <p className="text-[10px] text-white/60 leading-relaxed font-light mt-0.5">
                Co-signing peer loans is an honor but holds accountability. If any peer you vouch for experiences loan default, your individual trust sub-score drops immediately by 5 points. Choose your network responsibly.
              </p>
            </div>
          </div>
        </div>

        {/* OUTGOING PATH (MY REQUESTS STATUS) */}
        <div className="bg-[#111111] border border-white/10 p-6 rounded-2xl backdrop-blur-md">
          <h4 className="text-sm font-bold text-white mb-4">My Vouch Networks ({outgoing.length})</h4>

          {outgoing.length === 0 ? (
            <div className="py-8 text-center bg-[#0A0A0A] rounded-xl border border-white/10">
              <span className="text-[11px] text-white/40 font-light font-mono">You have not requested any co-signs.</span>
            </div>
          ) : (
            <div className="space-y-3.5">
              {outgoing.map((v) => (
                <div key={v.id} className="p-4 bg-[#0A0A0A] rounded-xl border border-white/10 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-white">{v.voucherHandle}</span>
                    <span className="block text-[9px] text-white/40 font-light mt-0.5">Voucher guarantee</span>
                  </div>

                  <span className={`px-2.5 py-1 rounded text-[10px] font-bold ${
                    v.status === 'accepted' ? 'bg-[#00D4AA]/10 text-[#00D4AA]' :
                    v.status === 'declined' ? 'bg-red-500/10 text-red-400' :
                    'bg-[#0A0A0A] border border-white/10 text-white/40 animate-pulse'
                  }`}>
                    {v.status === 'accepted' ? '✓ Accepted' :
                     v.status === 'declined' ? '✗ Declined' :
                     '• Pending Review'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
