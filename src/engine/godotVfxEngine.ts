import { GodotVfxConfig, GodotVfxPresetId } from '../types/studio';

export interface PreviewParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  lifetime: number;
  rot: number;
  vRot: number;
  orbitAngle: number;
}

export interface PreviewRing {
  x: number;
  y: number;
  age: number;
  lifetime: number;
  maxRadius: number;
}

export const DEFAULT_GODOT_VFX_PRESETS: Record<GodotVfxPresetId, GodotVfxConfig> = {
  hit_spark_light: {
    presetId: 'hit_spark_light',
    name: 'Hit-Spark Leggero',
    shaderType: 'spatial',
    shaderFileName: 'vfx_hit_spark_light.gdshader',
    amount: 24,
    lifetime: 0.28,
    explosiveness: 0.92,
    oneShot: true,
    emissionShape: 'POINT',
    emissionRadius: 0.08,
    spread: 115,
    initialVelocityMin: 4.5,
    initialVelocityMax: 9.2,
    gravity: { x: 0, y: -9.8, z: 0 },
    dampingMin: 2.0,
    dampingMax: 4.0,
    scaleCurve: [1.0, 0.55, 0.08],
    colorRamp: [
      { offset: 0.0, color: '#FEF3C7', alpha: 1.0 },
      { offset: 0.45, color: '#F59E0B', alpha: 0.9 },
      { offset: 1.0, color: '#B45309', alpha: 0.0 },
    ],
    additiveBlend: true,
    emissionEnergy: 3.2,
    distortionStrength: 0.08,
    scanlineDensity: 180,
    fresnelPower: 2.0,
    ps2DitherSteps: 12,
    shockwaveRing: false,
  },
  hit_spark_heavy: {
    presetId: 'hit_spark_heavy',
    name: 'Hit-Spark Pesante',
    shaderType: 'spatial',
    shaderFileName: 'vfx_hit_spark_heavy.gdshader',
    amount: 56,
    lifetime: 0.48,
    explosiveness: 0.96,
    oneShot: true,
    emissionShape: 'SPHERE',
    emissionRadius: 0.22,
    spread: 165,
    initialVelocityMin: 7.0,
    initialVelocityMax: 15.5,
    gravity: { x: 0, y: -14.0, z: 0 },
    dampingMin: 1.5,
    dampingMax: 3.5,
    scaleCurve: [1.35, 0.78, 0.05],
    colorRamp: [
      { offset: 0.0, color: '#FFF7ED', alpha: 1.0 },
      { offset: 0.4, color: '#F97316', alpha: 0.95 },
      { offset: 1.0, color: '#DC2626', alpha: 0.0 },
    ],
    additiveBlend: true,
    emissionEnergy: 4.4,
    distortionStrength: 0.22,
    scanlineDensity: 180,
    fresnelPower: 1.8,
    ps2DitherSteps: 10,
    shockwaveRing: true,
  },
  guard_break_shockwave: {
    presetId: 'guard_break_shockwave',
    name: 'Shockwave Guard Break',
    shaderType: 'spatial',
    shaderFileName: 'vfx_guard_break_shockwave.gdshader',
    amount: 64,
    lifetime: 0.62,
    explosiveness: 0.98,
    oneShot: true,
    emissionShape: 'RING',
    emissionRadius: 0.45,
    spread: 180,
    initialVelocityMin: 6.0,
    initialVelocityMax: 13.0,
    gravity: { x: 0, y: -6.0, z: 0 },
    dampingMin: 3.5,
    dampingMax: 6.0,
    scaleCurve: [1.5, 0.9, 0.1],
    colorRamp: [
      { offset: 0.0, color: '#FECACA', alpha: 1.0 },
      { offset: 0.38, color: '#EF4444', alpha: 0.95 },
      { offset: 1.0, color: '#7F1D1D', alpha: 0.0 },
    ],
    additiveBlend: true,
    emissionEnergy: 4.8,
    distortionStrength: 0.35,
    scanlineDensity: 180,
    fresnelPower: 2.6,
    ps2DitherSteps: 10,
    shockwaveRing: true,
  },
  jankie_link_aura: {
    presetId: 'jankie_link_aura',
    name: 'Aura Jankie Link (JP=100)',
    shaderType: 'spatial',
    shaderFileName: 'vfx_jankie_link_aura.gdshader',
    amount: 72,
    lifetime: 1.15,
    explosiveness: 0.05,
    oneShot: false,
    emissionShape: 'RING',
    emissionRadius: 0.62,
    spread: 32,
    initialVelocityMin: 2.2,
    initialVelocityMax: 4.8,
    gravity: { x: 0, y: 4.8, z: 0 },
    dampingMin: 0.4,
    dampingMax: 1.2,
    scaleCurve: [0.55, 1.15, 0.15],
    colorRamp: [
      { offset: 0.0, color: '#ECFEFF', alpha: 0.95 },
      { offset: 0.48, color: '#22D3EE', alpha: 0.85 },
      { offset: 1.0, color: '#0E7490', alpha: 0.0 },
    ],
    additiveBlend: true,
    emissionEnergy: 3.8,
    distortionStrength: 0.28,
    scanlineDensity: 200,
    fresnelPower: 3.2,
    ps2DitherSteps: 12,
    shockwaveRing: true,
  },
  special_sp_trail: {
    presetId: 'special_sp_trail',
    name: 'Scia Speciale SP',
    shaderType: 'spatial',
    shaderFileName: 'vfx_special_sp_trail.gdshader',
    amount: 80,
    lifetime: 0.55,
    explosiveness: 0.0,
    oneShot: false,
    emissionShape: 'BOX',
    emissionRadius: 0.3,
    spread: 24,
    initialVelocityMin: 1.5,
    initialVelocityMax: 3.8,
    gravity: { x: 0, y: 0.4, z: 0 },
    dampingMin: 1.2,
    dampingMax: 2.4,
    scaleCurve: [1.1, 0.72, 0.05],
    colorRamp: [
      { offset: 0.0, color: '#FEF08A', alpha: 1.0 },
      { offset: 0.5, color: '#F59E0B', alpha: 0.85 },
      { offset: 1.0, color: '#991B1B', alpha: 0.0 },
    ],
    additiveBlend: true,
    emissionEnergy: 3.6,
    distortionStrength: 0.18,
    scanlineDensity: 180,
    fresnelPower: 2.2,
    ps2DitherSteps: 14,
    shockwaveRing: false,
  },
  substitution_l1_flash: {
    presetId: 'substitution_l1_flash',
    name: 'Flash Sostituzione L1',
    shaderType: 'spatial',
    shaderFileName: 'vfx_substitution_l1_flash.gdshader',
    amount: 42,
    lifetime: 0.36,
    explosiveness: 0.94,
    oneShot: true,
    emissionShape: 'SPHERE',
    emissionRadius: 0.5,
    spread: 180,
    initialVelocityMin: 3.0,
    initialVelocityMax: 7.5,
    gravity: { x: 0, y: 1.2, z: 0 },
    dampingMin: 4.0,
    dampingMax: 7.0,
    scaleCurve: [1.2, 0.85, 0.0],
    colorRamp: [
      { offset: 0.0, color: '#FFFFFF', alpha: 1.0 },
      { offset: 0.45, color: '#38BDF8', alpha: 0.85 },
      { offset: 1.0, color: '#1E293B', alpha: 0.0 },
    ],
    additiveBlend: true,
    emissionEnergy: 3.5,
    distortionStrength: 0.32,
    scanlineDensity: 180,
    fresnelPower: 2.8,
    ps2DitherSteps: 8,
    shockwaveRing: true,
  },
  ui_dark_glass_glitch: {
    presetId: 'ui_dark_glass_glitch',
    name: 'Glitch Terminale UI Dark Glass',
    shaderType: 'canvas_item',
    shaderFileName: 'ui_dark_glass_glitch.gdshader',
    amount: 16,
    lifetime: 0.8,
    explosiveness: 0.25,
    oneShot: false,
    emissionShape: 'BOX',
    emissionRadius: 1.0,
    spread: 15,
    initialVelocityMin: 0.5,
    initialVelocityMax: 1.8,
    gravity: { x: 0, y: 0, z: 0 },
    dampingMin: 0.5,
    dampingMax: 1.0,
    scaleCurve: [1.0, 1.0, 0.8],
    colorRamp: [
      { offset: 0.0, color: '#22D3EE', alpha: 0.9 },
      { offset: 0.5, color: '#F59E0B', alpha: 0.65 },
      { offset: 1.0, color: '#EF4444', alpha: 0.0 },
    ],
    additiveBlend: false,
    emissionEnergy: 1.8,
    distortionStrength: 0.42,
    scanlineDensity: 240,
    fresnelPower: 1.5,
    ps2DitherSteps: 12,
    shockwaveRing: false,
  },
};

export function hexToRgbArray(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [245, 158, 11];
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function hexToGodotVec4(hex: string, alpha = 1): string {
  const [r, g, b] = hexToRgbArray(hex);
  return `vec4(${(r / 255).toFixed(3)}, ${(g / 255).toFixed(3)}, ${(b / 255).toFixed(3)}, ${alpha.toFixed(2)})`;
}

export function sampleRampColor(cfg: GodotVfxConfig, t: number): { css: string; alpha: number } {
  const clamped = Math.max(0, Math.min(1, t));
  const [s0, s1, s2] = cfg.colorRamp;
  const firstHalf = clamped <= s1.offset;
  const a = firstHalf ? s0 : s1;
  const b = firstHalf ? s1 : s2;
  const span = Math.max(0.001, b.offset - a.offset);
  const localT = Math.max(0, Math.min(1, (clamped - a.offset) / span));
  const [r1, g1, b1] = hexToRgbArray(a.color);
  const [r2, g2, b2] = hexToRgbArray(b.color);
  const r = Math.round(r1 + (r2 - r1) * localT);
  const g = Math.round(g1 + (g2 - g1) * localT);
  const bl = Math.round(b1 + (b2 - b1) * localT);
  const alpha = a.alpha + (b.alpha - a.alpha) * localT;
  return { css: `rgb(${r}, ${g}, ${bl})`, alpha };
}

export function sampleScaleCurve(curve: [number, number, number], t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped < 0.5) {
    return curve[0] + (curve[1] - curve[0]) * (clamped * 2);
  }
  return curve[1] + (curve[2] - curve[1]) * ((clamped - 0.5) * 2);
}

export function spawnGodotPreviewParticles(
  cfg: GodotVfxConfig,
  ox: number,
  oy: number,
  count: number,
): PreviewParticle[] {
  const out: PreviewParticle[] = [];
  const pxPerMeter = 36;
  const spreadRad = (cfg.spread * Math.PI) / 180;

  for (let i = 0; i < count; i++) {
    const baseAngle =
      cfg.presetId === 'jankie_link_aura' ? -Math.PI / 2 : -Math.PI / 2;
    const angle =
      cfg.spread >= 175
        ? Math.random() * Math.PI * 2
        : baseAngle + (Math.random() * 2 - 1) * spreadRad;
    const speedM =
      cfg.initialVelocityMin +
      Math.random() * Math.max(0.1, cfg.initialVelocityMax - cfg.initialVelocityMin);
    const speedPx = speedM * pxPerMeter;
    const orbitAngle = Math.random() * Math.PI * 2;
    const radiusPx = cfg.emissionRadius * 95;

    let sx = ox;
    let sy = oy;
    if (cfg.emissionShape === 'RING') {
      sx = ox + Math.cos(orbitAngle) * radiusPx;
      sy = oy + Math.sin(orbitAngle) * radiusPx * 0.45;
    } else if (cfg.emissionShape === 'SPHERE') {
      const r = Math.random() * radiusPx;
      sx = ox + Math.cos(orbitAngle) * r;
      sy = oy + Math.sin(orbitAngle) * r;
    } else if (cfg.emissionShape === 'BOX') {
      sx = ox + (Math.random() - 0.5) * radiusPx * 2;
      sy = oy + (Math.random() - 0.5) * radiusPx;
    }

    out.push({
      x: sx,
      y: sy,
      vx: Math.cos(angle) * speedPx,
      vy: Math.sin(angle) * speedPx,
      age: 0,
      lifetime: cfg.lifetime * (0.75 + Math.random() * 0.5),
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 7,
      orbitAngle,
    });
  }
  return out;
}

export function stepGodotPreviewParticles(
  particles: PreviewParticle[],
  cfg: GodotVfxConfig,
  ox: number,
  oy: number,
  dt: number,
): PreviewParticle[] {
  const pxPerMeter = 36;
  // Convert Godot Y-Up gravity into canvas Y-Down acceleration
  const gx = cfg.gravity.x * pxPerMeter;
  const gy = -cfg.gravity.y * pxPerMeter;
  const avgDamp = (cfg.dampingMin + cfg.dampingMax) * 0.5;
  const dampFactor = Math.max(0, 1 - avgDamp * 0.15 * dt);

  const next: PreviewParticle[] = [];
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const age = p.age + dt;
    if (age >= p.lifetime) continue;

    let vx = (p.vx + gx * dt) * dampFactor;
    let vy = (p.vy + gy * dt) * dampFactor;

    if (cfg.presetId === 'jankie_link_aura') {
      const dx = ox - p.x;
      vx += dx * 2.2 * dt + Math.sin(age * 16 + p.orbitAngle) * 28 * dt;
    }

    next.push({
      ...p,
      x: p.x + vx * dt,
      y: p.y + vy * dt,
      vx,
      vy,
      age,
      rot: p.rot + p.vRot * dt,
    });
  }
  return next;
}

/**
 * Generates syntactically valid Godot 4.8 Shading Language (.gdshader)
 * strictly using `shader_type spatial;` (3D Combat VFX) or `shader_type canvas_item;` (Dark Glass UI).
 */
export function generateGodotShaderCode(cfg: GodotVfxConfig): string {
  const c0 = hexToGodotVec4(cfg.colorRamp[0].color, cfg.colorRamp[0].alpha);
  const c1 = hexToGodotVec4(cfg.colorRamp[1].color, cfg.colorRamp[1].alpha);
  const c2 = hexToGodotVec4(cfg.colorRamp[2].color, cfg.colorRamp[2].alpha);

  if (cfg.shaderType === 'canvas_item') {
    return `// The Slaughter~out!? — Godot 4.8 Forward+ UI Shader (${cfg.name})
shader_type canvas_item;
render_mode blend_mix;

// Tinta primaria Dark Glass Industrial (Ciano / Ambra / Rosso)
uniform vec4 tint_primary : source_color = ${c0};
// Tinta di disturbo cromatico secondaria
uniform vec4 tint_accent : source_color = ${c1};
// Intensita distorsione/glitch orizzontale del terminale (0.0 - 1.0)
uniform float distortion_strength : hint_range(0.0, 1.0, 0.01) = ${cfg.distortionStrength.toFixed(2)};
// Densita scanline stile CRT/PS2
uniform float scanline_density : hint_range(40.0, 480.0, 1.0) = ${cfg.scanlineDensity.toFixed(1)};
// Energia emissiva bordo pannello Dark Glass
uniform float emission_energy : hint_range(0.5, 6.0, 0.05) = ${cfg.emissionEnergy.toFixed(2)};
// Livelli di quantizzazione PS2 per grana industriale
uniform float ps2_dither_steps : hint_range(4.0, 32.0, 1.0) = ${cfg.ps2DitherSteps.toFixed(1)};
// Cattura schermo sottostante per effetto vetro scuro
uniform sampler2D screen_texture : hint_screen_texture, filter_linear_mipmap;

float hash12(vec2 p) {
\tvec3 p3 = fract(vec3(p.xyx) * 0.1031);
\tp3 += dot(p3, p3.yzx + 33.33);
\treturn fract((p3.x + p3.y) * p3.z);
}

void fragment() {
\tvec2 uv = SCREEN_UV;
\tfloat row_band = floor(uv.y * 28.0);
\tfloat glitch_pulse = step(0.84, hash12(vec2(row_band, floor(TIME * 12.0))));
\tfloat offset_x = (hash12(vec2(row_band, TIME)) - 0.5) * 0.04 * distortion_strength * glitch_pulse;

\t// Separazione canali RGB su slice glitch
\tfloat r = texture(screen_texture, uv + vec2(offset_x * 1.4, 0.0)).r;
\tfloat g = texture(screen_texture, uv + vec2(offset_x * 0.4, 0.0)).g;
\tfloat b = texture(screen_texture, uv - vec2(offset_x * 1.2, 0.0)).b;
\tvec3 glass_bg = vec3(r, g, b) * 0.42;

\t// Scanline industriali e vignettatura bordo
\tfloat scanline = 0.88 + 0.12 * sin(UV.y * scanline_density * 3.14159);
\tfloat edge = smoothstep(0.42, 0.5, max(abs(UV.x - 0.5), abs(UV.y - 0.5)));

\tvec3 col = mix(glass_bg, tint_primary.rgb * 0.35, 0.45) * scanline;
\tcol += mix(tint_primary.rgb, tint_accent.rgb, glitch_pulse) * edge * emission_energy * 0.45;
\tcol = floor(col * ps2_dither_steps) / ps2_dither_steps;

\tCOLOR = vec4(col, clamp(0.82 + edge * 0.18, 0.0, 1.0));
}
`;
  }

  const blendMode = cfg.additiveBlend ? 'blend_add' : 'blend_mix';
  return `// The Slaughter~out!? — Godot 4.8 Forward+ Combat VFX Shader (${cfg.name})
shader_type spatial;
render_mode ${blendMode}, depth_draw_never, cull_disabled, unshaded;

// Colore nucleo iniziale (t = 0.0)
uniform vec4 color_core : source_color = ${c0};
// Colore corpo intermedio (t = 0.5)
uniform vec4 color_mid : source_color = ${c1};
// Colore dissolvenza finale (t = 1.0)
uniform vec4 color_edge : source_color = ${c2};
// Moltiplicatore emissivo HDR per glow Forward+
uniform float emission_energy : hint_range(0.5, 6.0, 0.05) = ${cfg.emissionEnergy.toFixed(2)};
// Intensita distorsione radiale/fiamma PS2
uniform float distortion_strength : hint_range(0.0, 1.0, 0.01) = ${cfg.distortionStrength.toFixed(2)};
// Potenza Fresnel per auree 3D e shockwave
uniform float fresnel_power : hint_range(0.5, 6.0, 0.1) = ${cfg.fresnelPower.toFixed(2)};
// Quantizzazione gradiente stile PS2 (bande nitide)
uniform float ps2_dither_steps : hint_range(4.0, 32.0, 1.0) = ${cfg.ps2DitherSteps.toFixed(1)};
// Velocita scorrimento UV effetto
uniform float scroll_speed : hint_range(0.1, 8.0, 0.1) = ${(Math.max(0.5, cfg.initialVelocityMax * 0.25)).toFixed(2)};

varying float v_life_t;

float ps2_noise(vec2 p) {
\tvec2 i = floor(p);
\tvec2 f = fract(p);
\tf = f * f * (3.0 - 2.0 * f);
\tfloat a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
\tfloat b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
\tfloat c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
\tfloat d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
\treturn mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void vertex() {
\t// Billboard particellare orientato verso la camera di combattimento
\tMODELVIEW_MATRIX = VIEW_MATRIX * mat4(
\t\tINV_VIEW_MATRIX[0],
\t\tINV_VIEW_MATRIX[1],
\t\tINV_VIEW_MATRIX[2],
\t\tMODEL_MATRIX[3]
\t);
\tv_life_t = INSTANCE_CUSTOM.y;
}

void fragment() {
\tvec2 centered = UV * 2.0 - 1.0;
\tfloat dist = length(centered);
\tfloat n = ps2_noise(UV * 5.0 - vec2(0.0, TIME * scroll_speed));
\tfloat warped_dist = dist + (n - 0.5) * 0.35 * distortion_strength;

\tfloat mask = smoothstep(0.95, 0.12, warped_dist);
\t${
    cfg.shockwaveRing
      ? `float ring = smoothstep(0.11, 0.0, abs(warped_dist - fract(TIME * 1.35) * 0.88));`
      : `float ring = 0.0;`
  }
\tfloat fresnel = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), fresnel_power);

\tfloat energy_field = clamp(mask + ring * 0.8 + fresnel * 0.25, 0.0, 1.0);
\tfloat stepped = floor(energy_field * ps2_dither_steps) / ps2_dither_steps;

\tvec3 col = mix(color_edge.rgb, color_mid.rgb, smoothstep(0.15, 0.6, stepped));
\tcol = mix(col, color_core.rgb, smoothstep(0.6, 0.95, stepped));

\tALBEDO = col * COLOR.rgb;
\tEMISSION = col * emission_energy * stepped;
\tALPHA = clamp(stepped * COLOR.a * (1.0 - v_life_t * 0.85), 0.0, 1.0);
}
`;
}

/**
 * Exports 1:1 Godot 4.8 GPUParticles3D + ParticleProcessMaterial preset JSON.
 */
export function buildGodotVfxPresetsJson(
  activePreset: GodotVfxPresetId,
  allPresets: Record<GodotVfxPresetId, GodotVfxConfig>,
) {
  const mapped: Record<string, unknown> = {};
  (Object.keys(allPresets) as GodotVfxPresetId[]).forEach((id) => {
    const p = allPresets[id];
    mapped[id] = {
      name: p.name,
      shader_type: p.shaderType,
      shader_file: `vfx/${p.shaderFileName}`,
      gpu_particles_3d: {
        amount: Math.round(p.amount),
        lifetime: Number(p.lifetime.toFixed(3)),
        explosiveness: Number(p.explosiveness.toFixed(3)),
        one_shot: p.oneShot,
        fixed_fps: 60,
      },
      particle_process_material: {
        emission_shape: p.emissionShape,
        emission_radius: Number(p.emissionRadius.toFixed(3)),
        spread: Number(p.spread.toFixed(1)),
        initial_velocity_min: Number(p.initialVelocityMin.toFixed(2)),
        initial_velocity_max: Number(p.initialVelocityMax.toFixed(2)),
        gravity: {
          x: Number(p.gravity.x.toFixed(2)),
          y: Number(p.gravity.y.toFixed(2)),
          z: Number(p.gravity.z.toFixed(2)),
        },
        damping_min: Number(p.dampingMin.toFixed(2)),
        damping_max: Number(p.dampingMax.toFixed(2)),
        scale_curve: {
          keyframes: [
            { t: 0.0, value: Number(p.scaleCurve[0].toFixed(2)) },
            { t: 0.5, value: Number(p.scaleCurve[1].toFixed(2)) },
            { t: 1.0, value: Number(p.scaleCurve[2].toFixed(2)) },
          ],
        },
        color_ramp: p.colorRamp.map((stop) => ({
          offset: stop.offset,
          color: stop.color,
          alpha: stop.alpha,
        })),
      },
      shader_uniforms: {
        additive_blend: p.additiveBlend,
        emission_energy: Number(p.emissionEnergy.toFixed(2)),
        distortion_strength: Number(p.distortionStrength.toFixed(2)),
        fresnel_power: Number(p.fresnelPower.toFixed(2)),
        scanline_density: Number(p.scanlineDensity.toFixed(1)),
        ps2_dither_steps: Math.round(p.ps2DitherSteps),
        shockwave_ring: p.shockwaveRing,
      },
    };
  });

  return {
    schemaVersion: '1.0.0',
    project: 'The Slaughter~out!?',
    engine: 'Godot 4.8 Forward+ PBR',
    active_preset: activePreset,
    presets: mapped,
  };
}
