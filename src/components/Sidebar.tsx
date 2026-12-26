import React from 'react';
import {
  Box,
  Download,
  Flame,
  Gauge,
  Layers,
  Menu,
  Timer,
  X,
} from 'lucide-react';
import { ToolId } from '../types/studio';
import { PS2_GRITTY_INDUSTRIAL_PALETTE } from '../engine/pbrTextureEngine';

interface SidebarProps {
  activeTool: ToolId;
  onSelectTool: (id: ToolId) => void;
  onExportPack: () => void;
  exporting: boolean;
  mobileOpen: boolean;
  onToggleMobile: () => void;
}

const TOOLS: Array<{
  id: ToolId;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'pbr',
    label: 'PS2 PBR Texture, Decal & Icon Lab',
    sublabel: 'Albedo · Normal +Y · ORM',
    icon: Layers,
  },
  {
    id: 'combat',
    label: 'Combat Timing & Hitbox (60 FPS)',
    sublabel: 'Frame Data · 5 Tag · Metri',
    icon: Timer,
  },
  {
    id: 'vfx',
    label: 'Godot 4.8 VFX & .gdshader Lab',
    sublabel: 'spatial · canvas_item · JSON',
    icon: Flame,
  },
  {
    id: 'physics',
    label: '3D Arena Fighter Physics',
    sublabel: 'CharacterBody3D · Y-Up / -Z',
    icon: Gauge,
  },
];

const PALETTE_SWATCHES = [
  PS2_GRITTY_INDUSTRIAL_PALETTE.anthracite,
  PS2_GRITTY_INDUSTRIAL_PALETTE.oxidizedSteel,
  PS2_GRITTY_INDUSTRIAL_PALETTE.industrialRust,
  PS2_GRITTY_INDUSTRIAL_PALETTE.warningAmber,
  PS2_GRITTY_INDUSTRIAL_PALETTE.terminalCyan,
  PS2_GRITTY_INDUSTRIAL_PALETTE.grittyConcrete,
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTool,
  onSelectTool,
  onExportPack,
  exporting,
  mobileOpen,
  onToggleMobile,
}) => {
  const navContent = (
    <div className="flex h-full flex-col justify-between gap-4 p-4">
      <div className="flex flex-col gap-5">
        {/* Brand Header */}
        <div className="flex items-start justify-between gap-2 border-b border-slate-800/90 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-400">
              <Box className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold tracking-tight text-slate-100">
                SIAG Visual &amp; Physics
              </h1>
              <p className="truncate font-mono text-[10px] text-amber-400">
                The Slaughter~out!? · Godot 4.8
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleMobile}
            aria-label="Chiudi menu laterale"
            className="rounded p-1 text-slate-400 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 4 Specialized Modules */}
        <nav aria-label="Strumenti SIAG Studio" className="flex flex-col gap-1.5">
          {TOOLS.map((tool) => {
            const Icon = tool.icon;
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  onSelectTool(tool.id);
                  if (mobileOpen) onToggleMobile();
                }}
                aria-current={active ? 'page' : undefined}
                className={`group flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  active
                    ? 'border-amber-500/50 bg-amber-500/12 text-white'
                    : 'border-transparent bg-transparent text-slate-300 hover:border-slate-800 hover:bg-slate-900/70'
                }`}
              >
                <Icon
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    active ? 'text-amber-400' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold leading-snug">{tool.label}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                    {tool.sublabel}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer: Locked Palette & Unified Godot 4.8 Export Button */}
      <div className="flex flex-col gap-3 border-t border-slate-800/90 pt-4">
        <div className="rounded-lg border border-slate-800/90 bg-slate-950/75 p-2.5">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-semibold uppercase tracking-wider text-slate-300">
              PS2 Gritty Industrial
            </span>
            <span className="font-mono text-cyan-400">Forward+</span>
          </div>
          <div className="mt-2 grid grid-cols-6 gap-1">
            {PALETTE_SWATCHES.map((hex) => (
              <div
                key={hex}
                className="h-3.5 rounded-xs border border-slate-700/80"
                style={{ backgroundColor: hex }}
                title={hex}
              />
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-tight text-slate-400">
            Mesh 3D personaggi/arene gestite esternamente da 3DForge.
          </p>
        </div>

        <button
          type="button"
          disabled={exporting}
          onClick={onExportPack}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-3.5 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/15 hover:bg-amber-400 disabled:opacity-60 transition-colors"
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Impacchettamento...' : 'Esporta Pacchetto Visivo'}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Header */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/90 bg-[#0B0E14]/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMobile}
            aria-label="Apri menu strumenti"
            className="rounded-md border border-slate-700 bg-slate-900 p-1.5 text-slate-200"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <div className="text-xs font-bold text-slate-100">SIAG Visual &amp; Physics</div>
            <div className="font-mono text-[10px] text-amber-400">The Slaughter~out!? · Godot 4.8</div>
          </div>
        </div>
        <button
          type="button"
          disabled={exporting}
          onClick={onExportPack}
          className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-2.5 py-1.5 text-[11px] font-bold text-slate-950"
        >
          <Download className="h-3.5 w-3.5" />
          Esporta ZIP
        </button>
      </div>

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-[272px] shrink-0 border-r border-slate-800/90 bg-[#0B0E14]/90 backdrop-blur-md lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{navContent}</div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="w-[280px] max-w-[85vw] border-r border-slate-800 bg-[#0B0E14] shadow-2xl">
            {navContent}
          </div>
          <button
            type="button"
            aria-label="Chiudi overlay"
            onClick={onToggleMobile}
            className="flex-1 bg-black/60"
          />
        </div>
      )}
    </>
  );
};
