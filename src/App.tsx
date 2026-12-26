import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  CombatMoveData,
  ExportManifest,
  FighterPhysicsConfig,
  GodotVfxConfig,
  GodotVfxPresetId,
  PbrMaterialConfig,
  ToolId,
} from './types/studio';
import { DEFAULT_PBR_CONFIG } from './engine/pbrTextureEngine';
import { DEFAULT_COMBAT_MOVES } from './engine/combatTimingEngine';
import { DEFAULT_GODOT_VFX_PRESETS } from './engine/godotVfxEngine';
import { DEFAULT_FIGHTER_PHYSICS } from './engine/godotFighterPhysics';
import { exportGodot48VisualPack } from './utils/exportPack';
import { Sidebar } from './components/Sidebar';
import { PbrTextureLabTool } from './components/PbrTextureLabTool';
import { CombatTimelineTool } from './components/CombatTimelineTool';
import { GodotVfxLabTool } from './components/GodotVfxLabTool';
import { GodotFighterPhysicsTool } from './components/GodotFighterPhysicsTool';

const STORAGE_KEY = 'siag-slaughterout-godot48-v1';

interface PersistedState {
  pbrConfig: PbrMaterialConfig;
  combatMoves: CombatMoveData[];
  activeVfxPreset: GodotVfxPresetId;
  allVfxPresets: Record<GodotVfxPresetId, GodotVfxConfig>;
  fighterPhysics: FighterPhysicsConfig;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        pbrConfig: DEFAULT_PBR_CONFIG,
        combatMoves: DEFAULT_COMBAT_MOVES,
        activeVfxPreset: 'hit_spark_heavy',
        allVfxPresets: DEFAULT_GODOT_VFX_PRESETS,
        fighterPhysics: DEFAULT_FIGHTER_PHYSICS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      pbrConfig: { ...DEFAULT_PBR_CONFIG, ...(parsed.pbrConfig ?? {}) },
      combatMoves:
        Array.isArray(parsed.combatMoves) && parsed.combatMoves.length > 0
          ? parsed.combatMoves
          : DEFAULT_COMBAT_MOVES,
      activeVfxPreset:
        parsed.activeVfxPreset && parsed.activeVfxPreset in DEFAULT_GODOT_VFX_PRESETS
          ? parsed.activeVfxPreset
          : 'hit_spark_heavy',
      allVfxPresets: {
        ...DEFAULT_GODOT_VFX_PRESETS,
        ...(parsed.allVfxPresets ?? {}),
      },
      fighterPhysics: {
        ...DEFAULT_FIGHTER_PHYSICS,
        ...(parsed.fighterPhysics ?? {}),
      },
    };
  } catch {
    return {
      pbrConfig: DEFAULT_PBR_CONFIG,
      combatMoves: DEFAULT_COMBAT_MOVES,
      activeVfxPreset: 'hit_spark_heavy',
      allVfxPresets: DEFAULT_GODOT_VFX_PRESETS,
      fighterPhysics: DEFAULT_FIGHTER_PHYSICS,
    };
  }
}

export default function App() {
  const initial = loadInitialState();

  const [activeTool, setActiveTool] = useState<ToolId>('pbr');
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [pbrConfig, setPbrConfig] = useState<PbrMaterialConfig>(initial.pbrConfig);
  const [combatMoves, setCombatMoves] = useState<CombatMoveData[]>(initial.combatMoves);
  const [activeVfxPreset, setActiveVfxPreset] = useState<GodotVfxPresetId>(
    initial.activeVfxPreset,
  );
  const [allVfxPresets, setAllVfxPresets] = useState<
    Record<GodotVfxPresetId, GodotVfxConfig>
  >(initial.allVfxPresets);
  const [fighterPhysics, setFighterPhysics] = useState<FighterPhysicsConfig>(
    initial.fighterPhysics,
  );
  const [exporting, setExporting] = useState<boolean>(false);
  const [exportManifest, setExportManifest] = useState<ExportManifest | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        pbrConfig,
        combatMoves,
        activeVfxPreset,
        allVfxPresets,
        fighterPhysics,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [pbrConfig, combatMoves, activeVfxPreset, allVfxPresets, fighterPhysics]);

  const handleExportPack = async () => {
    setExporting(true);
    try {
      const manifest = await exportGodot48VisualPack({
        pbrConfig,
        combatMoves,
        activeVfxPreset,
        allVfxPresets,
        fighterPhysics,
      });
      setExportManifest(manifest);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="bg-industrial-grid flex min-h-screen w-full flex-col lg:flex-row">
      <Sidebar
        activeTool={activeTool}
        onSelectTool={setActiveTool}
        onExportPack={handleExportPack}
        exporting={exporting}
        mobileOpen={mobileOpen}
        onToggleMobile={() => setMobileOpen((o) => !o)}
      />

      <main className="min-w-0 flex-1 overflow-x-hidden p-4 sm:p-5 lg:p-6">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4">
          {exportManifest && (
            <div
              role="status"
              data-testid="export-confirmation-banner"
              className="dark-glass-panel flex flex-col gap-2 rounded-xl border-emerald-500/40 p-3.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    Pacchetto Godot 4.8 Forward+ PBR esportato ({exportManifest.files.length} file nativi)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setExportManifest(null)}
                  aria-label="Chiudi notifica esportazione"
                  className="rounded p-0.5 text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono text-[10px] text-slate-300">
                {exportManifest.files.map((f) => (
                  <span
                    key={f.path}
                    className="rounded border border-slate-700/80 bg-slate-950/80 px-2 py-0.5"
                  >
                    {f.path}
                  </span>
                ))}
              </div>
            </div>
          )}

          {activeTool === 'pbr' && (
            <PbrTextureLabTool config={pbrConfig} onChange={setPbrConfig} />
          )}
          {activeTool === 'combat' && (
            <CombatTimelineTool moves={combatMoves} onChange={setCombatMoves} />
          )}
          {activeTool === 'vfx' && (
            <GodotVfxLabTool
              activePreset={activeVfxPreset}
              allPresets={allVfxPresets}
              onSelectPreset={setActiveVfxPreset}
              onUpdatePreset={(id, next) =>
                setAllVfxPresets((prev) => ({ ...prev, [id]: next }))
              }
            />
          )}
          {activeTool === 'physics' && (
            <GodotFighterPhysicsTool
              config={fighterPhysics}
              onChange={setFighterPhysics}
            />
          )}
        </div>
      </main>
    </div>
  );
}
