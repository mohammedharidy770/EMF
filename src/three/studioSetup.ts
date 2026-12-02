import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function detectSoftwareWebGL(): boolean {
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

export interface LabSceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  isSoftwareGl: boolean;
  dispose: () => void;
}

export function createLabSceneContext(
  container: HTMLElement,
  options?: {
    cameraPos?: [number, number, number];
    target?: [number, number, number];
    fov?: number;
    enableShadows?: boolean;
  }
): LabSceneContext {
  const isSoftwareGl = detectSoftwareWebGL();
  const width = Math.max(container.clientWidth, 300);
  const height = Math.max(container.clientHeight, 260);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070b);
  scene.fog = new THREE.FogExp2(0x05070b, 0.022);

  const camera = new THREE.PerspectiveCamera(options?.fov ?? 42, width / height, 0.1, 120);
  const [cx, cy, cz] = options?.cameraPos ?? [0, 3.6, 8.2];
  camera.position.set(cx, cy, cz);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !isSoftwareGl && (options?.enableShadows ?? true);
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  roomEnv.dispose();
  pmremGenerator.dispose();

  // Three-point studio lighting rig
  const hemiLight = new THREE.HemisphereLight(0x8ec5ff, 0x0b111a, 0.75);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.2);
  keyLight.position.set(6, 9, 6);
  if (renderer.shadowMap.enabled) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    const d = 8;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x50c8f0, 1.1);
  rimLight.position.set(-7, 4, -6);
  scene.add(rimLight);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.minDistance = 3.2;
  controls.maxDistance = 16;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minPolarAngle = 0.18;
  const [tx, ty, tz] = options?.target ?? [0, 0.8, 0];
  controls.target.set(tx, ty, tz);
  controls.update();

  const dispose = () => {
    controls.dispose();
    envRT.dispose();
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (!m) return;
          const stdMat = m as THREE.MeshStandardMaterial;
          stdMat.map?.dispose();
          stdMat.dispose();
        });
      }
    });
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return { scene, camera, renderer, controls, isSoftwareGl, dispose };
}

export function createLabBench(renderer: THREE.WebGLRenderer, width = 12, depth = 6.5): THREE.Group {
  const benchGroup = new THREE.Group();

  // Procedural grid texture for precision optical bench
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0b111a';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(80, 200, 240, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(125, 157, 255, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const gridTex = new THREE.CanvasTexture(canvas);
  gridTex.colorSpace = THREE.SRGBColorSpace;
  gridTex.wrapS = THREE.RepeatWrapping;
  gridTex.wrapT = THREE.RepeatWrapping;
  gridTex.repeat.set(width / 2.5, depth / 2.5);
  gridTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  // Top optical surface (y = 0)
  const topGeo = new THREE.BoxGeometry(width, 0.22, depth);
  const topMat = new THREE.MeshStandardMaterial({
    map: gridTex,
    roughness: 0.55,
    metalness: 0.35,
  });
  const topMesh = new THREE.Mesh(topGeo, topMat);
  topMesh.position.y = -0.11;
  topMesh.receiveShadow = true;
  benchGroup.add(topMesh);

  // Anodized aluminum perimeter bevel trim
  const trimGeo = new THREE.BoxGeometry(width + 0.14, 0.16, depth + 0.14);
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1a2639,
    roughness: 0.35,
    metalness: 0.85,
  });
  const trimMesh = new THREE.Mesh(trimGeo, trimMat);
  trimMesh.position.y = -0.24;
  benchGroup.add(trimMesh);

  // Dark lab floor beneath bench
  const floorGeo = new THREE.PlaneGeometry(60, 60);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x05070b,
    roughness: 0.9,
    metalness: 0.1,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = -1.2;
  benchGroup.add(floorMesh);

  return benchGroup;
}

export function createPoleLabelTexture(
  letter: 'N' | 'S',
  bgColor: string,
  renderer: THREE.WebGLRenderer
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle brushed metal noise stripes
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < 256; y += 6) {
    ctx.fillRect(0, y, 256, 2);
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 138px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 128, 132);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

export function createBarMagnetGroup(
  renderer: THREE.WebGLRenderer,
  length = 2.4,
  width = 0.62,
  height = 0.56
): THREE.Group {
  const group = new THREE.Group();
  const halfLen = length / 2;

  const nTex = createPoleLabelTexture('N', '#c93434', renderer);
  const sTex = createPoleLabelTexture('S', '#2563eb', renderer);

  const northMat = new THREE.MeshStandardMaterial({
    map: nTex,
    roughness: 0.32,
    metalness: 0.45,
  });
  const northPlainMat = new THREE.MeshStandardMaterial({
    color: 0xc93434,
    roughness: 0.32,
    metalness: 0.45,
  });

  const southMat = new THREE.MeshStandardMaterial({
    map: sTex,
    roughness: 0.32,
    metalness: 0.45,
  });
  const southPlainMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.32,
    metalness: 0.45,
  });

  // Left half = South (-x) or Right half = North (+x)
  const halfGeo = new THREE.BoxGeometry(halfLen, height, width);

  const southMesh = new THREE.Mesh(halfGeo, [
    southPlainMat,
    southPlainMat,
    southMat,
    southPlainMat,
    southMat,
    southMat,
  ]);
  southMesh.position.x = -halfLen / 2;
  southMesh.castShadow = true;
  southMesh.receiveShadow = true;
  group.add(southMesh);

  const northMesh = new THREE.Mesh(halfGeo, [
    northPlainMat,
    northPlainMat,
    northMat,
    northPlainMat,
    northMat,
    northMat,
  ]);
  northMesh.position.x = halfLen / 2;
  northMesh.castShadow = true;
  northMesh.receiveShadow = true;
  group.add(northMesh);

  // Neutral brushed-steel center collar
  const collarGeo = new THREE.BoxGeometry(0.14, height + 0.04, width + 0.04);
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.22,
    metalness: 0.92,
  });
  const collar = new THREE.Mesh(collarGeo, collarMat);
  collar.castShadow = true;
  group.add(collar);

  return group;
}

export function createGalvanometerDialTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f1723';
  ctx.fillRect(0, 0, 512, 512);

  // Outer brass/cyan ring
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 256, 236, 0, Math.PI * 2);
  ctx.stroke();

  const cx = 256;
  const cy = 320;
  const r = 195;

  // Scale arc (-60 deg to +60 deg from top)
  const startAngle = -Math.PI / 2 - Math.PI / 3;
  const endAngle = -Math.PI / 2 + Math.PI / 3;

  ctx.strokeStyle = '#50c8f0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, startAngle, endAngle);
  ctx.stroke();

  // Tick marks (-10 to +10)
  for (let i = -10; i <= 10; i++) {
    const t = i / 10;
    const angle = -Math.PI / 2 + t * (Math.PI / 3);
    const isMajor = i % 5 === 0;
    const inner = r - (isMajor ? 22 : 12);
    const outer = r + 2;
    ctx.strokeStyle = i === 0 ? '#f3f6fa' : i > 0 ? '#50c8f0' : '#ffaa52';
    ctx.lineWidth = isMajor ? 3.5 : 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
    ctx.stroke();

    if (isMajor) {
      const tx = cx + Math.cos(angle) * (r - 40);
      const ty = cy + Math.sin(angle) * (r - 40);
      ctx.fillStyle = i === 0 ? '#f3f6fa' : i > 0 ? '#50c8f0' : '#ffaa52';
      ctx.font = 'bold 24px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(i === 0 ? '0' : i > 0 ? `+${i}` : `${i}`, tx, ty);
    }
  }

  ctx.fillStyle = '#91a0b3';
  ctx.font = 'bold 26px "Cairo", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('جلفانومتر صفره بالمنتصف', 256, 395);

  ctx.fillStyle = '#50c8f0';
  ctx.font = '600 20px "IBM Plex Mono", monospace';
  ctx.fillText('G  (mA / mV)', 256, 430);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

export function createAfterDrawScheduler(renderer: THREE.WebGLRenderer) {
  let timerId = 0;
  let cancelled = false;

  const afterDraw = (cb: () => void) => {
    if (cancelled) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      timerId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (cancelled) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        timerId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        timerId = window.setTimeout(cb, 80);
      }
    };
    timerId = window.setTimeout(poll, 5);
  };

  const cancel = () => {
    cancelled = true;
    window.clearTimeout(timerId);
    cancelAnimationFrame(timerId);
  };

  const schedule = (isSoftwareGl: boolean, tick: () => void) => {
    if (cancelled) return;
    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      timerId = requestAnimationFrame(tick);
    }
  };

  return { schedule, cancel };
}
