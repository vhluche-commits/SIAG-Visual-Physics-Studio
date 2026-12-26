export type ToolId = 'pbr' | 'combat' | 'vfx' | 'physics';

// ============================================================
// 1. PS2 PBR Texture, Decal & Icon Lab (Godot 4.8 Forward+)
// ============================================================
export type PbrAssetCategory = 'texture' | 'decal' | 'icon';

export type PbrResolution = 128 | 256 | 512;

export type PbrPatternId =
  | 'concrete_grit'
  | 'rusted_grate'
  | 'bolted_steel'
  | 'slaughter_tile'
  | 'hazard_stripe'
  | 'decal_crater'
  | 'decal_oil_rust'
  | 'decal_ringout'
  | 'icon_guard_break'
  | 'icon_jankie_link'
  | 'icon_special_sp'
  | 'icon_sub_l1';

export interface Ps2IndustrialPalette {
  id: string;
  name: string;
  anthracite: string;
  oxidizedSteel: string;
  industrialRust: string;
  warningAmber: string;
  terminalCyan: string;
  grittyConcrete: string;
}

export interface PbrMaterialConfig {
  name: string;
  category: PbrAssetCategory;
  pattern: PbrPatternId;
  resolution: PbrResolution;
  prompt: string;
  seed: number;
  detailScale: number; // 1..8
  wearAmount: number; // 0..1
  gritPosterize: number; // 0..1 (PS2 16-bit gritty quantization/dither)
  roughnessBase: number; // 0..1
  metallicBase: number; // 0..1
  aoStrength: number; // 0..1
  normalStrength: number; // 0.2..3.0
  accentColorKey: 'warningAmber' | 'industrialRust' | 'terminalCyan' | 'oxidizedSteel';
}

// ============================================================
// 2. Combat Timing & Hitbox Timeline (60 FPS — Godot Y-Up, -Z Forward)
// ============================================================
export type CanonicalMoveTag =
  | 'base'
  | 'guard_break'
  | 'special_sp'
  | 'jankie_link'
  | 'substitution_l1';

export interface GodotVec3 {
  x: number;
  y: number;
  z: number;
}

export interface GodotBoxVolume {
  center: GodotVec3; // meters, Y-Up, -Z Forward, minY = center.y - size.y/2 >= 0
  size: GodotVec3; // width (X), height (Y), depth (Z) in meters
}

export interface FrameWindow {
  startFrame: number; // 1-indexed inclusive (0 = disabled)
  endFrame: number; // 1-indexed inclusive
}

export interface CombatMoveData {
  id: string;
  name: string;
  inputNotation: string;
  tag: CanonicalMoveTag;
  startupFrames: number;
  activeFrames: number;
  recoveryFrames: number;
  onHitAdvantage: number;
  onBlockAdvantage: number;
  damage: number;
  hitstopFrames: number;
  spDelta: number; // negative = cost, positive = gain
  jpGain: number; // Jankie Point gain toward JP=100
  cancelWindow: FrameWindow;
  invulnWindow: FrameWindow;
  hitbox: GodotBoxVolume;
  hurtbox: GodotBoxVolume;
}

// ============================================================
// 3. Godot 4.8 VFX & .gdshader Lab
// ============================================================
export type GodotVfxPresetId =
  | 'hit_spark_light'
  | 'hit_spark_heavy'
  | 'guard_break_shockwave'
  | 'jankie_link_aura'
  | 'special_sp_trail'
  | 'substitution_l1_flash'
  | 'ui_dark_glass_glitch';

export type GodotShaderType = 'spatial' | 'canvas_item';

export type GodotEmissionShape = 'POINT' | 'SPHERE' | 'RING' | 'BOX';

export interface ColorRampStop {
  offset: number; // 0..1
  color: string; // #RRGGBB
  alpha: number; // 0..1
}

export interface GodotVfxConfig {
  presetId: GodotVfxPresetId;
  name: string;
  shaderType: GodotShaderType;
  shaderFileName: string;
  // 1:1 Godot 4.8 GPUParticles3D
  amount: number;
  lifetime: number; // seconds
  explosiveness: number; // 0..1
  oneShot: boolean;
  // 1:1 Godot 4.8 ParticleProcessMaterial
  emissionShape: GodotEmissionShape;
  emissionRadius: number; // meters
  spread: number; // degrees 0..180
  initialVelocityMin: number; // m/s
  initialVelocityMax: number; // m/s
  gravity: GodotVec3; // m/s^2 (Y-Up)
  dampingMin: number;
  dampingMax: number;
  scaleCurve: [number, number, number]; // start, mid, end
  colorRamp: [ColorRampStop, ColorRampStop, ColorRampStop];
  // Shader Uniforms
  additiveBlend: boolean;
  emissionEnergy: number; // 0.5..6.0
  distortionStrength: number; // 0..1
  scanlineDensity: number; // 40..480 (canvas_item)
  fresnelPower: number; // 0.5..6.0 (spatial)
  ps2DitherSteps: number; // 4..32
  shockwaveRing: boolean;
}

// ============================================================
// 4. Godot 4.8 3D Arena Fighter Physics (Y-Up, -Z Forward, minY = 0)
// ============================================================
export interface FighterPhysicsConfig {
  gravityMps2: number; // m/s^2 downward magnitude (e.g. 24.5)
  juggleGravityScale: number; // multiplier during airborne hitstun
  groundFrictionMps2: number; // deceleration on floor
  airDrag: number; // 0..4
  fighterMassKg: number;
  wallBounceRestitution: number; // 0..0.95
  floorBounceRestitution: number; // 0..0.85
  knockbackDecay: number;
  hitstopFramesHeavy: number; // frames @ 60 FPS
  walkSpeedMps: number;
  dashSpeedMps: number;
  jumpVelocityMps: number;
  arenaRadiusM: number; // wall boundary at ±arenaRadiusM
  capsuleRadiusM: number;
  capsuleHeightM: number; // grounded with minY = 0.00
}

export interface ExportManifest {
  exportedAt: string;
  files: Array<{
    path: string;
    sizeBytes: number;
    description: string;
  }>;
}
