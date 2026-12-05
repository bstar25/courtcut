'use client';

import React, { useState, useRef } from 'react';

export interface ShotClip {
  id: string;
  start_time: number;
  shot_x: number | null;
  shot_y: number | null;
  shot_made: boolean | null;
  tags: string[];
}

interface ShotChartProps {
  clips: ShotClip[];
  activeClipId: string | null;
  onRecordShot: (x: number, y: number, made: boolean) => void;
  onSelectClip: (clip: ShotClip) => void;
}

export default function ShotChart({
  clips,
  activeClipId,
  onRecordShot,
  onSelectClip,
}: ShotChartProps) {
  const [shotMode, setShotMode] = useState<'make' | 'miss'>('make');
  const svgRef = useRef<SVGSVGElement | null>(null);

  const handleCourtClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;

    const rect = svgRef.current.getBoundingClientRect();
    // Normalize coordinates to 0 - 100 percentage so it scales across any screen size
    const x = Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(2));
    const y = Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(2));

    onRecordShot(x, y, shotMode === 'make');
  };

  const shotClips = clips.filter(
    (c) => c.shot_x !== null && c.shot_y !== null && c.shot_made !== null
  );

  const makes = shotClips.filter((c) => c.shot_made).length;
  const fgPct = shotClips.length > 0 ? Math.round((makes / shotClips.length) * 100) : 0;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col gap-3">
      {/* Header & Make/Miss Toggle */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white">Interactive Shot Chart</h3>
          <p className="text-xs text-slate-400">
            {makes}/{shotClips.length} FG ({fgPct}%) • Click court to tag active clip
          </p>
        </div>

        <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800">
          <button
            type="button"
            onClick={() => setShotMode('make')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition ${
              shotMode === 'make'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Make (O)
          </button>
          <button
            type="button"
            onClick={() => setShotMode('miss')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition ${
              shotMode === 'miss'
                ? 'bg-rose-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Miss (X)
          </button>
        </div>
      </div>

      {/* Half-Court SVG (50ft wide x 47ft deep ratio) */}
      <div className="relative w-full aspect-[50/47] bg-slate-950 rounded-lg overflow-hidden border border-slate-800">
        <svg
          ref={svgRef}
          viewBox="0 0 500 470"
          onClick={handleCourtClick}
          className="w-full h-full cursor-crosshair select-none"
        >
          {/* Court Outer Boundary */}
          <rect x="0" y="0" width="500" height="470" fill="#0f172a" stroke="#334155" strokeWidth="4" />

          {/* Key / Paint */}
          <rect x="180" y="0" width="140" height="190" fill="#1e293b" stroke="#475569" strokeWidth="2" />

          {/* Free Throw Circle */}
          <circle cx="250" cy="190" r="60" fill="none" stroke="#475569" strokeWidth="2" />

          {/* 3-Point Arc */}
          <path
            d="M 30 0 L 30 140 A 220 220 0 0 0 470 140 L 470 0"
            fill="none"
            stroke="#475569"
            strokeWidth="2.5"
          />

          {/* Restricted Area Arc */}
          <path
            d="M 210 40 A 40 40 0 0 0 290 40"
            fill="none"
            stroke="#475569"
            strokeWidth="2"
          />

          {/* Backboard & Rim */}
          <line x1="220" y1="40" x2="280" y2="40" stroke="#94a3b8" strokeWidth="3" />
          <circle cx="250" cy="52" r="9" fill="none" stroke="#f97316" strokeWidth="2.5" />

          {/* Half-Court Center Circle */}
          <path d="M 190 470 A 60 60 0 0 1 310 470" fill="none" stroke="#475569" strokeWidth="2" />

          {/* Render Plotted Shots */}
          {shotClips.map((clip) => {
            const cx = (clip.shot_x! / 100) * 500;
            const cy = (clip.shot_y! / 100) * 470;
            const isSelected = clip.id === activeClipId;

            return (
              <g
                key={clip.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectClip(clip);
                }}
                className="cursor-pointer transition-transform hover:scale-125"
              >
                {isSelected && (
                  <circle cx={cx} cy={cy} r="14" fill="none" stroke="#f97316" strokeWidth="2" />
                )}

                {clip.shot_made ? (
                  <circle
                    cx={cx}
                    cy={cy}
                    r="7"
                    fill="#10b981"
                    stroke="#064e3b"
                    strokeWidth="2"
                  />
                ) : (
                  <g stroke="#f43f5e" strokeWidth="3" strokeLinecap="round">
                    <line x1={cx - 6} y1={cy - 6} x2={cx + 6} y2={cy + 6} />
                    <line x1={cx + 6} y1={cy - 6} x2={cx - 6} y2={cy + 6} />
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}