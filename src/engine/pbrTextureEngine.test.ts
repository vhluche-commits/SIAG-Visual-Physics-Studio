import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PBR_CONFIG,
  PS2_GRITTY_INDUSTRIAL_PALETTE,
  buildGodotPbrMaterialJson,
  extractOrmChannelGrayscale,
  generatePs2PbrMaps,
} from './pbrTextureEngine';
import { PbrResolution } from '../types/studio';

test('generatePs2PbrMaps supports 128x128, 256x256, and 512x512 exact RGBA buffers', () => {
  const resolutions: PbrResolution[] = [128, 256, 512];
  for (const res of resolutions) {
    const out = generatePs2PbrMaps({
      ...DEFAULT_PBR_CONFIG,
      resolution: res,
    });
    assert.equal(out.width, res);
    assert.equal(out.height, res);
    assert.equal(out.albedo.length, res * res * 4);
    assert.equal(out.normalOpenGL.length, res * res * 4);
    assert.equal(out.orm.length, res * res * 4);
  }
});

test('OpenGL (+Y up) Normal Map has outward +Z blue channel (>= 128) and full alpha', () => {
  const out = generatePs2PbrMaps({
    ...DEFAULT_PBR_CONFIG,
    pattern: 'bolted_steel',
    resolution: 128,
  });
  let minBlue = 255;
  let allAlpha255 = true;
  for (let i = 0; i < out.normalOpenGL.length; i += 4) {
    if (out.normalOpenGL[i + 2] < minBlue) minBlue = out.normalOpenGL[i + 2];
    if (out.normalOpenGL[i + 3] !== 255) allAlpha255 = false;
  }
  assert.ok(minBlue >= 128, `Expected outward +Z normal blue >= 128, got ${minBlue}`);
  assert.equal(allAlpha255, true);
});

test('Packed ORM maps R=AO, G=Roughness, B=Metallic with A=255 and channel extraction works', () => {
  const out = generatePs2PbrMaps({
    ...DEFAULT_PBR_CONFIG,
    pattern: 'concrete_grit',
    resolution: 128,
    roughnessBase: 0.9,
    metallicBase: 0.02,
    aoStrength: 0.9,
  });

  let avgG = 0;
  let avgB = 0;
  const pxCount = out.width * out.height;
  for (let i = 0; i < out.orm.length; i += 4) {
    assert.equal(out.orm[i + 3], 255);
    avgG += out.orm[i + 1];
    avgB += out.orm[i + 2];
  }
  avgG /= pxCount;
  avgB /= pxCount;

  assert.ok(avgG > 170, `Concrete roughness (G channel) should be high, got ${avgG}`);
  assert.ok(avgB < 25, `Concrete metallic (B channel) should be near 0, got ${avgB}`);

  const rGray = extractOrmChannelGrayscale(out.orm, 0);
  assert.equal(rGray.length, out.orm.length);
  assert.equal(rGray[0], out.orm[0]);
  assert.equal(rGray[1], out.orm[0]);
  assert.equal(rGray[2], out.orm[0]);
  assert.equal(rGray[3], 255);
});

test('buildGodotPbrMaterialJson emits Godot 4.8 StandardMaterial3D ORM channel packing', () => {
  const json = buildGodotPbrMaterialJson(DEFAULT_PBR_CONFIG);
  assert.equal(json.engine, 'Godot 4.8 Forward+ PBR');
  assert.equal(json.palette.id, PS2_GRITTY_INDUSTRIAL_PALETTE.id);
  assert.equal(json.standardMaterial3D.normal_convention, 'OpenGL (+Y up)');
  assert.equal(json.standardMaterial3D.orm_channel_packing.R, 'ambient_occlusion');
  assert.equal(json.standardMaterial3D.orm_channel_packing.G, 'roughness');
  assert.equal(json.standardMaterial3D.orm_channel_packing.B, 'metallic');
});
