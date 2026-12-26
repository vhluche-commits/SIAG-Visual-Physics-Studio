import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Download, Grid3X3, RotateCcw } from 'lucide-react';
import { AnimationClipName, AssetBlueprint } from '../types/studio';
import {
  BuiltProceduralModel,
  ProceduralModelStats,
  applyPoseTo3DModel,
  buildProcedural3DModel,
  disposeObject3D,
  exportModelToGltfString,
} from '../engine/model3dBuilder';
import { downloadTextFile } from '../utils/exportPack';

interface Viewport3DProps {
  blueprint: AssetBlueprint;
}

type CameraPreset = 'threeQuarter' | 'front' | 'side' | 'top';

const CAMERA_PRESETS: Record<
  CameraPreset,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  threeQuarter: { label: '3/4', pos: [3.1, 2.2, 3.6], target: [0, 1.0, 0] },
  front: { label: 'Fronte', pos: [0, 1.4, 4.3], target: [0, 1.0, 0] },
  side: { label: 'Lato', pos: [4.3, 1.4, 0], target: [0, 1.0, 0] },
  top: { label: 'Alto', pos: [0, 4.9, 1.2], target: [0, 0.8, 0] },
};

const POSE_OPTIONS: Array<{ id: AnimationClipName; label: string }> = [
  { id: 'idle', label: 'Idle' },
  { id: 'corsa', label: 'Corsa' },
  { id: 'salto', label: 'Salto' },
  { id: 'attacco', label: 'Attacco' },
];

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    4,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Viewport3D: React.FC<Viewport3DProps> = ({ blueprint }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [wireframe, setWireframe] = useState(false);
  const [pose, setPose] = useState<AnimationClipName>('idle');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('threeQuarter');
  const [stats, setStats] = useState<ProceduralModelStats>({
    partCount: 0,
    triangleCount: 0,
    vertexCount: 0,
  });
  const [webglError, setWebglError] = useState<string | null>(null);
  const [isExportingGltf, setIsExportingGltf] = useState(false);
  const [renderedArchetype, setRenderedArchetype] = useState<string>('');
  const latestArchetypeRef = useRef<string>(blueprint.archetype);
  latestArchetypeRef.current = blueprint.archetype;

  // Refs to hold persistent Three.js objects without tearing down the canvas on state updates
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const modelRef = useRef<BuiltProceduralModel | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const targetCamPosRef = useRef<THREE.Vector3 | null>(null);
  const targetLookAtRef = useRef<THREE.Vector3 | null>(null);

  // Mount WebGLRenderer once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('WebGL non disponibile in questo browser.');
      return;
    }

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(260, container.clientHeight);
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.dataset.testid = 'three-canvas';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B0F15');
    scene.fog = new THREE.Fog('#0B0F15', 10, 26);

    // Mandatory studio environment reflection (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(3.1, 2.2, 3.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.0, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.8;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#9EC5E8', '#1A202B', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF3DE', 2.2);
    keyLight.position.set(4.5, 7.5, 4.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#7CC4FA', 1.15);
    rimLight.position.set(-4.2, 3.8, -4.5);
    scene.add(rimLight);

    // Studio floor + subtle grid (offset by 0.02 + polygonOffset to avoid Z-fighting)
    const floorGeo = new THREE.CircleGeometry(14, 32);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#111722',
      roughness: 0.92,
      metalness: 0.05,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.02;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const grid = new THREE.GridHelper(12, 24, '#2A3648', '#1A2332');
    grid.position.y = 0.0;
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMats.forEach((m) => {
      m.polygonOffset = true;
      m.polygonOffsetFactor = -1;
      m.polygonOffsetUnits = -1;
    });
    scene.add(grid);

    // Grounded soft contact shadow disc
    const shadowTex = createContactShadowTexture();
    const contactGeo = new THREE.CircleGeometry(1.35, 24);
    contactGeo.rotateX(-Math.PI / 2);
    const contactMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const contactDisc = new THREE.Mesh(contactGeo, contactMat);
    contactDisc.position.y = 0.012;
    scene.add(contactDisc);

    sceneRef.current = scene;
    cameraRef.current = camera;
    controlsRef.current = controls;

    // On-demand coalesced rendering + software-WebGL afterDraw pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 30);
        return;
      }
      let polls = 0;
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        polls++;
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED && polls < 40) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 30);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;

        // Smooth camera preset transition (instant settle on software GL)
        if (targetCamPosRef.current && targetLookAtRef.current) {
          if (isSoftwareGl) {
            camera.position.copy(targetCamPosRef.current);
            controls.target.copy(targetLookAtRef.current);
            targetCamPosRef.current = null;
            targetLookAtRef.current = null;
          } else {
            camera.position.lerp(targetCamPosRef.current, 0.16);
            controls.target.lerp(targetLookAtRef.current, 0.16);
            if (
              camera.position.distanceTo(targetCamPosRef.current) < 0.03 &&
              controls.target.distanceTo(targetLookAtRef.current) < 0.03
            ) {
              camera.position.copy(targetCamPosRef.current);
              controls.target.copy(targetLookAtRef.current);
              targetCamPosRef.current = null;
              targetLookAtRef.current = null;
            } else {
              renderDirty = true;
            }
          }
        }

        controls.update();
        renderer.render(scene, camera);
        setRenderedArchetype(latestArchetypeRef.current);

        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;

    const onControlsStart = () => {
      targetCamPosRef.current = null;
      targetLookAtRef.current = null;
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('change', requestRender);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Contesto WebGL sospeso. Ricarica la vista 3D.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const ro = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(220, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (modelRef.current) {
        scene.remove(modelRef.current.root);
        disposeObject3D(modelRef.current.root);
        modelRef.current = null;
      }
      floorGeo.dispose();
      floorMat.dispose();
      contactGeo.dispose();
      contactMat.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
    };
  }, []);

  // Rebuild procedural 3D model when blueprint or wireframe changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (modelRef.current) {
      scene.remove(modelRef.current.root);
      disposeObject3D(modelRef.current.root);
    }

    const built = buildProcedural3DModel(blueprint, wireframe);
    applyPoseTo3DModel(built, pose, 0.8);
    scene.add(built.root);
    modelRef.current = built;
    setStats(built.stats);
    requestRenderRef.current();
  }, [blueprint, wireframe]);

  // Apply pose without rebuilding geometry
  useEffect(() => {
    if (!modelRef.current) return;
    applyPoseTo3DModel(modelRef.current, pose, 0.9);
    requestRenderRef.current();
  }, [pose]);

  const handleCameraPreset = (presetKey: CameraPreset) => {
    setCameraPreset(presetKey);
    const preset = CAMERA_PRESETS[presetKey];
    targetCamPosRef.current = new THREE.Vector3(...preset.pos);
    targetLookAtRef.current = new THREE.Vector3(...preset.target);
    requestRenderRef.current();
  };

  const handleExportGltf = async () => {
    setIsExportingGltf(true);
    try {
      const gltf = await exportModelToGltfString(blueprint);
      const slug =
        blueprint.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'siag-model';
      downloadTextFile(gltf, `${slug}.gltf`, 'model/gltf+json;charset=utf-8');
    } finally {
      setIsExportingGltf(false);
    }
  };

  return (
    <div
      data-testid="viewport-3d"
      data-rendered-archetype={renderedArchetype}
      className="relative flex h-[560px] lg:h-[calc(100vh-180px)] min-h-[420px] max-h-[680px] w-full flex-col overflow-hidden rounded-lg border border-[#263040] bg-[#0B0F15]"
    >
      {/* Top quiet spec readout (no backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="rounded-md border border-[#263040] bg-[#10151D]/95 px-3 py-1.5 text-xs text-slate-300 font-mono tabular-nums">
          <span>{stats.partCount} parti</span>
          <span className="mx-2 text-slate-600">·</span>
          <span>{stats.triangleCount} triangoli</span>
          <span className="mx-2 text-slate-600">·</span>
          <span>GLTF 2.0</span>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setWireframe((w) => !w)}
            aria-pressed={wireframe}
            className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              wireframe
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                : 'border-[#263040] bg-[#10151D]/95 text-slate-300 hover:text-white'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            <span>Wireframe</span>
          </button>
          <button
            type="button"
            onClick={handleExportGltf}
            disabled={isExportingGltf}
            className="flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isExportingGltf ? 'Esporto...' : 'Scarica GLTF'}</span>
          </button>
        </div>
      </div>

      {/* Dedicated empty WebGL mount container */}
      <div ref={mountRef} className="h-full w-full flex-1" />

      {webglError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0B0F15] p-6 text-center text-sm text-slate-300">
          {webglError}
        </div>
      )}

      {/* Unified compact bottom dock (solid surface, zero viewport occlusion) */}
      <div className="z-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#263040] bg-[#10151D] px-4 py-2.5">
        {/* Pose Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Posa:</span>
          <div className="flex items-center gap-1 rounded-md bg-[#0B0F15] p-0.5 border border-[#263040]">
            {POSE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPose(opt.id)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  pose === opt.id
                    ? 'bg-[#212B3B] text-amber-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Camera Presets */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Camera:</span>
          <div className="flex items-center gap-1 rounded-md bg-[#0B0F15] p-0.5 border border-[#263040]">
            {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleCameraPreset(key)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  cameraPreset === key
                    ? 'bg-[#212B3B] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {CAMERA_PRESETS[key].label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => handleCameraPreset('threeQuarter')}
            aria-label="Ripristina inquadratura"
            className="rounded-md border border-[#263040] bg-[#0B0F15] p-1.5 text-slate-400 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
