import {
  CanonicalMoveTag,
  CombatMoveData,
  GodotBoxVolume,
} from '../types/studio';

export const COMBAT_FPS = 60;

export const CANONICAL_TAG_META: Record<
  CanonicalMoveTag,
  { label: string; description: string; colorClass: string }
> = {
  base: {
    label: 'base',
    description: 'Attacco normale / stringa combo',
    colorClass: 'text-slate-200 border-slate-600/60 bg-slate-800/60',
  },
  guard_break: {
    label: 'guard_break',
    description: 'Spezza parata ad alto impatto',
    colorClass: 'text-rose-300 border-rose-500/50 bg-rose-950/40',
  },
  special_sp: {
    label: 'special_sp',
    description: 'Mossa speciale con consumo SP',
    colorClass: 'text-amber-300 border-amber-500/50 bg-amber-950/40',
  },
  jankie_link: {
    label: 'jankie_link',
    description: 'Link estremo (richiede JP = 100)',
    colorClass: 'text-cyan-300 border-cyan-500/50 bg-cyan-950/40',
  },
  substitution_l1: {
    label: 'substitution_l1',
    description: 'Evasione / sostituzione difensiva L1',
    colorClass: 'text-emerald-300 border-emerald-500/50 bg-emerald-950/40',
  },
};

export const DEFAULT_COMBAT_MOVES: CombatMoveData[] = [
  {
    id: 'move_jab_5l',
    name: 'Jab Industriale 5L',
    inputNotation: '5L / Quadrato',
    tag: 'base',
    startupFrames: 6,
    activeFrames: 3,
    recoveryFrames: 11,
    onHitAdvantage: 4,
    onBlockAdvantage: 1,
    damage: 45,
    hitstopFrames: 4,
    spDelta: 6,
    jpGain: 8,
    cancelWindow: { startFrame: 7, endFrame: 13 },
    invulnWindow: { startFrame: 0, endFrame: 0 },
    hitbox: {
      center: { x: 0.0, y: 1.22, z: -0.92 },
      size: { x: 0.46, y: 0.36, z: 0.72 },
    },
    hurtbox: {
      center: { x: 0.0, y: 0.9, z: 0.0 },
      size: { x: 0.7, y: 1.8, z: 0.62 },
    },
  },
  {
    id: 'move_guard_break',
    name: 'Spacca-Guardia Caricato',
    inputNotation: '6H / R2',
    tag: 'guard_break',
    startupFrames: 18,
    activeFrames: 5,
    recoveryFrames: 22,
    onHitAdvantage: 14,
    onBlockAdvantage: 8,
    damage: 135,
    hitstopFrames: 11,
    spDelta: 12,
    jpGain: 18,
    cancelWindow: { startFrame: 21, endFrame: 28 },
    invulnWindow: { startFrame: 10, endFrame: 17 },
    hitbox: {
      center: { x: 0.0, y: 1.15, z: -1.18 },
      size: { x: 0.78, y: 0.68, z: 0.95 },
    },
    hurtbox: {
      center: { x: 0.0, y: 0.9, z: -0.15 },
      size: { x: 0.74, y: 1.8, z: 0.68 },
    },
  },
  {
    id: 'move_special_sp',
    name: 'Turbina Tagliante SP',
    inputNotation: '236+SP',
    tag: 'special_sp',
    startupFrames: 11,
    activeFrames: 8,
    recoveryFrames: 19,
    onHitAdvantage: 9,
    onBlockAdvantage: -4,
    damage: 165,
    hitstopFrames: 9,
    spDelta: -35,
    jpGain: 22,
    cancelWindow: { startFrame: 14, endFrame: 22 },
    invulnWindow: { startFrame: 1, endFrame: 7 },
    hitbox: {
      center: { x: 0.0, y: 1.08, z: -1.35 },
      size: { x: 0.92, y: 0.86, z: 1.15 },
    },
    hurtbox: {
      center: { x: 0.0, y: 0.88, z: -0.2 },
      size: { x: 0.72, y: 1.76, z: 0.7 },
    },
  },
  {
    id: 'move_jankie_link',
    name: 'Slaughter Rush (Jankie Link)',
    inputNotation: 'L2+R2 (JP=100)',
    tag: 'jankie_link',
    startupFrames: 8,
    activeFrames: 10,
    recoveryFrames: 16,
    onHitAdvantage: 18,
    onBlockAdvantage: 3,
    damage: 240,
    hitstopFrames: 14,
    spDelta: 0,
    jpGain: -100,
    cancelWindow: { startFrame: 12, endFrame: 24 },
    invulnWindow: { startFrame: 1, endFrame: 14 },
    hitbox: {
      center: { x: 0.0, y: 1.1, z: -1.48 },
      size: { x: 1.1, y: 1.05, z: 1.32 },
    },
    hurtbox: {
      center: { x: 0.0, y: 0.9, z: -0.1 },
      size: { x: 0.68, y: 1.8, z: 0.66 },
    },
  },
  {
    id: 'move_sub_l1',
    name: 'Scatto Sostituzione L1',
    inputNotation: 'L1',
    tag: 'substitution_l1',
    startupFrames: 3,
    activeFrames: 2,
    recoveryFrames: 12,
    onHitAdvantage: 0,
    onBlockAdvantage: 0,
    damage: 0,
    hitstopFrames: 0,
    spDelta: -20,
    jpGain: 5,
    cancelWindow: { startFrame: 10, endFrame: 17 },
    invulnWindow: { startFrame: 1, endFrame: 11 },
    hitbox: {
      center: { x: 0.0, y: 0.95, z: -0.55 },
      size: { x: 0.65, y: 0.65, z: 0.55 },
    },
    hurtbox: {
      center: { x: 0.0, y: 0.9, z: 0.0 },
      size: { x: 0.64, y: 1.8, z: 0.58 },
    },
  },
];

export type FramePhase = 'startup' | 'active' | 'recovery';

export function getTotalFrames(move: CombatMoveData): number {
  return (
    Math.max(1, move.startupFrames) +
    Math.max(1, move.activeFrames) +
    Math.max(1, move.recoveryFrames)
  );
}

export function getFramePhase(move: CombatMoveData, frame1Based: number): FramePhase {
  if (frame1Based <= move.startupFrames) return 'startup';
  if (frame1Based <= move.startupFrames + move.activeFrames) return 'active';
  return 'recovery';
}

export function isFrameInWindow(
  frame1Based: number,
  win: { startFrame: number; endFrame: number },
): boolean {
  if (win.startFrame <= 0 || win.endFrame <= 0) return false;
  return frame1Based >= win.startFrame && frame1Based <= win.endFrame;
}

/**
 * Enforces Godot arena grounding invariant: minY = center.y - size.y / 2 >= 0.00m.
 */
export function clampVolumeMinY(vol: GodotBoxVolume): GodotBoxVolume {
  const halfH = Math.max(0.05, vol.size.y / 2);
  const clampedCenterY = Math.max(halfH, vol.center.y);
  return {
    center: {
      x: Number(vol.center.x.toFixed(3)),
      y: Number(clampedCenterY.toFixed(3)),
      z: Number(vol.center.z.toFixed(3)),
    },
    size: {
      x: Number(Math.max(0.1, vol.size.x).toFixed(3)),
      y: Number(Math.max(0.1, vol.size.y).toFixed(3)),
      z: Number(Math.max(0.1, vol.size.z).toFixed(3)),
    },
  };
}

export function getVolumeMinY(vol: GodotBoxVolume): number {
  return Number((vol.center.y - vol.size.y / 2).toFixed(3));
}

export function buildCombatTimingsJson(moves: CombatMoveData[]) {
  return {
    schemaVersion: '1.0.0',
    project: 'The Slaughter~out!?',
    engine: 'Godot 4.8 (GDScript / Forward+)',
    coordinateSystem: {
      upAxis: '+Y',
      forwardAxis: '-Z',
      units: 'meters',
      groundPlaneMinY: 0.0,
    },
    fps: COMBAT_FPS,
    frameDurationSec: Number((1 / COMBAT_FPS).toFixed(6)),
    trainingComboDrillColors: {
      startup: '#EAB308',
      active: '#EF4444',
      recovery: '#3B82F6',
    },
    moves: moves.map((m) => {
      const totalFrames = getTotalFrames(m);
      const hitbox = clampVolumeMinY(m.hitbox);
      const hurtbox = clampVolumeMinY(m.hurtbox);
      return {
        id: m.id,
        name: m.name,
        input_notation: m.inputNotation,
        tag: m.tag,
        frame_data: {
          startup: m.startupFrames,
          active: m.activeFrames,
          recovery: m.recoveryFrames,
          total_frames: totalFrames,
          total_duration_sec: Number((totalFrames / COMBAT_FPS).toFixed(4)),
          on_hit_advantage: m.onHitAdvantage,
          on_block_advantage: m.onBlockAdvantage,
          hitstop_frames: m.hitstopFrames,
        },
        combat_stats: {
          damage: m.damage,
          sp_delta: m.spDelta,
          jp_gain: m.jpGain,
        },
        windows: {
          cancel:
            m.cancelWindow.startFrame > 0
              ? {
                  start_frame: m.cancelWindow.startFrame,
                  end_frame: Math.min(totalFrames, m.cancelWindow.endFrame),
                }
              : null,
          invulnerability_iframes:
            m.invulnWindow.startFrame > 0
              ? {
                  start_frame: m.invulnWindow.startFrame,
                  end_frame: Math.min(totalFrames, m.invulnWindow.endFrame),
                }
              : null,
        },
        volumes_meters: {
          hitbox: {
            center: hitbox.center,
            size: hitbox.size,
            min_y: getVolumeMinY(hitbox),
          },
          hurtbox: {
            center: hurtbox.center,
            size: hurtbox.size,
            min_y: getVolumeMinY(hurtbox),
          },
        },
      };
    }),
  };
}
