import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMBAT_FPS,
  DEFAULT_COMBAT_MOVES,
  buildCombatTimingsJson,
  clampVolumeMinY,
  getFramePhase,
  getTotalFrames,
  getVolumeMinY,
} from './combatTimingEngine';
import {
  DEFAULT_GODOT_VFX_PRESETS,
  buildGodotVfxPresetsJson,
  generateGodotShaderCode,
} from './godotVfxEngine';
import {
  DEFAULT_FIGHTER_PHYSICS,
  applyCombatImpulse,
  buildGodotFighterPhysicsJson,
  createInitialFighterSim,
  stepFighterPhysics,
} from './godotFighterPhysics';

test('Combat Timing engine includes all 5 canonical move tags at 60 FPS', () => {
  assert.equal(COMBAT_FPS, 60);
  const tags = new Set(DEFAULT_COMBAT_MOVES.map((m) => m.tag));
  for (const required of ['base', 'guard_break', 'special_sp', 'jankie_link', 'substitution_l1'] as const) {
    assert.ok(tags.has(required), `Missing canonical tag: ${required}`);
  }
});

test('Frame phase boundaries match Startup / Active / Recovery exact 60 FPS counts', () => {
  const jab = DEFAULT_COMBAT_MOVES[0]; // 6 startup, 3 active, 11 recovery = 20 total
  assert.equal(getTotalFrames(jab), 20);
  assert.equal(getFramePhase(jab, 1), 'startup');
  assert.equal(getFramePhase(jab, 6), 'startup');
  assert.equal(getFramePhase(jab, 7), 'active');
  assert.equal(getFramePhase(jab, 9), 'active');
  assert.equal(getFramePhase(jab, 10), 'recovery');
  assert.equal(getFramePhase(jab, 20), 'recovery');
});

test('Godot Hitbox/Hurtbox volume enforces minY >= 0.00m and exports Y-Up / -Z Forward metadata', () => {
  const clamped = clampVolumeMinY({
    center: { x: 0, y: 0.1, z: -1.0 },
    size: { x: 0.6, y: 1.0, z: 0.8 },
  });
  assert.equal(getVolumeMinY(clamped), 0);

  const json = buildCombatTimingsJson(DEFAULT_COMBAT_MOVES);
  assert.equal(json.fps, 60);
  assert.equal(json.coordinateSystem.upAxis, '+Y');
  assert.equal(json.coordinateSystem.forwardAxis, '-Z');
  assert.equal(json.coordinateSystem.groundPlaneMinY, 0.0);
  for (const m of json.moves) {
    assert.ok(m.volumes_meters.hitbox.min_y >= 0);
    assert.ok(m.volumes_meters.hurtbox.min_y >= 0);
  }
});

test('Godot .gdshader generator emits valid spatial and canvas_item shaders with zero raw WebGL GLSL', () => {
  const spatialCode = generateGodotShaderCode(DEFAULT_GODOT_VFX_PRESETS.guard_break_shockwave);
  assert.ok(spatialCode.includes('shader_type spatial;'));
  assert.ok(spatialCode.includes('uniform vec4 color_core : source_color'));
  assert.ok(spatialCode.includes('ALBEDO ='));
  assert.ok(!spatialCode.includes('gl_FragColor'));

  const canvasCode = generateGodotShaderCode(DEFAULT_GODOT_VFX_PRESETS.ui_dark_glass_glitch);
  assert.ok(canvasCode.includes('shader_type canvas_item;'));
  assert.ok(canvasCode.includes('hint_screen_texture'));
  assert.ok(canvasCode.includes('COLOR ='));
  assert.ok(!canvasCode.includes('gl_FragColor'));
});

test('vfx_presets.json maps 1:1 to Godot 4.8 GPUParticles3D and ParticleProcessMaterial', () => {
  const json = buildGodotVfxPresetsJson('jankie_link_aura', DEFAULT_GODOT_VFX_PRESETS);
  assert.equal(json.engine, 'Godot 4.8 Forward+ PBR');
  const aura = (json.presets as Record<string, any>).jankie_link_aura;
  assert.ok(aura.gpu_particles_3d.amount > 0);
  assert.ok(aura.gpu_particles_3d.lifetime > 0);
  assert.ok(typeof aura.gpu_particles_3d.explosiveness === 'number');
  assert.ok(typeof aura.particle_process_material.initial_velocity_max === 'number');
  assert.ok(typeof aura.particle_process_material.gravity.y === 'number');
  assert.equal(aura.particle_process_material.scale_curve.keyframes.length, 3);
  assert.equal(aura.particle_process_material.color_ramp.length, 3);
});

test('Godot 4.8 3D Fighter Physics maintains minY = 0 and triggers wall splat on Guard Break', () => {
  let sim = createInitialFighterSim();
  sim = applyCombatImpulse(sim, DEFAULT_FIGHTER_PHYSICS, 'guard_break_wall');
  // Advance 90 frames at 60 FPS
  for (let i = 0; i < 90; i++) {
    sim = stepFighterPhysics(sim, DEFAULT_FIGHTER_PHYSICS, 1 / 60);
    assert.ok(sim.y >= 0, `Fighter feet dipped below minY=0: ${sim.y}`);
  }
  assert.ok(sim.wallSplatCount >= 1, 'Expected Guard Break impulse to trigger a wall splat');

  const physJson = buildGodotFighterPhysicsJson(DEFAULT_FIGHTER_PHYSICS);
  assert.equal(physJson.coordinateSystem.upAxis, '+Y');
  assert.equal(physJson.coordinateSystem.forwardAxis, '-Z');
  assert.equal(physJson.collision_shape_3d.shape, 'CapsuleShape3D');
  assert.equal(physJson.collision_shape_3d.min_y_m, 0.0);
});
