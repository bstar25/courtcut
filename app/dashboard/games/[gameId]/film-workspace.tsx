'use client';

import React, { use, useEffect, useRef, useState, useCallback } from 'react';
import MuxPlayer from '@mux/mux-player-react';
import {
  PenTool,
  Share2,
  Trash2,
  Filter,
  Play,
  Keyboard,
  CheckCircle2,
} from 'lucide-react';
import ShotChart, { ShotClip } from '@/components/ShotChart';
import TelestratorOverlay, { TelestratorPayload } from '@/components/TelestratorOverlay';

interface Player {
  id: string;
  full_name: string;
  jersey_number: string;
}

interface Clip extends ShotClip {
  game_id: string;
  end_time: number;
  player_ids: string[];
  telestrator_data: TelestratorPayload | null;
  notes: string | null;
}

const HOTKEY_MAP: Record<string, string> = {
  o: 'Offense',
  d: 'Defense',
  p: 'Pick & Roll',
  t: 'Transition',
  b: 'BLOB/SLOB',
  '2': '2PT',
  '3': '3PT',
  x: 'Turnover',
  r: 'Rebound',
};

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function FilmBreakdownWorkspace({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = use(params);
  const playerRef = useRef<any>(null);

  const [game, setGame] = useState<any>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [clips, setClips] = useState<Clip[]>([]);
  const [activeClipId, setActiveClipId] = useState<string | null>(null);

  const [tagFilter, setTagFilter] = useState<string>('ALL');
  const [playerFilter, setPlayerFilter] = useState<string>('ALL');
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2200);
  };

  useEffect(() => {
    async function loadWorkspace() {
      const res = await fetch(`/api/breakdown?gameId=${encodeURIComponent(gameId)}`);
      const data = await res.json();

      if (!data.game) {
        setLoading(false);
        return;
      }

      setGame(data.game);
      setPlayers(data.players || []);
      setClips(data.clips || []);
      if (data.clips && data.clips.length > 0) {
        setActiveClipId(data.clips[0].id);
      }
      setLoading(false);
    }

    loadWorkspace();
  }, [gameId]);

  const activeClip = clips.find((c) => c.id === activeClipId) || null;

  const handleHotkeyTag = useCallback(
    async (tagLabel: string) => {
      if (!playerRef.current || !game) return;
      const now = Number(playerRef.current.currentTime.toFixed(2));

      if (
        activeClip &&
        Math.abs(now - (activeClip.end_time - 3)) <= 3.5 &&
        !activeClip.tags.includes(tagLabel)
      ) {
        const updatedTags = [...activeClip.tags, tagLabel];
        setClips((prev) =>
          prev.map((c) => (c.id === activeClip.id ? { ...c, tags: updatedTags } : c))
        );
        await fetch('/api/clips', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: activeClip.id, tags: updatedTags }),
        });
        showToast(`Added "${tagLabel}" to current clip`);
        return;
      }

      const startTime = Math.max(0, Number((now - 6).toFixed(2)));
      const endTime = Number((now + 3).toFixed(2));

      const res = await fetch('/api/clips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId: game.id,
          startTime,
          endTime,
          tags: [tagLabel],
          playerIds: [],
        }),
      });
      const newClip = await res.json();

      if (res.ok && newClip?.id) {
        setClips((prev) =>
          [...prev, newClip].sort((a, b) => a.start_time - b.start_time)
        );
        setActiveClipId(newClip.id);
        showToast(`Clipped: ${tagLabel} (${formatTime(startTime)})`);
      }
    },
    [activeClip, game]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      const key = e.key.toLowerCase();

      if (e.code === 'Space') {
        e.preventDefault();
        if (!playerRef.current) return;
        if (playerRef.current.paused) {
          setIsDrawing(false);
          playerRef.current.play();
        } else {
          playerRef.current.pause();
        }
        return;
      }

      if (e.key === 'ArrowLeft' && playerRef.current) {
        e.preventDefault();
        playerRef.current.currentTime = Math.max(0, playerRef.current.currentTime - 2);
        return;
      }

      if (e.key === 'ArrowRight' && playerRef.current) {
        e.preventDefault();
        playerRef.current.currentTime += 2;
        return;
      }

      if (HOTKEY_MAP[key]) {
        e.preventDefault();
        handleHotkeyTag(HOTKEY_MAP[key]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleHotkeyTag]);

  const togglePlayerOnActiveClip = async (playerId: string) => {
    if (!activeClip) {
      showToast('Tag a play first before assigning players');
      return;
    }

    const exists = activeClip.player_ids.includes(playerId);
    const updatedPlayers = exists
      ? activeClip.player_ids.filter((id) => id !== playerId)
      : [...activeClip.player_ids, playerId];

    setClips((prev) =>
      prev.map((c) => (c.id === activeClip.id ? { ...c, player_ids: updatedPlayers } : c))
    );

    await fetch('/api/clips', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: activeClip.id, player_ids: updatedPlayers }),
    });
  };

  const handleRecordShot = async (x: number, y: number, made: boolean) => {
    if (!activeClip) {
      showToast('Create or select a clip first to plot a shot');
      return;
    }

    setClips((prev) =>
      prev.map((c) =>
        c.id === activeClip.id ? { ...c, shot_x: x, shot_y: y, shot_made: made } : c
      )
    );

    await fetch('/api/clips', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: activeClip.id,
        shot_x: x,
        shot_y: y,
        shot_made: made,
      }),
    });

    showToast(`Logged ${made ? 'Made' : 'Missed'} shot on chart`);
  };

  const handleSaveTelestrator = async (payload: TelestratorPayload) => {
    if (!activeClip) return;

    setClips((prev) =>
      prev.map((c) =>
        c.id === activeClip.id ? { ...c, telestrator_data: payload } : c
      )
    );

    await fetch('/api/clips', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: activeClip.id, telestrator_data: payload }),
    });

    showToast('Saved telestrator frame');
  };

  const handleDeleteClip = async (clipId: string) => {
    setClips((prev) => prev.filter((c) => c.id !== clipId));
    if (activeClipId === clipId) setActiveClipId(null);
    await fetch(`/api/clips?id=${encodeURIComponent(clipId)}`, { method: 'DELETE' });
  };

  const handleCreateSharePlaylist = async () => {
    if (filteredClips.length === 0 || !game) return;

    const playlistTitle =
      tagFilter !== 'ALL'
        ? `${game.opponent} — ${tagFilter} Breakdown`
        : `vs. ${game.opponent} — Full Film Cutup`;

    const res = await fetch('/api/playlists', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        teamId: game.team_id,
        title: playlistTitle,
        clipIds: filteredClips.map((c) => c.id),
      }),
    });
    const playlist = await res.json();

    if (res.ok && playlist?.id) {
      const shareUrl = `${window.location.origin}/share/${playlist.id}`;
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable playlist link copied to clipboard!');
    }
  };

  const handleSelectClip = (clip: ShotClip) => {
    setActiveClipId(clip.id);
    setIsDrawing(false);
    if (playerRef.current) {
      playerRef.current.currentTime = clip.start_time;
      playerRef.current.play().catch(() => {});
    }
  };

  const filteredClips = clips.filter((clip) => {
    const matchesTag = tagFilter === 'ALL' || clip.tags.includes(tagFilter);
    const matchesPlayer =
      playerFilter === 'ALL' || clip.player_ids.includes(playerFilter);
    return matchesTag && matchesPlayer;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center">
        Loading breakdown workspace...
      </div>
    );
  }

  if (!game) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center">
        Game not found.
      </div>
    );
  }

  const playbackId = game.mux_playback_id?.trim();

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 border border-orange-500/60 text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 text-orange-500" />
          {toastMessage}
        </div>
      )}

      <header className="border-b border-slate-800 bg-slate-900/80 px-5 py-3 flex items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-orange-500">
            {game.teams?.name}
          </span>
          <h1 className="text-base sm:text-lg font-bold">
            vs. {game.opponent}{' '}
            <span className="text-slate-400 font-normal text-sm ml-2">
              ({game.game_date})
            </span>
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (!activeClip) {
                showToast('Select or tag a clip before drawing');
                return;
              }
              if (playerRef.current) {
                playerRef.current.pause();
                setCurrentTime(playerRef.current.currentTime);
              }
              setIsDrawing((prev) => !prev);
            }}
            className={`flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg border transition ${
              isDrawing
                ? 'bg-orange-500 border-orange-500 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            {isDrawing ? 'Drawing Active' : 'Telestrator'}
          </button>
          <button
            type="button"
            onClick={handleCreateSharePlaylist}
            disabled={filteredClips.length === 0}
            className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-40 text-white text-xs font-semibold px-4 py-2 rounded-lg transition"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share Filtered Clips ({filteredClips.length})
          </button>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4">
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="relative aspect-video bg-black rounded-xl overflow-hidden border border-slate-800">
            {playbackId ? (
              <>
                <MuxPlayer
                  ref={playerRef}
                  playbackId={game.mux_playback_id?.trim()}
                  streamType="on-demand"
                  accentColor="#f97316"
                  onTimeUpdate={() => {
                    if (playerRef.current) {
                      setCurrentTime(playerRef.current.currentTime);
                    }
                  }}
                  className="w-full h-full"
                />
                <TelestratorOverlay
                  isActive={isDrawing}
                  currentTime={currentTime}
                  initialData={activeClip?.telestrator_data}
                  onSave={handleSaveTelestrator}
                  onClose={() => setIsDrawing(false)}
                />
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm text-slate-400">
                Video is still processing on Mux... refresh shortly.
              </div>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Keyboard className="w-4 h-4 text-orange-500" />
              <h2 className="text-sm font-semibold">Tap Hotkey or Click to Tag Play (-6s / +3s)</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(HOTKEY_MAP).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleHotkeyTag(label)}
                  className="flex items-center gap-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-medium transition"
                >
                  <span className="uppercase text-orange-400 font-bold">{key}</span>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <h2 className="text-sm font-semibold mb-3">
              Tag Players on Active Clip{' '}
              <span className="text-slate-400 font-normal">
                {activeClip ? `(${formatTime(activeClip.start_time)})` : '(No clip selected)'}
              </span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {players.map((player) => {
                const isTagged = activeClip?.player_ids.includes(player.id);
                return (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => togglePlayerOnActiveClip(player.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                      isTagged
                        ? 'bg-orange-500 border-orange-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    #{player.jersey_number} {player.full_name.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-4">
          <ShotChart
            clips={filteredClips}
            activeClipId={activeClipId}
            onRecordShot={handleRecordShot}
            onSelectClip={handleSelectClip}
          />

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Clips ({filteredClips.length})</h2>
              <Filter className="w-4 h-4 text-slate-500" />
            </div>
            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-slate-200"
            >
              <option value="ALL">All Plays</option>
              {Object.values(HOTKEY_MAP).map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
            <select
              value={playerFilter}
              onChange={(e) => setPlayerFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-slate-200"
            >
              <option value="ALL">All Players</option>
              {players.map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.jersey_number} {p.full_name}
                </option>
              ))}
            </select>

            {filteredClips.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Press a hotkey while watching film to log your first clip.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {filteredClips.map((clip) => {
                  const isSelected = clip.id === activeClipId;
                  return (
                    <div
                      key={clip.id}
                      onClick={() => handleSelectClip(clip)}
                      className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition ${
                        isSelected
                          ? 'bg-orange-500/10 border-orange-500'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Play
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isSelected ? 'text-orange-500 fill-current' : 'text-slate-500'
                          }`}
                        />
                        <span className="text-xs font-semibold">{formatTime(clip.start_time)}</span>
                        <span className="flex flex-wrap gap-1 min-w-0">
                          {clip.tags.map((t) => (
                            <span
                              key={t}
                              className="text-[11px] bg-slate-800 text-slate-200 px-1.5 py-0.5 rounded"
                            >
                              {t}
                            </span>
                          ))}
                          {clip.telestrator_data && (
                            <span className="text-[11px] text-orange-400">Telestrator</span>
                          )}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteClip(clip.id);
                        }}
                        className="text-slate-500 hover:text-rose-400 p-1"
                        title="Delete clip"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
