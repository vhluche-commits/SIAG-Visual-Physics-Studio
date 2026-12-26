import {
  PbrAssetCategory,
  PbrMaterialConfig,
  PbrPatternId,
  PbrResolution,
  Ps2IndustrialPalette,
} from '../types/studio';

export const PS2_GRITTY_INDUSTRIAL_PALETTE: Ps2IndustrialPalette = {
  id: 'ps2-gritty-industrial',
  name: 'PS2 Gritty Industrial (Bloccata)',
  anthracite: '#181C23',
  oxidizedSteel: '#47515E',
  industrialRust: '#8F3426',
  warningAmber: '#D98218',
  terminalCyan: '#18A8BD',
  grittyConcrete: '#727874',
};

export interface PbrPatternPreset {
  id: PbrPatternId;
  category: PbrAssetCategory;
  label: string;
  prompt: string;
  roughnessBase: number;
  metallicBase: number;
  normalStrength: number;
  detailScale: number;
  wearAmount: number;
  accentColorKey: PbrMaterialConfig['accentColorKey'];
}

export const PBR_PATTERN_PRESETS: PbrPatternPreset[] = [
  {
    id: 'concrete_grit',
    category: 'texture',
    label: 'Cemento Industriale PS2',
    prompt: 'Cemento armato sporco con crepe e giunti di dilatazione da mattatoio',
    roughnessBase: 0.86,
    metallicBase: 0.04,
    normalStrength: 1.4,
    detailScale: 4,
    wearAmount: 0.55,
    accentColorKey: 'oxidizedSteel',
  },
  {
    id: 'rusted_grate',
    category: 'texture',
    label: 'Grata Metallica Ruggine',
    prompt: 'Passerella a grata d acciaio ossidato con chiazze di ruggine industriale',
    roughnessBase: 0.52,
    metallicBase: 0.84,
    normalStrength: 2.1,
    detailScale: 5,
    wearAmount: 0.62,
    accentColorKey: 'industrialRust',
  },
  {
    id: 'bolted_steel',
    category: 'texture',
    label: 'Pannello Acciaio Bullonato',
    prompt: 'Piastra corazzata con rivetti, saldature e graffi metallici da arena',
    roughnessBase: 0.42,
    metallicBase: 0.88,
    normalStrength: 1.8,
    detailScale: 3,
    wearAmount: 0.45,
    accentColorKey: 'warningAmber',
  },
  {
    id: 'slaughter_tile',
    category: 'texture',
    label: 'Piastrelle Mattatoio',
    prompt: 'Piastrelle industriali crepate con fughe sporche e aloni di umidita',
    roughnessBase: 0.64,
    metallicBase: 0.08,
    normalStrength: 1.5,
    detailScale: 4,
    wearAmount: 0.7,
    accentColorKey: 'industrialRust',
  },
  {
    id: 'hazard_stripe',
    category: 'texture',
    label: 'Banda Pericolo Usurata',
    prompt: 'Strisce diagonali ambra e antracite scrostate per bordi ring-out',
    roughnessBase: 0.72,
    metallicBase: 0.22,
    normalStrength: 1.2,
    detailScale: 4,
    wearAmount: 0.58,
    accentColorKey: 'warningAmber',
  },
  {
    id: 'decal_crater',
    category: 'decal',
    label: 'Decal Cratere Impatto',
    prompt: 'Frattura radiale su pavimento arena da impatto pesante Guard Break',
    roughnessBase: 0.88,
    metallicBase: 0.05,
    normalStrength: 2.4,
    detailScale: 4,
    wearAmount: 0.72,
    accentColorKey: 'industrialRust',
  },
  {
    id: 'decal_oil_rust',
    category: 'decal',
    label: 'Decal Olio & Ruggine',
    prompt: 'Macchia lucida di olio idraulico misto a ruggine corrosiva per suolo arena',
    roughnessBase: 0.22,
    metallicBase: 0.15,
    normalStrength: 0.85,
    detailScale: 3,
    wearAmount: 0.65,
    accentColorKey: 'industrialRust',
  },
  {
    id: 'decal_ringout',
    category: 'decal',
    label: 'Decal Segnaletica Ring-Out',
    prompt: 'Stencil industriale di avviso limite arena con frecce usurate',
    roughnessBase: 0.78,
    metallicBase: 0.12,
    normalStrength: 0.9,
    detailScale: 3,
    wearAmount: 0.5,
    accentColorKey: 'warningAmber',
  },
  {
    id: 'icon_guard_break',
    category: 'icon',
    label: 'Icona Guard Break',
    prompt: 'Icona HUD scudo spezzato industriale ad alto contrasto rosso-ambra',
    roughnessBase: 0.38,
    metallicBase: 0.75,
    normalStrength: 1.6,
    detailScale: 2,
    wearAmount: 0.3,
    accentColorKey: 'industrialRust',
  },
  {
    id: 'icon_jankie_link',
    category: 'icon',
    label: 'Icona Jankie Link (JP)',
    prompt: 'Icona HUD scarica elettrica ciano terminale per attivazione JP 100',
    roughnessBase: 0.28,
    metallicBase: 0.82,
    normalStrength: 1.5,
    detailScale: 2,
    wearAmount: 0.25,
    accentColorKey: 'terminalCyan',
  },
  {
    id: 'icon_special_sp',
    category: 'icon',
    label: 'Icona Speciale SP',
    prompt: 'Icona HUD ingranaggio lama industriale ambra per mossa Speciale SP',
    roughnessBase: 0.34,
    metallicBase: 0.85,
    normalStrength: 1.7,
    detailScale: 2,
    wearAmount: 0.28,
    accentColorKey: 'warningAmber',
  },
  {
    id: 'icon_sub_l1',
    category: 'icon',
    label: 'Icona Sostituzione L1',
    prompt: 'Icona HUD scambio rapido L1 ciano-acciaio stile console PS2',
    roughnessBase: 0.35,
    metallicBase: 0.78,
    normalStrength: 1.4,
    detailScale: 2,
    wearAmount: 0.24,
    accentColorKey: 'terminalCyan',
  },
];

export const DEFAULT_PBR_CONFIG: PbrMaterialConfig = {
  name: 'Grata Metallica Ruggine',
  category: 'texture',
  pattern: 'rusted_grate',
  resolution: 256,
  prompt: PBR_PATTERN_PRESETS[1].prompt,
  seed: 4820,
  detailScale: 5,
  wearAmount: 0.62,
  gritPosterize: 0.42,
  roughnessBase: 0.52,
  metallicBase: 0.84,
  aoStrength: 0.82,
  normalStrength: 2.0,
  accentColorKey: 'industrialRust',
};

export interface GeneratedPbrBuffers {
  width: PbrResolution;
  height: PbrResolution;
  albedo: Uint8ClampedArray; // RGBA sRGB
  normalOpenGL: Uint8ClampedArray; // RGBA OpenGL (+Y up)
  orm: Uint8ClampedArray; // RGBA where R=AO, G=Roughness, B=Metallic, A=255
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Tileable 2D integer hash noise on a periodic lattice [0..period-1]
 * so generated textures wrap seamlessly across U and V borders.
 */
function hash2i(ix: number, iy: number, period: number, seed: number): number {
  const wx = ((ix % period) + period) % period;
  const wy = ((iy % period) + period) % period;
  let h = (wx * 374761393 + wy * 668265263 + seed * 1442695041) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

function tileableValueNoise(u: number, v: number, freq: number, seed: number): number {
  const period = Math.max(2, Math.round(freq));
  const fx = u * period;
  const fy = v * period;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);

  const n00 = hash2i(x0, y0, period, seed);
  const n10 = hash2i(x0 + 1, y0, period, seed);
  const n01 = hash2i(x0, y0 + 1, period, seed);
  const n11 = hash2i(x0 + 1, y0 + 1, period, seed);

  return lerp(lerp(n00, n10, sx), lerp(n01, n11, sx), sy);
}

function tileableFbm(u: number, v: number, baseFreq: number, seed: number): number {
  let sum = 0;
  let amp = 0.55;
  let norm = 0;
  let freq = baseFreq;
  for (let o = 0; o < 4; o++) {
    sum += tileableValueNoise(u, v, freq, seed + o * 97) * amp;
    norm += amp;
    freq *= 2;
    amp *= 0.5;
  }
  return sum / norm;
}

// 4x4 Bayer ordered dither matrix for authentic PS2 16-bit gritty aesthetic
const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

function applyPs2GritQuantize(
  r: number,
  g: number,
  b: number,
  x: number,
  y: number,
  gritAmount: number,
): [number, number, number] {
  if (gritAmount <= 0.02) return [r, g, b];
  const levels = Math.max(6, Math.round(lerp(40, 10, gritAmount)));
  const bayer = (BAYER_4X4[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * (255 / levels) * gritAmount;
  const quant = (ch: number) => {
    const dithered = Math.max(0, Math.min(255, ch + bayer));
    const step = 255 / (levels - 1);
    return Math.round(Math.round(dithered / step) * step);
  };
  return [quant(r), quant(g), quant(b)];
}

export function detectPbrPatternFromPrompt(
  prompt: string,
  fallback: PbrPatternId,
): PbrPatternPreset | null {
  const lower = prompt.toLowerCase();
  if (/(grata|griglia|rete|passerella|grate)/.test(lower)) {
    return PBR_PATTERN_PRESETS.find((p) => p.id === 'rusted_grate') ?? null;
  }
  if (/(bullon|rivett|piastra|acciaio|ferro|metallo|steel)/.test(lower)) {
    return PBR_PATTERN_PRESETS.find((p) => p.id === 'bolted_steel') ?? null;
  }
  if (/(piastrell|mattatoio|ceramica|tile)/.test(lower)) {
    return PBR_PATTERN_PRESETS.find((p) => p.id === 'slaughter_tile') ?? null;
  }
  if (/(pericolo|strisce|hazard|giallo|banda)/.test(lower)) {
    return PBR_PATTERN_PRESETS.find((p) => p.id === 'hazard_stripe') ?? null;
  }
  if (/(crater|crepa|frattura|impatto)/.test(lower)) {
    return PBR_PATTERN_PRESETS.find((p) => p.id === 'decal_crater') ?? null;
  }
  if (/(olio|macchia|pozza|oil|sangue)/.test(lower)) {
    return PBR_PATTERN_PRESETS.find((p) => p.id === 'decal_oil_rust') ?? null;
  }
  if (/(ring|stencil|freccia|segnaletica)/.test(lower)) {
    return PBR_PATTERN_PRESETS.find((p) => p.id === 'decal_ringout') ?? null;
  }
  if (/(guard|scudo|spezz)/.test(lower)) {
    return PBR_PATTERN_PRESETS.find((p) => p.id === 'icon_guard_break') ?? null;
  }
  if (/(jankie|fulmine|scarica|jp)/.test(lower)) {
    return PBR_PATTERN_PRESETS.find((p) => p.id === 'icon_jankie_link') ?? null;
  }
  if (/(special|sp|lama|ingranaggio)/.test(lower)) {
    return PBR_PATTERN_PRESETS.find((p) => p.id === 'icon_special_sp') ?? null;
  }
  if (/(sostituz|l1|scambio)/.test(lower)) {
    return PBR_PATTERN_PRESETS.find((p) => p.id === 'icon_sub_l1') ?? null;
  }
  if (/(cemento|asfalto|muro|concrete)/.test(lower)) {
    return PBR_PATTERN_PRESETS.find((p) => p.id === 'concrete_grit') ?? null;
  }
  return PBR_PATTERN_PRESETS.find((p) => p.id === fallback) ?? null;
}

/**
 * Generates exact Godot 4.8 Forward+ PBR pixel buffers:
 * - Albedo (RGBA sRGB)
 * - OpenGL Normal Map (+Y up: green channel increases with upward surface slope)
 * - Packed ORM Map (R = Ambient Occlusion, G = Roughness, B = Metallic, A = 255)
 */
export function generatePs2PbrMaps(config: PbrMaterialConfig): GeneratedPbrBuffers {
  const w = config.resolution;
  const h = config.resolution;
  const count = w * h;

  const albedo = new Uint8ClampedArray(count * 4);
  const normalOpenGL = new Uint8ClampedArray(count * 4);
  const orm = new Uint8ClampedArray(count * 4);

  const heightField = new Float32Array(count);
  const aoField = new Float32Array(count);
  const roughField = new Float32Array(count);
  const metalField = new Float32Array(count);

  const pal = PS2_GRITTY_INDUSTRIAL_PALETTE;
  const cDark = hexToRgb(pal.anthracite);
  const cSteel = hexToRgb(pal.oxidizedSteel);
  const cRust = hexToRgb(pal.industrialRust);
  const cAmber = hexToRgb(pal.warningAmber);
  const cCyan = hexToRgb(pal.terminalCyan);
  const cConcrete = hexToRgb(pal.grittyConcrete);
  const cAccent = hexToRgb(pal[config.accentColorKey]);

  const scale = Math.max(1, Math.round(config.detailScale));
  const wear = clamp01(config.wearAmount);
  const seed = config.seed;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = y * w + x;
      const p4 = idx * 4;

      const fbm = tileableFbm(u, v, scale * 2, seed);
      const fine = tileableValueNoise(u, v, scale * 8, seed + 503);
      const grime = tileableFbm(u, v, scale * 3, seed + 911);

      let r = cConcrete[0];
      let g = cConcrete[1];
      let b = cConcrete[2];
      let a = 255;

      let height = 0.5;
      let ao = 1.0;
      let rough = config.roughnessBase;
      let metal = config.metallicBase;

      if (config.pattern === 'concrete_grit') {
        const seamX = Math.abs(((u * scale) % 1) - 0.5);
        const seamY = Math.abs(((v * scale) % 1) - 0.5);
        const isSeam = seamX > 0.47 || seamY > 0.47;
        const crack = Math.abs(fbm - 0.5) < 0.025 * (0.4 + wear);
        height = 0.65 + (fbm - 0.5) * 0.35 + (fine - 0.5) * 0.15;
        if (isSeam) height -= 0.32;
        if (crack) height -= 0.4;

        const dirtMix = clamp01(grime * wear * 1.15);
        r = lerp(cConcrete[0], cDark[0], dirtMix * 0.65);
        g = lerp(cConcrete[1], cDark[1], dirtMix * 0.65);
        b = lerp(cConcrete[2], cDark[2], dirtMix * 0.65);
        if (isSeam || crack) {
          r *= 0.55;
          g *= 0.55;
          b *= 0.55;
          ao = 0.35;
        } else {
          ao = 0.72 + fbm * 0.28;
        }
        rough = clamp01(config.roughnessBase + (fbm - 0.5) * 0.22);
        metal = clamp01(config.metallicBase * (1 - dirtMix));
      } else if (config.pattern === 'rusted_grate') {
        const gx = (u * scale * 2) % 1;
        const gy = (v * scale * 2) % 1;
        const bar = gx < 0.22 || gx > 0.78 || gy < 0.22 || gy > 0.78;
        const diag = Math.abs(gx - gy) < 0.1 || Math.abs(gx + gy - 1) < 0.1;
        const isMetalBar = bar || diag;
        const rustMask = clamp01((grime - (0.68 - wear * 0.45)) * 3.2);

        if (isMetalBar) {
          height = 0.8 + (fine - 0.5) * 0.12 - rustMask * 0.15;
          r = lerp(cSteel[0], cRust[0], rustMask);
          g = lerp(cSteel[1], cRust[1], rustMask);
          b = lerp(cSteel[2], cRust[2], rustMask);
          ao = 0.82 + fine * 0.18;
          rough = clamp01(lerp(config.roughnessBase, 0.92, rustMask));
          metal = clamp01(lerp(config.metallicBase, 0.12, rustMask));
        } else {
          height = 0.12 + fbm * 0.1;
          r = cDark[0] * 0.65;
          g = cDark[1] * 0.65;
          b = cDark[2] * 0.65;
          ao = 0.22;
          rough = 0.95;
          metal = 0.15;
        }
      } else if (config.pattern === 'bolted_steel') {
        const pu = (u * scale) % 1;
        const pv = (v * scale) % 1;
        const border = pu < 0.05 || pu > 0.95 || pv < 0.05 || pv > 0.95;
        const boltDist = Math.min(
          Math.hypot(pu - 0.14, pv - 0.14),
          Math.hypot(pu - 0.86, pv - 0.14),
          Math.hypot(pu - 0.14, pv - 0.86),
          Math.hypot(pu - 0.86, pv - 0.86),
        );
        const isBolt = boltDist < 0.055;
        const scratch = Math.abs(fbm - 0.52) < 0.018 && fine > 0.55;
        const rustEdge = border ? clamp01(wear * 0.9) : clamp01((grime - 0.65) * wear * 2.5);

        height = border ? 0.25 : isBolt ? 0.95 - boltDist * 4 : 0.65 + (fine - 0.5) * 0.08;
        r = lerp(cSteel[0], cAccent[0], rustEdge * 0.45);
        g = lerp(cSteel[1], cAccent[1], rustEdge * 0.45);
        b = lerp(cSteel[2], cAccent[2], rustEdge * 0.45);
        if (border) {
          r *= 0.45;
          g *= 0.45;
          b *= 0.45;
          ao = 0.3;
        } else if (isBolt) {
          r = Math.min(255, cSteel[0] * 1.35);
          g = Math.min(255, cSteel[1] * 1.35);
          b = Math.min(255, cSteel[2] * 1.35);
          ao = 0.92;
        } else if (scratch) {
          r = Math.min(255, r + 48);
          g = Math.min(255, g + 48);
          b = Math.min(255, b + 48);
          ao = 0.95;
        } else {
          ao = 0.78 + fbm * 0.22;
        }
        rough = clamp01(isBolt ? config.roughnessBase * 0.7 : config.roughnessBase + rustEdge * 0.35);
        metal = clamp01(border ? 0.3 : config.metallicBase * (1 - rustEdge * 0.6));
      } else if (config.pattern === 'slaughter_tile') {
        const tu = (u * scale * 2) % 1;
        const tv = (v * scale * 2) % 1;
        const grout = tu < 0.07 || tu > 0.93 || tv < 0.07 || tv > 0.93;
        const stain = clamp01((grime - (0.62 - wear * 0.35)) * 2.4);
        height = grout ? 0.2 : 0.75 + (fbm - 0.5) * 0.14;
        if (grout) {
          r = cDark[0];
          g = cDark[1];
          b = cDark[2];
          ao = 0.28;
          rough = 0.95;
          metal = 0.0;
        } else {
          r = lerp(cConcrete[0] * 1.15, cRust[0], stain * 0.65);
          g = lerp(cConcrete[1] * 1.15, cRust[1], stain * 0.65);
          b = lerp(cConcrete[2] * 1.12, cRust[2], stain * 0.65);
          ao = 0.78 + fine * 0.22;
          rough = clamp01(lerp(config.roughnessBase * 0.75, 0.9, stain));
          metal = config.metallicBase;
        }
      } else if (config.pattern === 'hazard_stripe') {
        const stripePhase = ((u + v) * scale * 2) % 1;
        const isYellow = stripePhase < 0.5;
        const chip = grime > 0.78 - wear * 0.35;
        height = chip ? 0.35 : 0.72 + (fine - 0.5) * 0.1;
        if (chip) {
          r = cSteel[0];
          g = cSteel[1];
          b = cSteel[2];
          ao = 0.55;
          rough = 0.45;
          metal = 0.75;
        } else if (isYellow) {
          r = cAmber[0];
          g = cAmber[1];
          b = cAmber[2];
          ao = 0.85;
          rough = config.roughnessBase;
          metal = config.metallicBase * 0.3;
        } else {
          r = cDark[0];
          g = cDark[1];
          b = cDark[2];
          ao = 0.72;
          rough = clamp01(config.roughnessBase + 0.1);
          metal = config.metallicBase * 0.3;
        }
      } else if (config.pattern === 'decal_crater') {
        const dx = (u - 0.5) * 2;
        const dy = (v - 0.5) * 2;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const rays = Math.abs(Math.sin(angle * 7 + fbm * 2.5));
        const mask = clamp01(1.0 - (dist + (fbm - 0.5) * 0.25) * 1.15);
        const crackLine = rays < 0.14 && dist < 0.88 && dist > 0.1;
        a = Math.round(clamp01(mask * 1.5 + (crackLine ? 0.85 : 0)) * 255);
        height = dist < 0.32 ? 0.18 : crackLine ? 0.15 : 0.72 - dist * 0.2;
        r = lerp(cDark[0], cAccent[0], clamp01(0.45 - dist * 0.4));
        g = lerp(cDark[1], cAccent[1], clamp01(0.45 - dist * 0.4));
        b = lerp(cDark[2], cAccent[2], clamp01(0.45 - dist * 0.4));
        ao = clamp01(0.2 + dist * 0.8);
        rough = 0.92;
        metal = 0.05;
      } else if (config.pattern === 'decal_oil_rust') {
        const dx = (u - 0.5) * 2;
        const dy = (v - 0.5) * 2;
        const dist = Math.hypot(dx, dy) + (fbm - 0.5) * 0.45;
        const alphaF = clamp01((0.72 - dist) * 4.5);
        a = Math.round(alphaF * 255);
        const sheen = Math.sin(dist * 14 + grime * 6) * 0.5 + 0.5;
        r = lerp(cDark[0], cRust[0], sheen * 0.55);
        g = lerp(cDark[1], cCyan[1], sheen * 0.28);
        b = lerp(cDark[2], cCyan[2], sheen * 0.42);
        height = 0.5 + alphaF * 0.22;
        ao = 0.65;
        rough = clamp01(config.roughnessBase * 0.45);
        metal = clamp01(0.35 + sheen * 0.3);
      } else if (config.pattern === 'decal_ringout') {
        const dx = (u - 0.5) * 2;
        const dy = (v - 0.5) * 2;
        const borderBand = Math.abs(dy) > 0.58 && Math.abs(dy) < 0.78 && Math.abs(dx) < 0.88;
        const chevron = Math.abs(Math.abs(dx) - (0.35 - dy * 0.55)) < 0.11 && Math.abs(dy) < 0.42;
        const stencil = (borderBand || chevron) && grime > wear * 0.38;
        a = stencil ? 245 : 0;
        r = cAmber[0];
        g = cAmber[1];
        b = cAmber[2];
        height = stencil ? 0.78 : 0.5;
        ao = 0.9;
        rough = 0.78;
        metal = 0.1;
      } else {
        // PS2 Industrial HUD Icons (icon_guard_break, icon_jankie_link, icon_special_sp, icon_sub_l1)
        const dx = (u - 0.5) * 2;
        const dy = (v - 0.5) * 2;
        const dist = Math.hypot(dx, dy);
        const octDist = Math.max(Math.abs(dx), Math.abs(dy), (Math.abs(dx) + Math.abs(dy)) * 0.72);
        const inFrame = octDist < 0.88;
        const onBevel = octDist >= 0.74 && octDist < 0.88;

        let glyph = false;
        if (config.pattern === 'icon_guard_break') {
          // Cracked industrial shield silhouette
          const shield = Math.abs(dx) < 0.46 - Math.max(0, dy) * 0.35 && dy > -0.45 && dy < 0.52;
          const crackGap = Math.abs(dx - Math.sin(dy * 9) * 0.08) < 0.055;
          glyph = shield && !crackGap;
        } else if (config.pattern === 'icon_jankie_link') {
          // High-voltage lightning bolt
          const upper = dy < 0.06 && dy > -0.56 && Math.abs(dx + dy * 0.5 + 0.06) < 0.14;
          const lower = dy >= -0.04 && dy < 0.56 && Math.abs(dx + dy * 0.5 - 0.14) < 0.14;
          glyph = upper || lower;
        } else if (config.pattern === 'icon_special_sp') {
          // Sawblade / Industrial Gear
          const ang = Math.atan2(dy, dx);
          const teeth = 0.44 + Math.sin(ang * 8) * 0.1;
          glyph = dist < teeth && dist > 0.17;
        } else {
          // Substitution L1 double chevron arrows
          const topArrow = dy < -0.04 && dy > -0.46 && Math.abs(Math.abs(dx) - (0.38 + dy * 0.7)) < 0.11;
          const botArrow = dy > 0.04 && dy < 0.46 && Math.abs(Math.abs(dx) - (0.38 - dy * 0.7)) < 0.11;
          glyph = topArrow || botArrow;
        }

        if (!inFrame) {
          a = 0;
          height = 0.0;
          r = 0;
          g = 0;
          b = 0;
        } else if (onBevel) {
          a = 255;
          height = 0.82;
          r = cSteel[0];
          g = cSteel[1];
          b = cSteel[2];
          ao = 0.85;
          rough = 0.36;
          metal = 0.85;
        } else if (glyph) {
          a = 255;
          height = 0.96;
          r = cAccent[0];
          g = cAccent[1];
          b = cAccent[2];
          ao = 0.96;
          rough = 0.25;
          metal = 0.78;
        } else {
          a = 240;
          height = 0.35 + (fine - 0.5) * 0.08;
          r = lerp(cDark[0], cSteel[0], 0.25);
          g = lerp(cDark[1], cSteel[1], 0.25);
          b = lerp(cDark[2], cSteel[2], 0.25);
          ao = 0.58;
          rough = 0.65;
          metal = 0.35;
        }
      }

      const [qr, qg, qb] = applyPs2GritQuantize(r, g, b, x, y, config.gritPosterize);
      albedo[p4] = qr;
      albedo[p4 + 1] = qg;
      albedo[p4 + 2] = qb;
      albedo[p4 + 3] = a;

      heightField[idx] = clamp01(height);
      aoField[idx] = clamp01(lerp(1.0, ao, config.aoStrength));
      roughField[idx] = clamp01(rough);
      metalField[idx] = clamp01(metal);
    }
  }

  // Pass 2: Compute OpenGL (+Y up) Normal Map via seamless Sobel filter + Pack ORM (R=AO, G=Roughness, B=Metallic)
  const strength = config.normalStrength * 2.4;
  const wrap = (val: number, max: number) => ((val % max) + max) % max;

  for (let y = 0; y < h; y++) {
    const ym = wrap(y - 1, h);
    const yp = wrap(y + 1, h);
    for (let x = 0; x < w; x++) {
      const xm = wrap(x - 1, w);
      const xp = wrap(x + 1, w);
      const idx = y * w + x;
      const p4 = idx * 4;

      const tl = heightField[ym * w + xm];
      const tc = heightField[ym * w + x];
      const tr = heightField[ym * w + xp];
      const ml = heightField[y * w + xm];
      const mr = heightField[y * w + xp];
      const bl = heightField[yp * w + xm];
      const bc = heightField[yp * w + x];
      const br = heightField[yp * w + xp];

      // dH/dx: positive when right is higher than left
      const dx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
      // dH/dy (screen y goes down, so top - bottom = +Y upward height derivative!)
      const dyUp = (tl + 2 * tc + tr) - (bl + 2 * bc + br);

      // OpenGL tangent-space normal (+X right, +Y up, +Z out)
      const nx = -dx * strength;
      const ny = -dyUp * strength;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1.0;

      normalOpenGL[p4] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      normalOpenGL[p4 + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      normalOpenGL[p4 + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      normalOpenGL[p4 + 3] = 255;

      // Packed ORM for Godot 4.8 StandardMaterial3D:
      // R = Ambient Occlusion, G = Roughness, B = Metallic
      orm[p4] = Math.round(aoField[idx] * 255);
      orm[p4 + 1] = Math.round(roughField[idx] * 255);
      orm[p4 + 2] = Math.round(metalField[idx] * 255);
      orm[p4 + 3] = 255;
    }
  }

  return { width: w, height: h, albedo, normalOpenGL, orm };
}

/**
 * Extracts a single channel visualization (0=R AO, 1=G Roughness, 2=B Metallic) as grayscale RGBA.
 */
export function extractOrmChannelGrayscale(
  orm: Uint8ClampedArray,
  channelIndex: 0 | 1 | 2,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(orm.length);
  for (let i = 0; i < orm.length; i += 4) {
    const val = orm[i + channelIndex];
    out[i] = val;
    out[i + 1] = val;
    out[i + 2] = val;
    out[i + 3] = 255;
  }
  return out;
}

export function rgbaBufferToPngDataUrl(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const imgData = new ImageData(new Uint8ClampedArray(rgba), width, height);
  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

export function buildGodotPbrMaterialJson(config: PbrMaterialConfig) {
  return {
    schemaVersion: '1.0.0',
    engine: 'Godot 4.8 Forward+ PBR',
    project: 'The Slaughter~out!?',
    assetName: config.name,
    category: config.category,
    resolution: `${config.resolution}x${config.resolution}`,
    palette: PS2_GRITTY_INDUSTRIAL_PALETTE,
    standardMaterial3D: {
      albedo_texture: 'textures/albedo.png',
      normal_enabled: true,
      normal_scale: Number(config.normalStrength.toFixed(2)),
      normal_texture: 'textures/normal_opengl.png',
      normal_convention: 'OpenGL (+Y up)',
      orm_texture: 'textures/orm.png',
      orm_channel_packing: {
        R: 'ambient_occlusion',
        G: 'roughness',
        B: 'metallic',
      },
      roughness_texture_channel: 'GREEN',
      metallic_texture_channel: 'BLUE',
      ao_texture_channel: 'RED',
      roughness_base: Number(config.roughnessBase.toFixed(2)),
      metallic_base: Number(config.metallicBase.toFixed(2)),
      texture_filter: 'TEXTURE_FILTER_NEAREST_WITH_MIPMAPS',
    },
  };
}
