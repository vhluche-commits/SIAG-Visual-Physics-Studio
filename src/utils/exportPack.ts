import JSZip from 'jszip';
import {
  AnimationClipConfig,
  AnimationClipName,
  AssetBlueprint,
  ExportManifest,
  PhysicsConfig,
  VfxConfig,
  VfxPresetId,
} from '../types/studio';
import {
  buildAnimationsJson,
  generateSpriteSheetSvg,
  renderSvgToPngDataUrl,
} from '../engine/spriteGenerator';
import { exportModelToGltfString } from '../engine/model3dBuilder';
import { buildVfxPresetsJson, generateGlslShader } from '../engine/vfxEngine';
import { buildPhysicsJson } from '../engine/physicsEngine';

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType = 'application/json;charset=utf-8',
): void {
  const blob = new Blob([content], { type: mimeType });
  triggerBlobDownload(blob, filename);
}

export function downloadDataUrlFile(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const parts = dataUrl.split(',');
  const base64 = parts[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export interface FullPackExportPayload {
  blueprint: AssetBlueprint;
  clips: Record<AnimationClipName, AnimationClipConfig>;
  activeVfx: VfxConfig;
  allVfxPresets: Record<VfxPresetId, VfxConfig>;
  physics: PhysicsConfig;
}

/**
 * Bundles every configured studio resource into a ready-to-use game-dev ZIP package
 * and triggers browser download.
 */
export async function exportVisualPhysicsPack(
  payload: FullPackExportPayload,
): Promise<ExportManifest> {
  const zip = new JSZip();
  const safeSlug =
    payload.blueprint.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'siag-asset';

  const svgText = generateSpriteSheetSvg(payload.blueprint);
  const pngDataUrl = await renderSvgToPngDataUrl(svgText, 4);
  const pngBytes = dataUrlToUint8Array(pngDataUrl);
  const gltfText = await exportModelToGltfString(payload.blueprint);
  const animationsJson = JSON.stringify(
    buildAnimationsJson(payload.blueprint, payload.clips),
    null,
    2,
  );
  const vfxJson = JSON.stringify(
    buildVfxPresetsJson(payload.activeVfx, payload.allVfxPresets),
    null,
    2,
  );
  const glslText = generateGlslShader(payload.activeVfx);
  const physicsJson = JSON.stringify(
    buildPhysicsJson(payload.physics, payload.blueprint.name),
    null,
    2,
  );
  const paletteJson = JSON.stringify(
    {
      assetName: payload.blueprint.name,
      style: payload.blueprint.style,
      palette: payload.blueprint.palette,
    },
    null,
    2,
  );

  const encoder = new TextEncoder();
  const entries: Array<{
    path: string;
    content: string | Uint8Array;
    description: string;
  }> = [
    {
      path: 'sprites/spritesheet.png',
      content: pngBytes,
      description: 'Sprite sheet PNG (idle, corsa, salto, attacco)',
    },
    {
      path: 'sprites/spritesheet.svg',
      content: svgText,
      description: 'Sprite sheet vettoriale SVG scalabile',
    },
    {
      path: 'models/model_procedural.gltf',
      content: gltfText,
      description: 'Modello 3D procedurale GLTF 2.0 esportato da Three.js',
    },
    {
      path: 'data/animations.json',
      content: animationsJson,
      description: 'Clip animazioni, FPS, rettangoli frame e coordinate pivot',
    },
    {
      path: 'vfx/vfx_presets.json',
      content: vfxJson,
      description: 'Parametri sistemi particellari configurati nel VFX Lab',
    },
    {
      path: 'vfx/vfx_shader.glsl',
      content: glslText,
      description: 'Codice Vertex + Fragment Shader GLSL sincronizzato',
    },
    {
      path: 'data/physics.json',
      content: physicsJson,
      description: 'Gravità, attrito, massa, rimbalzo e hitbox personaggio/oggetti',
    },
    {
      path: 'palette.json',
      content: paletteJson,
      description: 'Palette colori coerente condivisa tra tutti gli asset',
    },
  ];

  const manifestFiles = entries.map((e) => {
    zip.file(e.path, e.content);
    const sizeBytes =
      typeof e.content === 'string'
        ? encoder.encode(e.content).byteLength
        : e.content.byteLength;
    return {
      path: e.path,
      sizeBytes,
      description: e.description,
    };
  });

  const manifest: ExportManifest = {
    exportedAt: new Date().toISOString(),
    files: manifestFiles,
  };

  zip.file(
    'manifest.json',
    JSON.stringify(
      {
        studio: 'SIAG Visual & Physics Studio',
        assetName: payload.blueprint.name,
        prompt: payload.blueprint.prompt,
        style: payload.blueprint.style,
        ...manifest,
      },
      null,
      2,
    ),
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, `${safeSlug}-siag-pack.zip`);
  return manifest;
}
