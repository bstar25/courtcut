'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { Loader2, ArrowRight } from 'lucide-react';

export default function SignUpOnboardingPage() {
  const supabase = createClient();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [clubName, setClubName] = useState('');
  const [teamName, setTeamName] = useState('17U Elite');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSignUpAndCreateClub = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    // 1. Create Auth User in Supabase
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    if (authError || !authData.user) {
      setErrorMsg(authError?.message || 'Could not create account.');
      setLoading(false);
      return;
    }

    // 2. Provision Club, Team & Admin Membership
    const res = await fetch('/api/onboarding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clubName,
        teamName,
        season: '2026 Tournament Season',
      }),
    });

    if (!res.ok) {
      const errData = await res.json();
      setErrorMsg(errData.error || 'Account created, but club setup failed.');
      setLoading(false);
      return;
    }

    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="mb-6">
          <span className="text-xs font-bold uppercase tracking-wider text-orange-500">
            14-Day Free Club Trial
          </span>
          <h1 className="text-2xl font-bold mt-1">Set Up Your Program</h1>
          <p className="text-sm text-slate-400 mt-1">
            Create your coach login and first team workspace in 30 seconds.
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/40 text-rose-300 text-xs">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSignUpAndCreateClub} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Coach Email
            </label>
            <input
              type="email"
              required
              placeholder="coach@yourclub.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div className="border-t border-slate-800 my-1" />

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              AAU / Club Program Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Colorado Hardwood Elite"
              value={clubName}
              onChange={(e) => setClubName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              First Team Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g., 17U Gold"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm py-3 rounded-lg transition flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                Launch Club Workspace
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}