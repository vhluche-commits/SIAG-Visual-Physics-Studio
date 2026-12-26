import React from 'react';
import {
  Activity,
  Box,
  Download,
  Film,
  Flame,
  Loader2,
  X,
} from 'lucide-react';
import { ColorPalette, ToolId } from '../types/studio';

interface SidebarProps {
  activeTool: ToolId;
  onSelectTool: (tool: ToolId) => void;
  assetName: string;
  palette: ColorPalette;
  onExportPack: () => void;
  isExporting: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const TOOL_ITEMS: Array<{
  id: ToolId;
  label: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'generator',
    label: 'Modelli & Sprite 2D/3D',
    subtitle: 'PNG, SVG, Three.js GLTF',
    icon: Box,
  },
  {
    id: 'animation',
    label: 'Animation & Timeline',
    subtitle: 'FPS, Pivot, animations.json',
    icon: Film,
  },
  {
    id: 'vfx',
    label: 'VFX & Shader Lab',
    subtitle: 'Particelle, JSON, GLSL',
    icon: Flame,
  },
  {
    id: 'physics',
    label: 'Physics Sandbox',
    subtitle: 'Gravità, Hitbox, physics.json',
    icon: Activity,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTool,
  onSelectTool,
  assetName,
  palette,
  onExportPack,
  isExporting,
  mobileOpen,
  onCloseMobile,
}) => {
  const swatches = [
    { label: 'Primario', hex: palette.primary },
    { label: 'Secondario', hex: palette.secondary },
    { label: 'Accento', hex: palette.accent },
    { label: 'Ombra', hex: palette.shadow },
    { label: 'Luce', hex: palette.highlight },
  ];

  const sidebarContent = (
    <aside className="flex h-full w-[264px] shrink-0 flex-col border-r border-[#263040] bg-[#141922] text-[#E6EDF3]">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-[#263040] px-5 py-4">
        <div className="min-w-0">
          <div className="font-display text-[15px] font-bold tracking-tight text-white truncate">
            SIAG Visual &amp; Physics Studio
          </div>
          <div className="mt-0.5 text-xs text-slate-400 truncate">
            Game Asset &amp; Simulation Suite
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Chiudi menu strumenti"
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 4 Studio Tools Navigation */}
      <nav aria-label="Strumenti studio" className="flex-1 overflow-y-auto px-3 py-4">
        <div className="mb-2 px-2 text-xs font-medium text-slate-400">
          Strumenti di Produzione
        </div>
        <div className="space-y-1">
          {TOOL_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            const isActive = activeTool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTool(item.id);
                  onCloseMobile();
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                  isActive
                    ? 'bg-[#1F2735] text-white'
                    : 'text-slate-300 hover:bg-[#19202C] hover:text-white'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    isActive
                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-400'
                      : 'border-[#263040] bg-[#0D1117] text-slate-400 group-hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">
                      {idx + 1}. {item.label}
                    </span>
                  </div>
                  <div className="truncate text-[11px] text-slate-400">
                    {item.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Shared Project Context & Coherent Palette */}
        <div className="mt-6 border-t border-[#263040] pt-4 px-2">
          <div className="text-xs font-medium text-slate-400">Progetto Attivo</div>
          <div className="mt-1 truncate text-sm font-semibold text-slate-100">
            {assetName}
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-400">
            <span>Palette condivisa</span>
            <span className="truncate max-w-[115px] text-slate-300">
              {palette.name}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-5 gap-1.5">
            {swatches.map((s) => (
              <div key={s.label} className="space-y-1">
                <div
                  title={`${s.label}: ${s.hex}`}
                  className="h-5 w-full rounded border border-white/10"
                  style={{ backgroundColor: s.hex }}
                />
              </div>
            ))}
          </div>
        </div>
      </nav>

      {/* Primary Action: Esporta Pacchetto Visivo */}
      <div className="border-t border-[#263040] bg-[#10151D] p-4">
        <button
          type="button"
          onClick={onExportPack}
          disabled={isExporting}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          {isExporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          <span>{isExporting ? 'Esportazione...' : 'Esporta Pacchetto Visivo'}</span>
        </button>
        <p className="mt-2 text-center text-[11px] text-slate-400">
          PNG · SVG · GLTF · JSON · GLSL (.zip)
        </p>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden h-full lg:block">{sidebarContent}</div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu strumenti studio"
        >
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
