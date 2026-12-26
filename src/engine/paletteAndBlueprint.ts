import {
  ArtStyle,
  AssetArchetype,
  AssetBlueprint,
  ColorPalette,
  WeaponType,
} from '../types/studio';

export const STUDIO_PALETTES: ColorPalette[] = [
  {
    id: 'acciaio-ambra',
    name: 'Acciaio & Ambra',
    primary: '#3B4D63',
    secondary: '#1F2937',
    accent: '#F59E0B',
    shadow: '#111827',
    highlight: '#E2E8F0',
  },
  {
    id: 'foresta-runica',
    name: 'Foresta Runica',
    primary: '#2F6F5E',
    secondary: '#1F3A3D',
    accent: '#84CC16',
    shadow: '#0F1F22',
    highlight: '#D9F99D',
  },
  {
    id: 'vulcano-ossidiana',
    name: 'Vulcano Ossidiana',
    primary: '#4A2C2A',
    secondary: '#261C1E',
    accent: '#F97316',
    shadow: '#140E10',
    highlight: '#FDE68A',
  },
  {
    id: 'ghiaccio-nordico',
    name: 'Ghiaccio Nordico',
    primary: '#3B6E8C',
    secondary: '#1E3A5F',
    accent: '#38BDF8',
    shadow: '#0F1D2E',
    highlight: '#E0F2FE',
  },
  {
    id: 'sabbia-solare',
    name: 'Sabbia Solare',
    primary: '#B47B44',
    secondary: '#5C3D2E',
    accent: '#EAB308',
    shadow: '#2A1B14',
    highlight: '#FEF3C7',
  },
  {
    id: 'cremisi-imperiale',
    name: 'Cremisi Imperiale',
    primary: '#9F2D3A',
    secondary: '#3A232B',
    accent: '#FBBF24',
    shadow: '#1C1116',
    highlight: '#FDE8E8',
  },
];

export const PROMPT_PRESETS: Array<{
  label: string;
  prompt: string;
  style: ArtStyle;
  paletteId: string;
}> = [
  {
    label: 'Cavaliere Solare',
    prompt: 'Cavaliere corazzato con spada al plasma e mantello da battaglia',
    style: 'pixel',
    paletteId: 'acciaio-ambra',
  },
  {
    label: 'Drone Ricognitore',
    prompt: 'Drone meccanico esploratore con visore ottico e propulsori laterali',
    style: 'lowpoly3d',
    paletteId: 'ghiaccio-nordico',
  },
  {
    label: 'Mago Alchemico',
    prompt: 'Mago alchemico con bastone runico, mantello e nucleo fluttuante',
    style: 'vector',
    paletteId: 'foresta-runica',
  },
  {
    label: 'Golem Ossidiana',
    prompt: 'Golem di cristallo vulcanico con martello pesante e corna rocciose',
    style: 'lowpoly3d',
    paletteId: 'vulcano-ossidiana',
  },
  {
    label: 'Esploratore Alato',
    prompt: 'Ranger veloce con doppie lame, visore tattico e ali energetiche',
    style: 'pixel',
    paletteId: 'cremisi-imperiale',
  },
];

export function hashPromptSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) % 100000;
}

export function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function detectArchetype(prompt: string): AssetArchetype {
  const lower = prompt.toLowerCase();
  if (/(nave|navicella|astronave|jet|ship|fighter|caccia|veicolo)/.test(lower)) {
    return 'starfighter';
  }
  if (/(drone|robot|mech|cyborg|automa|android|sentinella)/.test(lower)) {
    return 'drone';
  }
  if (/(mago|stregone|alchim|wizard|mage|druido|arcano|strega)/.test(lower)) {
    return 'mage';
  }
  if (/(golem|gigante|mostro|bestia|titano|roccia|cristallo|elementale)/.test(lower)) {
    return 'golem';
  }
  if (/(ranger|ninja|assassino|ladro|esploratore|cacciatore|arciere)/.test(lower)) {
    return 'ranger';
  }
  return 'knight';
}

export function detectWeapon(prompt: string, archetype: AssetArchetype): WeaponType {
  const lower = prompt.toLowerCase();
  if (/(martello|ascia|mazza|hammer|axe)/.test(lower)) return 'hammer';
  if (/(bastone|scettro|bacchetta|staff|wand)/.test(lower)) return 'staff';
  if (/(pistola|fucile|laser|blaster|cannone|raggio)/.test(lower)) return 'blaster';
  if (/(doppie lame|pugnal|katana|dagg|twin)/.test(lower)) return 'twinblade';
  if (/(spada|lama|sciabola|sword|blade)/.test(lower)) return 'sword';

  switch (archetype) {
    case 'mage':
      return 'staff';
    case 'drone':
    case 'starfighter':
      return 'blaster';
    case 'golem':
      return 'hammer';
    case 'ranger':
      return 'twinblade';
    default:
      return 'sword';
  }
}

export function deriveShortAssetName(prompt: string, archetype: AssetArchetype): string {
  const stopWords = new Set([
    'con', 'di', 'da', 'in', 'su', 'per', 'tra', 'fra', 'a', 'e', 'ed',
    'al', 'allo', 'alla', 'ai', 'agli', 'alle', 'del', 'dello', 'della',
    'dei', 'degli', 'delle', 'nel', 'nello', 'nella', 'sul', 'sullo', 'sulla',
    'un', 'uno', 'una', 'il', 'lo', 'la', 'i', 'gli', 'le',
  ]);
  const words = prompt
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3);

  while (words.length > 1 && stopWords.has(words[words.length - 1].toLowerCase())) {
    words.pop();
  }

  const cleaned = words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
  if (cleaned.length >= 3) {
    return cleaned;
  }
  const defaults: Record<AssetArchetype, string> = {
    knight: 'Cavaliere Corazzato',
    mage: 'Mago Arcano',
    drone: 'Drone Ricognitore',
    golem: 'Golem di Cristallo',
    ranger: 'Ranger Tattico',
    starfighter: 'Caccia Orbitale',
  };
  return defaults[archetype];
}

export function isValidHexColor(hex: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(hex);
}

export function buildProceduralBlueprint(
  prompt: string,
  style: ArtStyle,
  palette: ColorPalette,
  seedOffset = 0,
): AssetBlueprint {
  const normalizedPrompt = prompt.trim() || 'Cavaliere corazzato con spada al plasma';
  const archetype = detectArchetype(normalizedPrompt);
  const weapon = detectWeapon(normalizedPrompt, archetype);
  const seed = hashPromptSeed(`${normalizedPrompt}:${style}:${seedOffset}`);
  const rand = seededRandom(seed);
  const lower = normalizedPrompt.toLowerCase();

  const hasCape =
    /(mantello|cappa|cape|cloak)/.test(lower) ||
    archetype === 'mage' ||
    (archetype === 'knight' && rand() > 0.35);
  const hasWings =
    /(ali|alato|wings|jetpack|propulsor)/.test(lower) ||
    archetype === 'starfighter';
  const hasHorns =
    /(corna|elmo|punte|horns|cresta|cristall)/.test(lower) ||
    archetype === 'golem';
  const hasVisor =
    /(visore|cyber|ottic|mech|robot|tattic|elmo|casco|visor)/.test(lower) ||
    archetype === 'drone' ||
    archetype === 'knight' ||
    archetype === 'ranger';
  const hasFloatingCore =
    /(nucleo|cristallo|aura|energia|plasma|core|fluttuant)/.test(lower) ||
    archetype === 'mage' ||
    archetype === 'drone';

  const baseProportions: Record<
    AssetArchetype,
    { head: number; torsoWidth: number; limbLength: number }
  > = {
    knight: { head: 1.0, torsoWidth: 1.12, limbLength: 1.0 },
    mage: { head: 1.04, torsoWidth: 0.92, limbLength: 0.96 },
    drone: { head: 1.2, torsoWidth: 1.15, limbLength: 0.72 },
    golem: { head: 0.86, torsoWidth: 1.38, limbLength: 1.08 },
    ranger: { head: 0.98, torsoWidth: 0.94, limbLength: 1.1 },
    starfighter: { head: 0.9, torsoWidth: 1.45, limbLength: 0.65 },
  };

  const base = baseProportions[archetype];

  return {
    name: deriveShortAssetName(normalizedPrompt, archetype),
    prompt: normalizedPrompt,
    style,
    archetype,
    weapon,
    hasCape,
    hasWings,
    hasHorns,
    hasVisor,
    hasFloatingCore,
    seed,
    silhouetteScale: {
      head: Number((base.head + (rand() - 0.5) * 0.1).toFixed(2)),
      torsoWidth: Number((base.torsoWidth + (rand() - 0.5) * 0.12).toFixed(2)),
      limbLength: Number((base.limbLength + (rand() - 0.5) * 0.1).toFixed(2)),
    },
    palette: { ...palette },
  };
}
