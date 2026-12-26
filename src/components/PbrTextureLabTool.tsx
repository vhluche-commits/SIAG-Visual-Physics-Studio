import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Image as ImageIcon,
  Layers,
  RefreshCw,
  Sliders,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  PbrAssetCategory,
  PbrMaterialConfig,
  PbrResolution,
} from '../types/studio';
import {
  PBR_PATTERN_PRESETS,
  PS2_GRITTY_INDUSTRIAL_PALETTE,
  buildGodotPbrMaterialJson,
  detectPbrPatternFromPrompt,
  extractOrmChannelGrayscale,
  generatePs2PbrMaps,
  rgbaBufferToPngDataUrl,
} from '../engine/pbrTextureEngine';
import { PbrPreview3D, PreviewPrimitive } from './PbrPreview3D';
import { downloadDataUrl, downloadTextFile } from '../utils/exportPack';

interface PbrTextureLabToolProps {
  config: PbrMaterialConfig;
  onChange: (next: PbrMaterialConfig) => void;
}

type MapViewTab = 'preview3d' | 'albedo' | 'normal' | 'orm' | 'orm_r' | 'orm_g' | 'orm_b';

const MAP_TABS: Array<{ id: MapViewTab; label: string }> = [
  { id: 'preview3d', label: 'Anteprima 3D PBR' },
  { id: 'albedo', label: 'Albedo' },
  { id: 'normal', label: 'Normal (+Y)' },
  { id: 'orm', label: 'ORM (RGB)' },
  { id: 'orm_r', label: 'R: AO' },
  { id: 'orm_g', label: 'G: Rough' },
  { id: 'orm_b', label: 'B: Metal' },
];

const RESOLUTIONS: PbrResolution[] = [128, 256, 512];

const CATEGORIES: Array<{ id: PbrAssetCategory; label: string }> = [
  { id: 'texture', label: 'Texture Tileable' },
  { id: 'decal', label: 'Decal Arena' },
  { id: 'icon', label: 'Icona HUD / Mossa' },
];

const ACCENT_OPTIONS: Array<{
  key: PbrMaterialConfig['accentColorKey'];
  label: string;
  hex: string;
}> = [
  { key: 'warningAmber', label: 'Ambra', hex: PS2_GRITTY_INDUSTRIAL_PALETTE.warningAmber },
  { key: 'industrialRust', label: 'Ruggine', hex: PS2_GRITTY_INDUSTRIAL_PALETTE.industrialRust },
  { key: 'terminalCyan', label: 'Ciano', hex: PS2_GRITTY_INDUSTRIAL_PALETTE.terminalCyan },
  { key: 'oxidizedSteel', label: 'Acciaio', hex: PS2_GRITTY_INDUSTRIAL_PALETTE.oxidizedSteel },
];

export const PbrTextureLabTool: React.FC<PbrTextureLabToolProps> = ({
  config,
  onChange,
}) => {
  const [activeTab, setActiveTab] = useState<MapViewTab>('preview3d');
  const [primitive, setPrimitive] = useState<PreviewPrimitive>('sphere');
  const [lightAngleDeg, setLightAngleDeg] = useState<number>(42);
  const [roughnessMul, setRoughnessMul] = useState<number>(1.0);
  const [metallicMul, setMetallicMul] = useState<number>(1.0);
  const [normalPreviewScale, setNormalPreviewScale] = useState<number>(1.2);
  const [aiStatus, setAiStatus] = useState<{ loading: boolean; message: string | null }>({
    loading: false,
    message: null,
  });

  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const buffers = useMemo(() => generatePs2PbrMaps(config), [config]);

  const filteredPresets = useMemo(
    () => PBR_PATTERN_PRESETS.filter((p) => p.category === config.category),
    [config.category],
  );

  // Switch preview primitive cleanly when moving to decals/icons
  useEffect(() => {
    if (config.category !== 'texture' && primitive === 'sphere') {
      setPrimitive('plane');
    }
  }, [config.category, primitive]);

  // Draw active 2D map buffer when not in 3D preview tab
  useEffect(() => {
    if (activeTab === 'preview3d') return;
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    canvas.width = buffers.width;
    canvas.height = buffers.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let src = buffers.albedo;
    if (activeTab === 'normal') src = buffers.normalOpenGL;
    else if (activeTab === 'orm') src = buffers.orm;
    else if (activeTab === 'orm_r') src = extractOrmChannelGrayscale(buffers.orm, 0);
    else if (activeTab === 'orm_g') src = extractOrmChannelGrayscale(buffers.orm, 1);
    else if (activeTab === 'orm_b') src = extractOrmChannelGrayscale(buffers.orm, 2);

    ctx.putImageData(new ImageData(new Uint8ClampedArray(src), buffers.width, buffers.height), 0, 0);
  }, [activeTab, buffers]);

  const handleCategoryChange = (cat: PbrAssetCategory) => {
    const first = PBR_PATTERN_PRESETS.find((p) => p.category === cat);
    if (!first) return;
    onChange({
      ...config,
      category: cat,
      pattern: first.id,
      name: first.label,
      prompt: first.prompt,
      roughnessBase: first.roughnessBase,
      metallicBase: first.metallicBase,
      normalStrength: first.normalStrength,
      detailScale: first.detailScale,
      wearAmount: first.wearAmount,
      accentColorKey: first.accentColorKey,
    });
    if (cat !== 'texture') setPrimitive('plane');
  };

  const handlePresetSelect = (presetId: PbrMaterialConfig['pattern']) => {
    const preset = PBR_PATTERN_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onChange({
      ...config,
      category: preset.category,
      pattern: preset.id,
      name: preset.label,
      prompt: preset.prompt,
      roughnessBase: preset.roughnessBase,
      metallicBase: preset.metallicBase,
      normalStrength: preset.normalStrength,
      detailScale: preset.detailScale,
      wearAmount: preset.wearAmount,
      accentColorKey: preset.accentColorKey,
    });
  };

  const handleApplyPromptProcedural = () => {
    const match = detectPbrPatternFromPrompt(config.prompt, config.pattern);
    const nextSeed = (config.seed + 137) % 9999;
    if (!match) {
      onChange({ ...config, seed: nextSeed });
      return;
    }
    onChange({
      ...config,
      category: match.category,
      pattern: match.id,
      name: match.label,
      roughnessBase: match.roughnessBase,
      metallicBase: match.metallicBase,
      normalStrength: match.normalStrength,
      detailScale: match.detailScale,
      wearAmount: match.wearAmount,
      accentColorKey: match.accentColorKey,
      seed: nextSeed,
    });
    setAiStatus({
      loading: false,
      message: `Sintesi procedurale applicata: ${match.label} (${config.resolution}×${config.resolution}).`,
    });
  };

  const handleAiSynthesize = async () => {
    if (!config.prompt.trim()) {
      setAiStatus({ loading: false, message: 'Inserisci un prompt descrittivo prima della sintesi.' });
      return;
    }
    setAiStatus({ loading: true, message: null });
    try {
      const res = await fetch('/api/ai/pbr-preset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: config.prompt, category: config.category }),
      });
      const data = await res.json();
      if (!res.ok) {
        handleApplyPromptProcedural();
        setAiStatus({
          loading: false,
          message: data.error || 'Modalità procedurale PS2 applicata localmente.',
        });
        return;
      }
      const p = data.preset;
      onChange({
        ...config,
        name: typeof p.name === 'string' && p.name.trim() ? p.name.trim() : config.name,
        category: p.category || config.category,
        pattern: p.pattern || config.pattern,
        roughnessBase: Math.max(0.08, Math.min(0.98, Number(p.roughnessBase ?? config.roughnessBase))),
        metallicBase: Math.max(0, Math.min(1, Number(p.metallicBase ?? config.metallicBase))),
        wearAmount: Math.max(0, Math.min(1, Number(p.wearAmount ?? config.wearAmount))),
        gritPosterize: Math.max(0.1, Math.min(0.95, Number(p.gritPosterize ?? config.gritPosterize))),
        normalStrength: Math.max(0.4, Math.min(3.0, Number(p.normalStrength ?? config.normalStrength))),
        detailScale: Math.max(1, Math.min(8, Math.round(Number(p.detailScale ?? config.detailScale)))),
        accentColorKey: p.accentColorKey || config.accentColorKey,
        seed: (config.seed + 251) % 9999,
      });
      setAiStatus({ loading: false, message: `Preset AI calibrato: ${p.name}` });
    } catch {
      handleApplyPromptProcedural();
    }
  };

  const handleDownloadMap = (kind: 'albedo' | 'normal' | 'orm') => {
    const slug = config.name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    if (kind === 'albedo') {
      downloadDataUrl(
        rgbaBufferToPngDataUrl(buffers.albedo, buffers.width, buffers.height),
        `${slug}_albedo_${buffers.width}.png`,
      );
    } else if (kind === 'normal') {
      downloadDataUrl(
        rgbaBufferToPngDataUrl(buffers.normalOpenGL, buffers.width, buffers.height),
        `${slug}_normal_opengl_${buffers.width}.png`,
      );
    } else {
      downloadDataUrl(
        rgbaBufferToPngDataUrl(buffers.orm, buffers.width, buffers.height),
        `${slug}_orm_${buffers.width}.png`,
      );
    }
  };

  const handleDownloadMaterialJson = () => {
    const json = JSON.stringify(buildGodotPbrMaterialJson(config), null, 2);
    downloadTextFile(json, 'pbr_material.json');
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-100">
            PS2 PBR Texture, Decal &amp; Icon Lab
          </h2>
          <p className="text-xs text-slate-400">
            Mappe native Godot 4.8 Forward+ PBR (Albedo · Normal OpenGL +Y · ORM R/G/B). Modellazione 3D esclusiva di 3DForge.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Category Switcher */}
          <div
            role="group"
            aria-label="Categoria risorsa PBR"
            className="inline-flex rounded-md border border-slate-700/70 bg-slate-950/70 p-0.5"
          >
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handleCategoryChange(c.id)}
                className={`rounded px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  config.category === c.id
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Resolution Selector */}
          <div
            role="group"
            aria-label="Risoluzione texture"
            className="inline-flex rounded-md border border-slate-700/70 bg-slate-950/70 p-0.5 font-mono"
          >
            {RESOLUTIONS.map((res) => (
              <button
                key={res}
                type="button"
                onClick={() => onChange({ ...config, resolution: res })}
                className={`rounded px-2.5 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                  config.resolution === res
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {res}×{res}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left: Viewport / Map Stage */}
        <div className="flex flex-col gap-3 xl:col-span-8">
          <div className="dark-glass-webgl-frame flex flex-col rounded-xl p-3">
            {/* Map Inspector Tabs */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
              <div role="tablist" aria-label="Vista mappe PBR" className="flex flex-wrap gap-1">
                {MAP_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      activeTab === t.id
                        ? 'bg-slate-800 text-amber-300 border border-amber-500/40'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {buffers.width}×{buffers.height} px · OpenGL +Y · ORM
              </span>
            </div>

            {/* Viewport Container (bounded height so bottom controls never clip at 1440x900) */}
            {activeTab === 'preview3d' ? (
              <div className="h-[360px] lg:h-[430px] w-full overflow-hidden rounded-lg border border-slate-800/90 bg-[#0B0E14]">
                <PbrPreview3D
                  buffers={buffers}
                  category={config.category}
                  primitive={primitive}
                  lightAngleDeg={lightAngleDeg}
                  roughnessMul={roughnessMul}
                  metallicMul={metallicMul}
                  normalScale={normalPreviewScale}
                />
              </div>
            ) : (
              <div className="bg-checker-dark flex h-[360px] lg:h-[430px] w-full flex-col items-center justify-center rounded-lg border border-slate-800/90 p-4">
                <canvas
                  ref={mapCanvasRef}
                  data-testid="pbr-map-canvas-2d"
                  className="pixelated h-full max-h-[340px] aspect-square rounded border border-slate-700/80 shadow-lg"
                />
                <p className="mt-2 font-mono text-[11px] text-slate-400">
                  {activeTab === 'albedo' && 'Albedo sRGB — Palette PS2 Gritty Industrial'}
                  {activeTab === 'normal' && 'Normal Map Tangent-Space OpenGL (+Y up) per Godot 4.8'}
                  {activeTab === 'orm' && 'ORM Impacchettata: Canale R = AO · Canale G = Roughness · Canale B = Metallic'}
                  {activeTab === 'orm_r' && 'Canale R (Ambient Occlusion): bianco = esposto, scuro = occluso'}
                  {activeTab === 'orm_g' && 'Canale G (Roughness): bianco = opaco, nero = lucido'}
                  {activeTab === 'orm_b' && 'Canale B (Metallic): bianco = metallo, nero = dielettrico'}
                </p>
              </div>
            )}

            {/* 3D Lighting & Material Live Preview Controls (placed cleanly below canvas, zero overlap) */}
            <div className="mt-3 grid grid-cols-1 gap-3 rounded-lg border border-slate-800/80 bg-slate-950/75 p-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="flex flex-col justify-between gap-1.5">
                <span className="text-[11px] font-medium text-slate-400">Superficie 3D</span>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setPrimitive('sphere')}
                    className={`rounded px-2 py-1 text-xs font-medium transition-colors ${
                      primitive === 'sphere'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    Sfera
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrimitive('plane')}
                    className={`rounded px-2 py-1 text-xs font-medium transition-colors ${
                      primitive === 'plane'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    Piano
                  </button>
                </div>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Sun className="h-3 w-3 text-amber-400" />
                    Rotazione Luce
                  </span>
                  <span className="font-mono tabular-nums text-slate-200">{lightAngleDeg}°</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={1}
                  value={lightAngleDeg}
                  onChange={(e) => setLightAngleDeg(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Roughness Live</span>
                  <span className="font-mono tabular-nums text-slate-200">{roughnessMul.toFixed(2)}×</span>
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={1.8}
                  step={0.05}
                  value={roughnessMul}
                  onChange={(e) => setRoughnessMul(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Metallic Live</span>
                  <span className="font-mono tabular-nums text-slate-200">{metallicMul.toFixed(2)}×</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={metallicMul}
                  onChange={(e) => setMetallicMul(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Normal Scale</span>
                  <span className="font-mono tabular-nums text-slate-200">{normalPreviewScale.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={2.6}
                  step={0.1}
                  value={normalPreviewScale}
                  onChange={(e) => setNormalPreviewScale(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </label>
            </div>

            {/* Individual Godot 4.8 PBR Export Buttons */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownloadMap('albedo')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-500/50 hover:text-amber-300 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Albedo (.png)
              </button>
              <button
                type="button"
                onClick={() => handleDownloadMap('normal')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Normal OpenGL +Y (.png)
              </button>
              <button
                type="button"
                onClick={() => handleDownloadMap('orm')}
                className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors"
              >
                <Layers className="h-3.5 w-3.5" />
                ORM Impacchettata (.png)
              </button>
              <button
                type="button"
                onClick={handleDownloadMaterialJson}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white transition-colors"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                pbr_material.json
              </button>
            </div>
          </div>
        </div>

        {/* Right: PBR Parameters & Locked Palette Inspector */}
        <div className="dark-glass-panel flex flex-col gap-4 rounded-xl p-4 xl:col-span-4">
          {/* Prompt & Synthesis */}
          <div className="flex flex-col gap-2">
            <label htmlFor="pbr-prompt-input" className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Prompt Materiale PS2
            </label>
            <textarea
              id="pbr-prompt-input"
              rows={2}
              value={config.prompt}
              onChange={(e) => onChange({ ...config, prompt: e.target.value })}
              placeholder="Es: Grata metallica ossidata con macchie di olio e rivetti..."
              className="w-full rounded-md border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500/70 focus:outline-none"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleApplyPromptProcedural}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Genera PBR
              </button>
              <button
                type="button"
                disabled={aiStatus.loading}
                onClick={handleAiSynthesize}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {aiStatus.loading ? 'Analisi...' : 'Calibra AI'}
              </button>
            </div>
            {aiStatus.message && (
              <p className="rounded border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-[11px] text-slate-300">
                {aiStatus.message}
              </p>
            )}
          </div>

          {/* Category Pattern Presets */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Preset {CATEGORIES.find((c) => c.id === config.category)?.label}
            </span>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-1">
              {filteredPresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetSelect(preset.id)}
                  className={`flex items-center justify-between rounded-md border px-2.5 py-2 text-left text-xs transition-colors ${
                    config.pattern === preset.id
                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-200 font-semibold'
                      : 'border-slate-800/90 bg-slate-950/60 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span className="truncate">{preset.label}</span>
                  <span className="ml-2 font-mono text-[10px] text-slate-400">
                    R:{preset.roughnessBase.toFixed(1)} M:{preset.metallicBase.toFixed(1)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Locked Palette: PS2 Gritty Industrial */}
          <div className="flex flex-col gap-2 border-t border-slate-800/80 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Palette Bloccata
              </span>
              <span className="font-mono text-[10px] text-amber-400">PS2 Gritty Industrial</span>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {[
                { label: 'Antracite', hex: PS2_GRITTY_INDUSTRIAL_PALETTE.anthracite },
                { label: 'Acciaio', hex: PS2_GRITTY_INDUSTRIAL_PALETTE.oxidizedSteel },
                { label: 'Ruggine', hex: PS2_GRITTY_INDUSTRIAL_PALETTE.industrialRust },
                { label: 'Ambra', hex: PS2_GRITTY_INDUSTRIAL_PALETTE.warningAmber },
                { label: 'Ciano', hex: PS2_GRITTY_INDUSTRIAL_PALETTE.terminalCyan },
                { label: 'Cemento', hex: PS2_GRITTY_INDUSTRIAL_PALETTE.grittyConcrete },
              ].map((sw) => (
                <div key={sw.label} className="flex flex-col items-center gap-1">
                  <div
                    className="h-6 w-full rounded border border-slate-700/80"
                    style={{ backgroundColor: sw.hex }}
                    title={`${sw.label} (${sw.hex})`}
                  />
                  <span className="font-mono text-[9px] text-slate-400">{sw.hex.slice(1)}</span>
                </div>
              ))}
            </div>

            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">Accento Pattern</span>
              <div className="flex gap-1">
                {ACCENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => onChange({ ...config, accentColorKey: opt.key })}
                    className={`rounded border px-2 py-0.5 text-[11px] transition-colors ${
                      config.accentColorKey === opt.key
                        ? 'border-slate-200 text-white font-medium'
                        : 'border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* PBR Parameter Sliders */}
          <div className="flex flex-col gap-2.5 border-t border-slate-800/80 pt-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <Sliders className="h-3.5 w-3.5 text-amber-400" />
                Canali PBR &amp; Grana PS2
              </span>
              <button
                type="button"
                onClick={() => onChange({ ...config, seed: Math.floor(Math.random() * 9999) })}
                className="font-mono text-[11px] text-cyan-400 hover:text-cyan-300"
              >
                Seed #{config.seed}
              </button>
            </div>

            {[
              {
                label: 'Roughness Base (G)',
                val: config.roughnessBase,
                min: 0.08,
                max: 0.98,
                step: 0.02,
                fmt: (v: number) => v.toFixed(2),
                set: (v: number) => onChange({ ...config, roughnessBase: v }),
              },
              {
                label: 'Metallic Base (B)',
                val: config.metallicBase,
                min: 0,
                max: 1,
                step: 0.02,
                fmt: (v: number) => v.toFixed(2),
                set: (v: number) => onChange({ ...config, metallicBase: v }),
              },
              {
                label: 'Ambient Occlusion (R)',
                val: config.aoStrength,
                min: 0.1,
                max: 1,
                step: 0.05,
                fmt: (v: number) => v.toFixed(2),
                set: (v: number) => onChange({ ...config, aoStrength: v }),
              },
              {
                label: 'Forza Normal (+Y)',
                val: config.normalStrength,
                min: 0.3,
                max: 3.0,
                step: 0.1,
                fmt: (v: number) => v.toFixed(1),
                set: (v: number) => onChange({ ...config, normalStrength: v }),
              },
              {
                label: 'Usura & Ossidazione',
                val: config.wearAmount,
                min: 0,
                max: 1,
                step: 0.05,
                fmt: (v: number) => `${Math.round(v * 100)}%`,
                set: (v: number) => onChange({ ...config, wearAmount: v }),
              },
              {
                label: 'Grana PS2 (Bayer 4×4)',
                val: config.gritPosterize,
                min: 0,
                max: 0.95,
                step: 0.05,
                fmt: (v: number) => `${Math.round(v * 100)}%`,
                set: (v: number) => onChange({ ...config, gritPosterize: v }),
              },
              {
                label: 'Scala Tile',
                val: config.detailScale,
                min: 1,
                max: 8,
                step: 1,
                fmt: (v: number) => `${v}×`,
                set: (v: number) => onChange({ ...config, detailScale: v }),
              },
            ].map((item) => (
              <label key={item.label} className="flex flex-col gap-1">
                <span className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>{item.label}</span>
                  <span className="font-mono tabular-nums text-amber-300">{item.fmt(item.val)}</span>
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
          </div>
        </div>
      </div>
    </div>
  );
};
