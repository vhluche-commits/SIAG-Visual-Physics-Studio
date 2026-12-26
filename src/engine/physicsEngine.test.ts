import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PHYSICS_CONFIG,
  buildPhysicsJson,
  createInitialPhysicsWorld,
  resolveAabbOverlap,
  stepPhysicsWorld,
} from './physicsEngine';

test('gravity accelerates falling character downward until floor contact', () => {
  const world = createInitialPhysicsWorld(760, 440, DEFAULT_PHYSICS_CONFIG);
  world.character.y = 120;
  world.character.vy = 0;

  const stepped = stepPhysicsWorld(
    world,
    DEFAULT_PHYSICS_CONFIG,
    { left: false, right: false, jumpRequested: false, attackRequested: false },
    0.016,
  );

  assert.ok(stepped.character.vy > 0, 'Character vy should become positive under gravity');
  assert.ok(stepped.character.y > 120, 'Character y should move downward');
});

test('jump impulse launches grounded character upward', () => {
  const config = { ...DEFAULT_PHYSICS_CONFIG, characterRestitution: 0 };
  let world = createInitialPhysicsWorld(760, 440, config);
  // Settle onto floor
  for (let i = 0; i < 60; i++) {
    world = stepPhysicsWorld(
      world,
      config,
      { left: false, right: false, jumpRequested: false, attackRequested: false },
      0.016,
    );
  }
  assert.equal(world.character.grounded, true);

  const jumped = stepPhysicsWorld(
    world,
    config,
    { left: false, right: false, jumpRequested: true, attackRequested: false },
    0.016,
  );
  assert.ok(jumped.character.vy < -400, 'Jump should impart strong negative vy');
  assert.equal(jumped.character.grounded, false);
});

test('AABB overlap resolution separates overlapping bodies and transfers momentum', () => {
  const a = { x: 100, y: 100, vx: 120, vy: 0, w: 40, h: 40, mass: 2, restitution: 0.8 };
  const b = { x: 130, y: 100, vx: 0, vy: 0, w: 40, h: 40, mass: 2, restitution: 0.8 };

  const collided = resolveAabbOverlap(a, b);
  assert.equal(collided, true);
  assert.ok(b.x - a.x >= 40, 'Bodies must be separated horizontally');
  assert.ok(b.vx > 0, 'Static body B should receive positive velocity impulse');
});

test('buildPhysicsJson outputs exact configured hitbox and physics values', () => {
  const custom = {
    ...DEFAULT_PHYSICS_CONFIG,
    gravity: 1250,
    friction: 0.42,
    characterMass: 7.5,
    characterRestitution: 0.35,
    characterHitbox: { width: 48, height: 60, offsetX: 2, offsetY: -3 },
  };
  const json = buildPhysicsJson(custom, 'Cavaliere Solare');
  assert.equal(json.world.gravityPxPerSec2, 1250);
  assert.equal(json.character.friction, 0.42);
  assert.equal(json.character.massKg, 7.5);
  assert.equal(json.character.restitution, 0.35);
  assert.deepEqual(json.character.hitbox, {
    type: 'AABB',
    width: 48,
    height: 60,
    offsetX: 2,
    offsetY: -3,
  });
});
