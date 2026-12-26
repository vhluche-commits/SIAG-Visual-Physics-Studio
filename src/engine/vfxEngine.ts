import { ColorPalette, VfxConfig, VfxPresetId } from '../types/studio';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  lifetime: number;
  sizeStart: number;
  sizeEnd: number;
  rotation: number;
  vRot: number;
  orbitAngle: number;
  orbitRadius: number;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  age: number;
  lifetime: number;
  maxRadius: number;
}

export const DEFAULT_VFX_PRESETS: Record<VfxPresetId, VfxConfig> = {
  esplosione: {
    presetId: 'esplosione',
    name: 'Esplosione Termica',
    emissionRate: 28,
    burstCount: 75,
    continuous: false,
    lifetime: 1.15,
    speed: 240,
    spreadAngle: 360,
    sizeStart: 16,
    sizeEnd: 2,
    gravity: 220,
    turbulence: 28,
    orbitStrength: 0,
    blendMode: 'lighter',
    shape: 'circle',
    colorStart: '#FEF3C7',
    colorMid: '#F59E0B',
    colorEnd: '#991B1B',
    shockwave: true,
    glowIntensity: 1.4,
  },
  scia: {
    presetId: 'scia',
    name: 'Scia Cinetica',
    emissionRate: 70,
    burstCount: 25,
    continuous: true,
    lifetime: 0.75,
    speed: 65,
    spreadAngle: 48,
    sizeStart: 12,
    sizeEnd: 1,
    gravity: -15,
    turbulence: 18,
    orbitStrength: 10,
    blendMode: 'lighter',
    shape: 'diamond',
    colorStart: '#E0F2FE',
    colorMid: '#38BDF8',
    colorEnd: '#1D4ED8',
    shockwave: false,
    glowIntensity: 1.25,
  },
  aura_magica: {
    presetId: 'aura_magica',
    name: 'Aura Magica',
    emissionRate: 52,
    burstCount: 40,
    continuous: true,
    lifetime: 1.8,
    speed: 45,
    spreadAngle: 360,
    sizeStart: 8,
    sizeEnd: 2,
    gravity: -55,
    turbulence: 34,
    orbitStrength: 78,
    blendMode: 'lighter',
    shape: 'diamond',
    colorStart: '#D9F99D',
    colorMid: '#34D399',
    colorEnd: '#0F766E',
    shockwave: true,
    glowIntensity: 1.5,
  },
  impatto: {
    presetId: 'impatto',
    name: 'Impatto Scintille',
    emissionRate: 24,
    burstCount: 55,
    continuous: false,
    lifetime: 0.65,
    speed: 340,
    spreadAngle: 170,
    sizeStart: 10,
    sizeEnd: 1.5,
    gravity: 480,
    turbulence: 12,
    orbitStrength: 0,
    blendMode: 'lighter',
    shape: 'spark',
    colorStart: '#FFFFFF',
    colorMid: '#FBBF24',
    colorEnd: '#EA580C',
    shockwave: true,
    glowIntensity: 1.6,
  },
};

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [245, 158, 11];
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function hexToGlslVec3(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  return `vec3(${(r / 255).toFixed(3)}, ${(g / 255).toFixed(3)}, ${(b / 255).toFixed(3)})`;
}

export function interpolateColor3(
  cStart: string,
  cMid: string,
  cEnd: string,
  t: number,
): string {
  const clamped = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = hexToRgb(clamped < 0.5 ? cStart : cMid);
  const [r2, g2, b2] = hexToRgb(clamped < 0.5 ? cMid : cEnd);
  const localT = clamped < 0.5 ? clamped * 2 : (clamped - 0.5) * 2;
  const r = Math.round(r1 + (r2 - r1) * localT);
  const g = Math.round(g1 + (g2 - g1) * localT);
  const b = Math.round(b1 + (b2 - b1) * localT);
  return `rgb(${r}, ${g}, ${b})`;
}

export function syncVfxWithPalette(config: VfxConfig, palette: ColorPalette): VfxConfig {
  return {
    ...config,
    colorStart: palette.highlight,
    colorMid: palette.accent,
    colorEnd: palette.primary,
  };
}

export function spawnParticles(
  config: VfxConfig,
  originX: number,
  originY: number,
  count: number,
  directionDeg = -90,
): Particle[] {
  const spawned: Particle[] = [];
  const halfSpread = (config.spreadAngle * Math.PI) / 360;
  const baseAngle = (directionDeg * Math.PI) / 180;

  for (let i = 0; i < count; i++) {
    const angle =
      config.spreadAngle >= 360
        ? Math.random() * Math.PI * 2
        : baseAngle + (Math.random() * 2 - 1) * halfSpread;
    const speedMag = config.speed * (0.45 + Math.random() * 0.75);
    const orbitRadius =
      config.orbitStrength > 0 ? 18 + Math.random() * 52 : 0;
    const orbitAngle = Math.random() * Math.PI * 2;
    const startX =
      config.orbitStrength > 0
        ? originX + Math.cos(orbitAngle) * orbitRadius
        : originX + (Math.random() - 0.5) * 6;
    const startY =
      config.orbitStrength > 0
        ? originY + Math.sin(orbitAngle) * orbitRadius * 0.6
        : originY + (Math.random() - 0.5) * 6;

    spawned.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speedMag,
      vy: Math.sin(angle) * speedMag,
      age: 0,
      lifetime: config.lifetime * (0.7 + Math.random() * 0.6),
      sizeStart: config.sizeStart * (0.75 + Math.random() * 0.5),
      sizeEnd: config.sizeEnd,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 6,
      orbitAngle,
      orbitRadius,
    });
  }
  return spawned;
}

export function stepParticles(
  particles: Particle[],
  config: VfxConfig,
  originX: number,
  originY: number,
  dt: number,
): Particle[] {
  const next: Particle[] = [];
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const age = p.age + dt;
    if (age >= p.lifetime) continue;

    let vx = p.vx;
    let vy = p.vy + config.gravity * dt;

    if (config.turbulence > 0) {
      const turb = config.turbulence * 4.5 * dt;
      vx += (Math.sin(age * 11 + p.orbitAngle) * turb);
      vy += (Math.cos(age * 9 + p.rotation) * turb);
    }

    let x = p.x + vx * dt;
    let y = p.y + vy * dt;

    if (config.orbitStrength > 0) {
      const dx = originX - x;
      const dy = originY - y;
      const orbitForce = config.orbitStrength * 0.045;
      // Tangential swirl + slight inward pull
      vx += (-dy * orbitForce + dx * orbitForce * 0.35) * dt;
      vy += (dx * orbitForce + dy * orbitForce * 0.35) * dt;
      vx *= 0.985;
      vy *= 0.985;
      x = p.x + vx * dt;
      y = p.y + vy * dt;
    }

    next.push({
      ...p,
      x,
      y,
      vx,
      vy,
      age,
      rotation: p.rotation + p.vRot * dt,
    });
  }
  return next;
}

export function buildVfxPresetsJson(
  activeConfig: VfxConfig,
  allConfigs: Record<VfxPresetId, VfxConfig>,
) {
  return {
    schemaVersion: '1.0.0',
    activePreset: activeConfig.presetId,
    presets: allConfigs,
  };
}

/**
 * Generates ready-to-use WebGL / Godot / Unity-adaptable GLSL Vertex + Fragment shader code
 * customized with the active VFX preset parameters.
 */
export function generateGlslShader(config: VfxConfig): string {
  const cStart = hexToGlslVec3(config.colorStart);
  const cMid = hexToGlslVec3(config.colorMid);
  const cEnd = hexToGlslVec3(config.colorEnd);
  const speedNorm = (config.speed / 120).toFixed(2);
  const turbNorm = (config.turbulence / 50).toFixed(2);
  const glow = config.glowIntensity.toFixed(2);
  const orbitNorm = (config.orbitStrength / 50).toFixed(2);

  return `// SIAG Visual & Physics Studio — VFX Shader (${config.name})
// Preset: ${config.presetId} | Blend: ${config.blendMode === 'lighter' ? 'Additive' : 'Alpha'}

// ===================== VERTEX SHADER =====================
#ifdef VERTEX
precision highp float;

attribute vec3 position;
attribute vec2 uv;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;

varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 pos = position;
  float wave = sin(pos.x * 4.0 + uTime * ${speedNorm}) * ${(config.turbulence * 0.0015).toFixed(4)};
  pos.y += wave;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
#endif

// ==================== FRAGMENT SHADER ====================
#ifdef FRAGMENT
precision highp float;

varying vec2 vUv;
uniform float uTime;
uniform float uGlow;       // default: ${glow}
uniform float uSpeed;      // default: ${speedNorm}
uniform float uTurbulence; // default: ${turbNorm}
uniform float uOrbit;      // default: ${orbitNorm}

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void main() {
  vec2 centered = vUv * 2.0 - 1.0;
  float dist = length(centered);
  float angle = atan(centered.y, centered.x);

  float swirl = angle + uOrbit * 1.4 / (dist + 0.25) - uTime * uSpeed;
  float n = noise(vec2(cos(swirl), sin(swirl)) * (2.5 + uTurbulence) + uTime * 0.8);

  float radialMask = smoothstep(0.95, 0.08, dist + (n - 0.5) * 0.35 * uTurbulence);
  ${
    config.shockwave
      ? `float ring = smoothstep(0.08, 0.0, abs(dist - fract(uTime * 0.65) * 0.92));`
      : `float ring = 0.0;`
  }

  vec3 colorStart = ${cStart};
  vec3 colorMid   = ${cMid};
  vec3 colorEnd   = ${cEnd};

  vec3 col = mix(colorEnd, colorMid, smoothstep(0.15, 0.65, radialMask));
  col = mix(col, colorStart, smoothstep(0.65, 0.96, radialMask + ring * 0.45));
  col *= uGlow;

  float alpha = clamp(radialMask + ring * 0.75, 0.0, 1.0);
  gl_FragColor = vec4(col, alpha);
}
#endif
`;
}
