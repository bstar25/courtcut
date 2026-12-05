'use client';

import React, { useRef, useState, useEffect } from 'react';
import { Undo2, Trash2, Save, MousePointer2, ArrowUpRight, Circle, Minus } from 'lucide-react';

export type ToolType = 'freehand' | 'arrow' | 'circle' | 'screen';

export interface TelestratorStroke {
  tool: ToolType;
  color: string;
  points: { x: number; y: number }[]; // Normalized 0.0 - 1.0 coordinates
}

export interface TelestratorPayload {
  timestamp: number;
  strokes: TelestratorStroke[];
}

interface TelestratorOverlayProps {
  isActive: boolean;
  currentTime: number;
  initialData?: TelestratorPayload | null;
  onSave: (data: TelestratorPayload) => Promise<void>;
  onClose: () => void;
}

export default function TelestratorOverlay({
  isActive,
  currentTime,
  initialData,
  onSave,
  onClose,
}: TelestratorOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [strokes, setStrokes] = useState<TelestratorStroke[]>(initialData?.strokes || []);
  const [currentStroke, setCurrentStroke] = useState<TelestratorStroke | null>(null);
  const [tool, setTool] = useState<ToolType>('arrow');
  const [color, setColor] = useState<string>('#f97316'); // Basketball Orange
  const [saving, setSaving] = useState(false);

  // Sync strokes when loading an existing telestrator annotation
  useEffect(() => {
    setStrokes(initialData?.strokes || []);
  }, [initialData]);

  // Redraw canvas whenever strokes change or window resizes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const allStrokes = currentStroke ? [...strokes, currentStroke] : strokes;
      allStrokes.forEach((stroke) => drawStroke(ctx, stroke, canvas.width, canvas.height));
    };

    render();
    window.addEventListener('resize', render);
    return () => window.removeEventListener('resize', render);
  }, [strokes, currentStroke, isActive]);

  const drawStroke = (
    ctx: CanvasRenderingContext2D,
    stroke: TelestratorStroke,
    w: number,
    h: number
  ) => {
    if (stroke.points.length === 0) return;

    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const start = { x: stroke.points[0].x * w, y: stroke.points[0].y * h };
    const end = {
      x: stroke.points[stroke.points.length - 1].x * w,
      y: stroke.points[stroke.points.length - 1].y * h,
    };

    if (stroke.tool === 'freehand') {
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      stroke.points.forEach((pt) => ctx.lineTo(pt.x * w, pt.y * h));
      ctx.stroke();
    } else if (stroke.tool === 'arrow') {
      const angle = Math.atan2(end.y - start.y, end.x - start.x);
      const headLen = 16;

      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();

      // Arrowhead
      ctx.beginPath();
      ctx.moveTo(end.x, end.y);
      ctx.lineTo(
        end.x - headLen * Math.cos(angle - Math.PI / 6),
        end.y - headLen * Math.sin(angle - Math.PI / 6)
      );
      ctx.lineTo(
        end.x - headLen * Math.cos(angle + Math.PI / 6),
        end.y - headLen * Math.sin(angle + Math.PI / 6)
      );
      ctx.closePath();
      ctx.fill();
    } else if (stroke.tool === 'circle') {
      const radius = Math.hypot(end.x - start.x, end.y - start.y);
      ctx.beginPath();
      ctx.arc(start.x, start.y, radius, 0, 2 * Math.PI);
      ctx.stroke();
    } else if (stroke.tool === 'screen') {
      // Basketball Screen Symbol (Line + perpendicular T-bar at end)
      const angle = Math.atan2(end.y - start.y, end.x - start.x);
      const barHalf = 14;

      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(
        end.x - barHalf * Math.cos(angle + Math.PI / 2),
        end.y - barHalf * Math.sin(angle + Math.PI / 2)
      );
      ctx.lineTo(
        end.x + barHalf * Math.cos(angle + Math.PI / 2),
        end.y + barHalf * Math.sin(angle + Math.PI / 2)
      );
      ctx.stroke();
    }
  };

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Number(((e.clientX - rect.left) / rect.width).toFixed(4)),
      y: Number(((e.clientY - rect.top) / rect.height).toFixed(4)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isActive) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormalizedPoint(e);
    setCurrentStroke({ tool, color, points: [pt] });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!currentStroke || !isActive) return;
    const pt = getNormalizedPoint(e);
    setCurrentStroke((prev) =>
      prev ? { ...prev, points: [...prev.points, pt] } : null
    );
  };

  const handlePointerUp = () => {
    if (!currentStroke) return;
    setStrokes((prev) => [...prev, currentStroke]);
    setCurrentStroke(null);
  };

  const handleSave = async () => {
    setSaving(true);
    await onSave({
      timestamp: initialData?.timestamp ?? currentTime,
      strokes,
    });
    setSaving(false);
    onClose();
  };

  if (!isActive && strokes.length === 0) return null;

  return (
    <div className={`absolute inset-0 z-20 ${isActive ? 'pointer-events-auto' : 'pointer-events-none'}`}>
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={`w-full h-full touch-none ${isActive ? 'cursor-crosshair' : ''}`}
      />

      {/* Floating Toolbar (Only visible when editing) */}
      {isActive && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-slate-900/95 border border-slate-700 px-3 py-2 rounded-xl shadow-xl flex items-center gap-2">
          {/* Shape Tools */}
          <button
            type="button"
            onClick={() => setTool('arrow')}
            title="Cut / Pass Arrow"
            className={`p-1.5 rounded-lg ${tool === 'arrow' ? 'bg-orange-500 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setTool('screen')}
            title="Screen (T-Bar)"
            className={`p-1.5 rounded-lg ${tool === 'screen' ? 'bg-orange-500 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <Minus className="w-4 h-4 rotate-90" />
          </button>
          <button
            type="button"
            onClick={() => setTool('circle')}
            title="Highlight Player"
            className={`p-1.5 rounded-lg ${tool === 'circle' ? 'bg-orange-500 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <Circle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setTool('freehand')}
            title="Freehand"
            className={`p-1.5 rounded-lg ${tool === 'freehand' ? 'bg-orange-500 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <MousePointer2 className="w-4 h-4" />
          </button>

          <div className="h-5 w-px bg-slate-700 mx-1" />

          {/* Color Swatches */}
          {['#f97316', '#10b981', '#ef4444', '#facc15'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              style={{ backgroundColor: c }}
              className={`w-5 h-5 rounded-full border-2 ${color === c ? 'border-white scale-110' : 'border-transparent'}`}
            />
          ))}

          <div className="h-5 w-px bg-slate-700 mx-1" />

          {/* Undo & Clear */}
          <button
            type="button"
            onClick={() => setStrokes((prev) => prev.slice(0, -1))}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg"
            title="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setStrokes([])}
            className="p-1.5 text-slate-300 hover:text-rose-400 hover:bg-slate-800 rounded-lg"
            title="Clear All"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <div className="h-5 w-px bg-slate-700 mx-1" />

          {/* Save & Exit */}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Frame'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-white px-2 py-1.5"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}