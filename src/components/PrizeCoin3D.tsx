import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Language } from '../types';
import { formatPrizeLabel } from '../utils/votingLogic';

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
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

function createVaultCoinTexture(
  prizeUsd: number,
  lang: Language,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(180, 160, 24, 256, 256, 260);
  grad.addColorStop(0, '#fff6d6');
  grad.addColorStop(0.4, '#eccb7d');
  grad.addColorStop(0.78, '#b58432');
  grad.addColorStop(1, '#5e3f11');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Outer engraved notches
  ctx.strokeStyle = 'rgba(255, 245, 210, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 256, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(72, 46, 12, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(256, 256, 196, 0, Math.PI * 2);
  ctx.stroke();

  const prizeText = formatPrizeLabel(prizeUsd, lang);
  const prizeFontSize = lang === 'hi' ? 96 : 72;
  const subLabel = lang === 'hi' ? 'चैंपियन पुरस्कार' : 'CHAMPION PRIZE';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#362207';
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('VOTEVIBELIVE', 256, 126);

  ctx.fillStyle = '#2d1a04';
  ctx.font = `700 ${prizeFontSize}px "Space Grotesk", "Noto Sans Devanagari", system-ui, sans-serif`;
  ctx.fillText(prizeText, 259, 252);

  ctx.fillStyle = '#fff5d1';
  ctx.font = `700 ${prizeFontSize}px "Space Grotesk", "Noto Sans Devanagari", system-ui, sans-serif`;
  ctx.fillText(prizeText, 254, 247);

  ctx.fillStyle = '#362207';
  ctx.font = '700 28px "Plus Jakarta Sans", "Noto Sans Devanagari", system-ui, sans-serif';
  ctx.fillText(subLabel, 256, 356);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

interface PrizeCoin3DProps {
  prizeAmountUsd: number;
  lang?: Language;
}

export function PrizeCoin3D({ prizeAmountUsd, lang = 'en' }: PrizeCoin3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const faceMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const faceTexRef = useRef<THREE.CanvasTexture | null>(null);
  const maxAnisoRef = useRef<number>(1);
  const renderOnceRef = useRef<(() => void) | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);

    const w = Math.max(container.clientWidth, 240);
    const h = Math.max(container.clientHeight, 240);
    renderer.setSize(w, h);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('data-testid', 'prize-coin-3d-canvas');
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40);
    camera.position.set(0, 0.1, 5.2);

    scene.add(new THREE.HemisphereLight(0xc4b5fd, 0x1e293b, 0.9));
    const key = new THREE.DirectionalLight(0xfff0c4, 2.5);
    key.position.set(4, 5, 6);
    scene.add(key);
    const rim = new THREE.PointLight(0x8b5cf6, 18, 16);
    rim.position.set(-4, -1, 2);
    scene.add(rim);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    maxAnisoRef.current = maxAniso;
    const faceTex = createVaultCoinTexture(prizeAmountUsd, lang, maxAniso);
    faceTexRef.current = faceTex;

    const coinGroup = new THREE.Group();
    scene.add(coinGroup);

    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xe8c373,
      metalness: 0.95,
      roughness: 0.18,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });

    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      color: 0xffffff,
      metalness: 0.85,
      roughness: 0.22,
    });
    faceMatRef.current = faceMat;

    const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.16, 20, 64), goldMat);
    coinGroup.add(rimTorus);

    const coinCore = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.36, 0.2, 64), goldMat);
    coinCore.rotation.x = Math.PI / 2;
    coinGroup.add(coinCore);

    const frontFace = new THREE.Mesh(new THREE.CircleGeometry(1.34, 64), faceMat);
    frontFace.position.z = 0.105;
    coinGroup.add(frontFace);

    const backFace = new THREE.Mesh(new THREE.CircleGeometry(1.34, 64), faceMat);
    backFace.position.z = -0.105;
    backFace.rotation.y = Math.PI;
    coinGroup.add(backFace);

    // Subtle ridge ticks around coin edge
    const ridgeCount = 32;
    const ridgeGeo = new THREE.BoxGeometry(0.06, 0.24, 0.08);
    const ridges = new THREE.InstancedMesh(ridgeGeo, goldMat, ridgeCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < ridgeCount; i++) {
      const a = (i / ridgeCount) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 1.52, Math.sin(a) * 1.52, 0);
      dummy.rotation.set(0, 0, a);
      dummy.updateMatrix();
      ridges.setMatrixAt(i, dummy.matrix);
    }
    ridges.computeBoundingSphere();
    coinGroup.add(ridges);

    // Outer holographic rings
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.88, 0.018, 10, 80),
      new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.55 }),
    );
    ring1.rotation.x = Math.PI * 0.35;
    scene.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.08, 0.012, 10, 80),
      new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.45 }),
    );
    ring2.rotation.y = Math.PI * 0.28;
    ring2.rotation.x = -0.35;
    scene.add(ring2);

    let frameId = 0;
    let disposed = false;
    let isInView = false;
    let isTabVisible = typeof document !== 'undefined' ? document.visibilityState !== 'hidden' : true;
    let running = false;
    let lastTime = performance.now();
    let tiltX = 0;
    let tiltY = 0;

    const handleMove = (e: PointerEvent) => {
      if (!isInView || !isTabVisible) return;
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      tiltX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.7;
      tiltY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.5;
    };

    let resizeRaf = 0;
    const handleResize = () => {
      if (resizeRaf || disposed) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        if (disposed || !mountRef.current) return;
        const nw = Math.max(mountRef.current.clientWidth, 220);
        const nh = Math.max(mountRef.current.clientHeight, 220);
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(nw, nh);
      });
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed || !isInView || !isTabVisible) {
            running = false;
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 6);
          else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 95);
          }
        };
        frameId = window.setTimeout(poll, 6);
      } else {
        frameId = window.setTimeout(cb, 120);
      }
    }

    const draw = (dt: number) => {
      if (!prefersReduced) {
        coinGroup.rotation.y += dt * 0.85;
        ring1.rotation.z += dt * 0.35;
        ring2.rotation.z -= dt * 0.25;
      }
      coinGroup.rotation.x += (tiltY - coinGroup.rotation.x) * 0.08;
      coinGroup.rotation.z += (-tiltX * 0.25 - coinGroup.rotation.z) * 0.08;
      renderer.render(scene, camera);
    };

    const tick = () => {
      if (disposed || !isInView || !isTabVisible) {
        running = false;
        return;
      }
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;
      draw(dt);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      running = false;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
    };

    const startLoop = () => {
      if (disposed || prefersReduced || running || !isInView || !isTabVisible) return;
      running = true;
      lastTime = performance.now();
      tick();
    };

    const handleVisibility = () => {
      isTabVisible = document.visibilityState !== 'hidden';
      if (isTabVisible && isInView) startLoop();
      else stopLoop();
    };

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isInView = Boolean(entry?.isIntersecting);
          if (isInView && isTabVisible) startLoop();
          else stopLoop();
        },
        { rootMargin: '100px 0px' },
      );
      io.observe(container);
    } else {
      isInView = true;
    }

    container.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      setFallbackMode(true);
    });

    renderOnceRef.current = () => {
      if (!disposed) renderer.render(scene, camera);
    };

    // Always draw one initial crisp frame immediately
    draw(0.016);
    if (!prefersReduced && isInView && isTabVisible) {
      startLoop();
    }

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      faceMatRef.current = null;
      stopLoop();
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      io?.disconnect();
      container.removeEventListener('pointermove', handleMove);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((x) => x.dispose());
          else m.material?.dispose();
        }
      });
      scene.environment?.dispose();
      faceTexRef.current?.dispose();
      faceTexRef.current = null;
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const faceMat = faceMatRef.current;
    if (!faceMat) return;
    const prevTex = faceTexRef.current;
    const nextTex = createVaultCoinTexture(prizeAmountUsd, lang, maxAnisoRef.current);
    faceTexRef.current = nextTex;
    faceMat.map = nextTex;
    faceMat.needsUpdate = true;
    prevTex?.dispose();
    renderOnceRef.current?.();
  }, [prizeAmountUsd, lang]);

  if (fallbackMode) {
    const prizeLabel = formatPrizeLabel(prizeAmountUsd, lang);
    return (
      <div className="flex h-64 w-64 items-center justify-center rounded-full border-2 border-[#e8c373]/60 bg-[radial-gradient(circle_at_35%_30%,#f7dfa3,#b88632_65%,#4f350d)] shadow-[0_0_80px_rgba(232,195,115,0.28)] px-4">
        <div className="text-center text-[#241604]">
          <div className="text-xs font-bold tracking-widest">VOTEVIBELIVE</div>
          <div className="font-display text-3xl sm:text-4xl font-bold">{prizeLabel}</div>
          <div className="text-xs font-bold tracking-wider">
            {lang === 'hi' ? 'चैंपियन पुरस्कार' : 'CHAMPION PRIZE'}
          </div>
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="h-[280px] w-full max-w-[320px] mx-auto cursor-grab" />;
}
