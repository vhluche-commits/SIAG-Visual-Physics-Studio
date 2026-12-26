import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Menu, X } from 'lucide-react';
import {
  AnimationClipConfig,
  AnimationClipName,
  AssetBlueprint,
  ExportManifest,
  PhysicsConfig,
  ToolId,
  VfxConfig,
  VfxPresetId,
} from './types/studio';
import {
  PROMPT_PRESETS,
  STUDIO_PALETTES,
  buildProceduralBlueprint,
} from './engine/paletteAndBlueprint';
import { createDefaultAnimationClips } from './engine/spriteGenerator';
import { DEFAULT_VFX_PRESETS, syncVfxWithPalette } from './engine/vfxEngine';
import { DEFAULT_PHYSICS_CONFIG } from './engine/physicsEngine';
import { exportVisualPhysicsPack } from './utils/exportPack';
import { Sidebar } from './components/Sidebar';
import { AssetGeneratorTool } from './components/AssetGeneratorTool';
import { AnimationTimelineTool } from './components/AnimationTimelineTool';
import { VfxShaderLabTool } from './components/VfxShaderLabTool';
import { PhysicsSandboxTool } from './components/PhysicsSandboxTool';

const STORAGE_KEY = 'siag-studio-state-v1';

interface PersistedStudioState {
  blueprint: AssetBlueprint;
  clips: Record<AnimationClipName, AnimationClipConfig>;
  activeVfxPreset: VfxPresetId;
  vfxPresets: Record<VfxPresetId, VfxConfig>;
  physics: PhysicsConfig;
}

function loadInitialState(): PersistedStudioState {
  const defaultBlueprint = buildProceduralBlueprint(
    PROMPT_PRESETS[0].prompt,
    PROMPT_PRESETS[0].style,
    STUDIO_PALETTES[0],
    0,
  );
  const fallback: PersistedStudioState = {
    blueprint: defaultBlueprint,
    clips: createDefaultAnimationClips(),
    activeVfxPreset: 'esplosione',
    vfxPresets: DEFAULT_VFX_PRESETS,
    physics: DEFAULT_PHYSICS_CONFIG,
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedStudioState>;
    if (!parsed.blueprint || !parsed.clips || !parsed.vfxPresets || !parsed.physics) {
      return fallback;
    }
    return {
      blueprint: parsed.blueprint,
      clips: parsed.clips,
      activeVfxPreset: parsed.activeVfxPreset ?? 'esplosione',
      vfxPresets: parsed.vfxPresets,
      physics: parsed.physics,
    };
  } catch {
    return fallback;
  }
}

const TOOL_TITLES: Record<ToolId, string> = {
  generator: 'Generatore Modelli & Sprite 2D/3D',
  animation: 'Animation & Timeline Editor',
  vfx: 'VFX & Shader Lab',
  physics: 'Physics Sandbox',
};

export default function App() {
  const [initial] = useState<PersistedStudioState>(() => loadInitialState());
  const [activeTool, setActiveTool] = useState<ToolId>('generator');
  const [blueprint, setBlueprint] = useState<AssetBlueprint>(initial.blueprint);
  const [clips, setClips] = useState<Record<AnimationClipName, AnimationClipConfig>>(
    initial.clips,
  );
  const [activeVfxPreset, setActiveVfxPreset] = useState<VfxPresetId>(
    initial.activeVfxPreset,
  );
  const [vfxPresets, setVfxPresets] = useState<Record<VfxPresetId, VfxConfig>>(
    initial.vfxPresets,
  );
  const [physics, setPhysics] = useState<PhysicsConfig>(initial.physics);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<{
    manifest: ExportManifest | null;
    error: string | null;
  }>({ manifest: null, error: null });

  // Persist workspace configuration automatically to localStorage
  useEffect(() => {
    try {
      const payload: PersistedStudioState = {
        blueprint,
        clips,
        activeVfxPreset,
        vfxPresets,
        physics,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [blueprint, clips, activeVfxPreset, vfxPresets, physics]);

  const handleSyncPaletteToVfx = () => {
    setVfxPresets((prev) => {
      const next = { ...prev };
      (Object.keys(next) as VfxPresetId[]).forEach((id) => {
        next[id] = syncVfxWithPalette(next[id], blueprint.palette);
      });
      return next;
    });
  };

  const handleExportPack = async () => {
    setIsExporting(true);
    setExportNotice({ manifest: null, error: null });
    try {
      const manifest = await exportVisualPhysicsPack({
        blueprint,
        clips,
        activeVfx: vfxPresets[activeVfxPreset],
        allVfxPresets: vfxPresets,
        physics,
      });
      setExportNotice({ manifest, error: null });
    } catch (err) {
      setExportNotice({
        manifest: null,
        error:
          err instanceof Error
            ? err.message
            : 'Errore durante la generazione del pacchetto ZIP.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      data-active-tool={activeTool}
      className="flex h-screen w-full overflow-hidden bg-[#0D1117] text-[#E6EDF3]"
    >
      <Sidebar
        activeTool={activeTool}
        onSelectTool={setActiveTool}
        assetName={blueprint.name}
        palette={blueprint.palette}
        onExportPack={handleExportPack}
        isExporting={isExporting}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Clean Contextual Top Header (3-zone contract: Breadcrumb / Mobile trigger — Active Tool — Single Compact Action on Mobile) */}
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[#263040] bg-[#10151D] px-4 py-3 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Apri barra laterale strumenti"
              className="rounded-md border border-[#263040] bg-[#141922] p-2 text-slate-300 hover:text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline whitespace-nowrap">
                SIAG Studio
              </span>
              <span aria-hidden="true" className="hidden text-slate-600 sm:inline">
                /
              </span>
              <h1 className="truncate font-display text-sm font-semibold text-white sm:text-[15px]">
                {TOOL_TITLES[activeTool]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden items-center gap-2 text-xs text-slate-400 md:flex font-mono tabular-nums">
              <span>{blueprint.name}</span>
              <span aria-hidden="true">·</span>
              <span>
                {blueprint.style === 'pixel'
                  ? 'Pixel Art'
                  : blueprint.style === 'vector'
                    ? 'Vector'
                    : 'Low-Poly 3D'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleExportPack}
              disabled={isExporting}
              className="flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60 lg:hidden whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Esporta ZIP</span>
            </button>
          </div>
        </header>

        {/* Export Notification Banner */}
        {(exportNotice.manifest || exportNotice.error) && (
          <div
            role="status"
            data-testid="export-confirmation"
            className={`flex items-start justify-between gap-4 border-b px-4 py-3 text-xs lg:px-6 ${
              exportNotice.error
                ? 'border-rose-500/30 bg-rose-950/30 text-rose-200'
                : 'border-emerald-500/30 bg-emerald-950/25 text-emerald-100'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <div className="min-w-0">
                {exportNotice.error ? (
                  <p>{exportNotice.error}</p>
                ) : (
                  <>
                    <p className="font-semibold text-white">
                      Pacchetto Visivo esportato ({exportNotice.manifest!.files.length + 1}{' '}
                      file inclusi nel file .zip)
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-emerald-200/80 break-words">
                      {exportNotice.manifest!.files.map((f) => f.path).join(' · ')} · manifest.json
                    </p>
                  </>
                )}
              </div>
            </div>
            <button
              type="button"
              aria-label="Chiudi notifica esportazione"
              onClick={() => setExportNotice({ manifest: null, error: null })}
              className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Active Studio Workspace */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {activeTool === 'generator' && (
            <AssetGeneratorTool
              blueprint={blueprint}
              onChangeBlueprint={setBlueprint}
              onSyncPaletteToVfx={handleSyncPaletteToVfx}
            />
          )}
          {activeTool === 'animation' && (
            <AnimationTimelineTool
              blueprint={blueprint}
              clips={clips}
              onChangeClips={setClips}
            />
          )}
          {activeTool === 'vfx' && (
            <VfxShaderLabTool
              activePresetId={activeVfxPreset}
              vfxPresets={vfxPresets}
              palette={blueprint.palette}
              onSelectPreset={setActiveVfxPreset}
              onUpdatePreset={(id, next) =>
                setVfxPresets((prev) => ({ ...prev, [id]: next }))
              }
            />
          )}
          {activeTool === 'physics' && (
            <PhysicsSandboxTool
              blueprint={blueprint}
              clips={clips}
              physics={physics}
              onChangePhysics={setPhysics}
            />
          )}
        </main>
      </div>
    </div>
  );
}
