'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import MuxUploader from '@mux/mux-uploader-react';
import {
  Video,
  Users,
  Plus,
  PlayCircle,
  CreditCard,
  Loader2,
  CheckCircle,
} from 'lucide-react';

export default function ClubDashboardPage() {
  const [club, setClub] = useState<any>(null);
  const [teams, setTeams] = useState<any[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [players, setPlayers] = useState<any[]>([]);
  const [games, setGames] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Quick-Add Player Form
  const [playerName, setPlayerName] = useState('');
  const [jerseyNumber, setJerseyNumber] = useState('');

  // New Game Upload State
  const [opponent, setOpponent] = useState('');
  const [gameDate, setGameDate] = useState('');

  useEffect(() => {
    setGameDate(new Date().toISOString().split('T')[0]);
  }, []);
  const [uploadUrl, setUploadUrl] = useState<string | null>(null);
  const [creatingUpload, setCreatingUpload] = useState(false);

  // 1. Load Club & Teams on Mount
  useEffect(() => {
    async function initDashboard() {
      try {
        const res = await fetch('/api/dashboard');
        const data = await res.json();
        const teams = data.teams || [];
        setClub(data.club);
        setTeams(teams);
        if (teams.length > 0) {
          setSelectedTeamId(teams[0].id);
        }
      } finally {
        setLoading(false);
      }
    }

    initDashboard();
  }, []);

  // 2. Load Roster & Games whenever Selected Team changes
  useEffect(() => {
    if (!selectedTeamId) return;

    async function loadTeamData() {
      const res = await fetch(`/api/team?teamId=${encodeURIComponent(selectedTeamId)}`);
      const data = await res.json();
      setPlayers(data.players || []);
      setGames(data.games || []);
    }

    loadTeamData();
  }, [selectedTeamId]);

  // 3. Add Player to Roster
  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim() || !jerseyNumber.trim() || !selectedTeamId) return;

    const res = await fetch('/api/team', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        teamId: selectedTeamId,
        fullName: playerName.trim(),
        jerseyNumber: jerseyNumber.trim(),
      }),
    });
    const newPlayer = await res.json();

    if (res.ok && newPlayer?.id) {
      setPlayers((prev) => [...prev, newPlayer]);
      setPlayerName('');
      setJerseyNumber('');
    }
  };

  // 4. Initialize Mux Direct Upload URL
  const handlePrepareUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opponent.trim() || !selectedTeamId) return;

    setCreatingUpload(true);
    const res = await fetch('/api/mux/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        teamId: selectedTeamId,
        opponent: opponent.trim(),
        gameDate,
      }),
    });

    const data = await res.json();
    if (data.uploadUrl) {
      setUploadUrl(data.uploadUrl);
    }
    setCreatingUpload(false);
  };

  // 5. Trigger Stripe Checkout
  const handleUpgradePlan = async () => {
    const res = await fetch('/api/stripe/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clubId: club?.id }),
    });
    const { url } = await res.json();
    if (url) window.location.href = url;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center">
        Loading club dashboard...
      </div>
    );
  }

  const isSubscribed =
    club?.subscription_status === 'active' || club?.subscription_status === 'trialing';

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Top Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/80 px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-white">{club?.name || 'My Club'}</h1>

            {/* Team Selector Dropdown */}
            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-sm font-medium text-orange-400"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
              Plan: {club?.subscription_status || 'trialing'}
            </span>

            {club?.subscription_status !== 'active' && (
              <button
                onClick={handleUpgradePlan}
                className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold px-4 py-2 rounded-lg transition"
              >
                <CreditCard className="w-3.5 h-3.5" />
                Activate Club Pro ($299/yr)
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN (7 Cols): Upload Game & Game Film Library */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Upload New Game Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Video className="w-5 h-5 text-orange-500" />
              <h2 className="text-base font-bold">Upload New Game Film</h2>
            </div>

            {!isSubscribed ? (
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 text-sm text-slate-300">
                Your trial has ended. Activate Club Pro to upload new tournament film.
              </div>
            ) : !uploadUrl ? (
              <form onSubmit={handlePrepareUpload} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Opponent (e.g., Team Takeover)"
                  value={opponent}
                  onChange={(e) => setOpponent(e.target.value)}
                  required
                  className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500"
                />
                <input
                  type="date"
                  value={gameDate}
                  onChange={(e) => setGameDate(e.target.value)}
                  required
                  className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white"
                />
                <button
                  type="submit"
                  disabled={creatingUpload}
                  className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2 rounded-lg transition flex items-center justify-center gap-2"
                >
                  {creatingUpload ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Select Video File'}
                </button>
              </form>
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-xs text-slate-400">
                  Uploading film vs. <strong className="text-white">{opponent}</strong>:
                </p>
                <MuxUploader
                  endpoint={uploadUrl}
                  onSuccess={() => {
                    setUploadUrl(null);
                    setOpponent('');
                    window.location.reload();
                  }}
                />
              </div>
            )}
          </div>

          {/* Games List */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h2 className="text-base font-bold mb-4">Team Film Library ({games.length})</h2>

            {games.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No games uploaded for this team yet.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {games.map((game) => (
                  <div
                    key={game.id}
                    className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <h3 className="font-semibold text-white">vs. {game.opponent}</h3>
                      <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                        {game.game_date}
                        {game.status?.trim() === 'ready' && (
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                      </p>
                    </div>

                    {game.status?.trim() === 'ready' ? (
                      <Link
                        href={`/dashboard/games/${game.id}`}
                        className="flex items-center gap-1.5 shrink-0 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold px-3 py-2 rounded-lg transition"
                      >
                        <PlayCircle className="w-4 h-4" />
                        Open film
                      </Link>
                    ) : (
                      <span className="flex items-center gap-1.5 shrink-0 text-xs text-slate-400">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        {game.status === 'uploading' ? 'Uploading' : 'Processing'}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (5 Cols): Roster */}
        <div className="lg:col-span-5">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Users className="w-5 h-5 text-orange-500" />
              <h2 className="text-base font-bold">Roster ({players.length})</h2>
            </div>

            {!selectedTeamId ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Select a team to manage its roster.
              </p>
            ) : (
              <>
                <form onSubmit={handleAddPlayer} className="flex gap-2 mb-4">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="#"
                    value={jerseyNumber}
                    onChange={(e) => setJerseyNumber(e.target.value)}
                    required
                    aria-label="Jersey number"
                    className="w-16 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500"
                  />
                  <input
                    type="text"
                    placeholder="Player name"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    required
                    aria-label="Player name"
                    className="flex-1 min-w-0 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500"
                  />
                  <button
                    type="submit"
                    aria-label="Add player"
                    className="flex items-center justify-center bg-orange-500 hover:bg-orange-600 text-white px-3 rounded-lg transition"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </form>

                {players.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No players on this roster yet.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {players.map((player) => (
                      <li
                        key={player.id}
                        className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 flex items-center gap-3"
                      >
                        <span className="text-orange-400 font-semibold text-sm w-8">
                          #{player.jersey_number}
                        </span>
                        <span className="text-sm text-white">{player.full_name}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
