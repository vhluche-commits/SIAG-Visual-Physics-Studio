import { PhysicsConfig } from '../types/studio';

export const DEFAULT_PHYSICS_CONFIG: PhysicsConfig = {
  gravity: 980,
  friction: 0.78,
  airDrag: 0.04,
  characterMass: 4.5,
  characterRestitution: 0.18,
  jumpForce: 540,
  moveSpeed: 290,
  characterHitbox: {
    width: 42,
    height: 54,
    offsetX: 0,
    offsetY: 4,
  },
  objectMass: 2.4,
  objectRestitution: 0.52,
  objectFriction: 0.65,
  objectHitbox: {
    width: 44,
    height: 44,
  },
};

export interface StaticPlatform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

export interface PhysicsCharacter {
  x: number; // center X
  y: number; // center Y
  vx: number;
  vy: number;
  grounded: boolean;
  facing: 1 | -1;
  attackTimer: number;
}

export interface DynamicProp {
  id: string;
  kind: 'crate' | 'sphere';
  x: number; // center X
  y: number; // center Y
  vx: number;
  vy: number;
  w: number;
  h: number;
  mass: number;
  restitution: number;
  rotation: number;
  grounded: boolean;
}

export interface PhysicsWorldState {
  width: number;
  height: number;
  floorY: number;
  character: PhysicsCharacter;
  props: DynamicProp[];
  platforms: StaticPlatform[];
  lastCollisionCount: number;
}

export interface PhysicsInputState {
  left: boolean;
  right: boolean;
  jumpRequested: boolean;
  attackRequested: boolean;
}

export function createInitialPhysicsWorld(
  width = 760,
  height = 440,
  config: PhysicsConfig = DEFAULT_PHYSICS_CONFIG,
): PhysicsWorldState {
  const floorY = height - 44;
  return {
    width,
    height,
    floorY,
    character: {
      x: width * 0.28,
      y: floorY - config.characterHitbox.height / 2 - 20,
      vx: 0,
      vy: 0,
      grounded: false,
      facing: 1,
      attackTimer: 0,
    },
    props: [
      {
        id: 'crate-1',
        kind: 'crate',
        x: width * 0.58,
        y: floorY - config.objectHitbox.height / 2 - 60,
        vx: 0,
        vy: 0,
        w: config.objectHitbox.width,
        h: config.objectHitbox.height,
        mass: config.objectMass,
        restitution: config.objectRestitution,
        rotation: 0,
        grounded: false,
      },
      {
        id: 'sphere-1',
        kind: 'sphere',
        x: width * 0.72,
        y: floorY - config.objectHitbox.height / 2 - 140,
        vx: -35,
        vy: 0,
        w: config.objectHitbox.width,
        h: config.objectHitbox.height,
        mass: Math.max(0.5, config.objectMass * 0.75),
        restitution: Math.min(0.95, config.objectRestitution + 0.2),
        rotation: 0,
        grounded: false,
      },
    ],
    platforms: [
      {
        id: 'plat-left',
        x: width * 0.14,
        y: floorY - 120,
        w: 160,
        h: 16,
        label: 'Piattaforma A',
      },
      {
        id: 'plat-right',
        x: width * 0.56,
        y: floorY - 175,
        w: 170,
        h: 16,
        label: 'Piattaforma B',
      },
    ],
    lastCollisionCount: 0,
  };
}

export function getCharacterAabb(
  char: PhysicsCharacter,
  config: PhysicsConfig,
) {
  const w = config.characterHitbox.width;
  const h = config.characterHitbox.height;
  const cx = char.x + config.characterHitbox.offsetX;
  const cy = char.y + config.characterHitbox.offsetY;
  return {
    left: cx - w / 2,
    right: cx + w / 2,
    top: cy - h / 2,
    bottom: cy + h / 2,
    w,
    h,
    cx,
    cy,
  };
}

export function resolveAabbOverlap(
  a: { x: number; y: number; vx: number; vy: number; w: number; h: number; mass: number; restitution: number },
  b: { x: number; y: number; vx: number; vy: number; w: number; h: number; mass: number; restitution: number },
): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const overlapX = (a.w + b.w) / 2 - Math.abs(dx);
  const overlapY = (a.h + b.h) / 2 - Math.abs(dy);

  if (overlapX <= 0 || overlapY <= 0) return false;

  const invMassA = 1 / Math.max(0.1, a.mass);
  const invMassB = 1 / Math.max(0.1, b.mass);
  const totalInvMass = invMassA + invMassB;
  const e = Math.min(a.restitution, b.restitution);

  if (overlapX < overlapY) {
    const nx = dx < 0 ? -1 : 1;
    a.x -= nx * overlapX * (invMassA / totalInvMass);
    b.x += nx * overlapX * (invMassB / totalInvMass);

    const rvx = b.vx - a.vx;
    const velAlongNormal = rvx * nx;
    if (velAlongNormal < 0) {
      const j = (-(1 + e) * velAlongNormal) / totalInvMass;
      a.vx -= j * invMassA * nx;
      b.vx += j * invMassB * nx;
    }
  } else {
    const ny = dy < 0 ? -1 : 1;
    a.y -= ny * overlapY * (invMassA / totalInvMass);
    b.y += ny * overlapY * (invMassB / totalInvMass);

    const rvy = b.vy - a.vy;
    const velAlongNormal = rvy * ny;
    if (velAlongNormal < 0) {
      const j = (-(1 + e) * velAlongNormal) / totalInvMass;
      a.vy -= j * invMassA * ny;
      b.vy += j * invMassB * ny;
    }
  }

  return true;
}

export function stepPhysicsWorld(
  world: PhysicsWorldState,
  config: PhysicsConfig,
  input: PhysicsInputState,
  rawDt: number,
): PhysicsWorldState {
  const dt = Math.min(0.033, Math.max(0.001, rawDt));
  const char: PhysicsCharacter = { ...world.character };
  const props: DynamicProp[] = world.props.map((p) => ({
    ...p,
    w: config.objectHitbox.width,
    h: config.objectHitbox.height,
    mass: p.kind === 'sphere' ? Math.max(0.4, config.objectMass * 0.75) : config.objectMass,
    restitution:
      p.kind === 'sphere'
        ? Math.min(0.98, config.objectRestitution + 0.15)
        : config.objectRestitution,
  }));

  let collisions = 0;

  // 1. Character horizontal control & friction
  const accel = char.grounded ? config.moveSpeed * 9 : config.moveSpeed * 4.5;
  if (input.left && !input.right) {
    char.vx -= accel * dt;
    char.facing = -1;
  } else if (input.right && !input.left) {
    char.vx += accel * dt;
    char.facing = 1;
  } else {
    const damping = char.grounded
      ? Math.max(0, 1 - config.friction * 14 * dt)
      : Math.max(0, 1 - config.airDrag * 10 * dt);
    char.vx *= damping;
    if (Math.abs(char.vx) < 2) char.vx = 0;
  }

  char.vx = Math.max(-config.moveSpeed, Math.min(config.moveSpeed, char.vx));

  // Jump
  if (input.jumpRequested && char.grounded) {
    char.vy = -config.jumpForce;
    char.grounded = false;
  }

  // Attack impulse against nearby props
  if (input.attackRequested && char.attackTimer <= 0) {
    char.attackTimer = 0.32;
    for (const p of props) {
      const distX = (p.x - char.x) * char.facing;
      const distY = Math.abs(p.y - char.y);
      if (distX > -10 && distX < 105 && distY < 75) {
        const push = (420 * config.characterMass) / Math.max(0.5, p.mass);
        p.vx += char.facing * Math.min(680, push);
        p.vy -= Math.min(360, push * 0.45);
      }
    }
  }
  if (char.attackTimer > 0) {
    char.attackTimer = Math.max(0, char.attackTimer - dt);
  }

  // Gravity on character
  char.vy += config.gravity * dt;
  const prevCharBottom = char.y + config.characterHitbox.offsetY + config.characterHitbox.height / 2;
  char.x += char.vx * dt;
  char.y += char.vy * dt;
  char.grounded = false;

  const chW = config.characterHitbox.width;
  const chH = config.characterHitbox.height;

  // Platform collisions for character
  for (const plat of world.platforms) {
    const box = getCharacterAabb(char, config);
    const horizontalOverlap = box.right > plat.x && box.left < plat.x + plat.w;
    if (
      horizontalOverlap &&
      char.vy >= 0 &&
      prevCharBottom <= plat.y + 8 &&
      box.bottom >= plat.y
    ) {
      char.y = plat.y - chH / 2 - config.characterHitbox.offsetY;
      if (Math.abs(char.vy) > 90 && config.characterRestitution > 0.05) {
        char.vy = -char.vy * config.characterRestitution;
      } else {
        char.vy = 0;
        char.grounded = true;
      }
      collisions++;
    }
  }

  // Floor & walls for character
  const charBox = getCharacterAabb(char, config);
  if (charBox.bottom >= world.floorY) {
    char.y = world.floorY - chH / 2 - config.characterHitbox.offsetY;
    if (Math.abs(char.vy) > 100 && config.characterRestitution > 0.05) {
      char.vy = -char.vy * config.characterRestitution;
    } else {
      char.vy = 0;
      char.grounded = true;
    }
    collisions++;
  }
  if (charBox.left < 12) {
    char.x = 12 + chW / 2 - config.characterHitbox.offsetX;
    char.vx = Math.abs(char.vx) * config.characterRestitution;
  } else if (charBox.right > world.width - 12) {
    char.x = world.width - 12 - chW / 2 - config.characterHitbox.offsetX;
    char.vx = -Math.abs(char.vx) * config.characterRestitution;
  }
  if (charBox.top < 12) {
    char.y = 12 + chH / 2 - config.characterHitbox.offsetY;
    char.vy = Math.abs(char.vy) * 0.2;
  }

  // 2. Step dynamic props
  for (const p of props) {
    p.vy += config.gravity * dt;
    const prevBottom = p.y + p.h / 2;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.grounded = false;

    if (p.kind === 'sphere') {
      p.rotation += (p.vx * dt) / Math.max(8, p.w / 2);
    }

    // Platforms
    for (const plat of world.platforms) {
      const hOverlap = p.x + p.w / 2 > plat.x && p.x - p.w / 2 < plat.x + plat.w;
      if (
        hOverlap &&
        p.vy >= 0 &&
        prevBottom <= plat.y + 10 &&
        p.y + p.h / 2 >= plat.y
      ) {
        p.y = plat.y - p.h / 2;
        if (Math.abs(p.vy) > 65 && p.restitution > 0.05) {
          p.vy = -p.vy * p.restitution;
        } else {
          p.vy = 0;
          p.grounded = true;
        }
        p.vx *= Math.max(0, 1 - config.objectFriction * 6 * dt);
        collisions++;
      }
    }

    // Floor
    if (p.y + p.h / 2 >= world.floorY) {
      p.y = world.floorY - p.h / 2;
      if (Math.abs(p.vy) > 65 && p.restitution > 0.05) {
        p.vy = -p.vy * p.restitution;
      } else {
        p.vy = 0;
        p.grounded = true;
      }
      p.vx *= Math.max(0, 1 - config.objectFriction * 8 * dt);
      if (Math.abs(p.vx) < 2) p.vx = 0;
      collisions++;
    }

    // Walls
    if (p.x - p.w / 2 < 12) {
      p.x = 12 + p.w / 2;
      p.vx = Math.abs(p.vx) * p.restitution;
    } else if (p.x + p.w / 2 > world.width - 12) {
      p.x = world.width - 12 - p.w / 2;
      p.vx = -Math.abs(p.vx) * p.restitution;
    }
    if (p.y - p.h / 2 < 12) {
      p.y = 12 + p.h / 2;
      p.vy = Math.abs(p.vy) * p.restitution;
    }
  }

  // 3. Character vs Prop collisions
  const charProxy = {
    x: char.x + config.characterHitbox.offsetX,
    y: char.y + config.characterHitbox.offsetY,
    vx: char.vx,
    vy: char.vy,
    w: chW,
    h: chH,
    mass: config.characterMass,
    restitution: config.characterRestitution,
  };

  for (const p of props) {
    if (resolveAabbOverlap(charProxy, p)) {
      collisions++;
      if (charProxy.y + charProxy.h / 2 <= p.y - p.h / 2 + 8 && charProxy.vy >= 0) {
        char.grounded = true;
      }
    }
  }
  char.x = charProxy.x - config.characterHitbox.offsetX;
  char.y = charProxy.y - config.characterHitbox.offsetY;
  char.vx = charProxy.vx;
  char.vy = charProxy.vy;

  // 4. Prop vs Prop collisions
  for (let i = 0; i < props.length; i++) {
    for (let j = i + 1; j < props.length; j++) {
      if (resolveAabbOverlap(props[i], props[j])) {
        collisions++;
      }
    }
  }

  return {
    ...world,
    character: char,
    props,
    lastCollisionCount: collisions,
  };
}

export function buildPhysicsJson(config: PhysicsConfig, assetName: string) {
  return {
    schemaVersion: '1.0.0',
    assetName,
    world: {
      gravityPxPerSec2: Number(config.gravity.toFixed(2)),
      gravityMetersPerSec2: Number((config.gravity / 100).toFixed(2)),
      airDrag: Number(config.airDrag.toFixed(3)),
    },
    character: {
      massKg: Number(config.characterMass.toFixed(2)),
      friction: Number(config.friction.toFixed(3)),
      restitution: Number(config.characterRestitution.toFixed(3)),
      jumpForce: Number(config.jumpForce.toFixed(1)),
      moveSpeed: Number(config.moveSpeed.toFixed(1)),
      hitbox: {
        type: 'AABB',
        width: Math.round(config.characterHitbox.width),
        height: Math.round(config.characterHitbox.height),
        offsetX: Math.round(config.characterHitbox.offsetX),
        offsetY: Math.round(config.characterHitbox.offsetY),
      },
    },
    dynamicObjects: {
      massKg: Number(config.objectMass.toFixed(2)),
      friction: Number(config.objectFriction.toFixed(3)),
      restitution: Number(config.objectRestitution.toFixed(3)),
      hitbox: {
        type: 'AABB',
        width: Math.round(config.objectHitbox.width),
        height: Math.round(config.objectHitbox.height),
      },
    },
  };
}
