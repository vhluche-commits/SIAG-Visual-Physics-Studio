import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Box,
  Circle,
  Download,
  Eye,
  RotateCcw,
  Swords,
} from 'lucide-react';
import {
  AnimationClipConfig,
  AnimationClipName,
  AssetBlueprint,
  PhysicsConfig,
} from '../types/studio';
import {
  PhysicsInputState,
  PhysicsWorldState,
  buildPhysicsJson,
  createInitialPhysicsWorld,
  getCharacterAabb,
  stepPhysicsWorld,
} from '../engine/physicsEngine';
import {
  ANIMATION_CLIPS_META,
  SPRITE_FRAME_SIZE,
  generateSpriteSheetSvg,
} from '../engine/spriteGenerator';
import { downloadTextFile } from '../utils/exportPack';

interface PhysicsSandboxToolProps {
  blueprint: AssetBlueprint;
  clips: Record<AnimationClipName, AnimationClipConfig>;
  physics: PhysicsConfig;
  onChangePhysics: (next: PhysicsConfig) => void;
}

export const PhysicsSandboxTool: React.FC<PhysicsSandboxToolProps> = ({
  blueprint,
  clips,
  physics,
  onChangePhysics,
}) => {
  const [showHitboxes, setShowHitboxes] = useState(true);
  const [showVectors, setShowVectors] = useState(true);
  const [showJson, setShowJson] = useState(false);
  const [propCount, setPropCount] = useState(2);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<PhysicsWorldState>(
    createInitialPhysicsWorld(760, 440, physics),
  );
  const physicsRef = useRef<PhysicsConfig>(physics);
  physicsRef.current = physics;

  const clipsRef = useRef(clips);
  clipsRef.current = clips;

  const showHitboxesRef = useRef(showHitboxes);
  showHitboxesRef.current = showHitboxes;
  const showVectorsRef = useRef(showVectors);
  showVectorsRef.current = showVectors;

  const inputRef = useRef<PhysicsInputState>({
    left: false,
    right: false,
    jumpRequested: false,
    attackRequested: false,
  });

  const dragPropRef = useRef<{ id: string; lastX: number; lastY: number } | null>(
    null,
  );
  const spriteImgRef = useRef<HTMLImageElement | null>(null);

  const svgMarkup = useMemo(() => generateSpriteSheetSvg(blueprint), [blueprint]);

  useEffect(() => {
    const img = new Image();
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      spriteImgRef.current = img;
      URL.revokeObjectURL(url);
    };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [svgMarkup]);

  // Listen to WASD / Arrows / Space / F on window when sandbox is mounted
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.right = true;
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        e.preventDefault();
        inputRef.current.jumpRequested = true;
      } else if (e.code === 'KeyF') {
        inputRef.current.attackRequested = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.right = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Main fixed-step physics & canvas renderer loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let animClock = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      animClock += dt;

      const nextWorld = stepPhysicsWorld(
        worldRef.current,
        physicsRef.current,
        inputRef.current,
        dt,
      );
      inputRef.current.jumpRequested = false;
      inputRef.current.attackRequested = false;
      worldRef.current = nextWorld;

      // Render arena
      const w = canvas.width;
      const h = canvas.height;
      const cfg = physicsRef.current;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#090C10';
      ctx.fillRect(0, 0, w, h);

      // Metric grid (50px = 0.5m)
      ctx.strokeStyle = '#141C27';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= w; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx + 0.5, 0);
        ctx.lineTo(gx + 0.5, h);
        ctx.stroke();
      }
      for (let gy = 0; gy <= h; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy + 0.5);
        ctx.lineTo(w, gy + 0.5);
        ctx.stroke();
      }

      // Floor slab
      ctx.fillStyle = '#161F2D';
      ctx.fillRect(0, nextWorld.floorY, w, h - nextWorld.floorY);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, nextWorld.floorY);
      ctx.lineTo(w, nextWorld.floorY);
      ctx.stroke();

      // Static Platforms
      for (const plat of nextWorld.platforms) {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(plat.x + 0.5, plat.y + 0.5, plat.w - 1, plat.h - 1);
        ctx.fillStyle = '#64748B';
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillText(plat.label, plat.x + 6, plat.y + 11);
      }

      // Dynamic Props (Crates & Spheres)
      for (const prop of nextWorld.props) {
        ctx.save();
        ctx.translate(prop.x, prop.y);
        if (prop.kind === 'sphere') {
          const r = Math.min(prop.w, prop.h) / 2;
          ctx.rotate(prop.rotation);
          ctx.fillStyle = blueprint.palette.primary;
          ctx.strokeStyle = blueprint.palette.highlight;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = blueprint.palette.accent;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(r - 2, 0);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#253142';
          ctx.strokeStyle = '#64748B';
          ctx.lineWidth = 1.5;
          ctx.fillRect(-prop.w / 2, -prop.h / 2, prop.w, prop.h);
          ctx.strokeRect(-prop.w / 2, -prop.h / 2, prop.w, prop.h);
          // Crate diagonal brace
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
          ctx.beginPath();
          ctx.moveTo(-prop.w / 2 + 4, -prop.h / 2 + 4);
          ctx.lineTo(prop.w / 2 - 4, prop.h / 2 - 4);
          ctx.stroke();
        }
        ctx.restore();

        // Prop Hitbox overlay
        if (showHitboxesRef.current) {
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 1.25;
          ctx.setLineDash([3, 3]);
          ctx.strokeRect(
            prop.x - prop.w / 2,
            prop.y - prop.h / 2,
            prop.w,
            prop.h,
          );
          ctx.setLineDash([]);
        }
      }

      // Character Sprite Rendering (auto-selects clip based on state!)
      const char = nextWorld.character;
      let activeClipName: AnimationClipName = 'idle';
      if (char.attackTimer > 0) activeClipName = 'attacco';
      else if (!char.grounded) activeClipName = 'salto';
      else if (Math.abs(char.vx) > 20) activeClipName = 'corsa';

      const clipCfg = clipsRef.current[activeClipName];
      const clipRow =
        ANIMATION_CLIPS_META.find((m) => m.name === activeClipName)?.row ?? 0;
      const frameIdx =
        Math.floor(animClock * Math.max(1, clipCfg.fps)) % clipCfg.frameCount;

      const drawSize = 72;
      const img = spriteImgRef.current;
      if (img) {
        ctx.save();
        ctx.imageSmoothingEnabled = blueprint.style !== 'pixel';
        ctx.translate(char.x, char.y);
        ctx.scale(char.facing, 1);
        ctx.drawImage(
          img,
          frameIdx * SPRITE_FRAME_SIZE,
          clipRow * SPRITE_FRAME_SIZE,
          SPRITE_FRAME_SIZE,
          SPRITE_FRAME_SIZE,
          -drawSize / 2,
          -drawSize / 2,
          drawSize,
          drawSize,
        );
        ctx.restore();
      }

      // Character Hitbox + Pivot Overlay
      const charBox = getCharacterAabb(char, cfg);
      if (showHitboxesRef.current) {
        ctx.strokeStyle = '#22C55E';
        ctx.fillStyle = 'rgba(34, 197, 94, 0.08)';
        ctx.lineWidth = 1.6;
        ctx.fillRect(charBox.left, charBox.top, charBox.w, charBox.h);
        ctx.strokeRect(charBox.left, charBox.top, charBox.w, charBox.h);

        // Pivot anchor dot
        const pivX = char.x - drawSize / 2 + clipCfg.pivot.x * drawSize;
        const pivY = char.y - drawSize / 2 + clipCfg.pivot.y * drawSize;
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(pivX, pivY, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Velocity Vector Overlay
      if (showVectorsRef.current) {
        const speedSq = char.vx * char.vx + char.vy * char.vy;
        if (speedSq > 25) {
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(charBox.cx, charBox.cy);
          ctx.lineTo(charBox.cx + char.vx * 0.14, charBox.cy + char.vy * 0.14);
          ctx.stroke();
        }
      }

      // Compact canvas HUD readout
      ctx.fillStyle = 'rgba(13, 17, 23, 0.82)';
      ctx.fillRect(10, 10, 290, 24);
      ctx.strokeStyle = '#263040';
      ctx.lineWidth = 1;
      ctx.strokeRect(10, 10, 290, 24);
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText(
        `Stato: ${activeClipName} · v=(${Math.round(char.vx)}, ${Math.round(char.vy)}) · g=${cfg.gravity}`,
        18,
        26,
      );

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [blueprint.palette.accent, blueprint.palette.highlight, blueprint.palette.primary, blueprint.style]);

  const physicsJsonString = useMemo(
    () => JSON.stringify(buildPhysicsJson(physics, blueprint.name), null, 2),
    [physics, blueprint.name],
  );

  const handleSpawnProp = (kind: 'crate' | 'sphere') => {
    const w = worldRef.current;
    if (w.props.length >= 12) return;
    const nextProp = {
      id: `${kind}-${Date.now()}`,
      kind,
      x: 200 + Math.random() * 380,
      y: 70,
      vx: (Math.random() - 0.5) * 140,
      vy: 0,
      w: physics.objectHitbox.width,
      h: physics.objectHitbox.height,
      mass: kind === 'sphere' ? Math.max(0.5, physics.objectMass * 0.75) : physics.objectMass,
      restitution:
        kind === 'sphere'
          ? Math.min(0.95, physics.objectRestitution + 0.15)
          : physics.objectRestitution,
      rotation: 0,
      grounded: false,
    };
    worldRef.current = { ...w, props: [...w.props, nextProp] };
    setPropCount(worldRef.current.props.length);
  };

  const handleResetWorld = () => {
    worldRef.current = createInitialPhysicsWorld(760, 440, physics);
    setPropCount(worldRef.current.props.length);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;

    const hitProp = worldRef.current.props.find(
      (p) => Math.abs(p.x - x) <= p.w / 2 + 8 && Math.abs(p.y - y) <= p.h / 2 + 8,
    );
    if (hitProp) {
      dragPropRef.current = { id: hitProp.id, lastX: x, lastY: y };
      e.currentTarget.setPointerCapture(e.pointerId);
    } else {
      // Drop character at clicked spot for quick gravity/bounce testing
      worldRef.current.character.x = Math.max(40, Math.min(canvas.width - 40, x));
      worldRef.current.character.y = Math.max(40, Math.min(worldRef.current.floorY - 40, y));
      worldRef.current.character.vx = 0;
      worldRef.current.character.vy = 0;
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragPropRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;

    const prop = worldRef.current.props.find((p) => p.id === drag.id);
    if (prop) {
      prop.vx = (x - drag.lastX) * 28;
      prop.vy = (y - drag.lastY) * 28;
      prop.x = x;
      prop.y = y;
    }
    drag.lastX = x;
    drag.lastY = y;
  };

  const handleCanvasPointerUp = () => {
    dragPropRef.current = null;
  };

  const updateField = <K extends keyof PhysicsConfig>(key: K, value: PhysicsConfig[K]) => {
    onChangePhysics({
      ...physics,
      [key]: value,
    });
  };

  return (
    <div className="grid h-full grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
      {/* Left/Center Physics Arena */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Physics Sandbox</h2>
            <p className="text-xs text-slate-400">
              Usa A/D o Frecce per correre, Spazio per saltare, F per colpire · Trascina gli oggetti o clicca per rilasciare il personaggio
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHitboxes((v) => !v)}
              aria-pressed={showHitboxes}
              className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                showHitboxes
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-[#263040] bg-[#141922] text-slate-300'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Hitbox</span>
            </button>
            <button
              type="button"
              onClick={() => setShowJson((v) => !v)}
              aria-pressed={showJson}
              className="rounded-md border border-[#263040] bg-[#141922] px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap shrink-0"
            >
              {showJson ? 'Torna alla Sandbox' : 'Vedi physics.json'}
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(physicsJsonString, 'physics.json')}
              className="flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Salva physics.json</span>
            </button>
          </div>
        </div>

        {/* Sandbox Canvas or JSON View */}
        <div className="relative flex flex-col overflow-hidden rounded-lg border border-[#263040] bg-[#090C10]">
          <div className={`w-full ${showJson ? 'hidden' : 'block'}`}>
            <canvas
              ref={canvasRef}
              width={760}
              height={440}
              data-testid="physics-canvas"
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerLeave={handleCanvasPointerUp}
              className="block aspect-[760/440] w-full cursor-pointer"
            />
          </div>

          {showJson && (
            <pre
              data-testid="physics-json-preview"
              className="h-[440px] overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200"
            >
              {physicsJsonString}
            </pre>
          )}

          {/* Interactive Test Triggers Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#263040] bg-[#10151D] px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  worldRef.current.character.vy = -physics.jumpForce;
                  worldRef.current.character.grounded = false;
                }}
                className="flex items-center gap-1.5 rounded-md bg-amber-500/15 border border-amber-500/40 px-2.5 py-1 text-xs font-medium text-amber-300 hover:bg-amber-500/25 whitespace-nowrap shrink-0"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                <span>Test Salto</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  inputRef.current.attackRequested = true;
                }}
                className="flex items-center gap-1.5 rounded-md border border-[#263040] bg-[#141922] px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-white whitespace-nowrap shrink-0"
              >
                <Swords className="h-3.5 w-3.5" />
                <span>Colpisci</span>
              </button>
              <button
                type="button"
                onClick={() => handleSpawnProp('crate')}
                className="flex items-center gap-1.5 rounded-md border border-[#263040] bg-[#141922] px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-white whitespace-nowrap shrink-0"
              >
                <Box className="h-3.5 w-3.5" />
                <span>+ Cassa</span>
              </button>
              <button
                type="button"
                onClick={() => handleSpawnProp('sphere')}
                className="flex items-center gap-1.5 rounded-md border border-[#263040] bg-[#141922] px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-white whitespace-nowrap shrink-0"
              >
                <Circle className="h-3.5 w-3.5" />
                <span>+ Sfera</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <span
                data-testid="physics-prop-count"
                className="font-mono text-xs tabular-nums text-slate-400 mr-1"
              >
                {propCount} oggetti
              </span>
              <button
                type="button"
                onClick={() => setShowVectors((v) => !v)}
                className="rounded-md border border-[#263040] bg-[#141922] px-2 py-1 text-xs text-slate-300 hover:text-white whitespace-nowrap shrink-0"
              >
                {showVectors ? 'Vettori On' : 'Vettori Off'}
              </button>
              <button
                type="button"
                onClick={handleResetWorld}
                aria-label="Ripristina scena fisica"
                className="flex items-center gap-1 rounded-md border border-[#263040] bg-[#141922] px-2 py-1 text-xs text-slate-300 hover:text-white whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Right Physics Sliders Inspector */}
      <aside className="flex flex-col gap-4 overflow-y-auto rounded-lg border border-[#263040] bg-[#141922] p-5">
        {/* World Physics */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-slate-200">
            Ambiente &amp; Gravità
          </div>
          <PhysicsSlider
            id="phys-gravity"
            label="Gravità"
            value={physics.gravity}
            min={0}
            max={2400}
            step={20}
            unit="px/s²"
            onChange={(v) => updateField('gravity', v)}
          />
          <PhysicsSlider
            id="phys-friction"
            label="Attrito Suolo"
            value={physics.friction}
            min={0}
            max={1}
            step={0.02}
            unit=""
            onChange={(v) => updateField('friction', v)}
          />
        </div>

        {/* Character Physics & Hitbox */}
        <div className="space-y-3 border-t border-[#263040] pt-4">
          <div className="text-xs font-semibold text-emerald-400">
            Personaggio &amp; Hitbox AABB
          </div>
          <PhysicsSlider
            id="phys-mass"
            label="Massa Personaggio"
            value={physics.characterMass}
            min={0.5}
            max={20}
            step={0.5}
            unit="kg"
            onChange={(v) => updateField('characterMass', v)}
          />
          <PhysicsSlider
            id="phys-bounce"
            label="Rimbalzo (Restituzione)"
            value={physics.characterRestitution}
            min={0}
            max={0.95}
            step={0.02}
            unit=""
            onChange={(v) => updateField('characterRestitution', v)}
          />
          <PhysicsSlider
            id="phys-jump"
            label="Forza Salto"
            value={physics.jumpForce}
            min={200}
            max={1000}
            step={10}
            unit="px/s"
            onChange={(v) => updateField('jumpForce', v)}
          />

          <div className="grid grid-cols-2 gap-3 pt-1">
            <PhysicsSlider
              id="hb-char-w"
              label="Hitbox Largh."
              value={physics.characterHitbox.width}
              min={20}
              max={80}
              step={2}
              unit="px"
              onChange={(v) =>
                updateField('characterHitbox', {
                  ...physics.characterHitbox,
                  width: v,
                })
              }
            />
            <PhysicsSlider
              id="hb-char-h"
              label="Hitbox Alt."
              value={physics.characterHitbox.height}
              min={24}
              max={84}
              step={2}
              unit="px"
              onChange={(v) =>
                updateField('characterHitbox', {
                  ...physics.characterHitbox,
                  height: v,
                })
              }
            />
            <PhysicsSlider
              id="hb-char-ox"
              label="Offset X"
              value={physics.characterHitbox.offsetX}
              min={-20}
              max={20}
              step={1}
              unit="px"
              onChange={(v) =>
                updateField('characterHitbox', {
                  ...physics.characterHitbox,
                  offsetX: v,
                })
              }
            />
            <PhysicsSlider
              id="hb-char-oy"
              label="Offset Y"
              value={physics.characterHitbox.offsetY}
              min={-20}
              max={20}
              step={1}
              unit="px"
              onChange={(v) =>
                updateField('characterHitbox', {
                  ...physics.characterHitbox,
                  offsetY: v,
                })
              }
            />
          </div>
        </div>

        {/* Dynamic Objects Physics & Hitbox */}
        <div className="space-y-3 border-t border-[#263040] pt-4">
          <div className="text-xs font-semibold text-sky-400">
            Oggetti Dinamici &amp; Hitbox
          </div>
          <PhysicsSlider
            id="obj-mass"
            label="Massa Oggetti"
            value={physics.objectMass}
            min={0.5}
            max={15}
            step={0.5}
            unit="kg"
            onChange={(v) => updateField('objectMass', v)}
          />
          <PhysicsSlider
            id="obj-bounce"
            label="Rimbalzo Oggetti"
            value={physics.objectRestitution}
            min={0}
            max={0.95}
            step={0.02}
            unit=""
            onChange={(v) => updateField('objectRestitution', v)}
          />
          <div className="grid grid-cols-2 gap-3">
            <PhysicsSlider
              id="obj-hb-w"
              label="Largh. Oggetto"
              value={physics.objectHitbox.width}
              min={24}
              max={76}
              step={2}
              unit="px"
              onChange={(v) =>
                updateField('objectHitbox', { ...physics.objectHitbox, width: v })
              }
            />
            <PhysicsSlider
              id="obj-hb-h"
              label="Alt. Oggetto"
              value={physics.objectHitbox.height}
              min={24}
              max={76}
              step={2}
              unit="px"
              onChange={(v) =>
                updateField('objectHitbox', { ...physics.objectHitbox, height: v })
              }
            />
          </div>
        </div>
      </aside>
    </div>
  );
};

interface PhysicsSliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}

const PhysicsSlider: React.FC<PhysicsSliderProps> = ({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between gap-2 text-xs">
      <label htmlFor={id} className="truncate text-slate-300">
        {label}
      </label>
      <span className="shrink-0 font-mono tabular-nums text-amber-300">
        {Number.isInteger(step) ? value : value.toFixed(2)}
        {unit ? ` ${unit}` : ''}
      </span>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="studio-slider w-full"
    />
  </div>
);
