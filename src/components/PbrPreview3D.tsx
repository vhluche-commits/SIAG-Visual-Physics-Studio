import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GeneratedPbrBuffers } from '../engine/pbrTextureEngine';
import { PbrAssetCategory } from '../types/studio';

export type PreviewPrimitive = 'sphere' | 'plane';

interface PbrPreview3DProps {
  buffers: GeneratedPbrBuffers;
  category: PbrAssetCategory;
  primitive: PreviewPrimitive;
  lightAngleDeg: number;
  roughnessMul: number;
  metallicMul: number;
  normalScale: number;
}

function detectSoftwareGl(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (!dbg) return false;
    const str = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(str);
  } catch {
    return false;
  }
}

export const PbrPreview3D: React.FC<PbrPreview3DProps> = ({
  buffers,
  category,
  primitive,
  lightAngleDeg,
  roughnessMul,
  metallicMul,
  normalScale,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [renderedState, setRenderedState] = useState<string>('init');

  const sceneRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    mesh: THREE.Mesh;
    material: THREE.MeshStandardMaterial;
    sphereGeo: THREE.SphereGeometry;
    planeGeo: THREE.PlaneGeometry;
    keyLight: THREE.DirectionalLight;
    lightMarker: THREE.Mesh;
    textures: THREE.DataTexture[];
    isSoftwareGl: boolean;
    yaw: number;
    pitch: number;
    requestRender: (tag?: string) => void;
    dispose: () => void;
  } | null>(null);

  // Mount WebGL scene once (strictly Sphere / Plane preview — ZERO character/arena meshes)
  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(280, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    const isSoftwareGl = detectSoftwareGl(renderer);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B0E14');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 0.35, 3.65);
    camera.lookAt(0, 0, 0);

    // Subtle dark studio grid below preview primitive
    const grid = new THREE.GridHelper(6, 12, 0x334155, 0x1a2230);
    grid.position.y = -1.35;
    scene.add(grid);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.45);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.4);
    keyLight.position.set(2.4, 2.1, 2.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 0.85);
    rimLight.position.set(-2.6, 1.0, -2.0);
    scene.add(rimLight);

    const lightMarkerGeo = new THREE.SphereGeometry(0.07, 12, 10);
    const lightMarkerMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const lightMarker = new THREE.Mesh(lightMarkerGeo, lightMarkerMat);
    lightMarker.position.copy(keyLight.position).normalize().multiplyScalar(1.9);
    scene.add(lightMarker);

    const sphereGeo = new THREE.SphereGeometry(1.12, 44, 32);
    sphereGeo.setAttribute('uv2', sphereGeo.attributes.uv);

    const planeGeo = new THREE.PlaneGeometry(2.25, 2.25, 1, 1);
    planeGeo.setAttribute('uv2', planeGeo.attributes.uv);

    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1.0,
      metalness: 1.0,
      aoMapIntensity: 1.0,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(sphereGeo, material);
    scene.add(mesh);

    let disposed = false;
    let renderScheduled = false;
    let pendingTag = 'ready';

    const gl = renderer.getContext() as WebGL2RenderingContext;

    const afterDraw = (tag: string) => {
      if (disposed) return;
      if (!isSoftwareGl || typeof gl.fenceSync !== 'function') {
        setRenderedState(tag);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        setRenderedState(tag);
        return;
      }
      let polls = 0;
      const check = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        polls += 1;
        const status = gl.clientWaitSync(sync, 0, 0);
        if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED || polls >= 40) {
          gl.deleteSync(sync);
          setTimeout(() => {
            if (!disposed) setRenderedState(tag);
          }, 30);
        } else {
          setTimeout(check, 16);
        }
      };
      setTimeout(check, 16);
    };

    const doRender = () => {
      renderScheduled = false;
      if (disposed) return;
      const state = sceneRef.current;
      if (state) {
        mesh.rotation.y = state.yaw;
        mesh.rotation.x = state.pitch;
      }
      renderer.render(scene, camera);
      afterDraw(pendingTag);
    };

    const requestRender = (tag = 'ready') => {
      pendingTag = tag;
      if (renderScheduled || disposed) return;
      renderScheduled = true;
      requestAnimationFrame(doRender);
    };

    // Pointer orbit interaction on preview primitive
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging || !sceneRef.current) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      sceneRef.current.yaw += dx * 0.01;
      sceneRef.current.pitch = Math.max(-1.1, Math.min(1.1, sceneRef.current.pitch + dy * 0.008));
      requestRender('orbit');
    };

    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(260, Math.round(entry.contentRect.width));
      const h = Math.max(240, Math.round(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      requestRender('resize');
    });
    resizeObserver.observe(container);

    sceneRef.current = {
      renderer,
      scene,
      camera,
      mesh,
      material,
      sphereGeo,
      planeGeo,
      keyLight,
      lightMarker,
      textures: [],
      isSoftwareGl,
      yaw: 0.35,
      pitch: 0.14,
      requestRender,
      dispose: () => {
        disposed = true;
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointercancel', onPointerUp);
        if (sceneRef.current) {
          sceneRef.current.textures.forEach((t) => t.dispose());
        }
        sphereGeo.dispose();
        planeGeo.dispose();
        lightMarkerGeo.dispose();
        lightMarkerMat.dispose();
        material.dispose();
        envRT.dispose();
        renderer.dispose();
      },
    };

    return () => {
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Update PBR DataTextures whenever procedural maps change
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;

    ctx.textures.forEach((t) => t.dispose());

    const wrapMode = category === 'texture' ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    const repeatCount = category === 'texture' && primitive === 'plane' ? 2 : 1;

    const makeTex = (data: Uint8ClampedArray, isSrgb: boolean): THREE.DataTexture => {
      const tex = new THREE.DataTexture(
        new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
        buffers.width,
        buffers.height,
        THREE.RGBAFormat,
      );
      tex.flipY = true;
      tex.wrapS = wrapMode;
      tex.wrapT = wrapMode;
      tex.repeat.set(repeatCount, repeatCount);
      tex.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      return tex;
    };

    const albedoTex = makeTex(buffers.albedo, true);
    const normalTex = makeTex(buffers.normalOpenGL, false);
    const ormTex = makeTex(buffers.orm, false);

    ctx.textures = [albedoTex, normalTex, ormTex];
    ctx.material.map = albedoTex;
    ctx.material.normalMap = normalTex;
    ctx.material.aoMap = ormTex;
    ctx.material.roughnessMap = ormTex;
    ctx.material.metalnessMap = ormTex;
    ctx.material.transparent = category !== 'texture';
    ctx.material.alphaTest = category !== 'texture' ? 0.08 : 0.0;
    ctx.material.needsUpdate = true;

    ctx.requestRender(`maps-${buffers.width}-${category}-${primitive}`);
  }, [buffers, category, primitive]);

  // Update primitive geometry, light orbit, and live roughness/metallic/normal preview overrides
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;

    ctx.mesh.geometry = primitive === 'sphere' ? ctx.sphereGeo : ctx.planeGeo;
    if (primitive === 'plane') {
      ctx.yaw = 0.0;
      ctx.pitch = -0.08;
    }

    const rad = (lightAngleDeg * Math.PI) / 180;
    const lx = Math.cos(rad) * 3.1;
    const lz = Math.sin(rad) * 3.1;
    const ly = 1.9;
    ctx.keyLight.position.set(lx, ly, lz);
    ctx.lightMarker.position.set(lx, ly, lz).normalize().multiplyScalar(1.85);

    ctx.material.roughness = roughnessMul;
    ctx.material.metalness = metallicMul;
    ctx.material.normalScale.set(normalScale, normalScale);

    ctx.requestRender(`params-${primitive}-${Math.round(lightAngleDeg)}`);
  }, [primitive, lightAngleDeg, roughnessMul, metallicMul, normalScale]);

  return (
    <div
      ref={hostRef}
      data-testid="pbr-preview-3d"
      data-rendered-state={renderedState}
      className="relative h-full w-full cursor-grab active:cursor-grabbing select-none overflow-hidden rounded-lg"
      aria-label="Anteprima materiale PBR 3D su sfera o piano tileable"
    />
  );
};
