import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Code2,
  Copy,
  Check,
  Download,
  FileJson,
  Flame,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  GodotEmissionShape,
  GodotVfxConfig,
  GodotVfxPresetId,
} from '../types/studio';
import {
  PreviewParticle,
  PreviewRing,
  buildGodotVfxPresetsJson,
  generateGodotShaderCode,
  sampleRampColor,
  sampleScaleCurve,
  spawnGodotPreviewParticles,
  stepGodotPreviewParticles,
} from '../engine/godotVfxEngine';
import { downloadTextFile } from '../utils/exportPack';

interface GodotVfxLabToolProps {
  activePreset: GodotVfxPresetId;
  allPresets: Record<GodotVfxPresetId, GodotVfxConfig>;
  onSelectPreset: (id: GodotVfxPresetId) => void;
  onUpdatePreset: (id: GodotVfxPresetId, next: GodotVfxConfig) => void;
}

type VfxViewTab = 'preview' | 'gdshader' | 'json';

const PRESET_ORDER: GodotVfxPresetId[] = [
  'hit_spark_light',
  'hit_spark_heavy',
  'guard_break_shockwave',
  'jankie_link_aura',
  'special_sp_trail',
  'substitution_l1_flash',
  'ui_dark_glass_glitch',
];

const EMISSION_SHAPES: GodotEmissionShape[] = ['POINT', 'SPHERE', 'RING', 'BOX'];

export const GodotVfxLabTool: React.FC<GodotVfxLabToolProps> = ({
  activePreset,
  allPresets,
  onSelectPreset,
  onUpdatePreset,
}) => {
  const [viewTab, setViewTab] = useState<VfxViewTab>('preview');
  const [copied, setCopied] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<PreviewParticle[]>([]);
  const ringsRef = useRef<PreviewRing[]>([]);
  const configRef = useRef<GodotVfxConfig>(allPresets[activePreset]);

  const cfg = allPresets[activePreset];
  configRef.current = cfg;

  const gdshaderCode = useMemo(() => generateGodotShaderCode(cfg), [cfg]);
  const vfxJsonCode = useMemo(
    () => JSON.stringify(buildGodotVfxPresetsJson(activePreset, allPresets), null, 2),
    [activePreset, allPresets],
  );

  const updateCfg = (patch: Partial<GodotVfxConfig>) => {
    onUpdatePreset(activePreset, { ...cfg, ...patch });
  };

  const triggerBurstAt = (cx: number, cy: number) => {
    const current = configRef.current;
    const count = Math.max(8, Math.round(current.amount * Math.max(0.35, current.explosiveness)));
    particlesRef.current = [
      ...particlesRef.current.slice(-260),
      ...spawnGodotPreviewParticles(current, cx, cy, count),
    ];
    if (current.shockwaveRing) {
      ringsRef.current.push({
        x: cx,
        y: cy,
        age: 0,
        lifetime: Math.max(0.28, current.lifetime * 0.85),
        maxRadius: current.presetId === 'guard_break_shockwave' ? 155 : 105,
      });
    }
  };

  // Reset particles on preset change and trigger immediate visual burst
  useEffect(() => {
    particlesRef.current = [];
    ringsRef.current = [];
    const canvas = canvasRef.current;
    if (canvas) {
      triggerBurstAt(canvas.width * 0.5, canvas.height * 0.54);
    }
  }, [activePreset]);

  // Real-time 60fps dark-backdrop VFX & Dark Glass CRT Glitch preview loop
  useEffect(() => {
    if (viewTab !== 'preview') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let emitAcc = 0;
    let autoPulseAcc = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      const cur = configRef.current;
      const W = canvas.width;
      const H = canvas.height;
      const tSec = now * 0.001;

      if (cur.shaderType === 'canvas_item') {
        // Live Dark Glass Industrial UI Glitch Shader Preview
        ctx.fillStyle = '#06080D';
        ctx.fillRect(0, 0, W, H);

        // Background arena silhouette grid
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.07)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx < W; gx += 36) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, H);
          ctx.stroke();
        }
        for (let gy = 0; gy < H; gy += 36) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(W, gy);
          ctx.stroke();
        }

        const panelX = 82;
        const panelY = 58;
        const panelW = W - 164;
        const panelH = H - 116;

        // Glitch slice shift
        const glitchActive = Math.sin(tSec * 14) > 0.35;
        const shift = glitchActive ? (Math.sin(tSec * 73) * 14 * cur.distortionStrength) : 0;

        // Chromatic RGB ghost layers
        ctx.save();
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.45 * cur.distortionStrength})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(panelX - shift, panelY, panelW, panelH);

        ctx.strokeStyle = `rgba(34, 211, 238, ${0.55 * cur.distortionStrength})`;
        ctx.strokeRect(panelX + shift, panelY, panelW, panelH);

        // Core dark glass panel
        ctx.fillStyle = 'rgba(13, 18, 26, 0.86)';
        ctx.fillRect(panelX, panelY, panelW, panelH);
        ctx.strokeStyle = cur.colorRamp[0].color;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(panelX, panelY, panelW, panelH);

        // Simulated HUD Telemetry inside Dark Glass Terminal
        ctx.font = 'bold 16px "JetBrains Mono", monospace';
        ctx.fillStyle = cur.colorRamp[0].color;
        ctx.fillText('THE SLAUGHTER~OUT!? // GODOT 4.8 HUD', panelX + 24 + shift * 0.4, panelY + 42);

        ctx.font = '12px "JetBrains Mono", monospace';
        ctx.fillStyle = '#CBD5E1';
        ctx.fillText('SHADER: ui_dark_glass_glitch.gdshader (canvas_item)', panelX + 24, panelY + 72);
        ctx.fillStyle = cur.colorRamp[1].color;
        ctx.fillText('JANKIE LINK: JP 100 [PRONTO]   ·   SP METER: 85%', panelX + 24, panelY + 102);

        // Simulated JP & SP Bars
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(panelX + 24, panelY + 124, panelW - 48, 16);
        ctx.fillStyle = cur.colorRamp[0].color;
        ctx.fillRect(panelX + 24, panelY + 124, (panelW - 48) * 0.88, 16);

        ctx.fillStyle = '#1E293B';
        ctx.fillRect(panelX + 24, panelY + 154, panelW - 48, 12);
        ctx.fillStyle = cur.colorRamp[1].color;
        ctx.fillRect(panelX + 24, panelY + 154, (panelW - 48) * 0.65, 12);

        // Horizontal glitch tear bars
        const bands = Math.max(2, Math.round(cur.distortionStrength * 9));
        for (let b = 0; b < bands; b++) {
          const seed = Math.sin(tSec * 22 + b * 17.3);
          if (seed > 0.45) {
            const by = panelY + ((b * 41 + Math.floor(tSec * 90)) % (panelH - 12));
            const bh = 3 + (b % 4) * 2;
            ctx.fillStyle = b % 2 === 0 ? 'rgba(34, 211, 238, 0.24)' : 'rgba(245, 158, 11, 0.24)';
            ctx.fillRect(panelX + seed * 18, by, panelW - 20, bh);
          }
        }

        // CRT Scanlines scaled by scanlineDensity
        const step = Math.max(2, Math.round(620 / Math.max(40, cur.scanlineDensity)));
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        for (let sy = 0; sy < H; sy += step) {
          ctx.fillRect(0, sy, W, 1);
        }
        ctx.restore();
      } else {
        // 3D Spatial Combat VFX Preview on Deep Anthracite Canvas
        ctx.fillStyle = 'rgba(6, 8, 13, 0.34)';
        ctx.fillRect(0, 0, W, H);

        // Perspective combat floor grid for spatial reference
        const cx = W * 0.5;
        const cy = H * 0.54;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(40, H - 46);
        ctx.lineTo(W - 40, H - 46);
        ctx.stroke();

        // Emitter origin motion for Speciale SP trail
        let emitX = cx;
        let emitY = cy;
        if (cur.presetId === 'special_sp_trail') {
          emitX = cx + Math.cos(tSec * 3.8) * 145;
          emitY = cy + Math.sin(tSec * 7.6) * 52;
        }

        // Continuous vs One-Shot burst scheduler
        if (cur.oneShot) {
          autoPulseAcc += dt;
          if (autoPulseAcc >= Math.max(0.75, cur.lifetime + 0.45)) {
            autoPulseAcc = 0;
            triggerBurstAt(cx, cy);
          }
        } else {
          const rate = Math.max(6, cur.amount / Math.max(0.15, cur.lifetime));
          emitAcc += rate * dt;
          const spawnNow = Math.floor(emitAcc);
          if (spawnNow > 0) {
            emitAcc -= spawnNow;
            particlesRef.current = [
              ...particlesRef.current.slice(-300),
              ...spawnGodotPreviewParticles(cur, emitX, emitY, spawnNow),
            ];
          }
          if (cur.shockwaveRing) {
            autoPulseAcc += dt;
            if (autoPulseAcc > 0.72) {
              autoPulseAcc = 0;
              ringsRef.current.push({
                x: cx,
                y: cy + 16,
                age: 0,
                lifetime: 0.65,
                maxRadius: 96,
              });
            }
          }
        }

        particlesRef.current = stepGodotPreviewParticles(
          particlesRef.current,
          cur,
          emitX,
          emitY,
          dt,
        );

        // Advance shockwave rings
        ringsRef.current = ringsRef.current
          .map((r) => ({ ...r, age: r.age + dt }))
          .filter((r) => r.age < r.lifetime);

        ctx.save();
        ctx.globalCompositeOperation = cur.additiveBlend ? 'lighter' : 'source-over';

        // Render shockwave rings
        for (const ring of ringsRef.current) {
          const prog = ring.age / ring.lifetime;
          const rad = 12 + prog * ring.maxRadius;
          const ramp = sampleRampColor(cur, prog);
          ctx.strokeStyle = ramp.css;
          ctx.globalAlpha = Math.max(0, (1 - prog) * 0.9);
          ctx.lineWidth = Math.max(1.5, (1 - prog) * 8);
          ctx.beginPath();
          ctx.ellipse(
            ring.x,
            ring.y,
            rad,
            cur.presetId === 'jankie_link_aura' ? rad * 0.42 : rad,
            0,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }

        // Render PS2 stylized particles (angular hit sparks, diamond shards, energy embers)
        for (const p of particlesRef.current) {
          const t = Math.max(0, Math.min(1, p.age / p.lifetime));
          const { css, alpha } = sampleRampColor(cur, t);
          const sc = sampleScaleCurve(cur.scaleCurve, t);
          const baseRadius = Math.max(2, sc * 7.5);
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
          ctx.fillStyle = css;

          ctx.save();
          ctx.translate(p.x, p.y);
          if (cur.presetId === 'hit_spark_light' || cur.presetId === 'hit_spark_heavy') {
            const velAngle = Math.atan2(p.vy, p.vx);
            ctx.rotate(velAngle);
            // Crisp PS2 elongated hit-spark shard
            ctx.beginPath();
            ctx.moveTo(baseRadius * 2.4, 0);
            ctx.lineTo(0, baseRadius * 0.55);
            ctx.lineTo(-baseRadius * 1.4, 0);
            ctx.lineTo(0, -baseRadius * 0.55);
            ctx.closePath();
            ctx.fill();
          } else if (cur.presetId === 'jankie_link_aura' || cur.presetId === 'substitution_l1_flash') {
            ctx.rotate(p.rot);
            ctx.fillRect(-baseRadius * 0.5, -baseRadius * 1.4, baseRadius, baseRadius * 2.8);
          } else {
            ctx.rotate(p.rot);
            ctx.beginPath();
            ctx.moveTo(0, -baseRadius);
            ctx.lineTo(baseRadius, 0);
            ctx.lineTo(0, baseRadius);
            ctx.lineTo(-baseRadius, 0);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.restore();

        // Subtle label bottom-left
        ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.fillText(
          `Clicca sul canvas per testare l'impatto · GPUParticles3D (${cur.amount} part. · ${cur.shaderType})`,
          14,
          H - 14,
        );
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [viewTab, activePreset]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    triggerBurstAt(x, y);
  };

  const handleCopyActiveCode = async () => {
    const text = viewTab === 'json' ? vfxJsonCode : gdshaderCode;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-100">
            Godot 4.8 VFX &amp; .gdshader Lab
          </h2>
          <p className="text-xs text-slate-400">
            Effetti PS2 di combattimento &amp; UI Dark Glass · Export nativo <span className="font-mono text-cyan-300">.gdshader</span> (<span className="font-mono">spatial</span> / <span className="font-mono">canvas_item</span>) e <span className="font-mono text-amber-300">vfx_presets.json</span> 1:1 su GPUParticles3D.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadTextFile(gdshaderCode, cfg.shaderFileName, 'text/plain')}
            className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            Esporta {cfg.shaderFileName}
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile(vfxJsonCode, 'vfx_presets.json')}
            className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition-colors"
          >
            <FileJson className="h-3.5 w-3.5" />
            Esporta vfx_presets.json
          </button>
        </div>
      </div>

      {/* 7 Combat & UI Preset Selector Strip */}
      <div className="flex flex-wrap gap-1.5">
        {PRESET_ORDER.map((id) => {
          const item = allPresets[id];
          const active = id === activePreset;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectPreset(id)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-200 font-semibold'
                  : 'border-slate-800 bg-slate-950/75 text-slate-300 hover:border-slate-600'
              }`}
            >
              <span>{item.name}</span>
              <span className="font-mono text-[10px] text-slate-400">
                {item.shaderType === 'canvas_item' ? 'UI' : '3D'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left: Live Canvas / .gdshader / vfx_presets.json */}
        <div className="dark-glass-panel flex flex-col gap-3 rounded-xl p-3 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
            <div role="tablist" aria-label="Vista VFX Godot" className="flex gap-1">
              <button
                type="button"
                role="tab"
                aria-selected={viewTab === 'preview'}
                onClick={() => setViewTab('preview')}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewTab === 'preview'
                    ? 'bg-slate-800 text-amber-300 border border-amber-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                Anteprima Live
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewTab === 'gdshader'}
                onClick={() => setViewTab('gdshader')}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewTab === 'gdshader'
                    ? 'bg-slate-800 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                Codice .gdshader
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewTab === 'json'}
                onClick={() => setViewTab('json')}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewTab === 'json'
                    ? 'bg-slate-800 text-amber-300 border border-amber-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <FileJson className="h-3.5 w-3.5" />
                vfx_presets.json
              </button>
            </div>

            <div className="flex items-center gap-2">
              {viewTab === 'preview' && cfg.shaderType === 'spatial' && (
                <button
                  type="button"
                  onClick={() => {
                    const c = canvasRef.current;
                    if (c) triggerBurstAt(c.width * 0.5, c.height * 0.54);
                  }}
                  className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Emetti Impulso
                </button>
              )}
              {viewTab !== 'preview' && (
                <button
                  type="button"
                  onClick={handleCopyActiveCode}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 hover:border-slate-500"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copiato' : 'Copia'}
                </button>
              )}
            </div>
          </div>

          {viewTab === 'preview' ? (
            <canvas
              ref={canvasRef}
              width={760}
              height={420}
              data-testid="godot-vfx-canvas"
              onClick={handleCanvasClick}
              className="aspect-[760/420] w-full cursor-crosshair rounded-lg border border-slate-800 bg-[#06080D]"
            />
          ) : (
            <pre
              data-testid={viewTab === 'gdshader' ? 'gdshader-code-view' : 'vfx-json-view'}
              className="max-h-[440px] overflow-auto rounded-lg border border-slate-800 bg-[#06080D] p-3.5 font-mono text-[11px] leading-relaxed text-slate-200"
            >
              {viewTab === 'gdshader' ? gdshaderCode : vfxJsonCode}
            </pre>
          )}

          {/* Color Ramp & Scale Curve Summary Strip */}
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-800/80 bg-slate-950/75 p-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold text-slate-300">
                color_ramp (ParticleProcessMaterial)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {cfg.colorRamp.map((stop, idx) => (
                  <label key={idx} className="flex items-center gap-1.5 rounded border border-slate-800 bg-slate-900/90 px-2 py-1">
                    <input
                      type="color"
                      aria-label={`Colore stop ${idx + 1}`}
                      value={stop.color}
                      onChange={(e) => {
                        const nextRamp = [...cfg.colorRamp] as GodotVfxConfig['colorRamp'];
                        nextRamp[idx] = { ...stop, color: e.target.value };
                        updateCfg({ colorRamp: nextRamp });
                      }}
                      className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span className="font-mono text-[10px] text-slate-300">{stop.color}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold text-slate-300">
                scale_curve (Inizio · Metà · Fine)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['t=0.0', 't=0.5', 't=1.0'] as const).map((lbl, idx) => (
                  <label key={lbl} className="flex flex-col gap-0.5">
                    <span className="font-mono text-[10px] text-slate-400">{lbl}</span>
                    <input
                      type="number"
                      min={0}
                      max={3}
                      step={0.05}
                      value={cfg.scaleCurve[idx]}
                      onChange={(e) => {
                        const nextCurve = [...cfg.scaleCurve] as [number, number, number];
                        nextCurve[idx] = Math.max(0, Number(e.target.value) || 0);
                        updateCfg({ scaleCurve: nextCurve });
                      }}
                      className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: 1:1 GPUParticles3D, ParticleProcessMaterial & .gdshader Uniforms */}
        <div className="dark-glass-panel flex flex-col gap-4 rounded-xl p-4 xl:col-span-4">
          {/* GPUParticles3D & ParticleProcessMaterial */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                GPUParticles3D / ProcessMaterial
              </span>
              <span className="font-mono text-[10px] text-slate-400">{cfg.shaderType}</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">emission_shape</span>
                <select
                  value={cfg.emissionShape}
                  onChange={(e) =>
                    updateCfg({ emissionShape: e.target.value as GodotEmissionShape })
                  }
                  className="rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-xs text-slate-100"
                >
                  {EMISSION_SHAPES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs text-slate-200 mt-4">
                <span className="font-mono text-[11px]">one_shot</span>
                <input
                  type="checkbox"
                  checked={cfg.oneShot}
                  onChange={(e) => updateCfg({ oneShot: e.target.checked })}
                  className="h-4 w-4 accent-amber-500"
                />
              </label>
            </div>

            {[
              {
                label: 'amount',
                val: cfg.amount,
                min: 4,
                max: 160,
                step: 2,
                fmt: (v: number) => `${v}`,
                set: (v: number) => updateCfg({ amount: v }),
              },
              {
                label: 'lifetime (s)',
                val: cfg.lifetime,
                min: 0.15,
                max: 2.5,
                step: 0.05,
                fmt: (v: number) => `${v.toFixed(2)} s`,
                set: (v: number) => updateCfg({ lifetime: v }),
              },
              {
                label: 'explosiveness',
                val: cfg.explosiveness,
                min: 0,
                max: 1,
                step: 0.02,
                fmt: (v: number) => v.toFixed(2),
                set: (v: number) => updateCfg({ explosiveness: v }),
              },
              {
                label: 'initial_velocity_max (m/s)',
                val: cfg.initialVelocityMax,
                min: 0.5,
                max: 24,
                step: 0.5,
                fmt: (v: number) => `${v.toFixed(1)}`,
                set: (v: number) =>
                  updateCfg({
                    initialVelocityMax: v,
                    initialVelocityMin: Math.min(cfg.initialVelocityMin, v * 0.7),
                  }),
              },
              {
                label: 'gravity.y (m/s² · +Y Up)',
                val: cfg.gravity.y,
                min: -25,
                max: 12,
                step: 0.5,
                fmt: (v: number) => `${v.toFixed(1)}`,
                set: (v: number) => updateCfg({ gravity: { ...cfg.gravity, y: v } }),
              },
            ].map((s) => (
              <label key={s.label} className="flex flex-col gap-1">
                <span className="flex items-center justify-between font-mono text-[11px] text-slate-300">
                  <span>{s.label}</span>
                  <span className="tabular-nums text-amber-300">{s.fmt(s.val)}</span>
                </span>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={s.val}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </label>
            ))}
          </div>

          {/* .gdshader Uniform Controls */}
          <div className="flex flex-col gap-2.5 border-t border-slate-800/80 pt-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Uniforms .gdshader
            </span>

            {[
              {
                label: 'emission_energy',
                val: cfg.emissionEnergy,
                min: 0.5,
                max: 6.0,
                step: 0.1,
                fmt: (v: number) => v.toFixed(1),
                set: (v: number) => updateCfg({ emissionEnergy: v }),
              },
              {
                label: 'distortion_strength',
                val: cfg.distortionStrength,
                min: 0,
                max: 1,
                step: 0.02,
                fmt: (v: number) => v.toFixed(2),
                set: (v: number) => updateCfg({ distortionStrength: v }),
              },
              cfg.shaderType === 'canvas_item'
                ? {
                    label: 'scanline_density',
                    val: cfg.scanlineDensity,
                    min: 40,
                    max: 480,
                    step: 10,
                    fmt: (v: number) => `${v}`,
                    set: (v: number) => updateCfg({ scanlineDensity: v }),
                  }
                : {
                    label: 'fresnel_power',
                    val: cfg.fresnelPower,
                    min: 0.5,
                    max: 6.0,
                    step: 0.1,
                    fmt: (v: number) => v.toFixed(1),
                    set: (v: number) => updateCfg({ fresnelPower: v }),
                  },
              {
                label: 'ps2_dither_steps',
                val: cfg.ps2DitherSteps,
                min: 4,
                max: 32,
                step: 1,
                fmt: (v: number) => `${v}`,
                set: (v: number) => updateCfg({ ps2DitherSteps: v }),
              },
            ].map((u) => (
              <label key={u.label} className="flex flex-col gap-1">
                <span className="flex items-center justify-between font-mono text-[11px] text-slate-300">
                  <span>{u.label}</span>
                  <span className="tabular-nums text-cyan-300">{u.fmt(u.val)}</span>
                </span>
                <input
                  type="range"
                  min={u.min}
                  max={u.max}
                  step={u.step}
                  value={u.val}
                  onChange={(e) => u.set(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </label>
            ))}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <label className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-[11px] text-slate-200">
                <span className="font-mono">blend_add</span>
                <input
                  type="checkbox"
                  checked={cfg.additiveBlend}
                  onChange={(e) => updateCfg({ additiveBlend: e.target.checked })}
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>
              <label className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-[11px] text-slate-200">
                <span className="font-mono">shockwave</span>
                <input
                  type="checkbox"
                  checked={cfg.shockwaveRing}
                  onChange={(e) => updateCfg({ shockwaveRing: e.target.checked })}
                  className="h-4 w-4 accent-amber-500"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
