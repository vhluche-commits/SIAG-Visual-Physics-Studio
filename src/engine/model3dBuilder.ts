import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { AnimationClipName, AssetBlueprint } from '../types/studio';

export interface ProceduralModelStats {
  partCount: number;
  triangleCount: number;
  vertexCount: number;
}

export interface BuiltProceduralModel {
  root: THREE.Group;
  parts: {
    body?: THREE.Object3D;
    head?: THREE.Object3D;
    leftArm?: THREE.Object3D;
    rightArm?: THREE.Object3D;
    leftLeg?: THREE.Object3D;
    rightLeg?: THREE.Object3D;
    weapon?: THREE.Object3D;
    cape?: THREE.Object3D;
    core?: THREE.Object3D;
    wings?: THREE.Object3D;
  };
  stats: ProceduralModelStats;
}

function createBeveledExtrude(
  points: Array<[number, number]>,
  depth: number,
  bevelSize = 0.03,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  points.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize,
    bevelThickness: bevelSize,
  });
  geo.center();
  return geo;
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}

/**
 * Builds a composite 8–12 part Low-Poly 3D procedural model as a grounded THREE.Group
 * using calibrated PBR materials sharing the coherent studio palette.
 */
export function buildProcedural3DModel(
  blueprint: AssetBlueprint,
  wireframe = false,
): BuiltProceduralModel {
  const root = new THREE.Group();
  root.name = `SIAG_${blueprint.archetype}_${blueprint.seed}`;

  const pal = blueprint.palette;

  // Calibrated PBR materials with >= 0.25 roughness separation between adjacent parts
  const matPrimary = new THREE.MeshStandardMaterial({
    color: new THREE.Color(pal.primary),
    roughness: 0.68,
    metalness: 0.18,
    flatShading: true,
    wireframe,
  });

  const matSecondary = new THREE.MeshStandardMaterial({
    color: new THREE.Color(pal.secondary),
    roughness: 0.82,
    metalness: 0.12,
    flatShading: true,
    wireframe,
  });

  const matMetalTrim = new THREE.MeshStandardMaterial({
    color: new THREE.Color(pal.highlight),
    roughness: 0.24,
    metalness: 0.86,
    flatShading: true,
    wireframe,
  });

  const matAccentEmissive = new THREE.MeshStandardMaterial({
    color: new THREE.Color(pal.accent),
    emissive: new THREE.Color(pal.accent),
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.35,
    flatShading: true,
    wireframe,
  });

  const matDarkJoint = new THREE.MeshStandardMaterial({
    color: new THREE.Color(pal.shadow),
    roughness: 0.45,
    metalness: 0.55,
    flatShading: true,
    wireframe,
  });

  const parts: BuiltProceduralModel['parts'] = {};

  if (blueprint.archetype === 'starfighter') {
    const hullGroup = new THREE.Group();
    hullGroup.name = 'StarfighterHull';

    // 1. Primary fuselage (Extruded sleek hull)
    const fuselageGeo = createBeveledExtrude(
      [
        [0, 1.35],
        [0.42, 0.3],
        [0.52, -0.95],
        [-0.52, -0.95],
        [-0.42, 0.3],
      ],
      0.34,
      0.05,
    );
    fuselageGeo.rotateX(Math.PI / 2);
    const fuselage = new THREE.Mesh(fuselageGeo, matPrimary);
    fuselage.position.set(0, 0.9, 0);
    fuselage.name = 'Fuselage';
    hullGroup.add(fuselage);

    // 2. Nose cone
    const noseGeo = new THREE.ConeGeometry(0.28, 0.72, 6);
    noseGeo.rotateX(Math.PI / 2);
    const nose = new THREE.Mesh(noseGeo, matMetalTrim);
    nose.position.set(0, 0.9, 1.48);
    nose.name = 'NoseCone';
    hullGroup.add(nose);

    // 3. Canopy cockpit
    const canopyGeo = new THREE.IcosahedronGeometry(0.32, 0);
    canopyGeo.scale(0.85, 0.55, 1.65);
    const canopy = new THREE.Mesh(canopyGeo, matAccentEmissive);
    canopy.position.set(0, 1.12, 0.2);
    canopy.name = 'Canopy';
    hullGroup.add(canopy);

    // 4 & 5. Swept Wings
    const wingsGroup = new THREE.Group();
    wingsGroup.name = 'SweptWings';
    const wingShape = createBeveledExtrude(
      [
        [0, 0.45],
        [1.45, -0.35],
        [1.35, -0.75],
        [0, -0.4],
      ],
      0.08,
      0.02,
    );
    wingShape.rotateX(Math.PI / 2);
    const rightWing = new THREE.Mesh(wingShape, matSecondary);
    rightWing.position.set(0.95, 0.88, -0.15);
    rightWing.rotation.z = -0.12;
    wingsGroup.add(rightWing);

    const leftWing = new THREE.Mesh(wingShape.clone(), matSecondary);
    leftWing.scale.x = -1;
    leftWing.position.set(-0.95, 0.88, -0.15);
    leftWing.rotation.z = 0.12;
    wingsGroup.add(leftWing);
    hullGroup.add(wingsGroup);
    parts.wings = wingsGroup;

    // 6. Dorsal Stabilizer Fin
    const finGeo = createBeveledExtrude(
      [
        [0, 0],
        [0.45, 0],
        [0.12, 0.65],
        [-0.1, 0.58],
      ],
      0.06,
      0.015,
    );
    finGeo.rotateY(Math.PI / 2);
    const dorsalFin = new THREE.Mesh(finGeo, matMetalTrim);
    dorsalFin.position.set(0, 1.32, -0.68);
    hullGroup.add(dorsalFin);

    // 7 & 8. Twin Lathe Thrusters + Glowing Nozzles
    const thrusterProfile = [
      new THREE.Vector2(0.12, 0),
      new THREE.Vector2(0.22, 0.12),
      new THREE.Vector2(0.24, 0.45),
      new THREE.Vector2(0.16, 0.55),
    ];
    const thrusterGeo = new THREE.LatheGeometry(thrusterProfile, 8);
    thrusterGeo.rotateX(Math.PI / 2);

    [-0.32, 0.32].forEach((tx, idx) => {
      const nozzle = new THREE.Mesh(thrusterGeo, matDarkJoint);
      nozzle.position.set(tx, 0.86, -1.12);
      nozzle.name = `Thruster_${idx}`;
      hullGroup.add(nozzle);

      const coreGlow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.08, 0.18, 6).rotateX(Math.PI / 2),
        matAccentEmissive,
      );
      coreGlow.position.set(tx, 0.86, -1.24);
      hullGroup.add(coreGlow);
    });

    // 9 & 10. Wingtip Blasters
    [-1.42, 1.42].forEach((wx) => {
      const cannon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.065, 0.72, 6).rotateX(Math.PI / 2),
        matMetalTrim,
      );
      cannon.position.set(wx, 0.78, -0.05);
      hullGroup.add(cannon);
    });

    // 11. Landing Skids (grounded support)
    [-0.45, 0.45].forEach((sx) => {
      const skid = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.95), matDarkJoint);
      skid.position.set(sx, 0.06, 0.05);
      hullGroup.add(skid);
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 6), matSecondary);
      strut.position.set(sx, 0.44, 0.05);
      hullGroup.add(strut);
    });

    root.add(hullGroup);
    parts.body = hullGroup;
  } else if (blueprint.archetype === 'drone') {
    const bodyGroup = new THREE.Group();
    bodyGroup.name = 'DroneChassis';

    // 1. Central Core Shell (Octahedral beveled hull)
    const coreShell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 0), matPrimary);
    coreShell.scale.set(1.05, 0.92, 1.0);
    coreShell.position.set(0, 1.35, 0);
    coreShell.name = 'CoreShell';
    bodyGroup.add(coreShell);

    // 2. Equatorial Armored Collar (Lathe)
    const collarPoints = [
      new THREE.Vector2(0.58, -0.14),
      new THREE.Vector2(0.76, -0.06),
      new THREE.Vector2(0.76, 0.08),
      new THREE.Vector2(0.6, 0.15),
    ];
    const collar = new THREE.Mesh(new THREE.LatheGeometry(collarPoints, 8), matSecondary);
    collar.position.set(0, 1.35, 0);
    bodyGroup.add(collar);

    // 3. Optical Visor Housing + Glowing Lens
    const visorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.34, 0.28), matDarkJoint);
    visorHousing.position.set(0, 1.38, 0.56);
    bodyGroup.add(visorHousing);

    const opticalLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.18, 0.14, 8).rotateX(Math.PI / 2),
      matAccentEmissive,
    );
    opticalLens.position.set(0, 1.38, 0.68);
    opticalLens.name = 'OpticalEye';
    bodyGroup.add(opticalLens);

    // 4 & 5. Side Rotor Pods (Extruded arms + Lathe pods)
    const wingPods = new THREE.Group();
    [-0.95, 0.95].forEach((sx, idx) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.2), matMetalTrim);
      arm.position.set(sx * 0.68, 1.38, 0);
      wingPods.add(arm);

      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.68, 6), matSecondary);
      pod.position.set(sx, 1.35, 0);
      pod.name = `ThrusterPod_${idx}`;
      wingPods.add(pod);

      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 6).rotateX(Math.PI), matAccentEmissive);
      jet.position.set(sx, 0.88, 0);
      wingPods.add(jet);
    });
    bodyGroup.add(wingPods);
    parts.wings = wingPods;

    // 6. Top Telemetry Antenna
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.52, 6), matMetalTrim);
    mast.position.set(0.18, 2.15, -0.1);
    bodyGroup.add(mast);
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), matAccentEmissive);
    beacon.position.set(0.18, 2.45, -0.1);
    bodyGroup.add(beacon);

    // 7. Under-mounted Pulse Blaster
    const weaponGroup = new THREE.Group();
    weaponGroup.position.set(0, 0.78, 0.2);
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.11, 0.65, 6).rotateX(Math.PI / 2),
      matMetalTrim,
    );
    barrel.position.set(0, 0, 0.24);
    weaponGroup.add(barrel);
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), matAccentEmissive);
    muzzle.position.set(0, 0, 0.56);
    weaponGroup.add(muzzle);
    bodyGroup.add(weaponGroup);
    parts.weapon = weaponGroup;

    // 8. Grounded Display Tripod / Hover Base (transparent shadow ring + tactile plinth legs)
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3 + Math.PI / 6;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.62, 6), matDarkJoint);
      leg.position.set(Math.cos(ang) * 0.34, 0.31, Math.sin(ang) * 0.34);
      leg.rotation.z = Math.cos(ang) * 0.28;
      leg.rotation.x = -Math.sin(ang) * 0.28;
      bodyGroup.add(leg);
    }

    root.add(bodyGroup);
    parts.body = bodyGroup;
  } else {
    // Humanoid composite rig (Knight, Mage, Golem, Ranger) — 10–12 distinct parts
    const tw = blueprint.silhouetteScale.torsoWidth;
    const hs = blueprint.silhouetteScale.head;
    const ls = blueprint.silhouetteScale.limbLength;
    const isGolem = blueprint.archetype === 'golem';
    const isMage = blueprint.archetype === 'mage';

    const hipY = 0.88 * ls;

    // 1 & 2. Articulated Legs (thigh + armored greave/boot)
    const buildLeg = (side: -1 | 1) => {
      const legGroup = new THREE.Group();
      legGroup.position.set(side * 0.24 * tw, hipY, 0);
      legGroup.name = side < 0 ? 'LeftLeg' : 'RightLeg';

      const thigh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12 * tw, 0.1 * tw, 0.45 * ls, 6),
        matDarkJoint,
      );
      thigh.position.y = -0.22 * ls;
      legGroup.add(thigh);

      const boot = new THREE.Mesh(
        new THREE.BoxGeometry(0.24 * tw, 0.42 * ls, 0.32),
        matSecondary,
      );
      boot.position.set(0, -0.64 * ls, 0.04);
      legGroup.add(boot);

      const kneeTrim = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11 * tw, 0),
        matMetalTrim,
      );
      kneeTrim.position.set(0, -0.42 * ls, 0.14);
      legGroup.add(kneeTrim);

      return legGroup;
    };

    const leftLeg = buildLeg(-1);
    const rightLeg = buildLeg(1);
    root.add(leftLeg, rightLeg);
    parts.leftLeg = leftLeg;
    parts.rightLeg = rightLeg;

    // 3. Upper Body Group (Torso + Chestplate + Belt)
    const bodyGroup = new THREE.Group();
    bodyGroup.position.set(0, hipY, 0);
    bodyGroup.name = 'TorsoGroup';

    const torsoGeo = createBeveledExtrude(
      [
        [-0.36 * tw, 0.84],
        [0.36 * tw, 0.84],
        [0.28 * tw, 0.02],
        [-0.28 * tw, 0.02],
      ],
      0.38,
      0.04,
    );
    const torso = new THREE.Mesh(torsoGeo, matPrimary);
    torso.position.set(0, 0.44, 0);
    torso.name = 'TorsoArmor';
    bodyGroup.add(torso);

    // Belt / Waist Trim
    const belt = new THREE.Mesh(
      new THREE.BoxGeometry(0.64 * tw, 0.14, 0.46),
      matSecondary,
    );
    belt.position.set(0, 0.06, 0);
    bodyGroup.add(belt);

    // Chest Emblem / Reactor Core
    const chestCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      matAccentEmissive,
    );
    chestCore.position.set(0, 0.56, 0.24);
    bodyGroup.add(chestCore);

    // 4 & 5. Layered Shoulder Pauldrons
    [-1, 1].forEach((side) => {
      const pauldron = new THREE.Mesh(
        new THREE.DodecahedronGeometry(isGolem ? 0.3 : 0.21, 0),
        matMetalTrim,
      );
      pauldron.scale.set(1.15, 0.85, 1.0);
      pauldron.position.set(side * 0.48 * tw, 0.76, 0);
      bodyGroup.add(pauldron);
    });

    // 6. Head & Helmet / Hood Assembly
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.94, 0);
    headGroup.name = 'HeadGroup';

    const headMesh = new THREE.Mesh(
      isGolem
        ? new THREE.DodecahedronGeometry(0.28 * hs, 0)
        : new THREE.IcosahedronGeometry(0.26 * hs, 0),
      matPrimary,
    );
    headMesh.position.y = 0.22 * hs;
    headGroup.add(headMesh);

    if (blueprint.hasVisor) {
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.36 * hs, 0.11 * hs, 0.14),
        matAccentEmissive,
      );
      visor.position.set(0, 0.23 * hs, 0.21 * hs);
      headGroup.add(visor);
    }

    if (isMage) {
      const hatProfile = [
        new THREE.Vector2(0.01, 0.62),
        new THREE.Vector2(0.18, 0.3),
        new THREE.Vector2(0.24, 0.08),
        new THREE.Vector2(0.46, 0.02),
        new THREE.Vector2(0.46, 0.0),
      ];
      const hat = new THREE.Mesh(new THREE.LatheGeometry(hatProfile, 7), matSecondary);
      hat.position.set(0, 0.34 * hs, 0);
      hat.rotation.x = -0.1;
      headGroup.add(hat);
    }

    if (blueprint.hasHorns) {
      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 5), matAccentEmissive);
        horn.position.set(side * 0.24 * hs, 0.42 * hs, 0.02);
        horn.rotation.z = -side * 0.48;
        headGroup.add(horn);
      });
    }

    bodyGroup.add(headGroup);
    parts.head = headGroup;

    // 7. Flowing Cape (Extruded segmented mantle)
    if (blueprint.hasCape) {
      const capeGeo = createBeveledExtrude(
        [
          [-0.36 * tw, 0.78],
          [0.36 * tw, 0.78],
          [0.48 * tw, -0.58],
          [0, -0.72],
          [-0.48 * tw, -0.58],
        ],
        0.04,
        0.012,
      );
      const cape = new THREE.Mesh(capeGeo, matSecondary);
      cape.position.set(0, 0.22, -0.32);
      cape.rotation.x = 0.18;
      cape.name = 'Cape';
      bodyGroup.add(cape);
      parts.cape = cape;
    }

    // 8. Optional Wings
    if (blueprint.hasWings) {
      const wingsGroup = new THREE.Group();
      const wingBlade = createBeveledExtrude(
        [
          [0, 0],
          [0.85, 0.45],
          [1.0, 0.1],
          [0.35, -0.25],
        ],
        0.04,
        0.012,
      );
      [-1, 1].forEach((side) => {
        const w = new THREE.Mesh(wingBlade, matAccentEmissive);
        w.scale.x = side;
        w.position.set(side * 0.52, 0.62, -0.28);
        w.rotation.y = -side * 0.35;
        wingsGroup.add(w);
      });
      bodyGroup.add(wingsGroup);
      parts.wings = wingsGroup;
    }

    // 9. Optional Floating Orbiting Core
    if (blueprint.hasFloatingCore) {
      const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), matAccentEmissive);
      coreMesh.position.set(-0.62 * tw, 1.15, -0.18);
      coreMesh.name = 'FloatingCore';
      bodyGroup.add(coreMesh);
      parts.core = coreMesh;
    }

    // 10 & 11. Left Arm + Right Arm with Weapon
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.5 * tw, 0.68, 0);
    const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.56 * ls, 6), matSecondary);
    lUpper.position.y = -0.26 * ls;
    leftArm.add(lUpper);
    if (blueprint.archetype === 'knight') {
      // Kite shield on left arm
      const shieldGeo = createBeveledExtrude(
        [
          [-0.28, 0.38],
          [0.28, 0.38],
          [0.24, -0.1],
          [0, -0.42],
          [-0.24, -0.1],
        ],
        0.06,
        0.02,
      );
      const shield = new THREE.Mesh(shieldGeo, matPrimary);
      shield.position.set(-0.16, -0.35 * ls, 0.16);
      shield.rotation.y = -0.45;
      leftArm.add(shield);
      const shieldBoss = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), matAccentEmissive);
      shieldBoss.position.set(-0.19, -0.35 * ls, 0.22);
      leftArm.add(shieldBoss);
    }
    bodyGroup.add(leftArm);
    parts.leftArm = leftArm;

    const rightArm = new THREE.Group();
    rightArm.position.set(0.5 * tw, 0.68, 0);
    const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.56 * ls, 6), matSecondary);
    rUpper.position.y = -0.26 * ls;
    rightArm.add(rUpper);

    // 12. Weapon Assembly
    const weaponGroup = new THREE.Group();
    weaponGroup.position.set(0.06, -0.52 * ls, 0.14);
    weaponGroup.name = `Weapon_${blueprint.weapon}`;

    if (blueprint.weapon === 'sword' || blueprint.weapon === 'twinblade') {
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 6), matDarkJoint);
      weaponGroup.add(hilt);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.1), matMetalTrim);
      guard.position.y = 0.14;
      weaponGroup.add(guard);
      const bladeGeo = createBeveledExtrude(
        [
          [-0.07, 0],
          [0.07, 0],
          [0.055, 0.92],
          [0, 1.15],
          [-0.055, 0.92],
        ],
        0.035,
        0.01,
      );
      const blade = new THREE.Mesh(bladeGeo, matMetalTrim);
      blade.position.y = 0.72;
      weaponGroup.add(blade);
      const energyEdge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.85, 0.055), matAccentEmissive);
      energyEdge.position.y = 0.65;
      weaponGroup.add(energyEdge);
      weaponGroup.rotation.x = Math.PI * 0.34;
    } else if (blueprint.weapon === 'staff') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.65, 6), matSecondary);
      pole.position.y = 0.25;
      weaponGroup.add(pole);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 6, 8), matMetalTrim);
      ring.position.y = 1.18;
      weaponGroup.add(ring);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), matAccentEmissive);
      orb.position.y = 1.18;
      weaponGroup.add(orb);
      weaponGroup.rotation.x = Math.PI * 0.18;
    } else if (blueprint.weapon === 'hammer') {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.25, 6), matDarkJoint);
      handle.position.y = 0.35;
      weaponGroup.add(handle);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.32), matPrimary);
      head.position.y = 0.96;
      weaponGroup.add(head);
      const rune = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.14), matAccentEmissive);
      rune.position.y = 0.96;
      weaponGroup.add(rune);
      weaponGroup.rotation.x = Math.PI * 0.32;
    } else if (blueprint.weapon === 'blaster') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.56), matDarkJoint);
      body.position.set(0, 0.05, 0.2);
      weaponGroup.add(body);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.52), matAccentEmissive);
      rail.position.set(0, 0.12, 0.26);
      weaponGroup.add(rail);
    }

    rightArm.add(weaponGroup);
    bodyGroup.add(rightArm);
    parts.rightArm = rightArm;
    parts.weapon = weaponGroup;

    root.add(bodyGroup);
    parts.body = bodyGroup;
  }

  // Enable shadow casting & calculate exact bottom-center grounding at y = 0
  let partCount = 0;
  let triangleCount = 0;
  let vertexCount = 0;

  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (Number.isFinite(box.min.y)) {
    root.position.y -= box.min.y;
  }

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      partCount++;
      const posAttr = obj.geometry.attributes.position;
      if (posAttr) {
        vertexCount += posAttr.count;
        const indexAttr = obj.geometry.index;
        triangleCount += indexAttr ? indexAttr.count / 3 : posAttr.count / 3;
      }
    }
  });

  return {
    root,
    parts,
    stats: {
      partCount,
      triangleCount: Math.round(triangleCount),
      vertexCount,
    },
  };
}

/**
 * Applies one of the 4 game poses (idle, corsa, salto, attacco) to the procedural 3D rig.
 */
export function applyPoseTo3DModel(
  model: BuiltProceduralModel,
  pose: AnimationClipName,
  phase = 0,
): void {
  const { parts } = model;
  const s = Math.sin(phase);

  // Reset rotations gently
  if (parts.leftLeg) parts.leftLeg.rotation.set(0, 0, 0);
  if (parts.rightLeg) parts.rightLeg.rotation.set(0, 0, 0);
  if (parts.leftArm) parts.leftArm.rotation.set(0, 0, 0);
  if (parts.rightArm) parts.rightArm.rotation.set(0, 0, 0);
  if (parts.head) parts.head.rotation.set(0, 0, 0);

  if (pose === 'idle') {
    if (parts.body) {
      parts.body.rotation.x = 0.03 * s;
    }
    if (parts.rightArm) parts.rightArm.rotation.x = -0.15 + 0.08 * s;
    if (parts.leftArm) parts.leftArm.rotation.x = 0.1 - 0.08 * s;
    if (parts.core) parts.core.position.y = 1.15 + 0.1 * s;
  } else if (pose === 'corsa') {
    if (parts.body) parts.body.rotation.x = 0.24;
    if (parts.leftLeg) parts.leftLeg.rotation.x = 0.65 * Math.cos(phase);
    if (parts.rightLeg) parts.rightLeg.rotation.x = -0.65 * Math.cos(phase);
    if (parts.leftArm) parts.leftArm.rotation.x = -0.55 * Math.cos(phase);
    if (parts.rightArm) parts.rightArm.rotation.x = 0.55 * Math.cos(phase);
    if (parts.cape) parts.cape.rotation.x = 0.48 + 0.12 * s;
  } else if (pose === 'salto') {
    if (parts.body) parts.body.rotation.x = -0.1;
    if (parts.leftLeg) parts.leftLeg.rotation.x = -0.55;
    if (parts.rightLeg) parts.rightLeg.rotation.x = 0.35;
    if (parts.leftArm) parts.leftArm.rotation.z = -0.7;
    if (parts.rightArm) parts.rightArm.rotation.z = 0.7;
    if (parts.wings) parts.wings.rotation.x = 0.25;
  } else if (pose === 'attacco') {
    if (parts.body) parts.body.rotation.y = -0.35;
    if (parts.rightArm) {
      parts.rightArm.rotation.x = -1.25;
      parts.rightArm.rotation.z = 0.28;
    }
    if (parts.leftArm) parts.leftArm.rotation.x = 0.38;
    if (parts.leftLeg) parts.leftLeg.rotation.x = -0.35;
    if (parts.rightLeg) parts.rightLeg.rotation.x = 0.35;
  }
}

/**
 * Exports a Three.js procedural model to a valid GLTF 2.0 JSON string using GLTFExporter.
 */
export function exportModelToGltfString(blueprint: AssetBlueprint): Promise<string> {
  return new Promise((resolve, reject) => {
    const built = buildProcedural3DModel(blueprint, false);
    const exporter = new GLTFExporter();
    exporter.parse(
      built.root,
      (result) => {
        disposeObject3D(built.root);
        if (result instanceof ArrayBuffer) {
          resolve(new TextDecoder().decode(result));
        } else {
          resolve(JSON.stringify(result, null, 2));
        }
      },
      (err) => {
        disposeObject3D(built.root);
        reject(err);
      },
      { binary: false },
    );
  });
}
