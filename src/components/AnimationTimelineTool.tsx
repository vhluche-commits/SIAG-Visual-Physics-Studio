import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Download,
  Layers,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import {
  AnimationClipConfig,
  AnimationClipName,
  AssetBlueprint,
} from '../types/studio';
import {
  ANIMATION_CLIPS_META,
  SPRITE_FRAME_SIZE,
  buildAnimationsJson,
  generateSpriteSheetSvg,
} from '../engine/spriteGenerator';
import { downloadTextFile } from '../utils/exportPack';

interface AnimationTimelineToolProps {
  blueprint: AssetBlueprint;
  clips: Record<AnimationClipName, AnimationClipConfig>;
  onChangeClips: (next: Record<AnimationClipName, AnimationClipConfig>) => void;
}

export const AnimationTimelineTool: React.FC<AnimationTimelineToolProps> = ({
  blueprint,
  clips,
  onChangeClips,
}) => {
  const [selectedClip, setSelectedClip] = useState<AnimationClipName>('corsa');
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [zoom, setZoom] = useState(4);
  const [onionSkin, setOnionSkin] = useState(true);
  const [showJson, setShowJson] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spriteImgRef = useRef<HTMLImageElement | null>(null);
  const [imgLoadedVersion, setImgLoadedVersion] = useState(0);
  const draggingPivotRef = useRef(false);
  const pingPongDirRef = useRef<1 | -1>(1);

  const clip = clips[selectedClip];

  const svgMarkup = useMemo(() => generateSpriteSheetSvg(blueprint), [blueprint]);

  // Load current SVG spritesheet into an offscreen HTMLImageElement for crisp canvas blitting
  useEffect(() => {
    const img = new Image();
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      spriteImgRef.current = img;
      setImgLoadedVersion((v) => v + 1);
      URL.revokeObjectURL(url);
    };
    img.src = url;
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [svgMarkup]);

  // Playback timer synced with FPS and per-frame duration multiplier
  useEffect(() => {
    if (!isPlaying) return;
    const multiplier = clip.frameDurations[currentFrame] ?? 1;
    const intervalMs = Math.max(16, (1000 / Math.max(1, clip.fps)) * multiplier);

    const timer = window.setTimeout(() => {
      setCurrentFrame((prev) => {
        if (clip.pingPong) {
          let next = prev + pingPongDirRef.current;
          if (next >= clip.frameCount) {
            pingPongDirRef.current = -1;
            next = Math.max(0, clip.frameCount - 2);
          } else if (next < 0) {
            pingPongDirRef.current = 1;
            next = Math.min(clip.frameCount - 1, 1);
          }
          return next;
        }
        if (prev + 1 >= clip.frameCount) {
          if (clip.loop) return 0;
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, currentFrame, clip.fps, clip.loop, clip.pingPong, clip.frameCount, clip.frameDurations]);

  // Draw active frame, onion skin, ground baseline, and interactive pivot crosshair
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = SPRITE_FRAME_SIZE * zoom;
    const pad = 48;
    const totalW = size + pad * 2;
    const totalH = size + pad * 2;
    if (canvas.width !== totalW || canvas.height !== totalH) {
      canvas.width = totalW;
      canvas.height = totalH;
    }

    ctx.clearRect(0, 0, totalW, totalH);
    ctx.imageSmoothingEnabled = blueprint.style !== 'pixel';

    // Subtle dark studio grid
    ctx.fillStyle = '#090C10';
    ctx.fillRect(0, 0, totalW, totalH);
    ctx.strokeStyle = '#18202C';
    ctx.lineWidth = 1;
    const step = 16;
    for (let x = 0; x <= totalW; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, totalH);
      ctx.stroke();
    }
    for (let y = 0; y <= totalH; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(totalW, y + 0.5);
      ctx.stroke();
    }

    // Frame bounding box
    ctx.strokeStyle = '#2B374A';
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(pad + 0.5, pad + 0.5, size, size);
    ctx.setLineDash([]);

    const img = spriteImgRef.current;
    if (img) {
      const sy = clip.row * SPRITE_FRAME_SIZE;

      // Onion skin previous frame
      if (onionSkin && clip.frameCount > 1) {
        const prevIdx = (currentFrame - 1 + clip.frameCount) % clip.frameCount;
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.drawImage(
          img,
          prevIdx * SPRITE_FRAME_SIZE,
          sy,
          SPRITE_FRAME_SIZE,
          SPRITE_FRAME_SIZE,
          pad,
          pad,
          size,
          size,
        );
        ctx.restore();
      }

      // Active frame
      ctx.drawImage(
        img,
        currentFrame * SPRITE_FRAME_SIZE,
        sy,
        SPRITE_FRAME_SIZE,
        SPRITE_FRAME_SIZE,
        pad,
        pad,
        size,
        size,
      );
    }

    // Pivot crosshair & reference axes
    const px = pad + clip.pivot.x * size;
    const py = pad + clip.pivot.y * size;

    ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, totalH);
    ctx.moveTo(0, py);
    ctx.lineTo(totalW, py);
    ctx.stroke();

    // Pivot handle dot
    ctx.fillStyle = '#EF4444';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Coordinate pill label near pivot
    ctx.fillStyle = '#0D1117';
    ctx.fillRect(px + 10, py - 22, 92, 18);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 10, py - 22, 92, 18);
    ctx.fillStyle = '#FBBF24';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillText(
      `(${clip.pivot.x.toFixed(2)}, ${clip.pivot.y.toFixed(2)})`,
      px + 15,
      py - 9,
    );
  }, [clip, currentFrame, zoom, onionSkin, blueprint.style, imgLoadedVersion]);

  const updateCurrentClip = (patch: Partial<AnimationClipConfig>) => {
    onChangeClips({
      ...clips,
      [selectedClip]: {
        ...clip,
        ...patch,
      },
    });
  };

  const updatePivotFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top) * scaleY;
    const pad = 48;
    const size = SPRITE_FRAME_SIZE * zoom;
    const nx = Math.max(0, Math.min(1, (cx - pad) / size));
    const ny = Math.max(0, Math.min(1, (cy - pad) / size));
    updateCurrentClip({
      pivot: {
        x: Number(nx.toFixed(2)),
        y: Number(ny.toFixed(2)),
      },
    });
  };

  const applyPivotToAllClips = () => {
    const updated = { ...clips };
    (Object.keys(updated) as AnimationClipName[]).forEach((name) => {
      updated[name] = {
        ...updated[name],
        pivot: { ...clip.pivot },
      };
    });
    onChangeClips(updated);
  };

  const animationsJsonString = useMemo(
    () => JSON.stringify(buildAnimationsJson(blueprint, clips), null, 2),
    [blueprint, clips],
  );

  const handleDownloadJson = () => {
    downloadTextFile(animationsJsonString, 'animations.json');
  };

  const svgDataUri = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`,
    [svgMarkup],
  );

  return (
    <div className="grid h-full grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
      {/* Left/Center Viewport + Timeline */}
      <section className="flex flex-col gap-4">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-white">
              Animation &amp; Timeline Editor
            </h2>
            <p className="text-xs text-slate-400">
              Trascina il mirino per il pivot · Clip: <span className="text-slate-200">{clip.label}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnionSkin((v) => !v)}
              aria-pressed={onionSkin}
              className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                onionSkin
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                  : 'border-[#263040] bg-[#141922] text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Onion Skin</span>
            </button>
            <button
              type="button"
              onClick={() => setShowJson((v) => !v)}
              aria-pressed={showJson}
              className="rounded-md border border-[#263040] bg-[#141922] px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap shrink-0"
            >
              {showJson ? 'Torna al Canvas' : 'Ispeziona JSON'}
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Salva animations.json</span>
            </button>
          </div>
        </div>

        {/* Clip Selector Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Clip di animazione"
            className="flex items-center gap-1 rounded-md border border-[#263040] bg-[#141922] p-1"
          >
            {ANIMATION_CLIPS_META.map((meta) => {
              const active = selectedClip === meta.name;
              return (
                <button
                  key={meta.name}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedClip(meta.name);
                    setCurrentFrame(0);
                  }}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#212B3B] text-amber-300'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {meta.label}{' '}
                  <span className="ml-1 font-mono text-[10px] text-slate-400 tabular-nums">
                    {clips[meta.name].fps}fps
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-slate-400 tabular-nums">
            <span>Frame {currentFrame + 1}/{clip.frameCount}</span>
            <span>·</span>
            <span>{(1000 / Math.max(1, clip.fps)).toFixed(1)} ms/frame</span>
          </div>
        </div>

        {/* Preview Stage or JSON Preview */}
        {showJson ? (
          <div className="flex-1 overflow-auto rounded-lg border border-[#263040] bg-[#090C10] p-4">
            <pre
              data-testid="animations-json-preview"
              className="font-mono text-xs leading-relaxed text-slate-200"
            >
              {animationsJsonString}
            </pre>
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center overflow-auto rounded-lg border border-[#263040] bg-[#090C10] p-4">
            <canvas
              ref={canvasRef}
              data-testid="animation-canvas"
              onPointerDown={(e) => {
                draggingPivotRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                updatePivotFromPointer(e);
              }}
              onPointerMove={(e) => {
                if (draggingPivotRef.current) {
                  updatePivotFromPointer(e);
                }
              }}
              onPointerUp={(e) => {
                draggingPivotRef.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              className="max-h-[380px] max-w-full cursor-crosshair rounded border border-[#1F2937]"
            />
          </div>
        )}

        {/* Interactive Timeline & Transport Bar */}
        <div className="rounded-lg border border-[#263040] bg-[#141922] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Playback Transport */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Fotogramma precedente"
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentFrame((f) => (f - 1 + clip.frameCount) % clip.frameCount);
                }}
                className="rounded-md border border-[#263040] bg-[#0D1117] p-2 text-slate-300 hover:text-white"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={isPlaying ? 'Metti in pausa animazione' : 'Riproduci animazione'}
                onClick={() => setIsPlaying((p) => !p)}
                className="flex items-center gap-1.5 rounded-md bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{isPlaying ? 'Pausa' : 'Play'}</span>
              </button>
              <button
                type="button"
                aria-label="Fotogramma successivo"
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentFrame((f) => (f + 1) % clip.frameCount);
                }}
                className="rounded-md border border-[#263040] bg-[#0D1117] p-2 text-slate-300 hover:text-white"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            {/* Loop & Ping-Pong Toggles */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateCurrentClip({ loop: !clip.loop })}
                aria-pressed={clip.loop}
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                  clip.loop
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                    : 'border-[#263040] bg-[#0D1117] text-slate-400 hover:text-white'
                }`}
              >
                <Repeat className="h-3.5 w-3.5" />
                <span>Loop</span>
              </button>
              <button
                type="button"
                onClick={() => updateCurrentClip({ pingPong: !clip.pingPong })}
                aria-pressed={clip.pingPong}
                className={`rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                  clip.pingPong
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                    : 'border-[#263040] bg-[#0D1117] text-slate-400 hover:text-white'
                }`}
              >
                Ping-Pong
              </button>
            </div>
          </div>

          {/* Filmstrip Track */}
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: clip.frameCount }).map((_, idx) => {
              const active = idx === currentFrame;
              const dur = clip.frameDurations[idx] ?? 1;
              return (
                <div
                  key={idx}
                  className={`flex flex-col rounded-md border p-2 transition-colors ${
                    active
                      ? 'border-amber-500 bg-[#1E2736]'
                      : 'border-[#263040] bg-[#0D1117] hover:border-slate-600'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setCurrentFrame(idx);
                    }}
                    className="flex flex-col items-center gap-1.5 text-left"
                  >
                    <div className="relative h-16 w-16 overflow-hidden rounded bg-checker-dark border border-[#263040]">
                      <div
                        className={blueprint.style === 'pixel' ? 'pixelated' : ''}
                        style={{
                          width: '64px',
                          height: '64px',
                          backgroundImage: `url("${svgDataUri}")`,
                          backgroundPosition: `-${idx * 64}px -${clip.row * 64}px`,
                          backgroundSize: '256px 256px',
                          backgroundRepeat: 'no-repeat',
                        }}
                      />
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-slate-300">
                      Frame {idx + 1}
                    </span>
                  </button>
                  <div className="mt-2 flex items-center justify-between border-t border-[#263040] pt-1.5">
                    <span className="text-[10px] text-slate-400">Durata</span>
                    <select
                      aria-label={`Moltiplicatore durata frame ${idx + 1}`}
                      value={dur}
                      onChange={(e) => {
                        const nextDurs = [...clip.frameDurations];
                        nextDurs[idx] = Number(e.target.value);
                        updateCurrentClip({ frameDurations: nextDurs });
                      }}
                      className="rounded border border-[#263040] bg-[#141922] px-1 py-0.5 font-mono text-[10px] text-slate-200 focus:border-amber-500 focus:outline-none"
                    >
                      <option value={0.5}>0.5x</option>
                      <option value={1}>1.0x</option>
                      <option value={1.5}>1.5x</option>
                      <option value={2}>2.0x</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Right Inspector: FPS, Zoom, Pivot Anchor, Live JSON */}
      <aside className="flex flex-col gap-5 rounded-lg border border-[#263040] bg-[#141922] p-5">
        {/* FPS Control */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label htmlFor="fps-slider" className="text-xs font-medium text-slate-300">
              Velocità Animazione (FPS)
            </label>
            <span
              data-testid="fps-value"
              className="font-mono text-sm font-semibold tabular-nums text-amber-400"
            >
              {clip.fps} FPS
            </span>
          </div>
          <input
            id="fps-slider"
            type="range"
            min={1}
            max={60}
            step={1}
            value={clip.fps}
            onChange={(e) => updateCurrentClip({ fps: Number(e.target.value) })}
            className="studio-slider w-full"
          />
          <div className="flex justify-between font-mono text-[10px] text-slate-500">
            <span>1 fps</span>
            <span>12 fps</span>
            <span>24 fps</span>
            <span>60 fps</span>
          </div>
        </div>

        {/* Zoom Control */}
        <div className="space-y-2 border-t border-[#263040] pt-4">
          <div className="flex items-center justify-between">
            <label htmlFor="anim-zoom" className="text-xs font-medium text-slate-300">
              Ingrandimento Anteprima
            </label>
            <span className="font-mono text-xs tabular-nums text-slate-300">
              {zoom}x
            </span>
          </div>
          <input
            id="anim-zoom"
            type="range"
            min={2}
            max={6}
            step={1}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="studio-slider w-full"
          />
        </div>

        {/* Pivot Anchor Coordinates */}
        <div className="space-y-3 border-t border-[#263040] pt-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <Crosshair className="h-3.5 w-3.5 text-amber-400" />
            <span>Punto di Ancoraggio (Pivot)</span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="pivot-x" className="text-slate-400">
                Pivot X (0.00 – 1.00)
              </label>
              <span className="font-mono tabular-nums text-slate-200">
                {clip.pivot.x.toFixed(2)}
              </span>
            </div>
            <input
              id="pivot-x"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={clip.pivot.x}
              onChange={(e) =>
                updateCurrentClip({
                  pivot: { ...clip.pivot, x: Number(e.target.value) },
                })
              }
              className="studio-slider w-full"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="pivot-y" className="text-slate-400">
                Pivot Y (0.00 – 1.00)
              </label>
              <span className="font-mono tabular-nums text-slate-200">
                {clip.pivot.y.toFixed(2)}
              </span>
            </div>
            <input
              id="pivot-y"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={clip.pivot.y}
              onChange={(e) =>
                updateCurrentClip({
                  pivot: { ...clip.pivot, y: Number(e.target.value) },
                })
              }
              className="studio-slider w-full"
            />
          </div>

          {/* Quick Pivot Presets */}
          <div className="grid grid-cols-3 gap-1.5 pt-1">
            {[
              { label: 'Base Centro', x: 0.5, y: 0.9 },
              { label: 'Centro', x: 0.5, y: 0.5 },
              { label: 'Alto Sx', x: 0.0, y: 0.0 },
            ].map((anchor) => (
              <button
                key={anchor.label}
                type="button"
                onClick={() =>
                  updateCurrentClip({ pivot: { x: anchor.x, y: anchor.y } })
                }
                className="rounded border border-[#263040] bg-[#0D1117] px-2 py-1.5 text-[11px] font-medium text-slate-300 hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
              >
                {anchor.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={applyPivotToAllClips}
            className="w-full rounded-md border border-[#263040] bg-[#0D1117] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white"
          >
            Applica Pivot a tutte le 4 clip
          </button>
        </div>

        {/* Compact Live JSON Summary */}
        <div className="border-t border-[#263040] pt-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-300">Anteprima animations.json</span>
            <span className="font-mono text-[11px] text-slate-500">16 frame</span>
          </div>
          <pre className="max-h-52 overflow-auto rounded-md border border-[#263040] bg-[#090C10] p-2.5 font-mono text-[11px] leading-relaxed text-slate-300">
            {JSON.stringify(
              {
                clip: clip.name,
                fps: clip.fps,
                loop: clip.loop,
                pivot: clip.pivot,
              },
              null,
              2,
            )}
          </pre>
        </div>
      </aside>
    </div>
  );
};
