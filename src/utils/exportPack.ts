import JSZip from 'jszip';
import {
  CombatMoveData,
  ExportManifest,
  FighterPhysicsConfig,
  GodotVfxConfig,
  GodotVfxPresetId,
  PbrMaterialConfig,
} from '../types/studio';
import {
  buildGodotPbrMaterialJson,
  generatePs2PbrMaps,
  rgbaBufferToPngDataUrl,
} from '../engine/pbrTextureEngine';
import { buildCombatTimingsJson } from '../engine/combatTimingEngine';
import {
  buildGodotVfxPresetsJson,
  generateGodotShaderCode,
} from '../engine/godotVfxEngine';
import { buildGodotFighterPhysicsJson } from '../engine/godotFighterPhysics';

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export function downloadTextFile(
  content: string,
  filename: string,
  mime = 'application/json',
): void {
  triggerBlobDownload(new Blob([content], { type: mime }), filename);
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export interface GodotExportPackInput {
  pbrConfig: PbrMaterialConfig;
  combatMoves: CombatMoveData[];
  activeVfxPreset: GodotVfxPresetId;
  allVfxPresets: Record<GodotVfxPresetId, GodotVfxConfig>;
  fighterPhysics: FighterPhysicsConfig;
}

/**
 * Exports a strictly Godot 4.8 Forward+ PBR package for "The Slaughter~out!?".
 * Contains ZERO 3D character/arena meshes (.glb/.obj/.gltf), ZERO raw WebGL/GLSL,
 * and ZERO 2D platformer physics.
 */
export async function exportGodot48VisualPack(
  input: GodotExportPackInput,
): Promise<ExportManifest> {
  const zip = new JSZip();
  const files: ExportManifest['files'] = [];

  const addFile = (path: string, data: string | Uint8Array, description: string) => {
    zip.file(path, data);
    const sizeBytes =
      typeof data === 'string' ? new TextEncoder().encode(data).length : data.byteLength;
    files.push({ path, sizeBytes, description });
  };

  // 1. Godot 4.8 Forward+ PBR Maps (Albedo, OpenGL +Y Normal, Packed ORM R=AO G=Rough B=Metal)
  const maps = generatePs2PbrMaps(input.pbrConfig);
  const albedoPng = dataUrlToUint8Array(
    rgbaBufferToPngDataUrl(maps.albedo, maps.width, maps.height),
  );
  const normalPng = dataUrlToUint8Array(
    rgbaBufferToPngDataUrl(maps.normalOpenGL, maps.width, maps.height),
  );
  const ormPng = dataUrlToUint8Array(
    rgbaBufferToPngDataUrl(maps.orm, maps.width, maps.height),
  );

  addFile(
    'textures/albedo.png',
    albedoPng,
    `PS2 PBR Albedo ${maps.width}x${maps.height} (Palette PS2 Gritty Industrial)`,
  );
  addFile(
    'textures/normal_opengl.png',
    normalPng,
    `Normal Map OpenGL (+Y up) ${maps.width}x${maps.height} per Godot 4.8`,
  );
  addFile(
    'textures/orm.png',
    ormPng,
    `Mappa ORM impacchettata (R=AO, G=Roughness, B=Metallic) ${maps.width}x${maps.height}`,
  );
  addFile(
    'textures/pbr_material.json',
    JSON.stringify(buildGodotPbrMaterialJson(input.pbrConfig), null, 2),
    'Configurazione StandardMaterial3D Godot 4.8 Forward+',
  );

  // 2. Combat Timing & Hitbox Timeline (60 FPS)
  addFile(
    'combat/combat_timings.json',
    JSON.stringify(buildCombatTimingsJson(input.combatMoves), null, 2),
    'Frame data 60 FPS (Startup/Active/Recovery), 5 tag canonici, cancel, i-frames e volumi Y-Up/-Z',
  );

  // 3. Godot 4.8 VFX & .gdshader (active shader + companion spatial/canvas_item shader + vfx_presets.json)
  const activeVfx = input.allVfxPresets[input.activeVfxPreset];
  addFile(
    `vfx/${activeVfx.shaderFileName}`,
    generateGodotShaderCode(activeVfx),
    `Shader Godot 4.8 (${activeVfx.shaderType}) — ${activeVfx.name}`,
  );

  const companionId: GodotVfxPresetId =
    activeVfx.shaderType === 'spatial' ? 'ui_dark_glass_glitch' : 'hit_spark_heavy';
  const companionVfx = input.allVfxPresets[companionId];
  addFile(
    `vfx/${companionVfx.shaderFileName}`,
    generateGodotShaderCode(companionVfx),
    `Shader Godot 4.8 (${companionVfx.shaderType}) — ${companionVfx.name}`,
  );

  addFile(
    'vfx/vfx_presets.json',
    JSON.stringify(
      buildGodotVfxPresetsJson(input.activeVfxPreset, input.allVfxPresets),
      null,
      2,
    ),
    'Preset 1:1 GPUParticles3D & ParticleProcessMaterial per Godot 4.8',
  );

  // 4. Godot 4.8 3D Arena Fighter Physics
  addFile(
    'physics/fighter_physics.json',
    JSON.stringify(buildGodotFighterPhysicsJson(input.fighterPhysics), null, 2),
    'Parametri CharacterBody3D + CapsuleShape3D (Y-Up, -Z Forward, minY = 0 m)',
  );

  const manifest: ExportManifest = {
    exportedAt: new Date().toISOString(),
    files,
  };

  zip.file(
    'manifest.json',
    JSON.stringify(
      {
        studio: 'SIAG Visual & Physics Studio',
        project: 'The Slaughter~out!?',
        targetEngine: 'Godot 4.8 (GDScript, Forward+ PBR)',
        pipelinePolicy: {
          meshGeneration3D: 'EXCLUDED — Delegated to external 3DForge pipeline',
          shaders: 'Native Godot 4.8 .gdshader only (spatial & canvas_item)',
          coordinates: 'Y-Up, -Z Forward, meters, minY = 0.0',
        },
        ...manifest,
      },
      null,
      2,
    ),
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  const slug = input.pbrConfig.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  triggerBlobDownload(blob, `slaughter-out-godot48-${slug || 'pack'}.zip`);

  return manifest;
}
