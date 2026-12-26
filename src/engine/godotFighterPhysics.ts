import { FighterPhysicsConfig } from '../types/studio';

export const DEFAULT_FIGHTER_PHYSICS: FighterPhysicsConfig = {
  gravityMps2: 24.5,
  juggleGravityScale: 1.18,
  groundFrictionMps2: 22.0,
  airDrag: 0.65,
  fighterMassKg: 82.0,
  wallBounceRestitution: 0.62,
  floorBounceRestitution: 0.28,
  knockbackDecay: 8.5,
  hitstopFramesHeavy: 10,
  walkSpeedMps: 4.8,
  dashSpeedMps: 10.5,
  jumpVelocityMps: 9.2,
  arenaRadiusM: 6.5,
  capsuleRadiusM: 0.38,
  capsuleHeightM: 1.82,
};

export interface ArenaFighterSimState {
  // Godot 4.8 coordinates in meters: Y-Up (minY = 0.00), -Z Forward
  z: number; // position along forward/back combat axis (-arenaRadius..+arenaRadius)
  y: number; // feet height above floor (>= 0.00)
  vz: number; // m/s
  vy: number; // m/s
  grounded: boolean;
  airborneHitstun: boolean;
  hitstopRemainingSec: number;
  lastEvent: string;
  wallSplatCount: number;
  trail: Array<{ z: number; y: number }>;
}

export function createInitialFighterSim(): ArenaFighterSimState {
  return {
    z: 0.8,
    y: 0.0,
    vz: 0.0,
    vy: 0.0,
    grounded: true,
    airborneHitstun: false,
    hitstopRemainingSec: 0,
    lastEvent: 'Pronto in posizione neutrale (minY = 0.00 m)',
    wallSplatCount: 0,
    trail: [],
  };
}

export type CombatImpulseType =
  | 'base_hit'
  | 'launcher'
  | 'guard_break_wall'
  | 'substitution_l1';

export function applyCombatImpulse(
  sim: ArenaFighterSimState,
  cfg: FighterPhysicsConfig,
  type: CombatImpulseType,
): ArenaFighterSimState {
  const massRatio = 80 / Math.max(30, cfg.fighterMassKg);
  if (type === 'base_hit') {
    return {
      ...sim,
      vz: -6.8 * massRatio,
      vy: Math.max(sim.vy, 1.8 * massRatio),
      grounded: false,
      airborneHitstun: false,
      hitstopRemainingSec: (4 / 60),
      lastEvent: 'Colpo Base: pushback -Z + micro-lift',
    };
  }
  if (type === 'launcher') {
    return {
      ...sim,
      vz: -4.2 * massRatio,
      vy: 11.4 * massRatio,
      grounded: false,
      airborneHitstun: true,
      hitstopRemainingSec: (7 / 60),
      lastEvent: 'Launcher: juggle verticale con juggle_gravity_scale',
    };
  }
  if (type === 'guard_break_wall') {
    return {
      ...sim,
      vz: -16.5 * massRatio,
      vy: 5.4 * massRatio,
      grounded: false,
      airborneHitstun: true,
      hitstopRemainingSec: cfg.hitstopFramesHeavy / 60,
      lastEvent: 'Guard Break: proiezione verso muro arena (-Z)',
    };
  }
  // substitution_l1
  return {
    ...sim,
    z: Math.min(cfg.arenaRadiusM - cfg.capsuleRadiusM - 0.2, sim.z + 2.4),
    y: Math.max(sim.y, 0.35),
    vz: cfg.dashSpeedMps * 0.55,
    vy: 2.2,
    grounded: false,
    airborneHitstun: false,
    hitstopRemainingSec: 0,
    lastEvent: 'Sostituzione L1: scatto difensivo + riposizionamento',
  };
}

/**
 * Steps a Godot 4.8 CharacterBody3D combat dummy in meters (Y-Up, -Z Forward, minY = 0).
 */
export function stepFighterPhysics(
  sim: ArenaFighterSimState,
  cfg: FighterPhysicsConfig,
  rawDt: number,
): ArenaFighterSimState {
  const dt = Math.min(0.033, Math.max(0.001, rawDt));

  // Hitstop freeze frames (exact 60 FPS feel)
  if (sim.hitstopRemainingSec > 0) {
    return {
      ...sim,
      hitstopRemainingSec: Math.max(0, sim.hitstopRemainingSec - dt),
    };
  }

  let { z, y, vz, vy, grounded, airborneHitstun, lastEvent, wallSplatCount } = sim;

  const effGravity =
    cfg.gravityMps2 * (airborneHitstun ? cfg.juggleGravityScale : 1.0);

  if (!grounded) {
    vy -= effGravity * dt;
    vz *= Math.max(0, 1 - cfg.airDrag * dt);
  } else {
    // Ground friction deceleration
    const decel = cfg.groundFrictionMps2 * dt;
    if (Math.abs(vz) <= decel) {
      vz = 0;
    } else {
      vz -= Math.sign(vz) * decel;
    }
  }

  z += vz * dt;
  y += vy * dt;

  // Floor plane minY = 0.00m
  if (y <= 0) {
    y = 0;
    if (Math.abs(vy) > 2.4 && cfg.floorBounceRestitution > 0.04) {
      vy = -vy * cfg.floorBounceRestitution;
      grounded = false;
      lastEvent = `Rimbalzo pavimento (restitution ${cfg.floorBounceRestitution.toFixed(2)})`;
    } else {
      vy = 0;
      grounded = true;
      airborneHitstun = false;
    }
  } else {
    grounded = false;
  }

  // Arena wall bounds (-arenaRadiusM .. +arenaRadiusM)
  const limit = Math.max(1.5, cfg.arenaRadiusM - cfg.capsuleRadiusM);
  if (z < -limit) {
    z = -limit;
    if (Math.abs(vz) > 3.2) {
      vz = Math.abs(vz) * cfg.wallBounceRestitution;
      vy = Math.max(vy, 2.4 * cfg.wallBounceRestitution);
      wallSplatCount += 1;
      lastEvent = `Wall Splat su parete -Z (rimbalzo ${(cfg.wallBounceRestitution * 100).toFixed(0)}%)`;
    } else {
      vz = 0;
    }
  } else if (z > limit) {
    z = limit;
    if (Math.abs(vz) > 3.2) {
      vz = -Math.abs(vz) * cfg.wallBounceRestitution;
      wallSplatCount += 1;
      lastEvent = `Wall Splat su parete +Z`;
    } else {
      vz = 0;
    }
  }

  const nextTrail =
    Math.hypot(vz, vy) > 0.35
      ? [...sim.trail.slice(-26), { z, y: y + cfg.capsuleHeightM * 0.5 }]
      : sim.trail;

  return {
    z,
    y,
    vz,
    vy,
    grounded,
    airborneHitstun,
    hitstopRemainingSec: 0,
    lastEvent,
    wallSplatCount,
    trail: nextTrail,
  };
}

export function buildGodotFighterPhysicsJson(cfg: FighterPhysicsConfig) {
  return {
    schemaVersion: '1.0.0',
    project: 'The Slaughter~out!?',
    engine: 'Godot 4.8 (CharacterBody3D / Jolt-GodotPhysics3D)',
    coordinateSystem: {
      upAxis: '+Y',
      forwardAxis: '-Z',
      units: 'meters',
      groundPlaneMinY: 0.0,
    },
    character_body_3d: {
      gravity_mps2: Number(cfg.gravityMps2.toFixed(2)),
      juggle_gravity_scale: Number(cfg.juggleGravityScale.toFixed(2)),
      ground_friction_mps2: Number(cfg.groundFrictionMps2.toFixed(2)),
      air_drag: Number(cfg.airDrag.toFixed(2)),
      fighter_mass_kg: Number(cfg.fighterMassKg.toFixed(1)),
      walk_speed_mps: Number(cfg.walkSpeedMps.toFixed(2)),
      dash_speed_mps: Number(cfg.dashSpeedMps.toFixed(2)),
      jump_velocity_mps: Number(cfg.jumpVelocityMps.toFixed(2)),
      knockback_decay: Number(cfg.knockbackDecay.toFixed(2)),
      wall_bounce_restitution: Number(cfg.wallBounceRestitution.toFixed(2)),
      floor_bounce_restitution: Number(cfg.floorBounceRestitution.toFixed(2)),
      hitstop_frames_heavy_60fps: Math.round(cfg.hitstopFramesHeavy),
    },
    collision_shape_3d: {
      shape: 'CapsuleShape3D',
      radius_m: Number(cfg.capsuleRadiusM.toFixed(3)),
      height_m: Number(cfg.capsuleHeightM.toFixed(3)),
      origin_offset_y_m: Number((cfg.capsuleHeightM / 2).toFixed(3)),
      min_y_m: 0.0,
    },
    arena_bounds: {
      radius_m: Number(cfg.arenaRadiusM.toFixed(2)),
      wall_min_z_m: Number((-cfg.arenaRadiusM).toFixed(2)),
      wall_max_z_m: Number(cfg.arenaRadiusM.toFixed(2)),
    },
  };
}
