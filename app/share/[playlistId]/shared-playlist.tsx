'use client';

import React, { use, useEffect, useRef, useState } from 'react';
import MuxPlayer from '@mux/mux-player-react';
import { Play, Share2, Check, SkipForward } from 'lucide-react';
import TelestratorOverlay, { TelestratorPayload } from '@/components/TelestratorOverlay';

interface PlaylistClip {
  id: string;
  start_time: number;
  end_time: number;
  tags: string[];
  notes: string | null;
  telestrator_data: TelestratorPayload | null;
  games: {
    opponent: string;
    game_date: string;
    mux_playback_id: string;
  };
}

export default function SharedPlaylistPage({
  params,
}: {
  params: Promise<{ playlistId: string }>;
}) {
  const { playlistId } = use(params);
  const playerRef = useRef<any>(null);

  const [title, setTitle] = useState('');
  const [teamName, setTeamName] = useState('');
  const [clips, setClips] = useState<PlaylistClip[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [showDrawing, setShowDrawing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPlaylist() {
      const res = await fetch(`/api/share/${playlistId}`);
      const data = await res.json();

      if (!res.ok || !data.title) {
        setLoading(false);
        return;
      }

      setTitle(data.title);
      setTeamName(data.teamName || 'Basketball Program');
      setClips(data.clips || []);
      setLoading(false);
    }

    loadPlaylist();
  }, [playlistId]);

  const activeClip = clips[activeIndex];

  useEffect(() => {
    if (!activeClip || !playerRef.current) return;
    setShowDrawing(false);
    playerRef.current.currentTime = activeClip.start_time;
    playerRef.current.play().catch(() => {});
  }, [activeIndex, activeClip]);

  const handleTimeUpdate = () => {
    if (!playerRef.current || !activeClip) return;
    const now = playerRef.current.currentTime;

    if (
      activeClip.telestrator_data &&
      Math.abs(now - activeClip.telestrator_data.timestamp) < 0.4
    ) {
      setShowDrawing(true);
    } else {
      setShowDrawing(false);
    }

    if (now >= activeClip.end_time) {
      if (activeIndex < clips.length - 1) {
        setActiveIndex((prev) => prev + 1);
      } else {
        playerRef.current.pause();
      }
    }
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center">Loading film reel...</div>;
  }

  if (!activeClip) {
    return <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center">Playlist not found or private.</div>;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur px-4 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-500">
              {teamName}
            </p>
            <h1 className="text-lg sm:text-xl font-bold text-white">{title}</h1>
          </div>

          <button
            onClick={copyShareLink}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-lg transition"
          >
            {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            {copied ? 'Link Copied!' : 'Share Reel'}
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-3 gap-6 mt-2">
        <div className="lg:col-span-2 flex flex-col gap-3">
          <div className="relative aspect-video bg-black rounded-xl overflow-hidden border border-slate-800">
            <MuxPlayer
              ref={playerRef}
              playbackId={activeClip.games.mux_playback_id}
              streamType="on-demand"
              onTimeUpdate={handleTimeUpdate}
              accentColor="#f97316"
              className="w-full h-full"
            />

            {showDrawing && activeClip.telestrator_data && (
              <TelestratorOverlay
                isActive={false}
                currentTime={activeClip.telestrator_data.timestamp}
                initialData={activeClip.telestrator_data}
                onSave={async () => {}}
                onClose={() => {}}
              />
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-xs font-bold text-slate-400">
                  Clip {activeIndex + 1} of {clips.length} • vs. {activeClip.games.opponent}
                </span>
                {activeClip.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs bg-orange-500/15 text-orange-400 border border-orange-500/30 px-2 py-0.5 rounded-md font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              {activeClip.notes && (
                <p className="text-sm text-slate-300 mt-1">{activeClip.notes}</p>
              )}
            </div>

            {activeIndex < clips.length - 1 && (
              <button
                onClick={() => setActiveIndex((prev) => prev + 1)}
                className="shrink-0 flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold px-3 py-2 rounded-lg"
              >
                Next Clip
                <SkipForward className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-2 max-h-[540px] overflow-y-auto">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-2 py-1">
            Playlist Clips ({clips.length})
          </h2>

          {clips.map((clip, idx) => {
            const isCurrent = idx === activeIndex;
            const duration = Math.max(1, Math.round(clip.end_time - clip.start_time));

            return (
              <button
                key={clip.id}
                onClick={() => setActiveIndex(idx)}
                className={`w-full text-left p-3 rounded-lg border transition flex items-start gap-3 ${
                  isCurrent
                    ? 'bg-orange-500/10 border-orange-500 text-white'
                    : 'bg-slate-950/60 border-slate-800/80 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                    isCurrent ? 'bg-orange-500 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {isCurrent ? <Play className="w-3 h-3 fill-current" /> : idx + 1}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">
                      {clip.tags.length > 0 ? clip.tags.join(' • ') : `Play #${idx + 1}`}
                    </span>
                    <span className="text-[11px] text-slate-500 shrink-0">{duration}s</span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    vs. {clip.games.opponent}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}
