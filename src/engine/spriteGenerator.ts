import {
  AnimationClipConfig,
  AnimationClipName,
  AnimationsJsonOutput,
  AssetBlueprint,
} from '../types/studio';

export const SPRITE_FRAME_SIZE = 64;
export const SPRITE_COLS = 4;
export const SPRITE_ROWS = 4;

export const ANIMATION_CLIPS_META: Array<{
  name: AnimationClipName;
  label: string;
  row: number;
  defaultFps: number;
  defaultLoop: boolean;
}> = [
  { name: 'idle', label: 'Idle', row: 0, defaultFps: 6, defaultLoop: true },
  { name: 'corsa', label: 'Corsa', row: 1, defaultFps: 12, defaultLoop: true },
  { name: 'salto', label: 'Salto', row: 2, defaultFps: 9, defaultLoop: false },
  { name: 'attacco', label: 'Attacco', row: 3, defaultFps: 14, defaultLoop: false },
];

export function createDefaultAnimationClips(): Record<
  AnimationClipName,
  AnimationClipConfig
> {
  const clips = {} as Record<AnimationClipName, AnimationClipConfig>;
  for (const meta of ANIMATION_CLIPS_META) {
    clips[meta.name] = {
      name: meta.name,
      label: meta.label,
      row: meta.row,
      frameCount: SPRITE_COLS,
      fps: meta.defaultFps,
      loop: meta.defaultLoop,
      pingPong: false,
      pivot: { x: 0.5, y: 0.88 },
      frameDurations: [1, 1, 1, 1],
    };
  }
  return clips;
}

export function buildAnimationsJson(
  blueprint: AssetBlueprint,
  clips: Record<AnimationClipName, AnimationClipConfig>,
): AnimationsJsonOutput {
  const outClips = {} as AnimationsJsonOutput['clips'];
  for (const meta of ANIMATION_CLIPS_META) {
    const clip = clips[meta.name];
    const fps = Math.max(1, Math.min(60, Math.round(clip.fps)));
    const frameDurationMs = Number((1000 / fps).toFixed(2));
    const frames = Array.from({ length: clip.frameCount }, (_, i) => ({
      index: i,
      x: i * SPRITE_FRAME_SIZE,
      y: clip.row * SPRITE_FRAME_SIZE,
      w: SPRITE_FRAME_SIZE,
      h: SPRITE_FRAME_SIZE,
      durationMultiplier: clip.frameDurations[i] ?? 1,
    }));
    outClips[meta.name] = {
      fps,
      frameDurationMs,
      loop: clip.loop,
      pingPong: clip.pingPong,
      pivot: {
        x: Number(clip.pivot.x.toFixed(3)),
        y: Number(clip.pivot.y.toFixed(3)),
      },
      frames,
    };
  }

  return {
    schemaVersion: '1.0.0',
    assetName: blueprint.name,
    style: blueprint.style,
    spriteSheet: {
      file: 'sprites/spritesheet.png',
      svgFile: 'sprites/spritesheet.svg',
      frameWidth: SPRITE_FRAME_SIZE,
      frameHeight: SPRITE_FRAME_SIZE,
      columns: SPRITE_COLS,
      rows: SPRITE_ROWS,
      sheetWidth: SPRITE_FRAME_SIZE * SPRITE_COLS,
      sheetHeight: SPRITE_FRAME_SIZE * SPRITE_ROWS,
    },
    clips: outClips,
  };
}

interface PoseParams {
  bobY: number;
  lean: number; // degrees
  leftLeg: number;
  rightLeg: number;
  leftArm: number;
  rightArm: number;
  weaponAngle: number;
  squashX: number;
  squashY: number;
  smearAlpha: number;
  capeSwing: number;
  coreOffset: number;
}

export function getPoseForFrame(
  clip: AnimationClipName,
  frameIndex: number,
): PoseParams {
  const f = frameIndex % 4;
  if (clip === 'idle') {
    const breath = [0, -1.5, -2.5, -1.0][f];
    return {
      bobY: breath,
      lean: 0,
      leftLeg: 0,
      rightLeg: 0,
      leftArm: [0, -2, -3, -1][f],
      rightArm: [0, 2, 3, 1][f],
      weaponAngle: [-10, -6, -4, -8][f],
      squashX: [1, 1.02, 1.03, 1.01][f],
      squashY: [1, 0.98, 0.97, 0.99][f],
      smearAlpha: 0,
      capeSwing: [-1, 1, 2.5, 0.5][f],
      coreOffset: [0, -2, -3, -1][f],
    };
  }
  if (clip === 'corsa') {
    return {
      bobY: [-1, -4, -1, -4][f],
      lean: [10, 14, 10, 14][f],
      leftLeg: [-6, 0, 6, 0][f],
      rightLeg: [6, 0, -6, 0][f],
      leftArm: [5, 0, -5, 0][f],
      rightArm: [-5, 0, 5, 0][f],
      weaponAngle: [-25, -18, -32, -18][f],
      squashX: [1.03, 0.97, 1.03, 0.97][f],
      squashY: [0.97, 1.04, 0.97, 1.04][f],
      smearAlpha: 0,
      capeSwing: [6, 9, 7, 10][f],
      coreOffset: [-1, -3, -1, -3][f],
    };
  }
  if (clip === 'salto') {
    return {
      bobY: [3, -8, -11, -2][f],
      lean: [4, -4, 6, 8][f],
      leftLeg: [2, -4, -6, 3][f],
      rightLeg: [-2, 4, 3, -3][f],
      leftArm: [4, -9, -11, 2][f],
      rightArm: [-4, -9, -7, -2][f],
      weaponAngle: [-30, -65, -20, 10][f],
      squashX: [1.14, 0.88, 0.95, 1.1][f],
      squashY: [0.86, 1.14, 1.04, 0.9][f],
      smearAlpha: f === 1 ? 0.35 : 0,
      capeSwing: [2, 10, 12, 5][f],
      coreOffset: [2, -6, -8, -1][f],
    };
  }
  // attacco
  return {
    bobY: [1, -2, -1, 0][f],
    lean: [-12, 18, 22, 6][f],
    leftLeg: [-3, 5, 6, 2][f],
    rightLeg: [3, -5, -6, -1][f],
    leftArm: [-6, 8, 6, 2][f],
    rightArm: [-10, 12, 14, 4][f],
    weaponAngle: [-115, 25, 78, 12][f],
    squashX: [0.94, 1.12, 1.06, 1.0][f],
    squashY: [1.05, 0.92, 0.96, 1.0][f],
    smearAlpha: [0, 0.85, 0.5, 0][f],
    capeSwing: [-5, 11, 9, 3][f],
    coreOffset: [0, -4, -3, 0][f],
  };
}

/**
 * Generates a crisp Pixel Art SVG fragment for a single 64x64 frame (rendered on a 16x16 logical pixel grid, 4px per pixel).
 */
function renderPixelArtFrameSvg(
  bp: AssetBlueprint,
  clip: AnimationClipName,
  frameIdx: number,
  offsetX: number,
  offsetY: number,
): string {
  const pose = getPoseForFrame(clip, frameIdx);
  const p = bp.palette;
  const px = 4; // 16x16 grid -> 64x64 frame
  const rects: string[] = [];

  const drawPx = (gx: number, gy: number, w: number, h: number, fill: string, opacity = 1) => {
    const rx = Math.round(gx) * px;
    const ry = Math.round(gy) * px;
    const rw = Math.max(1, Math.round(w)) * px;
    const rh = Math.max(1, Math.round(h)) * px;
    const opAttr = opacity < 1 ? ` fill-opacity="${opacity.toFixed(2)}"` : '';
    rects.push(`<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="${fill}"${opAttr} />`);
  };

  const bob = Math.round(pose.bobY * 0.25);
  const leanX = Math.round(pose.lean * 0.06);
  const lLegShift = Math.round(pose.leftLeg * 0.25);
  const rLegShift = Math.round(pose.rightLeg * 0.25);
  const armShift = Math.round(pose.rightArm * 0.2);

  // Ground contact shadow
  const shadowW = clip === 'salto' && (frameIdx === 1 || frameIdx === 2) ? 6 : 10;
  const shadowX = Math.round(8 - shadowW / 2);
  drawPx(shadowX, 14, shadowW, 1, p.shadow, 0.65);

  if (bp.archetype === 'starfighter') {
    // Crisp low-res pixel spacecraft
    const sy = 5 + bob;
    // Thruster flame
    const flameLen = clip === 'corsa' || clip === 'attacco' ? 3 + (frameIdx % 2) : 2;
    drawPx(2 - flameLen + 1, sy + 2, flameLen, 2, p.accent);
    drawPx(3 - Math.max(1, flameLen - 1), sy + 2, Math.max(1, flameLen - 1), 1, p.highlight);
    // Wings
    drawPx(4, sy - 1, 4, 8, p.secondary);
    drawPx(5, sy, 3, 6, p.primary);
    // Fuselage
    drawPx(3, sy + 1, 9, 4, p.primary);
    drawPx(5, sy + 1, 5, 1, p.highlight);
    drawPx(11, sy + 2, 3, 2, p.highlight);
    // Cockpit visor
    drawPx(8, sy + 1, 3, 2, p.accent);
    // Laser bolt on attack
    if (clip === 'attacco' && (frameIdx === 1 || frameIdx === 2)) {
      drawPx(13, sy + 2, 3, 2, p.accent);
      drawPx(14, sy + 2, 2, 1, p.highlight);
    }
  } else if (bp.archetype === 'drone') {
    const sy = 4 + bob;
    // Hover glow
    drawPx(6, 12 + (frameIdx % 2), 4, 1, p.accent, 0.75);
    // Side wings / thrusters
    drawPx(3, sy + 2, 2, 4, p.secondary);
    drawPx(11, sy + 2, 2, 4, p.secondary);
    drawPx(3, sy + 5, 1, 1, p.accent);
    drawPx(12, sy + 5, 1, 1, p.accent);
    // Main chassis
    drawPx(5, sy, 6, 6, p.primary);
    drawPx(4, sy + 1, 8, 4, p.primary);
    drawPx(5, sy, 6, 1, p.highlight);
    drawPx(5, sy + 5, 6, 1, p.shadow);
    // Optical visor eye
    const eyeX = 6 + Math.max(-1, Math.min(2, leanX));
    drawPx(eyeX, sy + 2, 4, 2, p.shadow);
    drawPx(eyeX + 1, sy + 2, 2, 2, p.accent);
    drawPx(eyeX + 2, sy + 2, 1, 1, p.highlight);
    // Antenna
    drawPx(7, sy - 2, 1, 2, p.secondary);
    drawPx(7, sy - 2, 1, 1, p.accent);
    // Attack beam
    if (clip === 'attacco' && (frameIdx === 1 || frameIdx === 2)) {
      drawPx(12, sy + 2, 4, 2, p.accent);
      drawPx(13, sy + 2, 3, 1, p.highlight);
    }
  } else {
    // Humanoid / Golem / Knight / Mage / Ranger pixel grid
    const torsoW = bp.archetype === 'golem' ? 6 : 4;
    const torsoX = Math.round(8 - torsoW / 2) + leanX;
    const torsoY = 6 + bob;

    // Cape behind body
    if (bp.hasCape) {
      const capeBack = Math.max(1, Math.min(3, Math.round(pose.capeSwing * 0.25)));
      drawPx(torsoX - capeBack - 1, torsoY + 1, 2 + capeBack, 5, p.secondary);
      drawPx(torsoX - capeBack - 1, torsoY + 5, 2, 1, p.accent);
    }

    // Wings
    if (bp.hasWings) {
      const flap = frameIdx % 2 === 0 ? 0 : -1;
      drawPx(torsoX - 3, torsoY - 1 + flap, 3, 3, p.accent, 0.9);
      drawPx(torsoX - 2, torsoY + flap, 2, 2, p.highlight, 0.85);
    }

    // Legs
    const legY = 10 + Math.min(0, bob);
    drawPx(torsoX + lLegShift, legY, 2, 4, p.shadow);
    drawPx(torsoX + lLegShift, legY + 3, 2, 1, p.secondary);
    drawPx(torsoX + torsoW - 2 + rLegShift, legY, 2, 4, p.secondary);
    drawPx(torsoX + torsoW - 2 + rLegShift, legY + 3, 2, 1, p.highlight);

    // Torso armor / robe
    drawPx(torsoX, torsoY, torsoW, 5, p.primary);
    drawPx(torsoX, torsoY, torsoW, 1, p.highlight);
    drawPx(torsoX + 1, torsoY + 2, Math.max(2, torsoW - 2), 1, p.accent);
    drawPx(torsoX, torsoY + 4, torsoW, 1, p.shadow);

    // Head / Helmet
    const headX = torsoX + Math.floor((torsoW - 4) / 2);
    const headY = torsoY - 4;
    drawPx(headX, headY, 4, 4, p.primary);
    drawPx(headX, headY, 4, 1, p.highlight);
    if (bp.hasHorns) {
      drawPx(headX - 1, headY - 1, 1, 2, p.accent);
      drawPx(headX + 4, headY - 1, 1, 2, p.accent);
    }
    if (bp.archetype === 'mage') {
      // Pointed hood/hat
      drawPx(headX - 1, headY, 6, 1, p.secondary);
      drawPx(headX + 1, headY - 2, 2, 2, p.secondary);
      drawPx(headX + 2, headY - 2, 1, 1, p.accent);
    }
    // Visor or eyes
    if (bp.hasVisor) {
      drawPx(headX + 1, headY + 1, 3, 1, p.shadow);
      drawPx(headX + 2, headY + 1, 2, 1, p.accent);
    } else {
      drawPx(headX + 2, headY + 2, 1, 1, p.accent);
    }

    // Floating energy core
    if (bp.hasFloatingCore) {
      drawPx(headX - 2, headY + Math.round(pose.coreOffset * 0.25), 1, 1, p.accent);
    }

    // Weapon in front hand
    const handX = torsoX + torsoW;
    const handY = torsoY + 1 + Math.max(-2, Math.min(2, armShift));
    drawPx(handX - 1, handY, 2, 2, p.secondary);

    if (bp.weapon === 'sword' || bp.weapon === 'twinblade') {
      if (clip === 'attacco' && (frameIdx === 1 || frameIdx === 2)) {
        // Horizontal slash + smear arc
        drawPx(handX, handY, 5, 1, p.highlight);
        drawPx(handX + 1, handY + 1, 4, 1, p.accent);
        drawPx(handX + 2, handY - 2, 3, 2, p.accent, 0.55);
      } else {
        drawPx(handX + 1, handY - 4, 1, 5, p.highlight);
        drawPx(handX, handY, 3, 1, p.accent);
      }
    } else if (bp.weapon === 'staff') {
      drawPx(handX + 1, handY - 4, 1, 8, p.secondary);
      drawPx(handX, handY - 5, 3, 2, p.accent);
      drawPx(handX + 1, handY - 5, 1, 1, p.highlight);
      if (clip === 'attacco' && (frameIdx === 1 || frameIdx === 2)) {
        drawPx(handX + 3, handY - 4, 3, 3, p.accent, 0.75);
        drawPx(handX + 4, handY - 3, 1, 1, p.highlight);
      }
    } else if (bp.weapon === 'hammer') {
      if (clip === 'attacco' && (frameIdx === 1 || frameIdx === 2)) {
        drawPx(handX, handY, 4, 1, p.secondary);
        drawPx(handX + 3, handY - 2, 3, 4, p.primary);
        drawPx(handX + 4, handY - 1, 2, 2, p.accent);
      } else {
        drawPx(handX + 1, handY - 3, 1, 6, p.secondary);
        drawPx(handX, handY - 5, 3, 3, p.primary);
        drawPx(handX, handY - 5, 3, 1, p.accent);
      }
    } else if (bp.weapon === 'blaster') {
      drawPx(handX, handY, 3, 2, p.secondary);
      drawPx(handX + 2, handY, 1, 1, p.accent);
      if (clip === 'attacco' && (frameIdx === 1 || frameIdx === 2)) {
        drawPx(handX + 3, handY, 3, 1, p.accent);
      }
    }
  }

  return `<g transform="translate(${offsetX}, ${offsetY})" shape-rendering="crispEdges">${rects.join('')}</g>`;
}

/**
 * Generates a clean, stylized Vector SVG fragment for a single 64x64 frame.
 */
function renderVectorFrameSvg(
  bp: AssetBlueprint,
  clip: AnimationClipName,
  frameIdx: number,
  offsetX: number,
  offsetY: number,
): string {
  const pose = getPoseForFrame(clip, frameIdx);
  const p = bp.palette;
  const parts: string[] = [];

  // Ground shadow
  const shadowRx = clip === 'salto' && (frameIdx === 1 || frameIdx === 2) ? 10 : 16;
  parts.push(
    `<ellipse cx="32" cy="57" rx="${shadowRx}" ry="3.5" fill="${p.shadow}" fill-opacity="0.55" />`,
  );

  const transformBody = `translate(32, ${42 + pose.bobY}) rotate(${pose.lean}) scale(${pose.squashX}, ${pose.squashY})`;

  if (bp.archetype === 'starfighter') {
    const flame = clip === 'corsa' || clip === 'attacco' ? 14 + (frameIdx % 2) * 5 : 8;
    parts.push(`
      <g transform="translate(32, ${34 + pose.bobY}) rotate(${pose.lean * 0.5})">
        <polygon points="-14,-4 ${-14 - flame},0 -14,4" fill="${p.accent}" />
        <polygon points="-14,-2 ${-14 - flame * 0.6},0 -14,2" fill="${p.highlight}" />
        <polygon points="-14,-12 4,-6 -6,0 4,6 -14,12 -8,0" fill="${p.secondary}" stroke="${p.shadow}" stroke-width="1.5" />
        <polygon points="-12,-5 16,0 -12,5 -16,0" fill="${p.primary}" stroke="${p.shadow}" stroke-width="1.5" />
        <polygon points="-4,-3 12,0 -4,1" fill="${p.highlight}" fill-opacity="0.55" />
        <ellipse cx="4" cy="0" rx="5" ry="2.6" fill="${p.accent}" />
        ${
          clip === 'attacco' && (frameIdx === 1 || frameIdx === 2)
            ? `<rect x="16" y="-2" width="14" height="4" rx="2" fill="${p.accent}" />
               <rect x="18" y="-1" width="10" height="2" rx="1" fill="${p.highlight}" />`
            : ''
        }
      </g>
    `);
  } else if (bp.archetype === 'drone') {
    parts.push(`
      <g transform="translate(32, ${32 + pose.bobY}) rotate(${pose.lean * 0.6})">
        <ellipse cx="0" cy="18" rx="9" ry="2.5" fill="${p.accent}" fill-opacity="0.5" />
        <rect x="-20" y="-6" width="6" height="14" rx="3" fill="${p.secondary}" stroke="${p.shadow}" stroke-width="1.4" />
        <rect x="14" y="-6" width="6" height="14" rx="3" fill="${p.secondary}" stroke="${p.shadow}" stroke-width="1.4" />
        <circle cx="-17" cy="8" r="2" fill="${p.accent}" />
        <circle cx="17" cy="8" r="2" fill="${p.accent}" />
        <line x1="0" y1="-14" x2="0" y2="-22" stroke="${p.secondary}" stroke-width="2" />
        <circle cx="0" cy="-23" r="2.5" fill="${p.accent}" />
        <rect x="-13" y="-13" width="26" height="24" rx="8" fill="${p.primary}" stroke="${p.shadow}" stroke-width="1.6" />
        <path d="M-9,-9 Q0,-12 9,-9" fill="none" stroke="${p.highlight}" stroke-width="2" stroke-linecap="round" />
        <rect x="-8" y="-5" width="16" height="7" rx="3.5" fill="${p.shadow}" />
        <circle cx="${2 + pose.lean * 0.15}" cy="-1.5" r="3" fill="${p.accent}" />
        <circle cx="${3 + pose.lean * 0.15}" cy="-2.2" r="1.1" fill="${p.highlight}" />
        ${
          clip === 'attacco' && (frameIdx === 1 || frameIdx === 2)
            ? `<path d="M12,-1 L28,-6 L28,4 Z" fill="${p.accent}" fill-opacity="0.7" />
               <line x1="12" y1="-1" x2="28" y2="-1" stroke="${p.highlight}" stroke-width="2" />`
            : ''
        }
      </g>
    `);
  } else {
    const tw = Math.round(16 * bp.silhouetteScale.torsoWidth);
    const headR = Math.round(8 * bp.silhouetteScale.head);
    const halfW = tw / 2;

    parts.push(`<g transform="${transformBody}">`);

    // Cape
    if (bp.hasCape) {
      parts.push(
        `<path d="M${-halfW + 1},-12 Q${-halfW - 8 - pose.capeSwing},-1 ${-halfW - 6 - pose.capeSwing},10 L${-halfW + 3},9 Z" fill="${p.secondary}" stroke="${p.shadow}" stroke-width="1.3" />`,
      );
    }

    // Wings
    if (bp.hasWings) {
      const wingLift = frameIdx % 2 === 0 ? -2 : 2;
      parts.push(
        `<path d="M${-halfW},-10 L${-halfW - 14},${-18 + wingLift} L${-halfW - 10},${-4 + wingLift} Z" fill="${p.accent}" fill-opacity="0.88" stroke="${p.shadow}" stroke-width="1.2" />`,
      );
    }

    // Legs
    parts.push(
      `<line x1="${-4}" y1="2" x2="${-5 + pose.leftLeg}" y2="14" stroke="${p.shadow}" stroke-width="5" stroke-linecap="round" />`,
    );
    parts.push(
      `<line x1="${4}" y1="2" x2="${5 + pose.rightLeg}" y2="14" stroke="${p.secondary}" stroke-width="5" stroke-linecap="round" />`,
    );

    // Torso
    parts.push(
      `<rect x="${-halfW}" y="-14" width="${tw}" height="18" rx="4" fill="${p.primary}" stroke="${p.shadow}" stroke-width="1.6" />`,
    );
    parts.push(
      `<rect x="${-halfW + 2}" y="-8" width="${tw - 4}" height="4" rx="1.5" fill="${p.accent}" />`,
    );
    parts.push(
      `<line x1="${-halfW + 3}" y1="-11.5" x2="${halfW - 3}" y2="-11.5" stroke="${p.highlight}" stroke-width="1.8" stroke-linecap="round" />`,
    );

    // Head
    parts.push(
      `<circle cx="0" cy="${-14 - headR + 1}" r="${headR}" fill="${p.primary}" stroke="${p.shadow}" stroke-width="1.6" />`,
    );
    if (bp.hasHorns) {
      parts.push(
        `<polygon points="${-headR + 1},${-18 - headR} ${-headR - 4},${-25 - headR} ${-2},${-20 - headR}" fill="${p.accent}" stroke="${p.shadow}" stroke-width="1" />`,
      );
      parts.push(
        `<polygon points="${headR - 1},${-18 - headR} ${headR + 4},${-25 - headR} ${2},${-20 - headR}" fill="${p.accent}" stroke="${p.shadow}" stroke-width="1" />`,
      );
    }
    if (bp.archetype === 'mage') {
      parts.push(
        `<polygon points="${-headR - 4},${-16 - headR} ${headR + 4},${-16 - headR} 0,${-28 - headR}" fill="${p.secondary}" stroke="${p.shadow}" stroke-width="1.3" />`,
      );
    }
    if (bp.hasVisor) {
      parts.push(
        `<rect x="-2" y="${-16 - headR + 1}" width="${headR + 2}" height="4.5" rx="2" fill="${p.shadow}" />`,
      );
      parts.push(
        `<rect x="1" y="${-15 - headR + 1}" width="${headR - 2}" height="2.4" rx="1" fill="${p.accent}" />`,
      );
    } else {
      parts.push(
        `<circle cx="3" cy="${-14 - headR + 1}" r="1.8" fill="${p.accent}" />`,
      );
    }

    // Floating Core
    if (bp.hasFloatingCore) {
      parts.push(
        `<polygon points="${-halfW - 6},${-18 + pose.coreOffset} ${-halfW - 3},${-14 + pose.coreOffset} ${-halfW - 6},${-10 + pose.coreOffset} ${-halfW - 9},${-14 + pose.coreOffset}" fill="${p.accent}" />`,
      );
    }

    // Front Arm + Weapon
    parts.push(
      `<g transform="translate(${halfW - 1}, ${-9 + pose.rightArm * 0.2}) rotate(${pose.weaponAngle})">`,
    );
    parts.push(`<circle cx="0" cy="0" r="3" fill="${p.secondary}" />`);
    if (bp.weapon === 'sword' || bp.weapon === 'twinblade') {
      parts.push(`<rect x="-1.5" y="-22" width="3" height="20" rx="1" fill="${p.highlight}" stroke="${p.shadow}" stroke-width="1" />`);
      parts.push(`<rect x="-4" y="-4" width="8" height="2.5" rx="1" fill="${p.accent}" />`);
      if (pose.smearAlpha > 0) {
        parts.push(
          `<path d="M0,-22 A22,22 0 0,0 -18,-10 L-8,-4 A10,10 0 0,1 0,-12 Z" fill="${p.accent}" fill-opacity="${pose.smearAlpha.toFixed(2)}" />`,
        );
      }
    } else if (bp.weapon === 'staff') {
      parts.push(`<rect x="-1.2" y="-22" width="2.4" height="28" rx="1" fill="${p.secondary}" />`);
      parts.push(`<circle cx="0" cy="-24" r="4.2" fill="${p.accent}" />`);
      parts.push(`<circle cx="-1" cy="-25" r="1.5" fill="${p.highlight}" />`);
    } else if (bp.weapon === 'hammer') {
      parts.push(`<rect x="-1.4" y="-18" width="2.8" height="22" rx="1" fill="${p.secondary}" />`);
      parts.push(`<rect x="-6.5" y="-24" width="13" height="8" rx="2" fill="${p.primary}" stroke="${p.shadow}" stroke-width="1.2" />`);
      parts.push(`<rect x="-5" y="-22" width="10" height="2" fill="${p.accent}" />`);
    } else if (bp.weapon === 'blaster') {
      parts.push(`<rect x="-1" y="-4" width="12" height="5" rx="1.5" fill="${p.secondary}" stroke="${p.shadow}" stroke-width="1" />`);
      parts.push(`<rect x="8" y="-3" width="4" height="2.5" fill="${p.accent}" />`);
    }
    parts.push(`</g>`);
    parts.push(`</g>`);
  }

  return `<g transform="translate(${offsetX}, ${offsetY})">${parts.join('')}</g>`;
}

/**
 * Builds the complete 256x256 (4x4 frames of 64x64) SVG Sprite Sheet covering idle, corsa, salto, attacco.
 */
export function generateSpriteSheetSvg(blueprint: AssetBlueprint): string {
  const width = SPRITE_FRAME_SIZE * SPRITE_COLS;
  const height = SPRITE_FRAME_SIZE * SPRITE_ROWS;
  const usePixelRenderer = blueprint.style === 'pixel';

  const groups: string[] = [];
  for (const clip of ANIMATION_CLIPS_META) {
    const rowY = clip.row * SPRITE_FRAME_SIZE;
    const frameMarkup: string[] = [];
    for (let col = 0; col < SPRITE_COLS; col++) {
      const colX = col * SPRITE_FRAME_SIZE;
      frameMarkup.push(
        usePixelRenderer
          ? renderPixelArtFrameSvg(blueprint, clip.name, col, colX, rowY)
          : renderVectorFrameSvg(blueprint, clip.name, col, colX, rowY),
      );
    }
    groups.push(
      `<g id="clip-${clip.name}" data-clip="${clip.name}" data-row="${clip.row}">${frameMarkup.join('')}</g>`,
    );
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `  <title>${escapeXml(blueprint.name)} Sprite Sheet</title>`,
    `  <desc>SIAG Visual &amp; Physics Studio — ${escapeXml(blueprint.style)} sprite sheet (idle, corsa, salto, attacco)</desc>`,
    `  ${groups.join('\n  ')}`,
    `</svg>`,
  ].join('\n');
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Renders the generated SVG sprite sheet onto an offscreen HTML5 Canvas and returns a crisp PNG data URL.
 */
export async function renderSvgToPngDataUrl(
  svgString: string,
  scale = 2,
): Promise<string> {
  const width = SPRITE_FRAME_SIZE * SPRITE_COLS * scale;
  const height = SPRITE_FRAME_SIZE * SPRITE_ROWS * scale;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;

  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = (err) => reject(err);
      image.src = url;
    });
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}
