export type ToolId = 'generator' | 'animation' | 'vfx' | 'physics';

export type ArtStyle = 'pixel' | 'vector' | 'lowpoly3d';

export type AssetArchetype =
  | 'knight'
  | 'mage'
  | 'drone'
  | 'golem'
  | 'ranger'
  | 'starfighter';

export type WeaponType = 'sword' | 'staff' | 'blaster' | 'hammer' | 'twinblade' | 'none';

export type AnimationClipName = 'idle' | 'corsa' | 'salto' | 'attacco';

export interface ColorPalette {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  shadow: string;
  highlight: string;
}

export interface AssetBlueprint {
  name: string;
  prompt: string;
  style: ArtStyle;
  archetype: AssetArchetype;
  weapon: WeaponType;
  hasCape: boolean;
  hasWings: boolean;
  hasHorns: boolean;
  hasVisor: boolean;
  hasFloatingCore: boolean;
  seed: number;
  silhouetteScale: {
    head: number;
    torsoWidth: number;
    limbLength: number;
  };
  palette: ColorPalette;
}

export interface PivotPoint {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

export interface AnimationClipConfig {
  name: AnimationClipName;
  label: string;
  row: number;
  frameCount: number;
  fps: number;
  loop: boolean;
  pingPong: boolean;
  pivot: PivotPoint;
  frameDurations: number[]; // multiplier per frame (1.0 = normal)
}

export interface AnimationsJsonOutput {
  schemaVersion: string;
  assetName: string;
  style: ArtStyle;
  spriteSheet: {
    file: string;
    svgFile: string;
    frameWidth: number;
    frameHeight: number;
    columns: number;
    rows: number;
    sheetWidth: number;
    sheetHeight: number;
  };
  clips: Record<
    AnimationClipName,
    {
      fps: number;
      frameDurationMs: number;
      loop: boolean;
      pingPong: boolean;
      pivot: PivotPoint;
      frames: Array<{
        index: number;
        x: number;
        y: number;
        w: number;
        h: number;
        durationMultiplier: number;
      }>;
    }
  >;
}

export type VfxPresetId = 'esplosione' | 'scia' | 'aura_magica' | 'impatto';

export interface VfxConfig {
  presetId: VfxPresetId;
  name: string;
  emissionRate: number; // particles per second (or burst size for one-shot)
  burstCount: number;
  continuous: boolean;
  lifetime: number; // seconds
  speed: number; // px/s
  spreadAngle: number; // degrees 0..360
  sizeStart: number; // px
  sizeEnd: number; // px
  gravity: number; // px/s^2
  turbulence: number; // 0..100
  orbitStrength: number; // 0..100
  blendMode: 'lighter' | 'source-over';
  shape: 'circle' | 'spark' | 'ring' | 'diamond';
  colorStart: string;
  colorMid: string;
  colorEnd: string;
  shockwave: boolean;
  glowIntensity: number; // 0..2
}

export interface HitboxConfig {
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
}

export interface PhysicsConfig {
  gravity: number; // px/s^2 (e.g. 980)
  friction: number; // 0..1
  airDrag: number; // 0..0.2
  characterMass: number; // kg
  characterRestitution: number; // bounce 0..1
  jumpForce: number; // px/s
  moveSpeed: number; // px/s
  characterHitbox: HitboxConfig;
  objectMass: number; // kg
  objectRestitution: number; // bounce 0..1
  objectFriction: number; // 0..1
  objectHitbox: {
    width: number;
    height: number;
  };
}

export interface ExportManifest {
  exportedAt: string;
  files: Array<{
    path: string;
    sizeBytes: number;
    description: string;
  }>;
}
