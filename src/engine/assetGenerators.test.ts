import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STUDIO_PALETTES,
  buildProceduralBlueprint,
  detectArchetype,
} from './paletteAndBlueprint';
import {
  SPRITE_FRAME_SIZE,
  buildAnimationsJson,
  createDefaultAnimationClips,
  generateSpriteSheetSvg,
} from './spriteGenerator';
import {
  DEFAULT_VFX_PRESETS,
  generateGlslShader,
  spawnParticles,
  stepParticles,
  syncVfxWithPalette,
} from './vfxEngine';

test('prompt parser detects archetypes and preserves locked color palette', () => {
  assert.equal(detectArchetype('Drone meccanico con visore'), 'drone');
  assert.equal(detectArchetype('Mago alchemico con bastone'), 'mage');
  assert.equal(detectArchetype('Golem di cristallo pesante'), 'golem');

  const palette = STUDIO_PALETTES[1];
  const bp = buildProceduralBlueprint('Mago alchemico con bastone', 'vector', palette);
  assert.equal(bp.archetype, 'mage');
  assert.equal(bp.weapon, 'staff');
  assert.deepEqual(bp.palette, palette);
});

test('sprite sheet SVG includes all 4 animation rows and uses palette colors', () => {
  const palette = STUDIO_PALETTES[0];
  const bp = buildProceduralBlueprint('Cavaliere con spada', 'pixel', palette);
  const svg = generateSpriteSheetSvg(bp);

  assert.ok(svg.startsWith('<svg '), 'Output should be valid SVG markup');
  assert.ok(svg.includes('id="clip-idle"'));
  assert.ok(svg.includes('id="clip-corsa"'));
  assert.ok(svg.includes('id="clip-salto"'));
  assert.ok(svg.includes('id="clip-attacco"'));
  assert.ok(svg.includes(palette.primary));
  assert.ok(svg.includes(palette.accent));
});

test('animations.json computes exact frame coordinates, FPS duration, and pivot', () => {
  const bp = buildProceduralBlueprint('Ranger veloce', 'vector', STUDIO_PALETTES[2]);
  const clips = createDefaultAnimationClips();
  clips.corsa.fps = 20;
  clips.corsa.pivot = { x: 0.45, y: 0.92 };

  const json = buildAnimationsJson(bp, clips);
  assert.equal(json.clips.corsa.fps, 20);
  assert.equal(json.clips.corsa.frameDurationMs, 50);
  assert.deepEqual(json.clips.corsa.pivot, { x: 0.45, y: 0.92 });
  assert.equal(json.clips.corsa.frames.length, 4);
  assert.equal(json.clips.corsa.frames[2].x, 2 * SPRITE_FRAME_SIZE);
  assert.equal(json.clips.corsa.frames[2].y, 1 * SPRITE_FRAME_SIZE);
});

test('VFX engine spawns, steps particles, syncs palette, and outputs compilable GLSL', () => {
  const synced = syncVfxWithPalette(DEFAULT_VFX_PRESETS.aura_magica, STUDIO_PALETTES[3]);
  assert.equal(synced.colorMid, STUDIO_PALETTES[3].accent);

  const spawned = spawnParticles(synced, 200, 200, 12);
  assert.equal(spawned.length, 12);

  const stepped = stepParticles(spawned, synced, 200, 200, 0.05);
  assert.equal(stepped.length, 12);
  assert.ok(stepped[0].age > 0);

  const glsl = generateGlslShader(synced);
  assert.ok(glsl.includes('#ifdef VERTEX'));
  assert.ok(glsl.includes('#ifdef FRAGMENT'));
  assert.ok(glsl.includes('gl_FragColor'));
});
