// FreeBlock Day 1 (v0.1) — 3D Asset Inspector & Simple Full-Street Free Roam.
// Uses L0 single-source dispose-assets.js and street-slots.json.
import {
  AgXToneMapping,
  Color,
  DataTexture,
  DataUtils,
  DirectionalLight,
  EquirectangularReflectionMapping,
  FogExp2,
  Group,
  HalfFloatType,
  HemisphereLight,
  LinearFilter,
  LinearSRGBColorSpace,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PointLight,
  RepeatWrapping,
  REVISION,
  RGBAFormat,
  Scene,
  SRGBColorSpace,
  Vector3,
} from 'three';
import {
  MeshPhysicalNodeMaterial,
  MeshStandardNodeMaterial,
  PMREMGenerator,
  WebGPURenderer,
} from 'three/webgpu';
import { normalView, pmremTexture, positionView, texture, uv, vec2 } from 'three/tsl';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { disposeModelAssets } from '../client/world/dispose-assets.js';
import slotsManifest from '../client/world/mercer/assets/street-slots.json' with { type: 'json' };

const MODULE_CATALOG = {
  mod_base_street: {
    id: 'mod_base_street',
    file: 'mod_base_street.glb',
    url: '/worlds/assets/mercer/mod_base_street.glb',
    bytes: 8209300,
    camera: { pos: [-0.2, 5.4, 15.5], target: [0, 2.4, -12.0], fov: 46 },
  },
  mod_convenience_store: {
    id: 'mod_convenience_store',
    file: 'mod_convenience_store.glb',
    url: '/worlds/assets/mercer/mod_convenience_store.glb',
    bytes: 3469300,
    camera: { pos: [4.6, 2.5, 5.6], target: [0, 1.5, -2.6], fov: 46 },
  },
  mod_bank_lobby: {
    id: 'mod_bank_lobby',
    file: 'mod_bank_lobby.glb',
    url: '/worlds/assets/mercer/mod_bank_lobby.glb',
    bytes: 2209456,
    camera: { pos: [5.4, 3.1, 7.2], target: [0, 2.1, -3.6], fov: 46 },
  },
  mod_afterglow_bar: {
    id: 'mod_afterglow_bar',
    file: 'mod_afterglow_bar.glb',
    url: '/worlds/assets/mercer/mod_afterglow_bar.glb',
    bytes: 3547152,
    camera: { pos: [-4.8, 2.5, 6.2], target: [0, 1.6, -2.8], fov: 46 },
  },
  all_district: {
    id: 'all_district',
    file: '4 × MIT GLBs (Assembled District)',
    url: null,
    bytes: 17435208,
    camera: { pos: [-0.15, 2.05, 10.6], target: [0, 2.4, -22.0], fov: 46 },
  },
};

const I18N = {
  en: {
    subtitle: '4 Modular Blender-to-WebGPU Architectural GLBs (16.63 MB) · Orbit & Free Roam',
    size: 'Size',
    triangles: 'Triangles',
    meshes: 'Meshes',
    materials: 'Materials',
    mod_street: 'Base Street',
    mod_store: '24/7 Store',
    mod_bank: 'Bank Lobby',
    mod_bar: 'Afterglow Bar',
    mod_all: 'Full District',
    shade_lit: 'Textured',
    shade_clay: 'Clay',
    shade_wire: 'Wireframe',
    roam: 'Free Roam (WASD)',
    turntable: 'Turntable',
    reset_cam: 'Reset View',
    loading: 'Loading 3D module…',
  },
  zh: {
    subtitle: '4 个原创 MIT 模块化街区与室内 GLB 资产（16.63 MB）· 环绕检视与简易漫游',
    size: '体积',
    triangles: '三角面',
    meshes: '网格数',
    materials: '材质数',
    mod_street: '主街底盘',
    mod_store: '24/7 便利店',
    mod_bank: '银行大堂',
    mod_bar: '余晖酒馆',
    mod_all: '整街漫游',
    shade_lit: '实体贴图',
    shade_clay: '灰白模',
    shade_wire: '线框拓扑',
    roam: '自由漫游 (WASD)',
    turntable: '自动环绕',
    reset_cam: '重置视角',
    loading: '正在加载 3D 模块…',
  },
};

const params = new URLSearchParams(location.search);
if (params.get('hud') === '0' || params.get('capture') === '1') {
  document.body.dataset.clean = '1';
}

function buildStudioEnvironment(renderer) {
  const width = 256;
  const height = 128;
  const pixels = new Uint16Array(width * height * 4);
  const half = DataUtils.toHalfFloat;
  const halfOne = half(1);
  for (let x = 0; x < width; x++) {
    const u = (x + 0.5) / width;
    const angle = u * Math.PI * 2;
    const warmKey = Math.pow(Math.max(0, Math.cos(angle - 0.8)), 4);
    const coolRim = Math.pow(Math.max(0, Math.cos(angle + 2.1)), 3);
    for (let y = 0; y < height; y++) {
      const elev = (y + 0.5) / height - 0.5;
      let r; let g; let b;
      if (elev >= 0) {
        const horizon = Math.exp(-4.2 * elev);
        r = 0.24 + 0.42 * horizon + 0.95 * warmKey * horizon + 0.12 * coolRim;
        g = 0.34 + 0.36 * horizon + 0.68 * warmKey * horizon + 0.35 * coolRim;
        b = 0.58 + 0.28 * horizon + 0.32 * warmKey * horizon + 0.52 * coolRim;
      } else {
        const bounce = 0.14 + 0.12 * Math.exp(elev * 10);
        r = bounce * 0.95; g = bounce * 0.98; b = bounce * 1.12;
      }
      const idx = (y * width + x) * 4;
      pixels[idx] = half(r); pixels[idx + 1] = half(g); pixels[idx + 2] = half(b); pixels[idx + 3] = halfOne;
    }
  }
  const eq = new DataTexture(pixels, width, height, RGBAFormat, HalfFloatType);
  eq.mapping = EquirectangularReflectionMapping;
  eq.colorSpace = LinearSRGBColorSpace;
  eq.minFilter = eq.magFilter = LinearFilter;
  eq.wrapS = RepeatWrapping;
  eq.needsUpdate = true;
  const pmrem = new PMREMGenerator(renderer);
  const rt = pmrem.fromEquirectangular(eq);
  pmrem.dispose();
  eq.dispose();
  return rt;
}

function upgradeWebGpuNormalMaterial(source, useDerivativeNormals) {
  if (!useDerivativeNormals || !source.normalMap) return source;
  const material = source.isMeshPhysicalMaterial
    ? new MeshPhysicalNodeMaterial()
    : new MeshStandardNodeMaterial();
  const proto = source.isMeshPhysicalMaterial ? MeshPhysicalMaterial : MeshStandardMaterial;
  proto.prototype.copy.call(material, source);
  const normal = normalView;
  const coords = uv(source.normalMap.channel);
  const dx = positionView.dFdx();
  const dy = positionView.dFdy();
  const ux = coords.dFdx();
  const uy = coords.dFdy();
  const edgeX = dy.cross(normal);
  const edgeY = normal.cross(dx);
  const tangent = edgeX.mul(ux.x).add(edgeY.mul(uy.x));
  const bitangent = edgeX.mul(ux.y).add(edgeY.mul(uy.y));
  const length = tangent.dot(tangent).max(bitangent.dot(bitangent)).max(1e-12).inverseSqrt();
  const sample = texture(source.normalMap).rgb.mul(2).sub(1);
  const strength = vec2(source.normalScale.x, source.normalScale.y);
  const detail = tangent.mul(sample.x.mul(strength.x)).add(bitangent.mul(sample.y.mul(strength.y)));
  material.normalNode = normal.mul(sample.z.max(0.1)).add(detail.mul(length)).normalize();
  return material;
}

async function initRenderer(initialCanvas, forceWebGL) {
  const boot = (canvas, fallback) => new WebGPURenderer({
    canvas, forceWebGL: fallback, alpha: false, antialias: true, powerPreference: 'high-performance',
  });
  let canvas = initialCanvas;
  if (!forceWebGL && navigator.gpu) {
    const candidate = boot(canvas, false);
    const ready = candidate.init();
    let timer;
    try {
      await Promise.race([ready, new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('WebGPU init timeout')), 3000);
      })]);
      if (candidate.backend.isWebGPUBackend) return { canvas, renderer: candidate, backend: 'WebGPU' };
    } catch {
      // Fall back to WebGL2 cleanly on a fresh canvas clone.
    } finally {
      clearTimeout(timer);
    }
    ready.then(() => candidate.dispose(), () => {});
    const cloned = canvas.cloneNode(false);
    canvas.replaceWith(cloned);
    canvas = cloned;
  }
  const renderer = boot(canvas, true);
  await renderer.init();
  return { canvas, renderer, backend: 'WebGL2' };
}

function measureModelStats(root) {
  let triangles = 0;
  let meshes = 0;
  const materials = new Set();
  root.traverse(node => {
    if (!node.isMesh || !node.visible) return;
    meshes++;
    const geom = node.geometry;
    if (geom?.index) triangles += geom.index.count / 3;
    else if (geom?.attributes?.position) triangles += geom.attributes.position.count / 3;
    for (const mat of [].concat(node.material || [])) materials.add(mat);
  });
  return { triangles: Math.round(triangles), meshes, materials: materials.size };
}

async function main() {
  const initialCanvas = document.getElementById('viewport');
  const loadingPanel = document.getElementById('loading-panel');
  const progressEl = document.getElementById('asset-progress');
  const pctEl = document.getElementById('loading-pct');
  const backendPill = document.getElementById('backend-pill');
  const statFile = document.getElementById('stat-file');
  const statSize = document.getElementById('stat-size');
  const statTris = document.getElementById('stat-tris');
  const statMeshes = document.getElementById('stat-meshes');
  const statMats = document.getElementById('stat-mats');
  const statusEl = document.getElementById('a11y-status');

  let currentLang = params.get('lang') === 'zh' ? 'zh' : 'en';
  function applyLanguage(lang) {
    currentLang = lang === 'zh' ? 'zh' : 'en';
    document.documentElement.lang = currentLang;
    const dict = I18N[currentLang];
    document.getElementById('subtitle-text').textContent = dict.subtitle;
    document.getElementById('loading-label').textContent = dict.loading;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      if (dict[key]) el.textContent = dict[key];
    });
  }
  applyLanguage(currentLang);

  const forceWebGL = params.get('backend') === 'webgl2';
  const { canvas, renderer, backend } = await initRenderer(initialCanvas, forceWebGL);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  document.body.dataset.backend = backend;
  backendPill.textContent = backend;
  backendPill.dataset.gpu = backend;

  const scene = new Scene();
  scene.background = new Color('#0c1220');
  scene.fog = new FogExp2('#0c1220', 0.0022);

  const envRt = buildStudioEnvironment(renderer);
  scene.environment = null;
  scene.environmentNode = pmremTexture(envRt.texture);
  scene.environmentIntensity = 0.65;

  const sun = new DirectionalLight('#ffe2ba', 3.4);
  sun.position.set(22, 34, 24);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 2, far: 140 });
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  scene.add(sun);

  const hemi = new HemisphereLight('#7ab6ff', '#28232d', 0.55);
  scene.add(hemi);

  const interiorLight = new PointLight('#ffdcb0', 18, 16, 1.6);
  interiorLight.position.set(0, 2.8, -3.5);
  scene.add(interiorLight);

  const camera = new PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 320);
  camera.rotation.order = 'YXZ';
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxDistance = 120;

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const useDerivativeNormals = REVISION === '180' && backend === 'WebGPU';
  const clayMat = new MeshStandardMaterial({ color: 0xd9dee6, roughness: 0.85, metalness: 0.05 });
  const wireMat = new MeshBasicMaterial({ color: 0x49d4c3, wireframe: true });

  const moduleCache = new Map();
  const originalMats = new Map();
  const displayGroup = new Group();
  scene.add(displayGroup);

  let activeModuleId = 'mod_base_street';
  let activeShade = 'lit';
  let turntable = false;
  let freeRoam = false;
  let roamYaw = 0;
  let roamPitch = 0;
  let draggingRoam = false;
  let lastPointer = { x: 0, y: 0 };
  const keys = new Set();

  async function loadSingleModule(modId) {
    if (moduleCache.has(modId)) return moduleCache.get(modId);
    const meta = MODULE_CATALOG[modId];
    const response = await fetch(meta.url);
    if (!response.ok) throw new Error(`Failed to fetch ${meta.url}: ${response.status}`);
    const buffer = await response.arrayBuffer();
    const gltf = await loader.parseAsync(buffer, '');
    const root = new Group();
    root.name = `inspect_${modId}`;
    root.add(gltf.scene);
    const materialCache = new WeakMap();
    root.traverse(node => {
      if (!node.isMesh) return;
      const mats = [].concat(node.material).map(m => {
        if (!materialCache.has(m)) materialCache.set(m, upgradeWebGpuNormalMaterial(m, useDerivativeNormals));
        return materialCache.get(m);
      });
      const resolved = Array.isArray(node.material) ? mats : mats[0];
      node.material = resolved;
      originalMats.set(node, resolved);
      node.castShadow = true;
      node.receiveShadow = true;
    });
    const entry = { id: modId, root, scenes: gltf.scenes };
    moduleCache.set(modId, entry);
    return entry;
  }

  function applyShading(shade) {
    activeShade = shade;
    displayGroup.traverse(node => {
      if (!node.isMesh) return;
      if (shade === 'clay') node.material = clayMat;
      else if (shade === 'wireframe') node.material = wireMat;
      else if (originalMats.has(node)) node.material = originalMats.get(node);
    });
    document.querySelectorAll('[data-shade]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.shade === shade));
    });
  }

  function setFreeRoam(enabled) {
    freeRoam = Boolean(enabled);
    controls.enabled = !freeRoam;
    if (freeRoam) {
      turntable = false;
      document.getElementById('turntable-btn').setAttribute('aria-pressed', 'false');
      camera.position.set(-0.2, 1.72, 9.6);
      roamYaw = 0;
      roamPitch = 0;
      camera.rotation.set(roamPitch, roamYaw, 0, 'YXZ');
    }
    document.getElementById('roam-btn').setAttribute('aria-pressed', String(freeRoam));
  }

  function applyCameraFor(modId) {
    const cfg = MODULE_CATALOG[modId].camera;
    camera.fov = cfg.fov;
    camera.updateProjectionMatrix();
    camera.position.fromArray(cfg.pos);
    controls.target.fromArray(cfg.target);
    camera.lookAt(controls.target);
    controls.update();
  }

  async function selectModule(modId) {
    if (!Object.hasOwn(MODULE_CATALOG, modId)) throw new RangeError(`Unknown module: ${modId}`);
    activeModuleId = modId;
    loadingPanel.hidden = false;
    progressEl.value = 15;
    pctEl.textContent = '15%';

    displayGroup.clear();
    const idsToLoad =
      modId === 'all_district'
        ? ['mod_base_street', 'mod_convenience_store', 'mod_bank_lobby', 'mod_afterglow_bar']
        : [modId];

    for (let i = 0; i < idsToLoad.length; i++) {
      const entry = await loadSingleModule(idsToLoad[i]);
      const pct = Math.round(((i + 1) / idsToLoad.length) * 100);
      progressEl.value = pct;
      pctEl.textContent = `${pct}%`;

      if (modId === 'all_district') {
        const slot = slotsManifest.slots.find(s => s.moduleId === entry.id);
        if (slot) {
          entry.root.position.fromArray(slot.position);
          entry.root.rotation.fromArray([...slot.rotationEulerRad, 'XYZ']);
        } else {
          entry.root.position.set(0, 0, 0);
          entry.root.rotation.set(0, 0, 0);
          const proxies = new Set([...slotsManifest.slots.map(s => s.proxyNodeName), 'proxy_afterglow_patio_1', 'proxy_afterglow_patio_2']);
          entry.root.traverse(n => {
            if (proxies.has(n.name)) n.visible = false;
            if (n.name === 'veh_templates') n.visible = false;
          });
        }
      } else {
        entry.root.position.set(0, 0, 0);
        entry.root.rotation.set(0, 0, 0);
        entry.root.traverse(n => {
          if (n.name.startsWith('proxy_')) n.visible = true;
          if (n.name === 'veh_templates') n.visible = false;
        });
      }
      displayGroup.add(entry.root);
    }

    displayGroup.updateWorldMatrix(true, true);
    sun.shadow.needsUpdate = true;
    applyShading(activeShade);
    if (modId !== 'all_district' && freeRoam) setFreeRoam(false);
    if (!freeRoam) applyCameraFor(modId);

    const stats = measureModelStats(displayGroup);
    const meta = MODULE_CATALOG[modId];
    statFile.textContent = meta.file;
    statSize.textContent = `${(meta.bytes / 1048576).toFixed(2)} MB`;
    statTris.textContent = stats.triangles.toLocaleString('en-US');
    statMeshes.textContent = String(stats.meshes);
    statMats.textContent = String(stats.materials);
    loadingPanel.hidden = true;

    document.querySelectorAll('[data-module]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.module === modId));
    });
    statusEl.textContent = `Loaded ${meta.file}`;
    return { ...stats, backend, moduleId: modId, freeRoam };
  }

  document.querySelectorAll('[data-module]').forEach(btn => {
    btn.addEventListener('click', () => { void selectModule(btn.dataset.module); });
  });
  document.querySelectorAll('[data-shade]').forEach(btn => {
    btn.addEventListener('click', () => applyShading(btn.dataset.shade));
  });
  document.getElementById('roam-btn').addEventListener('click', async () => {
    if (!freeRoam && activeModuleId !== 'all_district') {
      await selectModule('all_district');
    }
    setFreeRoam(!freeRoam);
  });
  document.getElementById('turntable-btn').addEventListener('click', () => {
    if (freeRoam) setFreeRoam(false);
    turntable = !turntable;
    document.getElementById('turntable-btn').setAttribute('aria-pressed', String(turntable));
  });
  document.getElementById('reset-cam-btn').addEventListener('click', () => {
    if (freeRoam) setFreeRoam(true);
    else applyCameraFor(activeModuleId);
  });
  document.getElementById('lang-btn').addEventListener('click', () => {
    applyLanguage(currentLang === 'en' ? 'zh' : 'en');
  });

  canvas.addEventListener('pointerdown', e => {
    if (!freeRoam) return;
    draggingRoam = true;
    lastPointer = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!freeRoam || !draggingRoam) return;
    const dx = e.clientX - lastPointer.x;
    const dy = e.clientY - lastPointer.y;
    lastPointer = { x: e.clientX, y: e.clientY };
    roamYaw -= dx * 0.004;
    roamPitch = Math.max(-1.2, Math.min(1.2, roamPitch - dy * 0.0035));
    camera.rotation.set(roamPitch, roamYaw, 0, 'YXZ');
  });
  const stopDrag = () => { draggingRoam = false; };
  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);

  window.addEventListener('keydown', e => keys.add(e.code));
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  await selectModule(params.get('module') || 'mod_base_street');

  const fwd = new Vector3();
  const right = new Vector3();
  let lastTime = performance.now();

  window.__freeblock = {
    version: '0.1.0',
    stage: 'day01',
    ready: true,
    backend,
    selectModule,
    setShading: applyShading,
    setFreeRoam,
    getCameraPosition: () => camera.position.toArray(),
    roamStep(dt, moveF = 1, moveR = 0) {
      if (!freeRoam) setFreeRoam(true);
      const speed = 5.0 * Math.min(0.1, Math.max(0, dt));
      fwd.set(-Math.sin(roamYaw), 0, -Math.cos(roamYaw)).normalize();
      right.set(Math.cos(roamYaw), 0, -Math.sin(roamYaw)).normalize();
      camera.position.addScaledVector(fwd, moveF * speed);
      camera.position.addScaledVector(right, moveR * speed);
      return camera.position.toArray();
    },
    dispose() {
      renderer.setAnimationLoop(null);
      controls.dispose();
      for (const entry of moduleCache.values()) disposeModelAssets(entry.scenes);
      clayMat.dispose();
      wireMat.dispose();
      envRt.dispose();
      renderer.dispose();
    },
  };

  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    if (freeRoam) {
      const moveF = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
      const moveR = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      if (moveF || moveR) {
        const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 8.5 : 4.5) * dt;
        fwd.set(-Math.sin(roamYaw), 0, -Math.cos(roamYaw)).normalize();
        right.set(Math.cos(roamYaw), 0, -Math.sin(roamYaw)).normalize();
        camera.position.addScaledVector(fwd, moveF * speed);
        camera.position.addScaledVector(right, moveR * speed);
      }
    } else {
      if (turntable) displayGroup.rotation.y += dt * 0.45;
      controls.update();
    }
    renderer.render(scene, camera);
  });
}

main().catch(err => console.error('[FreeBlock Day 1] Init failed:', err));
