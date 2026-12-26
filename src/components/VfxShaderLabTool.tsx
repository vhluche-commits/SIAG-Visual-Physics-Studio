import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Code2,
  Copy,
  Download,
  Flame,
  Palette,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ColorPalette, VfxConfig, VfxPresetId } from '../types/studio';
import {
  Particle,
  ShockwaveRing,
  buildVfxPresetsJson,
  generateGlslShader,
  interpolateColor3,
  spawnParticles,
  stepParticles,
  syncVfxWithPalette,
} from '../engine/vfxEngine';
import { downloadTextFile } from '../utils/exportPack';

interface VfxShaderLabToolProps {
  activePresetId: VfxPresetId;
  vfxPresets: Record<VfxPresetId, VfxConfig>;
  palette: ColorPalette;
  onSelectPreset: (id: VfxPresetId) => void;
  onUpdatePreset: (id: VfxPresetId, next: VfxConfig) => void;
}

const PRESET_TABS: Array<{ id: VfxPresetId; label: string }> = [
  { id: 'esplosione', label: 'Esplosione' },
  { id: 'scia', label: 'Scia' },
  { id: 'aura_magica', label: 'Aura Magica' },
  { id: 'impatto', label: 'Impatto' },
];

export const VfxShaderLabTool: React.FC<VfxShaderLabToolProps> = ({
  activePresetId,
  vfxPresets,
  palette,
  onSelectPreset,
  onUpdatePreset,
}) => {
  const config = vfxPresets[activePresetId];
  const [viewMode, setViewMode] = useState<'canvas' | 'glsl'>('canvas');
  const [copiedGlsl, setCopiedGlsl] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef<VfxConfig>(config);
  configRef.current = config;

  const particlesRef = useRef<Particle[]>([]);
  const ringsRef = useRef<ShockwaveRing[]>([]);
  const emitterPosRef = useRef<{ x: number; y: number; pointerActive: boolean }>({
    x: 360,
    y: 230,
    pointerActive: false,
  });

  const glslCode = useMemo(() => generateGlslShader(config), [config]);
  const vfxJsonString = useMemo(
    () => JSON.stringify(buildVfxPresetsJson(config, vfxPresets), null, 2),
    [config, vfxPresets],
  );

  const triggerBurstAt = (x: number, y: number) => {
    const cfg = configRef.current;
    const burst = spawnParticles(cfg, x, y, cfg.burstCount);
    particlesRef.current = [...particlesRef.current.slice(-450), ...burst];
    if (cfg.shockwave) {
      ringsRef.current = [
        ...ringsRef.current.slice(-5),
        {
          x,
          y,
          age: 0,
          lifetime: Math.min(0.85, cfg.lifetime * 0.7),
          maxRadius: 90 + cfg.speed * 0.35,
        },
      ];
    }
  };

  // Trigger a fresh burst whenever switching preset
  useEffect(() => {
    const canvas = canvasRef.current;
    const cx = canvas ? canvas.width / 2 : 360;
    const cy = canvas ? canvas.height / 2 : 230;
    emitterPosRef.current.x = cx;
    emitterPosRef.current.y = cy;
    particlesRef.current = [];
    ringsRef.current = [];
    triggerBurstAt(cx, cy);
  }, [activePresetId]);

  // Live black-canvas particle simulation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let emitAccumulator = 0;
    let autoBurstTimer = 0;
    let orbitClock = 0;

    const renderLoop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      orbitClock += dt;

      const cfg = configRef.current;
      const w = canvas.width;
      const h = canvas.height;

      // Auto-motion for trail ("scia") when user is not dragging
      let ex = emitterPosRef.current.x;
      let ey = emitterPosRef.current.y;
      if (!emitterPosRef.current.pointerActive) {
        if (cfg.presetId === 'scia') {
          ex = w * 0.5 + Math.cos(orbitClock * 2.2) * (w * 0.24);
          ey = h * 0.5 + Math.sin(orbitClock * 4.4) * (h * 0.16);
        } else {
          ex = w * 0.5;
          ey = h * 0.5;
        }
      }

      // Emit particles continuously or on timed bursts
      if (cfg.continuous) {
        emitAccumulator += cfg.emissionRate * dt;
        const count = Math.floor(emitAccumulator);
        if (count > 0) {
          emitAccumulator -= count;
          const fresh = spawnParticles(cfg, ex, ey, Math.min(count, 20));
          particlesRef.current = [...particlesRef.current.slice(-520), ...fresh];
        }
      } else {
        autoBurstTimer += dt;
        const cadence = Math.max(0.95, cfg.lifetime + 0.35);
        if (autoBurstTimer >= cadence) {
          autoBurstTimer = 0;
          triggerBurstAt(ex, ey);
        }
      }

      particlesRef.current = stepParticles(particlesRef.current, cfg, ex, ey, dt);

      // Update shockwave rings
      ringsRef.current = ringsRef.current
        .map((r) => ({ ...r, age: r.age + dt }))
        .filter((r) => r.age < r.lifetime);

      // Pure black canvas background (#000000) with subtle motion persistence
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = cfg.presetId === 'scia' ? 'rgba(0, 0, 0, 0.24)' : 'rgba(0, 0, 0, 0.32)';
      ctx.fillRect(0, 0, w, h);

      // Subtle center reticle
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ex - 8, ey);
      ctx.lineTo(ex + 8, ey);
      ctx.moveTo(ex, ey - 8);
      ctx.lineTo(ex, ey + 8);
      ctx.stroke();

      // Render particles
      ctx.globalCompositeOperation = cfg.blendMode;
      for (let i = 0; i < particlesRef.current.length; i++) {
        const p = particlesRef.current[i];
        const t = p.age / Math.max(0.01, p.lifetime);
        const alpha = Math.max(0, 1 - t * t);
        const size = Math.max(0.5, p.sizeStart + (p.sizeEnd - p.sizeStart) * t);
        const color = interpolateColor3(cfg.colorStart, cfg.colorMid, cfg.colorEnd, t);

        ctx.save();
        ctx.globalAlpha = Math.min(1, alpha * cfg.glowIntensity);
        ctx.fillStyle = color;
        ctx.strokeStyle = color;

        if (cfg.shape === 'circle') {
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, size);
          grad.addColorStop(0, color);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, size * 1.35, 0, Math.PI * 2);
          ctx.fill();
        } else if (cfg.shape === 'spark') {
          ctx.lineWidth = Math.max(1.2, size * 0.28);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
          ctx.stroke();
        } else if (cfg.shape === 'diamond') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.beginPath();
          ctx.moveTo(0, -size);
          ctx.lineTo(size * 0.65, 0);
          ctx.lineTo(0, size);
          ctx.lineTo(-size * 0.65, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Render shockwave rings
      for (const ring of ringsRef.current) {
        const t = ring.age / ring.lifetime;
        const radius = 8 + ring.maxRadius * (1 - Math.pow(1 - t, 3));
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - t) * 0.75);
        ctx.strokeStyle = cfg.colorMid;
        ctx.lineWidth = Math.max(1, (1 - t) * 4);
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.globalCompositeOperation = 'source-over';
      rafId = requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const updateField = <K extends keyof VfxConfig>(key: K, value: VfxConfig[K]) => {
    onUpdatePreset(activePresetId, {
      ...config,
      [key]: value,
    });
  };

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>, isDown: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    emitterPosRef.current.x = x;
    emitterPosRef.current.y = y;
    if (isDown) {
      emitterPosRef.current.pointerActive = true;
      triggerBurstAt(x, y);
    }
  };

  const handleCopyGlsl = async () => {
    try {
      await navigator.clipboard.writeText(glslCode);
      setCopiedGlsl(true);
      setTimeout(() => setCopiedGlsl(false), 1800);
    } catch {
      // Clipboard might be restricted in headless mode
    }
  };

  return (
    <div className="grid h-full grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
      {/* Left/Center Live Black Canvas or GLSL Code */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">VFX &amp; Shader Lab</h2>
            <p className="text-xs text-slate-400">
              Anteprima live su canvas nero · Clicca o trascina per emettere particelle
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                downloadTextFile(vfxJsonString, 'vfx_presets.json')
              }
              className="flex items-center gap-1.5 rounded-md border border-[#263040] bg-[#141922] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Esporta vfx_presets.json</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  glslCode,
                  `vfx_${config.presetId}.glsl`,
                  'text/plain;charset=utf-8',
                )
              }
              className="flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Esporta GLSL</span>
            </button>
          </div>
        </div>

        {/* Preset Tabs + View Switch */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Preset effetti VFX"
            className="flex items-center gap-1 rounded-md border border-[#263040] bg-[#141922] p-1"
          >
            {PRESET_TABS.map((tab) => {
              const active = activePresetId === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectPreset(tab.id)}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#212B3B] text-amber-300'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 rounded-md border border-[#263040] bg-[#141922] p-1">
            <button
              type="button"
              onClick={() => setViewMode('canvas')}
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                viewMode === 'canvas'
                  ? 'bg-[#212B3B] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>Canvas Nero</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('glsl')}
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                viewMode === 'glsl'
                  ? 'bg-[#212B3B] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Codice GLSL</span>
            </button>
          </div>
        </div>

        {/* Main Stage */}
        <div className="relative flex flex-1 min-h-[430px] flex-col overflow-hidden rounded-lg border border-[#263040] bg-black">
          <canvas
            ref={canvasRef}
            width={760}
            height={460}
            data-testid="vfx-canvas"
            onPointerDown={(e) => handleCanvasPointer(e, true)}
            onPointerMove={(e) => {
              if (e.buttons > 0) handleCanvasPointer(e, false);
            }}
            onPointerUp={() => {
              emitterPosRef.current.pointerActive = false;
            }}
            onPointerLeave={() => {
              emitterPosRef.current.pointerActive = false;
            }}
            className={`h-full w-full cursor-crosshair object-contain ${
              viewMode === 'canvas' ? 'block' : 'hidden'
            }`}
          />

          {viewMode === 'glsl' && (
            <div className="flex flex-1 flex-col bg-[#090C10]">
              <div className="flex items-center justify-between border-b border-[#263040] bg-[#10151D] px-4 py-2 text-xs">
                <span className="font-mono text-slate-300">
                  vfx_{config.presetId}.glsl
                </span>
                <button
                  type="button"
                  onClick={handleCopyGlsl}
                  className="flex items-center gap-1.5 rounded border border-[#263040] bg-[#141922] px-2.5 py-1 text-xs text-slate-300 hover:text-white"
                >
                  <Copy className="h-3 w-3" />
                  <span>{copiedGlsl ? 'Copiato' : 'Copia Codice'}</span>
                </button>
              </div>
              <pre
                data-testid="glsl-code-view"
                className="flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-amber-100/90"
              >
                {glslCode}
              </pre>
            </div>
          )}

          {/* Bottom interactive trigger bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#263040] bg-[#10151D] px-4 py-2.5">
            <div className="text-xs font-mono text-slate-400 tabular-nums">
              {config.name} · {config.continuous ? `${config.emissionRate}/s` : `Burst ${config.burstCount}`} ·{' '}
              {config.blendMode === 'lighter' ? 'Additive' : 'Alpha'}
            </div>
            <button
              type="button"
              onClick={() => {
                const c = canvasRef.current;
                triggerBurstAt(c ? c.width / 2 : 380, c ? c.height / 2 : 230);
              }}
              className="flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-300 hover:bg-amber-500/25 whitespace-nowrap shrink-0"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Attiva Impulso</span>
            </button>
          </div>
        </div>
      </section>

      {/* Right Inspector Panel */}
      <aside className="flex flex-col gap-4 overflow-y-auto rounded-lg border border-[#263040] bg-[#141922] p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-200">
            Parametri Emettitore
          </span>
          <button
            type="button"
            onClick={() =>
              onUpdatePreset(activePresetId, syncVfxWithPalette(config, palette))
            }
            className="flex items-center gap-1 rounded border border-[#263040] bg-[#0D1117] px-2 py-1 text-[11px] font-medium text-slate-300 hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
          >
            <Palette className="h-3 w-3 text-amber-400" />
            <span>Usa Palette Studio</span>
          </button>
        </div>

        {/* Continuous vs One-Shot Burst */}
        <div className="grid grid-cols-2 gap-1.5 rounded-md border border-[#263040] bg-[#0D1117] p-1">
          <button
            type="button"
            onClick={() => updateField('continuous', true)}
            className={`rounded py-1 text-xs font-medium ${
              config.continuous ? 'bg-[#212B3B] text-amber-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            Continuo
          </button>
          <button
            type="button"
            onClick={() => updateField('continuous', false)}
            className={`rounded py-1 text-xs font-medium ${
              !config.continuous ? 'bg-[#212B3B] text-amber-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            Impulso (Burst)
          </button>
        </div>

        {/* Sliders */}
        <div className="space-y-3">
          {config.continuous ? (
            <SliderRow
              id="vfx-rate"
              label="Tasso Emissione"
              value={config.emissionRate}
              min={5}
              max={140}
              step={1}
              unit="/s"
              onChange={(v) => updateField('emissionRate', v)}
            />
          ) : (
            <SliderRow
              id="vfx-burst"
              label="Particelle per Impulso"
              value={config.burstCount}
              min={10}
              max={180}
              step={5}
              unit="pz"
              onChange={(v) => updateField('burstCount', v)}
            />
          )}

          <SliderRow
            id="vfx-life"
            label="Durata Vita"
            value={config.lifetime}
            min={0.2}
            max={3.0}
            step={0.05}
            unit="s"
            onChange={(v) => updateField('lifetime', v)}
          />

          <SliderRow
            id="vfx-speed"
            label="Velocità Iniziale"
            value={config.speed}
            min={10}
            max={500}
            step={5}
            unit="px/s"
            onChange={(v) => updateField('speed', v)}
          />

          <SliderRow
            id="vfx-spread"
            label="Angolo Dispersione"
            value={config.spreadAngle}
            min={10}
            max={360}
            step={5}
            unit="°"
            onChange={(v) => updateField('spreadAngle', v)}
          />

          <SliderRow
            id="vfx-size"
            label="Dimensione Iniziale"
            value={config.sizeStart}
            min={2}
            max={32}
            step={1}
            unit="px"
            onChange={(v) => updateField('sizeStart', v)}
          />

          <SliderRow
            id="vfx-gravity"
            label="Gravità Particelle"
            value={config.gravity}
            min={-300}
            max={600}
            step={10}
            unit="px/s²"
            onChange={(v) => updateField('gravity', v)}
          />

          <SliderRow
            id="vfx-turb"
            label="Turbolenza"
            value={config.turbulence}
            min={0}
            max={100}
            step={1}
            unit="%"
            onChange={(v) => updateField('turbulence', v)}
          />

          <SliderRow
            id="vfx-orbit"
            label="Vortice / Orbita"
            value={config.orbitStrength}
            min={0}
            max={100}
            step={1}
            unit="%"
            onChange={(v) => updateField('orbitStrength', v)}
          />
        </div>

        {/* Shape & Blend */}
        <div className="grid grid-cols-2 gap-3 border-t border-[#263040] pt-3">
          <div>
            <label htmlFor="vfx-shape" className="block text-[11px] text-slate-400">
              Forma Particella
            </label>
            <select
              id="vfx-shape"
              value={config.shape}
              onChange={(e) =>
                updateField('shape', e.target.value as VfxConfig['shape'])
              }
              className="mt-1 w-full rounded border border-[#263040] bg-[#0D1117] px-2 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
            >
              <option value="circle">Bagliore Radiale</option>
              <option value="spark">Scintilla Scia</option>
              <option value="diamond">Rombo Runico</option>
              <option value="ring">Anello</option>
            </select>
          </div>
          <div>
            <label htmlFor="vfx-blend" className="block text-[11px] text-slate-400">
              Blending
            </label>
            <select
              id="vfx-blend"
              value={config.blendMode}
              onChange={(e) =>
                updateField('blendMode', e.target.value as VfxConfig['blendMode'])
              }
              className="mt-1 w-full rounded border border-[#263040] bg-[#0D1117] px-2 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
            >
              <option value="lighter">Additive (Luminoso)</option>
              <option value="source-over">Alpha Standard</option>
            </select>
          </div>
        </div>

        {/* Color Gradient Stops */}
        <div className="border-t border-[#263040] pt-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-medium">Gradiente Colore</span>
            <label className="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={config.shockwave}
                onChange={(e) => updateField('shockwave', e.target.checked)}
                className="accent-amber-500"
              />
              <span>Onda d&apos;urto</span>
            </label>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { key: 'colorStart', label: 'Nucleo' },
                { key: 'colorMid', label: 'Corpo' },
                { key: 'colorEnd', label: 'Dissolvenza' },
              ] as const
            ).map((c) => (
              <label
                key={c.key}
                className="flex flex-col items-center gap-1 text-[10px] text-slate-400 cursor-pointer"
              >
                <input
                  type="color"
                  aria-label={`Colore VFX ${c.label}`}
                  value={config[c.key]}
                  onChange={(e) => updateField(c.key, e.target.value)}
                  className="h-7 w-full cursor-pointer rounded border border-[#263040] bg-transparent"
                />
                <span>{c.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-[#263040] bg-[#0D1117] px-3 py-2 text-[11px] text-slate-400">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>Uniform GLSL aggiornati in tempo reale con questi parametri.</span>
        </div>
      </aside>
    </div>
  );
};

interface SliderRowProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (val: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-xs">
      <label htmlFor={id} className="text-slate-300">
        {label}
      </label>
      <span className="font-mono tabular-nums text-amber-300">
        {Number.isInteger(step) ? value : value.toFixed(2)} {unit}
      </span>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="studio-slider w-full"
    />
  </div>
);
