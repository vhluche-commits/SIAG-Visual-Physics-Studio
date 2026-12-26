import React, { useMemo, useState } from 'react';
import {
  Download,
  Lock,
  RefreshCw,
  Sparkles,
  Unlock,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ArtStyle, AssetBlueprint, ColorPalette } from '../types/studio';
import {
  PROMPT_PRESETS,
  STUDIO_PALETTES,
  buildProceduralBlueprint,
  isValidHexColor,
} from '../engine/paletteAndBlueprint';
import {
  ANIMATION_CLIPS_META,
  SPRITE_FRAME_SIZE,
  generateSpriteSheetSvg,
  renderSvgToPngDataUrl,
} from '../engine/spriteGenerator';
import { downloadDataUrlFile, downloadTextFile } from '../utils/exportPack';
import { Viewport3D } from './Viewport3D';

interface AssetGeneratorToolProps {
  blueprint: AssetBlueprint;
  onChangeBlueprint: (next: AssetBlueprint) => void;
  onSyncPaletteToVfx: () => void;
}

const STYLE_OPTIONS: Array<{ id: ArtStyle; label: string; desc: string }> = [
  { id: 'pixel', label: 'Pixel Art', desc: 'Sprite sheet 16×16 crisp' },
  { id: 'vector', label: 'Vector', desc: 'Sprite sheet SVG pulito' },
  { id: 'lowpoly3d', label: 'Low-Poly 3D', desc: 'Modello Three.js / GLTF' },
];

export const AssetGeneratorTool: React.FC<AssetGeneratorToolProps> = ({
  blueprint,
  onChangeBlueprint,
  onSyncPaletteToVfx,
}) => {
  const [promptInput, setPromptInput] = useState(blueprint.prompt);
  const [styleInput, setStyleInput] = useState<ArtStyle>(blueprint.style);
  const [lockPalette, setLockPalette] = useState(true);
  const [seedCounter, setSeedCounter] = useState(0);
  const [zoom, setZoom] = useState(2);
  const [showChecker, setShowChecker] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [aiStatus, setAiStatus] = useState<{
    loading: boolean;
    error: string | null;
    success: string | null;
  }>({ loading: false, error: null, success: null });

  const svgMarkup = useMemo(() => generateSpriteSheetSvg(blueprint), [blueprint]);
  const svgDataUri = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`,
    [svgMarkup],
  );

  const handleProceduralGenerate = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = promptInput.trim();
    if (!trimmed) {
      setFormError('Inserisci una descrizione del personaggio o modello prima di generare.');
      return;
    }
    setFormError(null);
    setAiStatus({ loading: false, error: null, success: null });
    const nextSeed = seedCounter + 1;
    setSeedCounter(nextSeed);
    const nextBp = buildProceduralBlueprint(
      trimmed,
      styleInput,
      blueprint.palette,
      nextSeed,
    );
    onChangeBlueprint(nextBp);
  };

  const handleStyleSwitch = (nextStyle: ArtStyle) => {
    setStyleInput(nextStyle);
    onChangeBlueprint({
      ...blueprint,
      style: nextStyle,
    });
  };

  const handleSelectPalette = (pal: ColorPalette) => {
    onChangeBlueprint({
      ...blueprint,
      palette: { ...pal },
    });
  };

  const handlePaletteColorChange = (
    key: keyof Omit<ColorPalette, 'id' | 'name'>,
    value: string,
  ) => {
    onChangeBlueprint({
      ...blueprint,
      palette: {
        ...blueprint.palette,
        id: 'custom',
        name: 'Palette Personalizzata',
        [key]: value,
      },
    });
  };

  const handleApplyPreset = (preset: (typeof PROMPT_PRESETS)[number]) => {
    setFormError(null);
    setAiStatus({ loading: false, error: null, success: null });
    setPromptInput(preset.prompt);
    setStyleInput(preset.style);
    const chosenPalette = lockPalette
      ? blueprint.palette
      : STUDIO_PALETTES.find((p) => p.id === preset.paletteId) ?? blueprint.palette;
    const nextBp = buildProceduralBlueprint(preset.prompt, preset.style, chosenPalette, 0);
    onChangeBlueprint(nextBp);
  };

  const handleAiBlueprint = async () => {
    const trimmed = promptInput.trim();
    if (!trimmed) {
      setFormError('Inserisci un prompt testuale per usare la sintesi AI.');
      return;
    }
    setFormError(null);
    setAiStatus({ loading: true, error: null, success: null });
    try {
      const response = await fetch('/api/ai/blueprint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          style: styleInput,
          lockPalette,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setAiStatus({
          loading: false,
          error: data.error || 'Impossibile completare la richiesta AI.',
          success: null,
        });
        return;
      }
      const aiBp = data.blueprint;
      const nextPalette: ColorPalette =
        !lockPalette &&
        isValidHexColor(aiBp.primary) &&
        isValidHexColor(aiBp.secondary) &&
        isValidHexColor(aiBp.accent) &&
        isValidHexColor(aiBp.shadow) &&
        isValidHexColor(aiBp.highlight)
          ? {
              id: 'ai-palette',
              name: aiBp.paletteName || 'Palette AI',
              primary: aiBp.primary,
              secondary: aiBp.secondary,
              accent: aiBp.accent,
              shadow: aiBp.shadow,
              highlight: aiBp.highlight,
            }
          : blueprint.palette;

      const base = buildProceduralBlueprint(trimmed, styleInput, nextPalette, seedCounter + 1);
      onChangeBlueprint({
        ...base,
        name: aiBp.name || base.name,
        archetype: aiBp.archetype || base.archetype,
        weapon: aiBp.weapon || base.weapon,
        hasCape: Boolean(aiBp.hasCape),
        hasWings: Boolean(aiBp.hasWings),
        hasHorns: Boolean(aiBp.hasHorns),
        hasVisor: Boolean(aiBp.hasVisor),
        hasFloatingCore: Boolean(aiBp.hasFloatingCore),
        palette: nextPalette,
      });
      setAiStatus({
        loading: false,
        error: null,
        success: 'Blueprint e tratti visivi aggiornati tramite Gemini.',
      });
    } catch {
      setAiStatus({
        loading: false,
        error: 'Errore di rete nella comunicazione con il server API.',
        success: null,
      });
    }
  };

  const handleDownloadPng = async () => {
    const pngDataUrl = await renderSvgToPngDataUrl(svgMarkup, 4);
    const slug =
      blueprint.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'siag-sprite';
    downloadDataUrlFile(pngDataUrl, `${slug}_spritesheet.png`);
  };

  const handleDownloadSvg = () => {
    const slug =
      blueprint.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'siag-sprite';
    downloadTextFile(svgMarkup, `${slug}_spritesheet.svg`, 'image/svg+xml;charset=utf-8');
  };

  const colorFields: Array<{
    key: keyof Omit<ColorPalette, 'id' | 'name'>;
    label: string;
  }> = [
    { key: 'primary', label: 'Primario' },
    { key: 'secondary', label: 'Secondario' },
    { key: 'accent', label: 'Accento' },
    { key: 'shadow', label: 'Ombra' },
    { key: 'highlight', label: 'Luce' },
  ];

  return (
    <div className="grid h-full grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
      {/* Left/Center Main Asset Viewport */}
      <section className="flex min-h-[460px] flex-col gap-4">
        {/* Viewport Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">
              {blueprint.name}
            </h2>
            <p className="text-xs text-slate-400">
              {blueprint.style === 'lowpoly3d'
                ? 'Modello Procedurale Three.js · Esportabile GLTF 2.0'
                : 'Sprite Sheet 4×4 (Idle, Corsa, Salto, Attacco) · 256×256 px'}
            </p>
          </div>

          {blueprint.style !== 'lowpoly3d' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-md border border-[#263040] bg-[#141922] p-0.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(1, z - 0.5))}
                  aria-label="Riduci zoom sprite sheet"
                  className="rounded p-1.5 text-slate-300 hover:bg-[#1E2634] hover:text-white"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="px-2 font-mono text-xs tabular-nums text-slate-300">
                  {zoom.toFixed(1)}x
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, z + 0.5))}
                  aria-label="Aumenta zoom sprite sheet"
                  className="rounded p-1.5 text-slate-300 hover:bg-[#1E2634] hover:text-white"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowChecker((c) => !c)}
                className="rounded-md border border-[#263040] bg-[#141922] px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap shrink-0"
              >
                {showChecker ? 'Sfondo Nero' : 'Scacchiera Alpha'}
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="flex items-center gap-1.5 rounded-md border border-[#263040] bg-[#141922] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Scarica PNG</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Scarica SVG</span>
              </button>
            </div>
          )}
        </div>

        {/* Viewport Body */}
        {blueprint.style === 'lowpoly3d' ? (
          <div className="flex-1 min-h-[450px]">
            <Viewport3D blueprint={blueprint} />
          </div>
        ) : (
          <div className="flex flex-1 flex-col overflow-hidden rounded-lg border border-[#263040] bg-[#090C10]">
            {/* Row Legend + Sprite Sheet Canvas */}
            <div className="flex flex-1 items-center justify-center overflow-auto p-6">
              <div className="flex items-start gap-4">
                {/* Row labels */}
                <div
                  className="flex flex-col justify-around py-1 text-right font-mono text-xs text-slate-400"
                  style={{ height: `${256 * zoom}px` }}
                >
                  {ANIMATION_CLIPS_META.map((clip) => (
                    <div
                      key={clip.name}
                      className="flex flex-col justify-center pr-1"
                      style={{ height: `${SPRITE_FRAME_SIZE * zoom}px` }}
                    >
                      <span className="font-medium text-slate-200">{clip.label}</span>
                      <span className="text-[10px] text-slate-500">4 frame</span>
                    </div>
                  ))}
                </div>

                {/* Crisp Sprite Sheet Frame */}
                <div
                  className={`relative overflow-hidden rounded border border-[#263040] ${
                    showChecker ? 'bg-checker-dark' : 'bg-black'
                  }`}
                  style={{
                    width: `${256 * zoom}px`,
                    height: `${256 * zoom}px`,
                  }}
                >
                  <img
                    src={svgDataUri}
                    alt={`Sprite sheet ${blueprint.name}`}
                    data-testid="spritesheet-preview"
                    className={`h-full w-full select-none ${
                      blueprint.style === 'pixel' ? 'pixelated' : ''
                    }`}
                  />
                  {/* Subtle 4x4 frame grid guide */}
                  <div className="pointer-events-none absolute inset-0 grid grid-cols-4 grid-rows-4">
                    {Array.from({ length: 16 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="border border-white/[0.06]"
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Specs */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#263040] bg-[#10151D] px-4 py-2.5 text-xs text-slate-400 font-mono tabular-nums">
              <span>
                Archetipo: <strong className="text-slate-200">{blueprint.archetype}</strong> · Arma:{' '}
                <strong className="text-slate-200">{blueprint.weapon}</strong>
              </span>
              <span>Frame 64×64 px · 4 righe × 4 colonne · Seed #{blueprint.seed}</span>
            </div>
          </div>
        )}
      </section>

      {/* Right Inspector Column */}
      <aside className="flex flex-col gap-5 rounded-lg border border-[#263040] bg-[#141922] p-5">
        <form onSubmit={handleProceduralGenerate} className="space-y-4">
          <div>
            <label
              htmlFor="asset-prompt"
              className="block text-xs font-medium text-slate-300"
            >
              Prompt Testuale Risorsa
            </label>
            <textarea
              id="asset-prompt"
              rows={3}
              value={promptInput}
              onChange={(e) => {
                setPromptInput(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Es. Cavaliere corazzato con spada al plasma e mantello..."
              className="mt-1.5 w-full resize-none rounded-md border border-[#263040] bg-[#0D1117] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
            />
            {formError && (
              <p role="alert" className="mt-1.5 text-xs text-rose-400">
                {formError}
              </p>
            )}
          </div>

          {/* Quick Prompt Presets */}
          <div>
            <div className="mb-1.5 text-xs text-slate-400">Preset Rapidi</div>
            <div className="flex flex-wrap gap-1.5">
              {PROMPT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className="rounded border border-[#263040] bg-[#0D1117] px-2.5 py-1 text-xs text-slate-300 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Art Style Segmented Control */}
          <div>
            <div className="mb-1.5 text-xs font-medium text-slate-300">
              Stile Artistico
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-md border border-[#263040] bg-[#0D1117] p-1">
              {STYLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleStyleSwitch(opt.id)}
                  aria-pressed={styleInput === opt.id}
                  className={`rounded px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    styleInput === opt.id
                      ? 'bg-[#212B3B] text-amber-300'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Generate Buttons */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="flex flex-1 items-center justify-center gap-2 rounded-md bg-amber-500 px-3.5 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Genera Risorsa</span>
            </button>
            <button
              type="button"
              onClick={handleAiBlueprint}
              disabled={aiStatus.loading}
              title="Interpreta il prompt con Gemini AI"
              className="flex items-center justify-center gap-1.5 rounded-md border border-[#263040] bg-[#1B222D] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-amber-500/50 hover:text-white disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span>{aiStatus.loading ? 'AI...' : 'AI'}</span>
            </button>
          </div>

          {aiStatus.error && (
            <p role="alert" className="text-xs text-rose-400">
              {aiStatus.error}
            </p>
          )}
          {aiStatus.success && (
            <p className="text-xs text-emerald-400">{aiStatus.success}</p>
          )}
        </form>

        {/* Coherent Color Palette Section */}
        <div className="border-t border-[#263040] pt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-300">
              Palette Colori Coerente
            </span>
            <button
              type="button"
              onClick={() => setLockPalette((l) => !l)}
              aria-pressed={lockPalette}
              className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                lockPalette
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'bg-[#0D1117] text-slate-400 hover:text-white'
              }`}
            >
              {lockPalette ? (
                <Lock className="h-3 w-3" />
              ) : (
                <Unlock className="h-3 w-3" />
              )}
              <span>{lockPalette ? 'Bloccata' : 'Libera'}</span>
            </button>
          </div>

          {/* Curated Palette Presets */}
          <div className="grid grid-cols-2 gap-1.5">
            {STUDIO_PALETTES.map((pal) => {
              const active = blueprint.palette.id === pal.id;
              return (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => handleSelectPalette(pal)}
                  className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors ${
                    active
                      ? 'border-amber-500/60 bg-[#1E2634] text-white'
                      : 'border-[#263040] bg-[#0D1117] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span className="truncate">{pal.name}</span>
                  <span className="flex shrink-0 items-center gap-0.5">
                    <span
                      className="h-2.5 w-2.5 rounded-xs"
                      style={{ backgroundColor: pal.primary }}
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-xs"
                      style={{ backgroundColor: pal.accent }}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          {/* 5 Swatch Pickers */}
          <div className="grid grid-cols-5 gap-2 pt-1">
            {colorFields.map((field) => (
              <label
                key={field.key}
                className="flex flex-col items-center gap-1 text-[10px] text-slate-400 cursor-pointer"
              >
                <input
                  type="color"
                  aria-label={`Colore ${field.label}`}
                  value={blueprint.palette[field.key]}
                  onChange={(e) => handlePaletteColorChange(field.key, e.target.value)}
                  className="h-7 w-full cursor-pointer rounded border border-[#263040] bg-transparent p-0"
                />
                <span className="truncate w-full text-center">{field.label}</span>
              </label>
            ))}
          </div>

          <button
            type="button"
            onClick={onSyncPaletteToVfx}
            className="w-full rounded-md border border-[#263040] bg-[#0D1117] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
          >
            Applica questa palette anche al VFX Lab
          </button>
        </div>

        {/* Silhouette Trait Toggles */}
        <div className="border-t border-[#263040] pt-4">
          <div className="mb-2 text-xs font-medium text-slate-300">
            Dettagli Silhouette
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-xs">
            {[
              { key: 'hasCape' as const, label: 'Mantello' },
              { key: 'hasVisor' as const, label: 'Visore Ottico' },
              { key: 'hasWings' as const, label: 'Ali / Propulsori' },
              { key: 'hasHorns' as const, label: 'Corna / Cresta' },
              { key: 'hasFloatingCore' as const, label: 'Nucleo Energia' },
            ].map((trait) => (
              <label
                key={trait.key}
                className="flex items-center gap-2 rounded border border-[#263040] bg-[#0D1117] px-2.5 py-1.5 text-slate-300 cursor-pointer hover:border-slate-600"
              >
                <input
                  type="checkbox"
                  checked={blueprint[trait.key]}
                  onChange={(e) =>
                    onChangeBlueprint({
                      ...blueprint,
                      [trait.key]: e.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5 accent-amber-500"
                />
                <span className="truncate">{trait.label}</span>
              </label>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
};
