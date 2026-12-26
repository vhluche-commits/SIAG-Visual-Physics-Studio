import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Code2,
  Download,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { FighterPhysicsConfig } from '../types/studio';
import {
  ArenaFighterSimState,
  CombatImpulseType,
  applyCombatImpulse,
  buildGodotFighterPhysicsJson,
  createInitialFighterSim,
  stepFighterPhysics,
} from '../engine/godotFighterPhysics';
import { downloadTextFile } from '../utils/exportPack';

interface GodotFighterPhysicsToolProps {
  config: FighterPhysicsConfig;
  onChange: (next: FighterPhysicsConfig) => void;
}

export const GodotFighterPhysicsTool: React.FC<GodotFighterPhysicsToolProps> = ({
  config,
  onChange,
}) => {
  const [showJson, setShowJson] = useState<boolean>(false);
  const [hudStats, setHudStats] = useState<{
    z: number;
    y: number;
    vz: number;
    vy: number;
    grounded: boolean;
    hitstop: boolean;
    wallSplats: number;
    event: string;
  }>({
    z: 0.8,
    y: 0,
    vz: 0,
    vy: 0,
    grounded: true,
    hitstop: false,
    wallSplats: 0,
    event: 'Pronto in posizione neutrale (minY = 0.00 m)',
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<ArenaFighterSimState>(createInitialFighterSim());
  const cfgRef = useRef<FighterPhysicsConfig>(config);
  cfgRef.current = config;

  const triggerImpulse = (type: CombatImpulseType) => {
    simRef.current = applyCombatImpulse(simRef.current, cfgRef.current, type);
  };

  const resetArena = () => {
    simRef.current = createInitialFighterSim();
  };

  // Fixed-feel 60Hz Godot CharacterBody3D physics arena renderer
  useEffect(() => {
    if (showJson) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      const cfg = cfgRef.current;

      simRef.current = stepFighterPhysics(simRef.current, cfg, dt);
      const sim = simRef.current;

      // Throttle React HUD readout updates to ~15Hz (never 60Hz setState)
      hudTimer += dt;
      if (hudTimer >= 0.066) {
        hudTimer = 0;
        setHudStats({
          z: sim.z,
          y: sim.y,
          vz: sim.vz,
          vy: sim.vy,
          grounded: sim.grounded,
          hitstop: sim.hitstopRemainingSec > 0,
          wallSplats: sim.wallSplatCount,
          event: sim.lastEvent,
        });
      }

      // Draw Godot 4.8 3D Arena Cross-Section (-Z left/forward to +Z right, +Y Up, minY = 0)
      const W = canvas.width;
      const H = canvas.height;
      ctx.fillStyle = '#080B10';
      ctx.fillRect(0, 0, W, H);

      const floorY = H - 56;
      const padX = 52;
      const usableW = W - padX * 2;
      const arenaSpan = Math.max(4, cfg.arenaRadiusM * 2);
      const ppmX = usableW / arenaSpan;
      const ppmY = Math.min(ppmX, 72);

      // Map Godot Z (-arenaRadiusM .. +arenaRadiusM) -> canvas X (left = -Z wall, right = +Z wall)
      const toX = (z: number) => padX + ((z + cfg.arenaRadiusM) / arenaSpan) * usableW;
      const toY = (y: number) => floorY - y * ppmY;

      // Meter grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let zm = -Math.floor(cfg.arenaRadiusM); zm <= Math.floor(cfg.arenaRadiusM); zm += 1) {
        const gx = toX(zm);
        ctx.beginPath();
        ctx.moveTo(gx, 28);
        ctx.lineTo(gx, floorY);
        ctx.stroke();
      }
      for (let ym = 1; ym <= 4; ym += 1) {
        const gy = toY(ym);
        if (gy > 24) {
          ctx.beginPath();
          ctx.moveTo(padX, gy);
          ctx.lineTo(W - padX, gy);
          ctx.stroke();
        }
      }

      // Arena industrial walls (-Z and +Z boundaries)
      ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
      ctx.fillRect(padX - 16, 28, 16, floorY - 28);
      ctx.fillRect(W - padX, 28, 16, floorY - 28);
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padX, 28);
      ctx.lineTo(padX, floorY);
      ctx.moveTo(W - padX, 28);
      ctx.lineTo(W - padX, floorY);
      ctx.stroke();

      // Floor plane minY = 0.00 m
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(padX - 16, floorY);
      ctx.lineTo(W - padX + 16, floorY);
      ctx.stroke();

      // Axis annotations
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(`PARETE -Z (-${cfg.arenaRadiusM.toFixed(1)} m)`, padX + 6, 44);
      ctx.fillText(`PARETE +Z (+${cfg.arenaRadiusM.toFixed(1)} m)`, W - padX - 140, 44);
      ctx.fillStyle = '#F59E0B';
      ctx.fillText('SUOLO ARENA · minY = 0.00 m (Godot CharacterBody3D)', padX, floorY + 24);
      ctx.fillStyle = '#22D3EE';
      ctx.fillText('← Direzione Knockback (-Z Forward)', W - padX - 245, floorY + 24);

      // Trajectory trail
      if (sim.trail.length > 1) {
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        sim.trail.forEach((pt, idx) => {
          const px = toX(pt.z);
          const py = toY(pt.y);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      // Draw CapsuleShape3D Fighter Dummy (grounded accurately at y = sim.y -> feet touch floorY when y = 0)
      const capX = toX(sim.z);
      const capBottomY = toY(sim.y);
      const capH = cfg.capsuleHeightM * ppmY;
      const capR = Math.max(10, cfg.capsuleRadiusM * ppmX);
      const capTopY = capBottomY - capH;

      const isHitstop = sim.hitstopRemainingSec > 0;
      ctx.save();
      ctx.fillStyle = isHitstop
        ? 'rgba(245, 158, 11, 0.48)'
        : sim.airborneHitstun
          ? 'rgba(239, 68, 68, 0.3)'
          : 'rgba(34, 211, 238, 0.22)';
      ctx.strokeStyle = isHitstop ? '#FBBF24' : sim.airborneHitstun ? '#EF4444' : '#22D3EE';
      ctx.lineWidth = 2.5;

      // Capsule silhouette
      const cylTop = capTopY + capR;
      const cylBot = Math.max(cylTop, capBottomY - capR);
      ctx.beginPath();
      ctx.arc(capX, cylTop, capR, Math.PI, 0, false);
      ctx.lineTo(capX + capR, cylBot);
      ctx.arc(capX, cylBot, capR, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Center of mass dot & velocity vector
      const comY = (capTopY + capBottomY) * 0.5;
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(capX, comY, 3.5, 0, Math.PI * 2);
      ctx.fill();

      if (Math.hypot(sim.vz, sim.vy) > 0.25) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(capX, comY);
        ctx.lineTo(capX + sim.vz * 7, comY - sim.vy * 7);
        ctx.stroke();
      }

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillText(
        isHitstop ? 'HITSTOP!' : `Capsule ${cfg.capsuleHeightM.toFixed(2)}m`,
        capX - 38,
        capTopY - 8,
      );
      ctx.restore();

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [showJson]);

  const physicsJson = useMemo(
    () => JSON.stringify(buildGodotFighterPhysicsJson(config), null, 2),
    [config],
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-100">
            Godot 4.8 3D Arena Fighter Physics
          </h2>
          <p className="text-xs text-slate-400">
            Calibrazione <span className="font-mono text-cyan-300">CharacterBody3D</span> &amp; <span className="font-mono text-amber-300">CapsuleShape3D</span> (Y-Up, -Z Forward, minY = 0 m) per knockback, juggle e wall-splat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            {showJson ? 'Torna all\'Arena 3D' : 'Ispeziona JSON'}
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile(physicsJson, 'fighter_physics.json')}
            className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            Esporta fighter_physics.json
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left: Live 3D Arena Physics Cross-Section & Impulse Triggers */}
        <div className="dark-glass-panel flex flex-col gap-3 rounded-xl p-4 xl:col-span-8">
          {/* Combat Impulse Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => triggerImpulse('base_hit')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 hover:border-amber-500/50 hover:text-amber-300 transition-colors"
              >
                <Swords className="h-3.5 w-3.5" />
                Colpo Base
              </button>
              <button
                type="button"
                onClick={() => triggerImpulse('launcher')}
                className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Launcher (Juggle)
              </button>
              <button
                type="button"
                onClick={() => triggerImpulse('guard_break_wall')}
                className="inline-flex items-center gap-1.5 rounded-md border border-red-500/50 bg-red-500/20 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/30 transition-colors"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Guard Break (Wall Splat)
              </button>
              <button
                type="button"
                onClick={() => triggerImpulse('substitution_l1')}
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 transition-colors"
              >
                <Zap className="h-3.5 w-3.5" />
                Sostituzione L1
              </button>
            </div>

            <button
              type="button"
              onClick={resetArena}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          {showJson ? (
            <pre className="max-h-[400px] overflow-auto rounded-lg border border-slate-800 bg-[#06080D] p-3.5 font-mono text-[11px] leading-relaxed text-slate-200">
              {physicsJson}
            </pre>
          ) : (
            <canvas
              ref={canvasRef}
              width={760}
              height={370}
              data-testid="godot-physics-canvas"
              className="aspect-[760/370] w-full rounded-lg border border-slate-800 bg-[#080B10]"
            />
          )}

          {/* Live Godot 4.8 Telemetry Strip */}
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-800/80 bg-slate-950/80 p-3 font-mono text-xs tabular-nums sm:grid-cols-4">
            <div>
              <span className="block text-[10px] text-slate-400">POSIZIONE (Z / Y)</span>
              <span className="text-slate-100">
                {hudStats.z.toFixed(2)}m · {hudStats.y.toFixed(2)}m
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-400">VELOCITÀ (Vz / Vy)</span>
              <span className="text-amber-300">
                {hudStats.vz.toFixed(1)} · {hudStats.vy.toFixed(1)} m/s
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-400">STATO CORPO</span>
              <span className={hudStats.hitstop ? 'text-amber-400' : hudStats.grounded ? 'text-emerald-400' : 'text-cyan-300'}>
                {hudStats.hitstop ? 'HITSTOP' : hudStats.grounded ? 'A TERRA (minY=0)' : 'IN ARIA'}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-400">WALL SPLAT</span>
              <span className="text-red-300">{hudStats.wallSplats} impatti</span>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-md border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-xs text-slate-300">
            <Activity className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <span>{hudStats.event}</span>
          </div>
        </div>

        {/* Right: CharacterBody3D & CapsuleShape3D Sliders */}
        <div className="dark-glass-panel flex flex-col gap-3 rounded-xl p-4 xl:col-span-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
            Parametri CharacterBody3D
          </span>

          {[
            {
              label: 'gravity_mps2 (m/s²)',
              val: config.gravityMps2,
              min: 9.8,
              max: 42,
              step: 0.5,
              fmt: (v: number) => v.toFixed(1),
              set: (v: number) => onChange({ ...config, gravityMps2: v }),
            },
            {
              label: 'juggle_gravity_scale',
              val: config.juggleGravityScale,
              min: 0.6,
              max: 2.0,
              step: 0.05,
              fmt: (v: number) => `${v.toFixed(2)}×`,
              set: (v: number) => onChange({ ...config, juggleGravityScale: v }),
            },
            {
              label: 'ground_friction_mps2',
              val: config.groundFrictionMps2,
              min: 5,
              max: 45,
              step: 1,
              fmt: (v: number) => v.toFixed(0),
              set: (v: number) => onChange({ ...config, groundFrictionMps2: v }),
            },
            {
              label: 'fighter_mass_kg (kg)',
              val: config.fighterMassKg,
              min: 50,
              max: 140,
              step: 2,
              fmt: (v: number) => `${v.toFixed(0)} kg`,
              set: (v: number) => onChange({ ...config, fighterMassKg: v }),
            },
            {
              label: 'wall_bounce_restitution',
              val: config.wallBounceRestitution,
              min: 0,
              max: 0.95,
              step: 0.05,
              fmt: (v: number) => v.toFixed(2),
              set: (v: number) => onChange({ ...config, wallBounceRestitution: v }),
            },
            {
              label: 'floor_bounce_restitution',
              val: config.floorBounceRestitution,
              min: 0,
              max: 0.8,
              step: 0.04,
              fmt: (v: number) => v.toFixed(2),
              set: (v: number) => onChange({ ...config, floorBounceRestitution: v }),
            },
            {
              label: 'hitstop_frames_heavy (60fps)',
              val: config.hitstopFramesHeavy,
              min: 0,
              max: 20,
              step: 1,
              fmt: (v: number) => `${v}f`,
              set: (v: number) => onChange({ ...config, hitstopFramesHeavy: v }),
            },
            {
              label: 'arena_radius_m (metri)',
              val: config.arenaRadiusM,
              min: 3.5,
              max: 12,
              step: 0.5,
              fmt: (v: number) => `±${v.toFixed(1)} m`,
              set: (v: number) => onChange({ ...config, arenaRadiusM: v }),
            },
          ].map((item) => (
            <label key={item.label} className="flex flex-col gap-1">
              <span className="flex items-center justify-between font-mono text-[11px] text-slate-300">
                <span>{item.label}</span>
                <span className="tabular-nums text-amber-300">{item.fmt(item.val)}</span>
              </span>
              <input
                type="range"
                min={item.min}
                max={item.max}
                step={item.step}
                value={item.val}
                onChange={(e) => item.set(Number(e.target.value))}
                className="studio-slider w-full"
              />
            </label>
          ))}

          <div className="flex flex-col gap-2.5 border-t border-slate-800/80 pt-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              CapsuleShape3D (minY = 0.00 m)
            </span>
            <label className="flex flex-col gap-1">
              <span className="flex items-center justify-between font-mono text-[11px] text-slate-300">
                <span>capsule_radius_m</span>
                <span className="tabular-nums text-cyan-300">{config.capsuleRadiusM.toFixed(2)} m</span>
              </span>
              <input
                type="range"
                min={0.22}
                max={0.65}
                step={0.02}
                value={config.capsuleRadiusM}
                onChange={(e) => onChange({ ...config, capsuleRadiusM: Number(e.target.value) })}
                className="studio-slider w-full"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="flex items-center justify-between font-mono text-[11px] text-slate-300">
                <span>capsule_height_m</span>
                <span className="tabular-nums text-cyan-300">{config.capsuleHeightM.toFixed(2)} m</span>
              </span>
              <input
                type="range"
                min={1.4}
                max={2.3}
                step={0.04}
                value={config.capsuleHeightM}
                onChange={(e) => onChange({ ...config, capsuleHeightM: Number(e.target.value) })}
                className="studio-slider w-full"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
