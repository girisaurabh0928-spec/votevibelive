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

function createEarthTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Deep obsidian ocean base
  const ocean = ctx.createLinearGradient(0, 0, 0, height);
  ocean.addColorStop(0, '#09122e');
  ocean.addColorStop(0.5, '#050a1a');
  ocean.addColorStop(1, '#09122e');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, width, height);

  // Fine lat/lon spatial grid lines
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.16)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Smooth organic continent silhouettes drawn via closed quadratic curves
  const continents: Array<Array<[number, number]>> = [
    // North America
    [[85, 118], [135, 82], [208, 72], [278, 92], [302, 132], [274, 168], [244, 196], [228, 224], [205, 232], [182, 206], [148, 192], [116, 162]],
    // Greenland
    [[338, 52], [392, 46], [412, 76], [376, 102], [336, 86]],
    // South America
    [[240, 250], [282, 248], [328, 276], [344, 318], [324, 368], [296, 424], [272, 434], [258, 392], [246, 336], [232, 290]],
    // Europe
    [[448, 98], [486, 76], [540, 74], [574, 96], [568, 128], [534, 152], [492, 162], [458, 148], [442, 126]],
    // Africa
    [[454, 186], [506, 174], [558, 186], [596, 228], [608, 274], [588, 332], [558, 378], [524, 392], [502, 356], [492, 304], [468, 268], [444, 228]],
    // Asia
    [[566, 82], [652, 68], [748, 74], [834, 102], [866, 142], [838, 182], [802, 212], [758, 242], [712, 262], [678, 232], [642, 238], [604, 206], [572, 162], [558, 120]],
    // Australia
    [[774, 322], [824, 304], [872, 318], [898, 358], [874, 392], [826, 398], [786, 378], [766, 348]],
  ];

  const drawSmoothPoly = (pts: Array<[number, number]>) => {
    ctx.beginPath();
    const len = pts.length;
    const firstMidX = (pts[len - 1][0] + pts[0][0]) / 2;
    const firstMidY = (pts[len - 1][1] + pts[0][1]) / 2;
    ctx.moveTo(firstMidX, firstMidY);
    for (let i = 0; i < len; i++) {
      const next = pts[(i + 1) % len];
      const midX = (pts[i][0] + next[0]) / 2;
      const midY = (pts[i][1] + next[1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], midX, midY);
    }
    ctx.closePath();
  };

  for (const poly of continents) {
    drawSmoothPoly(poly);
    const landGrad = ctx.createLinearGradient(0, 60, 0, 420);
    landGrad.addColorStop(0, 'rgba(67, 97, 238, 0.42)');
    landGrad.addColorStop(0.5, 'rgba(59, 130, 246, 0.34)');
    landGrad.addColorStop(1, 'rgba(139, 92, 246, 0.36)');
    ctx.fillStyle = landGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(165, 180, 252, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Subtle interior topographic dots
    ctx.save();
    drawSmoothPoly(poly);
    ctx.clip();
    ctx.fillStyle = 'rgba(191, 219, 254, 0.25)';
    for (let gx = 40; gx < width; gx += 12) {
      for (let gy = 40; gy < height; gy += 12) {
        ctx.fillRect(gx, gy, 1.5, 1.5);
      }
    }
    ctx.restore();
  }

  // Crisp champagne gold global voting hubs (small refined glowing pins)
  const hubs: Array<[number, number]> = [
    [176, 174], // Austin
    [232, 186], // Miami
    [258, 152], // NYC
    [142, 166], // LA
    [474, 122], // London
    [515, 140], // Paris
    [662, 212], // Mumbai
    [704, 198], // Delhi
    [822, 162], // Tokyo
    [852, 362], // Sydney
    [292, 336], // Sao Paulo
  ];

  for (const [hx, hy] of hubs) {
    const glow = ctx.createRadialGradient(hx, hy, 0.5, hx, hy, 7);
    glow.addColorStop(0, 'rgba(255, 248, 220, 1)');
    glow.addColorStop(0.45, 'rgba(232, 195, 115, 0.65)');
    glow.addColorStop(1, 'rgba(232, 195, 115, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(hx, hy, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff9e6';
    ctx.beginPath();
    ctx.arc(hx, hy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createMedallionFaceTexture(
  prizeAmountUsd: number,
  lang: Language,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(200, 170, 20, 256, 256, 256);
  grad.addColorStop(0, '#fff2c2');
  grad.addColorStop(0.45, '#e8c373');
  grad.addColorStop(0.85, '#b68635');
  grad.addColorStop(1, '#6f4c17');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255, 248, 220, 0.6)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 256, 222, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(60, 38, 10, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(256, 256, 196, 0, Math.PI * 2);
  ctx.stroke();

  const prizeText = formatPrizeLabel(prizeAmountUsd, lang);
  const prizeFontSize = lang === 'hi' ? 92 : 70;
  const subLabel = lang === 'hi' ? 'चैंपियन पुरस्कार' : 'CHAMPION PRIZE';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2d1c05';
  ctx.font = `700 ${prizeFontSize}px "Space Grotesk", "Noto Sans Devanagari", system-ui, sans-serif`;
  ctx.fillText(prizeText, 258, 250);

  ctx.fillStyle = '#fff5d1';
  ctx.font = `700 ${prizeFontSize}px "Space Grotesk", "Noto Sans Devanagari", system-ui, sans-serif`;
  ctx.fillText(prizeText, 254, 246);

  ctx.fillStyle = '#2c1d07';
  ctx.font = '700 28px "Plus Jakarta Sans", "Noto Sans Devanagari", system-ui, sans-serif';
  ctx.fillText(subLabel, 256, 338);

  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#3d280b';
  ctx.fillText('VOTEVIBELIVE', 256, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function buildCrownGroup(goldMat: THREE.MeshPhysicalMaterial, darkVelvetMat: THREE.MeshStandardMaterial): THREE.Group {
  const crown = new THREE.Group();

  // Base beveled ring band
  const bandGeo = new THREE.CylinderGeometry(0.62, 0.54, 0.24, 32, 1, true);
  const band = new THREE.Mesh(bandGeo, goldMat);
  band.material.side = THREE.DoubleSide;
  crown.add(band);

  // Lower trim torus
  const lowerTrim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.042, 12, 36), goldMat);
  lowerTrim.rotation.x = Math.PI / 2;
  lowerTrim.position.y = -0.11;
  crown.add(lowerTrim);

  // Upper trim torus
  const upperTrim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.036, 12, 36), goldMat);
  upperTrim.rotation.x = Math.PI / 2;
  upperTrim.position.y = 0.11;
  crown.add(upperTrim);

  // Recessed dark interior cushion
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.48, 0.16, 24), darkVelvetMat);
  cushion.position.y = -0.02;
  crown.add(cushion);

  // 5 sculpted peaks + finial pearls + jewel cabochons
  const gemColors = [0x8b5cf6, 0x3b82f6, 0xf7dfa3, 0x3b82f6, 0x8b5cf6];
  const peakCount = 5;
  for (let i = 0; i < peakCount; i++) {
    const angle = (i / peakCount) * Math.PI * 2;
    const rx = Math.cos(angle) * 0.58;
    const rz = Math.sin(angle) * 0.58;

    const peakHeight = i === 2 ? 0.58 : 0.42;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(0.16, peakHeight, 4), goldMat);
    peak.position.set(rx, 0.12 + peakHeight / 2, rz);
    peak.rotation.y = -angle + Math.PI / 4;
    crown.add(peak);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), goldMat);
    finial.position.set(rx, 0.14 + peakHeight, rz);
    crown.add(finial);

    const gemMat = new THREE.MeshStandardMaterial({
      color: gemColors[i],
      emissive: gemColors[i],
      emissiveIntensity: 0.55,
      roughness: 0.18,
      metalness: 0.35,
    });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 0), gemMat);
    gem.position.set(Math.cos(angle) * 0.59, 0, Math.sin(angle) * 0.59);
    gem.scale.set(1, 1.2, 0.65);
    gem.lookAt(0, 0, 0);
    crown.add(gem);
  }

  return crown;
}

function buildMedallionGroup(
  goldMat: THREE.MeshPhysicalMaterial,
  faceMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const medallion = new THREE.Group();

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.085, 18, 48), goldMat);
  medallion.add(rim);

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.11, 48), goldMat);
  core.rotation.x = Math.PI / 2;
  medallion.add(core);

  const frontDisc = new THREE.Mesh(new THREE.CircleGeometry(0.73, 48), faceMat);
  frontDisc.position.z = 0.058;
  medallion.add(frontDisc);

  const backDisc = new THREE.Mesh(new THREE.CircleGeometry(0.73, 48), faceMat);
  backDisc.position.z = -0.058;
  backDisc.rotation.y = Math.PI;
  medallion.add(backDisc);

  // Orbiting holographic violet halo ring
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x8b5cf6,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.015, 10, 64), haloMat);
  halo.rotation.x = Math.PI * 0.32;
  medallion.add(halo);

  return medallion;
}

interface HeroScene3DProps {
  className?: string;
  lang?: Language;
  prizeAmountUsd?: number;
}

export function HeroScene3D({
  className = '',
  lang = 'en',
  prizeAmountUsd = 100,
}: HeroScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const medallionFaceMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const medallionTexRef = useRef<THREE.CanvasTexture | null>(null);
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
    renderer.toneMappingExposure = 1.15;
    const isMobileViewport = window.innerWidth < 768;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x000000, 0);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('data-testid', 'hero-3d-canvas');
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.45, 9.6);

    // Three-point warm/cool studio lighting
    const hemi = new THREE.HemisphereLight(0x8faeff, 0x0b0e1a, 1.0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe7b8, 2.2);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);

    const violetRim = new THREE.PointLight(0x8b5cf6, 28, 22);
    violetRim.position.set(-5.5, 2.5, 3);
    scene.add(violetRim);

    const blueRim = new THREE.PointLight(0x3b82f6, 22, 20);
    blueRim.position.set(5, -3, -2);
    scene.add(blueRim);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    maxAnisoRef.current = maxAniso;
    const earthTex = createEarthTexture(maxAniso);
    const medallionTex = createMedallionFaceTexture(prizeAmountUsd, lang, maxAniso);
    medallionTexRef.current = medallionTex;
    const medallionFaceMat = new THREE.MeshStandardMaterial({
      map: medallionTex,
      color: 0xffffff,
      metalness: 0.78,
      roughness: 0.22,
    });
    medallionFaceMatRef.current = medallionFaceMat;

    const worldRoot = new THREE.Group();
    scene.add(worldRoot);

    // 1. Rotating 3D Earth Group
    const earthGroup = new THREE.Group();
    worldRoot.add(earthGroup);

    const earthMat = new THREE.MeshStandardMaterial({
      map: earthTex,
      color: 0xffffff,
      roughness: 0.48,
      metalness: 0.32,
      emissive: new THREE.Color(0x162452),
      emissiveIntensity: 0.38,
    });
    const earthSphere = new THREE.Mesh(
      new THREE.SphereGeometry(2.05, isMobileViewport ? 32 : 48, isMobileViewport ? 24 : 36),
      earthMat,
    );
    earthGroup.add(earthSphere);

    // Subtle geodesic wireframe cage over Earth
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    const wireGlobe = new THREE.Mesh(new THREE.IcosahedronGeometry(2.12, 2), wireMat);
    earthGroup.add(wireGlobe);

    // Atmospheric Fresnel rim shell
    const atmosMat = new THREE.ShaderMaterial({
      uniforms: {
        glowColor: { value: new THREE.Color(0x6366f1) },
      },
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
          gl_FragColor = vec4(glowColor, clamp(intensity, 0.0, 0.85));
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    const atmosMesh = new THREE.Mesh(new THREE.SphereGeometry(2.38, 36, 28), atmosMat);
    earthGroup.add(atmosMesh);

    // Gold equatorial ring + orbital arc tubes
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xe8c373,
      metalness: 0.9,
      roughness: 0.25,
      transparent: true,
      opacity: 0.65,
    });
    const eqRing = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.014, 8, 96), ringMat);
    eqRing.rotation.x = Math.PI * 0.43;
    eqRing.rotation.y = Math.PI * 0.09;
    worldRoot.add(eqRing);

    const blueOrbitMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.4,
    });
    const orbitRing2 = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.01, 8, 96), blueOrbitMat);
    orbitRing2.rotation.x = Math.PI * 0.6;
    orbitRing2.rotation.z = -0.35;
    worldRoot.add(orbitRing2);

    // 3 glowing global connection arcs on Earth surface
    const arcPairs: Array<[THREE.Vector3, THREE.Vector3]> = [
      [new THREE.Vector3(-1.3, 1.1, 1.1), new THREE.Vector3(0.8, 1.3, 1.35)],
      [new THREE.Vector3(0.8, 1.3, 1.35), new THREE.Vector3(1.5, 0.3, -1.3)],
      [new THREE.Vector3(-1.3, 1.1, 1.1), new THREE.Vector3(-0.3, -1.2, 1.6)],
    ];
    const arcMat = new THREE.MeshBasicMaterial({
      color: 0xf7dfa3,
      transparent: true,
      opacity: 0.72,
    });
    arcPairs.forEach(([a, b]) => {
      const start = a.clone().normalize().multiplyScalar(2.07);
      const end = b.clone().normalize().multiplyScalar(2.07);
      const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(2.82);
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const arc = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.015, 6, false), arcMat);
      earthGroup.add(arc);
    });

    // Shared brushed champagne gold PBR material
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xe8c373,
      metalness: 0.94,
      roughness: 0.18,
      clearcoat: 0.6,
      clearcoatRoughness: 0.15,
    });
    const darkVelvetMat = new THREE.MeshStandardMaterial({
      color: 0x160f29,
      roughness: 0.85,
      metalness: 0.08,
    });

    // 2. Floating Golden Crown positioned above Earth
    const crownGroup = buildCrownGroup(goldMat, darkVelvetMat);
    crownGroup.position.set(0, 2.38, 0.42);
    crownGroup.scale.setScalar(0.8);
    worldRoot.add(crownGroup);

    // 3. Holographic Medallion orbiting Earth flank
    const medallionPivot = new THREE.Group();
    worldRoot.add(medallionPivot);
    const medallionGroup = buildMedallionGroup(goldMat, medallionFaceMat);
    medallionGroup.position.set(2.02, -0.78, 1.55);
    medallionGroup.scale.setScalar(0.76);
    medallionPivot.add(medallionGroup);

    // 4. Floating Particle Starfield (adaptive count for mobile < 768px)
    const particleCount = isMobileViewport ? 90 : 220;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const cGold = new THREE.Color(0xf7dfa3);
    const cBlue = new THREE.Color(0x60a5fa);
    const cPurple = new THREE.Color(0xa78bfa);

    for (let i = 0; i < particleCount; i++) {
      const r = 3.6 + Math.random() * 6.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.72;
      positions[i * 3 + 2] = r * Math.cos(phi) - 1.2;

      const pick = i % 3 === 0 ? cGold : i % 3 === 1 ? cBlue : cPurple;
      colors[i * 3] = pick.r;
      colors[i * 3 + 1] = pick.g;
      colors[i * 3 + 2] = pick.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Pre-warm shaders on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let isInView = true;
    let isTabVisible = typeof document !== 'undefined' ? document.visibilityState !== 'hidden' : true;
    let running = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      if (!isInView || !isTabVisible) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointerX = Math.max(-1, Math.min(1, nx));
      pointerY = Math.max(-1, Math.min(1, ny));
    };

    let resizeRaf = 0;
    const handleResize = () => {
      if (resizeRaf || disposed) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        if (disposed || !mountRef.current) return;
        const w = Math.max(mountRef.current.clientWidth, 300);
        const h = Math.max(mountRef.current.clientHeight, 300);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(w, h);
      });
    };

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      setFallbackMode(true);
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
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 85);
          }
        };
        frameId = window.setTimeout(poll, 6);
      } else {
        frameId = window.setTimeout(cb, 120);
      }
    }

    const renderFrame = (dt: number) => {
      if (!prefersReduced) {
        elapsed += dt;
        earthGroup.rotation.y += dt * 0.24;
        crownGroup.rotation.y += dt * 0.42;
        crownGroup.position.y = 2.38 + Math.sin(elapsed * 1.6) * 0.08;
        medallionGroup.rotation.y += dt * 0.72;
        medallionGroup.position.y = -0.78 + Math.cos(elapsed * 1.4) * 0.12;
        eqRing.rotation.z += dt * 0.12;
        orbitRing2.rotation.y -= dt * 0.1;
        stars.rotation.y += dt * 0.03;
      }

      const damp = 1 - Math.exp(-3.2 * Math.max(dt, 0.016));
      smoothX += (pointerX - smoothX) * damp;
      smoothY += (pointerY - smoothY) * damp;

      worldRoot.rotation.y = smoothX * 0.28;
      worldRoot.rotation.x = smoothY * 0.12;
      camera.lookAt(0, 0.15, 0);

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
      renderFrame(dt);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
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
        { rootMargin: '80px 0px' },
      );
      io.observe(container);
    }

    if (!isMobileViewport) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
    }
    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    renderOnceRef.current = () => {
      if (!disposed) renderer.render(scene, camera);
    };

    if (prefersReduced) {
      renderFrame(0.016);
    } else {
      startLoop();
    }

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      medallionFaceMatRef.current = null;
      stopLoop();
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      io?.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      scene.environment?.dispose();
      earthTex.dispose();
      medallionTexRef.current?.dispose();
      medallionTexRef.current = null;
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const faceMat = medallionFaceMatRef.current;
    if (!faceMat) return;
    const prevTex = medallionTexRef.current;
    const nextTex = createMedallionFaceTexture(prizeAmountUsd, lang, maxAnisoRef.current);
    medallionTexRef.current = nextTex;
    faceMat.map = nextTex;
    faceMat.needsUpdate = true;
    prevTex?.dispose();
    renderOnceRef.current?.();
  }, [lang, prizeAmountUsd]);

  if (fallbackMode) {
    const prizeLabel = formatPrizeLabel(prizeAmountUsd, lang);
    return (
      <div
        className={`relative flex items-center justify-center rounded-full ${className}`}
        aria-hidden="true"
      >
        <div className="relative h-72 w-72 sm:h-96 sm:w-96 rounded-full border border-[#e8c373]/35 bg-[radial-gradient(circle_at_35%_30%,rgba(59,130,246,0.4),rgba(13,19,36,0.92)_65%,rgba(3,5,10,0.98))] shadow-[0_0_120px_rgba(139,92,246,0.3)] flex flex-col items-center justify-center text-center px-4">
          <div className="text-[#f7dfa3] font-display text-4xl sm:text-5xl font-bold tracking-tight">
            {prizeLabel}
          </div>
          <div className="mt-1 text-xs font-medium tracking-widest text-slate-300">VOTEVIBELIVE</div>
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className={`w-full h-full relative ${className}`} />;
}
