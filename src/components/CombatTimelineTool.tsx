import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Download,
  Pause,
  Play,
  Plus,
  Shield,
  Swords,
} from 'lucide-react';
import {
  CanonicalMoveTag,
  CombatMoveData,
  GodotBoxVolume,
} from '../types/studio';
import {
  CANONICAL_TAG_META,
  COMBAT_FPS,
  buildCombatTimingsJson,
  clampVolumeMinY,
  getFramePhase,
  getTotalFrames,
  getVolumeMinY,
  isFrameInWindow,
} from '../engine/combatTimingEngine';
import { downloadTextFile } from '../utils/exportPack';

interface CombatTimelineToolProps {
  moves: CombatMoveData[];
  onChange: (moves: CombatMoveData[]) => void;
}

const CANONICAL_TAGS: CanonicalMoveTag[] = [
  'base',
  'guard_break',
  'special_sp',
  'jankie_link',
  'substitution_l1',
];

const PLAYBACK_SPEEDS = [1, 0.5, 0.25] as const;

export const CombatTimelineTool: React.FC<CombatTimelineToolProps> = ({
  moves,
  onChange,
}) => {
  const [selectedId, setSelectedId] = useState<string>(moves[0]?.id ?? '');
  const [currentFrame, setCurrentFrame] = useState<number>(1);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<(typeof PLAYBACK_SPEEDS)[number]>(1);
  const [showJson, setShowJson] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeMove = useMemo(
    () => moves.find((m) => m.id === selectedId) ?? moves[0],
    [moves, selectedId],
  );

  const totalFrames = activeMove ? getTotalFrames(activeMove) : 1;
  const clampedFrame = Math.min(Math.max(1, currentFrame), totalFrames);
  const currentPhase = activeMove ? getFramePhase(activeMove, clampedFrame) : 'startup';
  const inCancel = activeMove ? isFrameInWindow(clampedFrame, activeMove.cancelWindow) : false;
  const inInvuln = activeMove ? isFrameInWindow(clampedFrame, activeMove.invulnWindow) : false;

  // 60 FPS deterministic playback loop
  useEffect(() => {
    if (!playing || !activeMove) return;
    const intervalMs = Math.max(16, Math.round(1000 / (COMBAT_FPS * speed)));
    const id = window.setInterval(() => {
      setCurrentFrame((prev) => (prev >= totalFrames ? 1 : prev + 1));
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [playing, speed, totalFrames, activeMove]);

  const updateActiveMove = (patch: Partial<CombatMoveData>) => {
    if (!activeMove) return;
    onChange(
      moves.map((m) => (m.id === activeMove.id ? { ...m, ...patch } : m)),
    );
  };

  const updateVolume = (
    kind: 'hitbox' | 'hurtbox',
    axis: 'x' | 'y' | 'z',
    field: 'center' | 'size',
    val: number,
  ) => {
    if (!activeMove) return;
    const prevVol = activeMove[kind];
    const nextRaw: GodotBoxVolume = {
      center: { ...prevVol.center },
      size: { ...prevVol.size },
    };
    nextRaw[field][axis] = val;
    const clamped = clampVolumeMinY(nextRaw);
    updateActiveMove({ [kind]: clamped });
  };

  const handleDuplicateMove = () => {
    if (!activeMove) return;
    const copy: CombatMoveData = {
      ...activeMove,
      id: `move_${Date.now().toString(36)}`,
      name: `${activeMove.name} (Copia)`,
      cancelWindow: { ...activeMove.cancelWindow },
      invulnWindow: { ...activeMove.invulnWindow },
      hitbox: {
        center: { ...activeMove.hitbox.center },
        size: { ...activeMove.hitbox.size },
      },
      hurtbox: {
        center: { ...activeMove.hurtbox.center },
        size: { ...activeMove.hurtbox.size },
      },
    };
    onChange([...moves, copy]);
    setSelectedId(copy.id);
    setCurrentFrame(1);
  };

  const handleAddMove = () => {
    const fresh: CombatMoveData = {
      id: `move_${Date.now().toString(36)}`,
      name: 'Nuova Mossa 60fps',
      inputNotation: '5M',
      tag: 'base',
      startupFrames: 9,
      activeFrames: 4,
      recoveryFrames: 14,
      onHitAdvantage: 5,
      onBlockAdvantage: -2,
      damage: 75,
      hitstopFrames: 6,
      spDelta: 8,
      jpGain: 10,
      cancelWindow: { startFrame: 10, endFrame: 18 },
      invulnWindow: { startFrame: 0, endFrame: 0 },
      hitbox: {
        center: { x: 0, y: 1.15, z: -1.05 },
        size: { x: 0.6, y: 0.48, z: 0.85 },
      },
      hurtbox: {
        center: { x: 0, y: 0.9, z: 0 },
        size: { x: 0.7, y: 1.8, z: 0.65 },
      },
    };
    onChange([...moves, fresh]);
    setSelectedId(fresh.id);
    setCurrentFrame(1);
  };

  // Draw Godot 4.8 Coordinate Space Visualizer (Side View -Z Forward / +Y Up + Top-Down X/Z)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeMove) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Background
    ctx.fillStyle = '#090C11';
    ctx.fillRect(0, 0, W, H);

    // Split panel: Left 62% Side View (-Z Forward, +Y Up), Right 38% Top-Down (X, -Z)
    const splitX = Math.round(W * 0.62);

    // --- LEFT: SIDE VIEW (Godot -Z Forward rightwards, +Y Up) ---
    const groundY = H - 36;
    const originX = 115;
    const ppm = 88; // pixels per meter

    // Grid lines every 0.5m
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let m = -1; m <= 3.5; m += 0.5) {
      const gx = originX + m * ppm;
      if (gx > 12 && gx < splitX - 10) {
        ctx.beginPath();
        ctx.moveTo(gx, 18);
        ctx.lineTo(gx, groundY);
        ctx.stroke();
      }
    }
    for (let my = 0.5; my <= 2.5; my += 0.5) {
      const gy = groundY - my * ppm;
      ctx.beginPath();
      ctx.moveTo(16, gy);
      ctx.lineTo(splitX - 16, gy);
      ctx.stroke();
    }

    // Floor plane Y = 0.00m
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, groundY);
    ctx.lineTo(splitX - 16, groundY);
    ctx.stroke();

    // Axis markers
    ctx.fillStyle = '#94A3B8';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillText('VISTA LATERALE (Godot +Y Up, -Z Forward)', 18, 20);
    ctx.fillStyle = '#F59E0B';
    ctx.fillText('minY = 0.00 m', 18, groundY + 18);
    ctx.fillStyle = '#22D3EE';
    ctx.fillText('-Z Forward →', splitX - 106, groundY + 18);

    // Coordinate mapper: forward = -z (positive right)
    const mapSide = (z: number, y: number) => ({
      x: originX + -z * ppm,
      y: groundY - y * ppm,
    });

    // Hurtbox (Cyan)
    const hb = clampVolumeMinY(activeMove.hurtbox);
    const hbTopLeft = mapSide(hb.center.z + hb.size.z / 2, hb.center.y + hb.size.y / 2);
    const hbW = hb.size.z * ppm;
    const hbH = hb.size.y * ppm;
    ctx.fillStyle = inInvuln ? 'rgba(16, 185, 129, 0.22)' : 'rgba(34, 211, 238, 0.16)';
    ctx.strokeStyle = inInvuln ? '#10B981' : '#22D3EE';
    ctx.lineWidth = 2;
    ctx.fillRect(hbTopLeft.x, hbTopLeft.y, hbW, hbH);
    ctx.strokeRect(hbTopLeft.x, hbTopLeft.y, hbW, hbH);

    // Stylized silhouette anchor inside hurtbox (not a 3D mesh, just fighting-game reference dummy)
    const figX = originX;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(figX, groundY - 1.56 * ppm, 11, 0, Math.PI * 2);
    ctx.moveTo(figX, groundY - 1.44 * ppm);
    ctx.lineTo(figX, groundY - 0.85 * ppm);
    ctx.moveTo(figX, groundY - 0.85 * ppm);
    ctx.lineTo(figX - 14, groundY);
    ctx.moveTo(figX, groundY - 0.85 * ppm);
    ctx.lineTo(figX + 16, groundY);
    ctx.stroke();

    // Hitbox (Red when Active, Amber/dashed when Startup/Recovery)
    const atk = clampVolumeMinY(activeMove.hitbox);
    const atkTopLeft = mapSide(atk.center.z + atk.size.z / 2, atk.center.y + atk.size.y / 2);
    const atkW = atk.size.z * ppm;
    const atkH = atk.size.y * ppm;
    const isHitActive = currentPhase === 'active';

    ctx.save();
    if (!isHitActive) ctx.setLineDash([5, 4]);
    ctx.fillStyle = isHitActive ? 'rgba(239, 68, 68, 0.36)' : 'rgba(239, 68, 68, 0.08)';
    ctx.strokeStyle = isHitActive ? '#EF4444' : 'rgba(239, 68, 68, 0.55)';
    ctx.lineWidth = isHitActive ? 2.5 : 1.5;
    ctx.fillRect(atkTopLeft.x, atkTopLeft.y, atkW, atkH);
    ctx.strokeRect(atkTopLeft.x, atkTopLeft.y, atkW, atkH);
    ctx.restore();

    // Labels on boxes
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = inInvuln ? '#34D399' : '#67E8F9';
    ctx.fillText(inInvuln ? 'HURTBOX (I-FRAMES)' : 'HURTBOX', hbTopLeft.x + 4, hbTopLeft.y + 13);
    ctx.fillStyle = isHitActive ? '#FCA5A5' : '#94A3B8';
    ctx.fillText(
      isHitActive ? 'HITBOX [ACTIVE]' : `HITBOX (${currentPhase.toUpperCase()})`,
      atkTopLeft.x + 4,
      atkTopLeft.y - 5,
    );

    // Divider
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(splitX, 10);
    ctx.lineTo(splitX, H - 10);
    ctx.stroke();

    // --- RIGHT: TOP-DOWN VIEW (X horizontal, -Z upward) ---
    const topCenterX = splitX + (W - splitX) * 0.5;
    const topOriginY = H - 62;
    const ppmTop = 64;

    ctx.fillStyle = '#94A3B8';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillText('PIANTA TOP-DOWN (X / -Z)', splitX + 14, 20);

    // Crosshairs
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.beginPath();
    ctx.moveTo(splitX + 14, topOriginY);
    ctx.lineTo(W - 14, topOriginY);
    ctx.moveTo(topCenterX, 34);
    ctx.lineTo(topCenterX, H - 24);
    ctx.stroke();

    // Hurtbox top-down
    ctx.fillStyle = inInvuln ? 'rgba(16, 185, 129, 0.22)' : 'rgba(34, 211, 238, 0.16)';
    ctx.strokeStyle = inInvuln ? '#10B981' : '#22D3EE';
    ctx.lineWidth = 2;
    ctx.fillRect(
      topCenterX + (hb.center.x - hb.size.x / 2) * ppmTop,
      topOriginY + (hb.center.z - hb.size.z / 2) * ppmTop,
      hb.size.x * ppmTop,
      hb.size.z * ppmTop,
    );
    ctx.strokeRect(
      topCenterX + (hb.center.x - hb.size.x / 2) * ppmTop,
      topOriginY + (hb.center.z - hb.size.z / 2) * ppmTop,
      hb.size.x * ppmTop,
      hb.size.z * ppmTop,
    );

    // Hitbox top-down
    ctx.save();
    if (!isHitActive) ctx.setLineDash([4, 4]);
    ctx.fillStyle = isHitActive ? 'rgba(239, 68, 68, 0.36)' : 'rgba(239, 68, 68, 0.1)';
    ctx.strokeStyle = isHitActive ? '#EF4444' : 'rgba(239, 68, 68, 0.55)';
    ctx.lineWidth = 2;
    ctx.fillRect(
      topCenterX + (atk.center.x - atk.size.x / 2) * ppmTop,
      topOriginY + (atk.center.z - atk.size.z / 2) * ppmTop,
      atk.size.x * ppmTop,
      atk.size.z * ppmTop,
    );
    ctx.strokeRect(
      topCenterX + (atk.center.x - atk.size.x / 2) * ppmTop,
      topOriginY + (atk.center.z - atk.size.z / 2) * ppmTop,
      atk.size.x * ppmTop,
      atk.size.z * ppmTop,
    );
    ctx.restore();

    ctx.fillStyle = '#22D3EE';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillText('↑ -Z Forward', topCenterX - 36, 44);
  }, [activeMove, currentPhase, inInvuln]);

  const jsonPreview = useMemo(
    () => JSON.stringify(buildCombatTimingsJson(moves), null, 2),
    [moves],
  );

  if (!activeMove) return null;

  const phaseStyle =
    currentPhase === 'startup'
      ? 'text-yellow-300 bg-yellow-500/15 border-yellow-500/40'
      : currentPhase === 'active'
        ? 'text-red-300 bg-red-500/20 border-red-500/50'
        : 'text-blue-300 bg-blue-500/15 border-blue-500/40';

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-100">
            Combat Timing &amp; Hitbox Timeline (60 FPS)
          </h2>
          <p className="text-xs text-slate-400">
            Frame Data Bar allineata a TrainingComboDrill · 5 tag canonici · Volumi Godot 4.8 in metri (Y-Up, -Z Forward, minY = 0).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAddMove}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-500/50 hover:text-amber-300 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Nuova Mossa
          </button>
          <button
            type="button"
            onClick={handleDuplicateMove}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 transition-colors"
          >
            <Copy className="h-3.5 w-3.5" />
            Duplica
          </button>
          <button
            type="button"
            onClick={() => setShowJson((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
              showJson
                ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                : 'border-slate-700/80 bg-slate-900/90 text-slate-300 hover:text-white'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            {showJson ? 'Vista Volumi 3D' : 'Ispeziona JSON'}
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile(jsonPreview, 'combat_timings.json')}
            className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            Esporta combat_timings.json
          </button>
        </div>
      </div>

      {/* Moveset Selector Strip (all 5 canonical tags visible at a glance) */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {moves.map((m) => {
          const meta = CANONICAL_TAG_META[m.tag];
          const selected = m.id === activeMove.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setSelectedId(m.id);
                setCurrentFrame(1);
              }}
              className={`flex shrink-0 flex-col gap-1 rounded-lg border px-3 py-2 text-left transition-colors ${
                selected
                  ? 'border-amber-500/60 bg-amber-500/12 text-white'
                  : 'border-slate-800/90 bg-slate-950/70 text-slate-300 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold">{m.name}</span>
                <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${meta.colorClass}`}>
                  {meta.label}
                </span>
              </div>
              <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400 tabular-nums">
                <span>{m.inputNotation}</span>
                <span>·</span>
                <span className="text-yellow-400">S:{m.startupFrames}</span>
                <span className="text-red-400">A:{m.activeFrames}</span>
                <span className="text-blue-400">R:{m.recoveryFrames}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left: TrainingComboDrill Frame Data Bar + Godot Coordinate Space Visualizer */}
        <div className="flex flex-col gap-4 xl:col-span-8">
          {/* 60 FPS TrainingComboDrill Frame Data Bar */}
          <div className="dark-glass-panel flex flex-col gap-3 rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={playing ? 'Pausa timeline 60 FPS' : 'Riproduci timeline 60 FPS'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors"
                >
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setCurrentFrame((f) => (f <= 1 ? totalFrames : f - 1));
                  }}
                  aria-label="Frame precedente"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setCurrentFrame((f) => (f >= totalFrames ? 1 : f + 1));
                  }}
                  aria-label="Frame successivo"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>

                <div className="ml-1 inline-flex rounded-md border border-slate-800 bg-slate-950/80 p-0.5 font-mono text-[11px]">
                  {PLAYBACK_SPEEDS.map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSpeed(sp)}
                      className={`rounded px-2 py-1 transition-colors ${
                        speed === sp
                          ? 'bg-slate-800 text-cyan-300'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {sp}×
                    </button>
                  ))}
                </div>
              </div>

              {/* Current Frame Telemetry */}
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
                <span className="rounded border border-slate-700/80 bg-slate-950 px-2.5 py-1 text-slate-100">
                  F {String(clampedFrame).padStart(2, '0')} / {totalFrames} ({Math.round((clampedFrame / COMBAT_FPS) * 1000)} ms)
                </span>
                <span className={`rounded border px-2 py-1 font-semibold uppercase ${phaseStyle}`}>
                  {currentPhase}
                </span>
                {inCancel && (
                  <span className="rounded border border-cyan-500/50 bg-cyan-500/15 px-2 py-1 text-cyan-300">
                    CANCEL
                  </span>
                )}
                {inInvuln && (
                  <span className="rounded border border-emerald-500/50 bg-emerald-500/15 px-2 py-1 text-emerald-300">
                    I-FRAMES
                  </span>
                )}
              </div>
            </div>

            {/* Frame Data Bar Tracks */}
            <div className="flex flex-col gap-1.5 overflow-x-auto pb-1">
              {/* Primary Phase Track: Startup (Yellow) / Active (Red) / Recovery (Blue) */}
              <div className="flex items-center gap-2">
                <span className="w-16 shrink-0 font-mono text-[10px] uppercase text-slate-400">
                  Fasi 60f
                </span>
                <div
                  className="grid flex-1 gap-[2px]"
                  style={{ gridTemplateColumns: `repeat(${totalFrames}, minmax(10px, 1fr))` }}
                >
                  {Array.from({ length: totalFrames }, (_, idx) => {
                    const f = idx + 1;
                    const phase = getFramePhase(activeMove, f);
                    const isCurrent = f === clampedFrame;
                    const bg =
                      phase === 'startup'
                        ? 'bg-yellow-500/85 hover:bg-yellow-400'
                        : phase === 'active'
                          ? 'bg-red-500/90 hover:bg-red-400'
                          : 'bg-blue-500/80 hover:bg-blue-400';
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => {
                          setPlaying(false);
                          setCurrentFrame(f);
                        }}
                        aria-label={`Frame ${f} (${phase})`}
                        title={`Frame ${f} · ${phase.toUpperCase()}`}
                        className={`h-7 rounded-[2px] transition-transform ${bg} ${
                          isCurrent ? 'ring-2 ring-white scale-y-110 z-10' : 'opacity-85'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Cancel Window Track */}
              <div className="flex items-center gap-2">
                <span className="w-16 shrink-0 font-mono text-[10px] uppercase text-cyan-400">
                  Cancel
                </span>
                <div
                  className="grid flex-1 gap-[2px]"
                  style={{ gridTemplateColumns: `repeat(${totalFrames}, minmax(10px, 1fr))` }}
                >
                  {Array.from({ length: totalFrames }, (_, idx) => {
                    const f = idx + 1;
                    const on = isFrameInWindow(f, activeMove.cancelWindow);
                    return (
                      <div
                        key={f}
                        className={`h-2.5 rounded-[1px] ${
                          on ? 'bg-cyan-400/90' : 'bg-slate-800/70'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Invulnerability (i-frames) Track */}
              <div className="flex items-center gap-2">
                <span className="w-16 shrink-0 font-mono text-[10px] uppercase text-emerald-400">
                  i-frames
                </span>
                <div
                  className="grid flex-1 gap-[2px]"
                  style={{ gridTemplateColumns: `repeat(${totalFrames}, minmax(10px, 1fr))` }}
                >
                  {Array.from({ length: totalFrames }, (_, idx) => {
                    const f = idx + 1;
                    const on = isFrameInWindow(f, activeMove.invulnWindow);
                    return (
                      <div
                        key={f}
                        className={`h-2.5 rounded-[1px] ${
                          on ? 'bg-emerald-400/90' : 'bg-slate-800/70'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* TrainingComboDrill Color Legend & Summary Metrics */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-2.5 text-[11px]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-xs bg-yellow-500" />
                  Startup ({activeMove.startupFrames}f)
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-xs bg-red-500" />
                  Active ({activeMove.activeFrames}f)
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-xs bg-blue-500" />
                  Recovery ({activeMove.recoveryFrames}f)
                </span>
              </div>
              <div className="flex items-center gap-3 font-mono tabular-nums text-slate-300">
                <span>On Hit: {activeMove.onHitAdvantage >= 0 ? `+${activeMove.onHitAdvantage}` : activeMove.onHitAdvantage}f</span>
                <span>On Block: {activeMove.onBlockAdvantage >= 0 ? `+${activeMove.onBlockAdvantage}` : activeMove.onBlockAdvantage}f</span>
                <span>DMG: {activeMove.damage}</span>
              </div>
            </div>
          </div>

          {/* Godot 3D Volume Visualizer OR JSON Inspector */}
          {showJson ? (
            <div className="dark-glass-panel flex flex-col gap-2 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-cyan-300">
                  combat_timings.json (Godot 4.8 · 60 FPS)
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {moves.length} mosse configurate
                </span>
              </div>
              <pre className="max-h-[320px] overflow-auto rounded-lg border border-slate-800 bg-slate-950/90 p-3 font-mono text-[11px] leading-relaxed text-slate-200">
                {jsonPreview}
              </pre>
            </div>
          ) : (
            <div className="dark-glass-panel flex flex-col gap-2 rounded-xl p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <span className="text-xs font-semibold text-slate-200">
                  Proiezione Volumi Hitbox / Hurtbox (Metri · Godot 4.8)
                </span>
                <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-slate-400">
                  <span>
                    Hitbox minY:{' '}
                    <strong className="text-amber-300">
                      {getVolumeMinY(activeMove.hitbox).toFixed(2)} m
                    </strong>
                  </span>
                  <span>
                    Hurtbox minY:{' '}
                    <strong className="text-cyan-300">
                      {getVolumeMinY(activeMove.hurtbox).toFixed(2)} m
                    </strong>
                  </span>
                </div>
              </div>
              <canvas
                ref={canvasRef}
                width={760}
                height={290}
                data-testid="combat-volume-canvas"
                className="aspect-[760/290] w-full rounded-lg border border-slate-800/90"
              />
            </div>
          )}
        </div>

        {/* Right: Move Parameters & Godot 3D Box Volume Editor */}
        <div className="dark-glass-panel flex flex-col gap-4 rounded-xl p-4 xl:col-span-4">
          {/* Identity & Canonical Tag */}
          <div className="grid grid-cols-1 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Nome Mossa</span>
              <input
                type="text"
                value={activeMove.name}
                onChange={(e) => updateActiveMove({ name: e.target.value })}
                className="rounded-md border border-slate-700/80 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-500/70 focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-slate-400">Notazione Input</span>
                <input
                  type="text"
                  value={activeMove.inputNotation}
                  onChange={(e) => updateActiveMove({ inputNotation: e.target.value })}
                  className="rounded-md border border-slate-700/80 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-amber-500/70 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-slate-400">Tag Canonico</span>
                <select
                  value={activeMove.tag}
                  onChange={(e) => updateActiveMove({ tag: e.target.value as CanonicalMoveTag })}
                  className="rounded-md border border-slate-700/80 bg-slate-950 px-2 py-1.5 font-mono text-xs text-amber-300 focus:border-amber-500/70 focus:outline-none"
                >
                  {CANONICAL_TAGS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {/* Frame Counts (Startup / Active / Recovery) */}
          <div className="flex flex-col gap-2 border-t border-slate-800/80 pt-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Frame Data (60 FPS)
            </span>
            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-yellow-400">Startup</span>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={activeMove.startupFrames}
                  onChange={(e) =>
                    updateActiveMove({ startupFrames: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-red-400">Active</span>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={activeMove.activeFrames}
                  onChange={(e) =>
                    updateActiveMove({ activeFrames: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-blue-400">Recovery</span>
                <input
                  type="number"
                  min={1}
                  max={45}
                  value={activeMove.recoveryFrames}
                  onChange={(e) =>
                    updateActiveMove({ recoveryFrames: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">On Hit</span>
                <input
                  type="number"
                  min={-30}
                  max={40}
                  value={activeMove.onHitAdvantage}
                  onChange={(e) => updateActiveMove({ onHitAdvantage: Number(e.target.value) || 0 })}
                  className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">On Block</span>
                <input
                  type="number"
                  min={-30}
                  max={30}
                  value={activeMove.onBlockAdvantage}
                  onChange={(e) => updateActiveMove({ onBlockAdvantage: Number(e.target.value) || 0 })}
                  className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">Hitstop (f)</span>
                <input
                  type="number"
                  min={0}
                  max={24}
                  value={activeMove.hitstopFrames}
                  onChange={(e) =>
                    updateActiveMove({ hitstopFrames: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">Danno</span>
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={activeMove.damage}
                  onChange={(e) =>
                    updateActiveMove({ damage: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-amber-300">SP Delta</span>
                <input
                  type="number"
                  min={-100}
                  max={100}
                  value={activeMove.spDelta}
                  onChange={(e) => updateActiveMove({ spDelta: Number(e.target.value) || 0 })}
                  className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-cyan-300">JP Gain</span>
                <input
                  type="number"
                  min={-100}
                  max={100}
                  value={activeMove.jpGain}
                  onChange={(e) => updateActiveMove({ jpGain: Number(e.target.value) || 0 })}
                  className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                />
              </label>
            </div>
          </div>

          {/* Cancel & i-frames Windows */}
          <div className="grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-3">
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold text-cyan-300">Cancel (f inizio–fine)</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={totalFrames}
                  aria-label="Cancel frame inizio"
                  value={activeMove.cancelWindow.startFrame}
                  onChange={(e) =>
                    updateActiveMove({
                      cancelWindow: {
                        ...activeMove.cancelWindow,
                        startFrame: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                />
                <input
                  type="number"
                  min={0}
                  max={totalFrames}
                  aria-label="Cancel frame fine"
                  value={activeMove.cancelWindow.endFrame}
                  onChange={(e) =>
                    updateActiveMove({
                      cancelWindow: {
                        ...activeMove.cancelWindow,
                        endFrame: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold text-emerald-300">i-frames (0 = off)</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={totalFrames}
                  aria-label="Invulnerabilità frame inizio"
                  value={activeMove.invulnWindow.startFrame}
                  onChange={(e) =>
                    updateActiveMove({
                      invulnWindow: {
                        ...activeMove.invulnWindow,
                        startFrame: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                />
                <input
                  type="number"
                  min={0}
                  max={totalFrames}
                  aria-label="Invulnerabilità frame fine"
                  value={activeMove.invulnWindow.endFrame}
                  onChange={(e) =>
                    updateActiveMove({
                      invulnWindow: {
                        ...activeMove.invulnWindow,
                        endFrame: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                />
              </div>
            </div>
          </div>

          {/* Hitbox & Hurtbox 3D Volumes in Meters */}
          <div className="flex flex-col gap-2.5 border-t border-slate-800/80 pt-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-red-300">
              <Swords className="h-3.5 w-3.5" />
              Hitbox 3D (metri · -Z Forward)
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['x', 'y', 'z'] as const).map((ax) => (
                <label key={`hb-c-${ax}`} className="flex flex-col gap-0.5">
                  <span className="font-mono text-[10px] text-slate-400">pos.{ax}</span>
                  <input
                    type="number"
                    step={0.05}
                    value={activeMove.hitbox.center[ax]}
                    onChange={(e) => updateVolume('hitbox', ax, 'center', Number(e.target.value) || 0)}
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                  />
                </label>
              ))}
              {(['x', 'y', 'z'] as const).map((ax) => (
                <label key={`hb-s-${ax}`} className="flex flex-col gap-0.5">
                  <span className="font-mono text-[10px] text-slate-400">size.{ax}</span>
                  <input
                    type="number"
                    step={0.05}
                    min={0.1}
                    value={activeMove.hitbox.size[ax]}
                    onChange={(e) => updateVolume('hitbox', ax, 'size', Number(e.target.value) || 0.1)}
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                  />
                </label>
              ))}
            </div>

            <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
              <Shield className="h-3.5 w-3.5" />
              Hurtbox 3D (metri · minY ≥ 0)
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['x', 'y', 'z'] as const).map((ax) => (
                <label key={`hurt-c-${ax}`} className="flex flex-col gap-0.5">
                  <span className="font-mono text-[10px] text-slate-400">pos.{ax}</span>
                  <input
                    type="number"
                    step={0.05}
                    value={activeMove.hurtbox.center[ax]}
                    onChange={(e) => updateVolume('hurtbox', ax, 'center', Number(e.target.value) || 0)}
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                  />
                </label>
              ))}
              {(['x', 'y', 'z'] as const).map((ax) => (
                <label key={`hurt-s-${ax}`} className="flex flex-col gap-0.5">
                  <span className="font-mono text-[10px] text-slate-400">size.{ax}</span>
                  <input
                    type="number"
                    step={0.05}
                    min={0.1}
                    value={activeMove.hurtbox.size[ax]}
                    onChange={(e) => updateVolume('hurtbox', ax, 'size', Number(e.target.value) || 0.1)}
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
