import * as THREE from 'three';
import { buildWorld } from './world.js';
import { createResidentManager } from './residents.js';
import { createCameraController } from './camera.js';
import { getShopAt } from './shops.js';

// FreeBlock 2.0 P1 · 3D Riverbank, Nine Walk-In Shops, Residences & Residents Scene Entry.
// Export contract: mountScene(container, { onSelect }) -> { render(frame, viewOpts), destroy() }.

const STYLE_ID = 'fb2-scene-scoped-style';
let activeSceneCount = 0;

function ensureScopedStyles() {
  activeSceneCount += 1;
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
[data-fb2-scene] {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
  touch-action: none;
  background: #b7dede;
}
[data-fb2-scene] canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: grab;
}
[data-fb2-scene] canvas:active {
  cursor: grabbing;
}
[data-fb2-scene][data-hover-resident="true"] canvas {
  cursor: pointer;
}
[data-fb2-scene] .fb2-scene-badge {
  position: absolute;
  left: 0;
  top: 0;
  transform: translate(-50%, -100%);
  pointer-events: none;
  padding: 4px 8px;
  border-radius: 999px;
  background: rgba(24, 34, 38, 0.84);
  color: #fff6dc;
  border: 1px solid rgba(255, 224, 130, 0.75);
  font: 600 12px/1.25 "PingFang SC", "Noto Sans SC", "Hiragino Sans GB", system-ui, sans-serif;
  letter-spacing: 0.02em;
  white-space: nowrap;
  box-shadow: 0 2px 8px rgba(10, 18, 22, 0.14);
  will-change: transform;
}
[data-fb2-scene] .fb2-scene-badge[hidden] {
  display: none;
}
`;
  document.head.appendChild(style);
}

function releaseScopedStyles() {
  activeSceneCount = Math.max(0, activeSceneCount - 1);
  if (activeSceneCount === 0) {
    document.getElementById(STYLE_ID)?.remove();
  }
}

function parseTimeMinutes(timeStr) {
  if (typeof timeStr !== 'string') return 9 * 60;
  const parts = timeStr.split(':');
  if (parts.length !== 2) return 9 * 60;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 9 * 60;
  return THREE.MathUtils.clamp(h * 60 + m, 0, 24 * 60);
}

export function mountScene(container, options = {}) {
  if (!container || !(container instanceof HTMLElement)) {
    throw new TypeError('mountScene requires a valid HTMLElement container');
  }
  const onSelect = typeof options?.onSelect === 'function' ? options.onSelect : () => {};

  ensureScopedStyles();

  const root = document.createElement('div');
  root.setAttribute('data-fb2-scene', '');
  container.appendChild(root);

  const badge = document.createElement('div');
  badge.className = 'fb2-scene-badge';
  badge.hidden = true;
  root.appendChild(badge);

  const scene = new THREE.Scene();
  const skyColor = new THREE.Color('#b9dfde');
  scene.background = skyColor;
  scene.fog = new THREE.Fog('#b9dfde', 56, 128);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.AgXToneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  root.insertBefore(renderer.domElement, badge);

  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.2, 180);

  // High-contrast sunlit Mediterranean directional key light + warm/cool hemisphere fill.
  const sunLight = new THREE.DirectionalLight('#fff0d6', 2.45);
  sunLight.position.set(16, 22, 6);
  sunLight.target.position.set(0, 0, -8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -28;
  sunLight.shadow.camera.right = 28;
  sunLight.shadow.camera.top = 28;
  sunLight.shadow.camera.bottom = -28;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 72;
  sunLight.shadow.normalBias = 0.025;
  sunLight.shadow.bias = -0.0003;
  scene.add(sunLight, sunLight.target);

  const hemiLight = new THREE.HemisphereLight('#dff4ff', '#c99c7c', 1.15);
  scene.add(hemiLight);

  const world = buildWorld(scene);
  const residents = createResidentManager(scene);

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let hoveredId = null;
  let lastFrame = null;
  let lastSelectedId = null;
  let destroyed = false;

  function pickResidentAt(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(residents.getPickTargets(), false);
    if (!hits.length) return null;
    return hits[0].object.userData.residentId ?? null;
  }

  const cameraController = createCameraController(renderer.domElement, camera, {
    onTap(clientX, clientY) {
      if (destroyed) return;
      const hitId = pickResidentAt(clientX, clientY);
      onSelect(hitId);
    },
    onHover(clientX, clientY) {
      if (destroyed) return;
      if (clientX == null || clientY == null) {
        hoveredId = null;
        root.removeAttribute('data-hover-resident');
        return;
      }
      const hitId = pickResidentAt(clientX, clientY);
      hoveredId = hitId;
      if (hitId) root.setAttribute('data-hover-resident', 'true');
      else root.removeAttribute('data-hover-resident');
    },
  });

  let width = 0;
  let height = 0;
  function resizeIfNeeded() {
    const nextW = Math.max(1, Math.floor(root.clientWidth || container.clientWidth || 1));
    const nextH = Math.max(1, Math.floor(root.clientHeight || container.clientHeight || 1));
    if (nextW === width && nextH === height) return;
    width = nextW;
    height = nextH;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resizeIfNeeded) : null;
  resizeObserver?.observe(root);
  resizeIfNeeded();

  // Reusable color objects for zero-allocation per-frame atmosphere updates.
  const morningSky = new THREE.Color('#c8e5e6');
  const daySky = new THREE.Color('#b6dfe2');
  const goldenSky = new THREE.Color('#ebb894');
  const duskSky = new THREE.Color('#4d6280');
  const sunWarm = new THREE.Color('#ffcf91');
  const sunDay = new THREE.Color('#fff1d8');
  const sunDusk = new THREE.Color('#ff9d62');

  function updateAtmosphere(timeMinutes) {
    const hour = timeMinutes / 60;
    // Map daytime arc [7:00..21:00] to sun angle and rich warm/clear palette.
    const dayProgress = THREE.MathUtils.clamp((hour - 7) / 13, 0, 1);
    const sunElev = Math.sin(dayProgress * Math.PI) * 0.72 + 0.24;
    const sunAngle = (dayProgress - 0.5) * 1.45;
    sunLight.position.set(Math.sin(sunAngle) * 24 + 8, 12 + sunElev * 16, Math.cos(sunAngle) * 14);

    if (hour < 9.5) {
      const t = THREE.MathUtils.clamp((hour - 7) / 2.5, 0, 1);
      skyColor.copy(morningSky).lerp(daySky, t);
      sunLight.color.copy(sunWarm).lerp(sunDay, t);
      sunLight.intensity = 2.15 + 0.35 * t;
      hemiLight.intensity = 1.05 + 0.15 * t;
    } else if (hour < 16.5) {
      skyColor.copy(daySky);
      sunLight.color.copy(sunDay);
      sunLight.intensity = 2.5;
      hemiLight.intensity = 1.2;
    } else if (hour < 19.2) {
      const t = THREE.MathUtils.clamp((hour - 16.5) / 2.7, 0, 1);
      skyColor.copy(daySky).lerp(goldenSky, t);
      sunLight.color.copy(sunDay).lerp(sunDusk, t);
      sunLight.intensity = 2.5 - 0.65 * t;
      hemiLight.intensity = 1.2 - 0.25 * t;
    } else {
      const t = THREE.MathUtils.clamp((hour - 19.2) / 2.2, 0, 1);
      skyColor.copy(goldenSky).lerp(duskSky, t);
      sunLight.color.copy(sunDusk);
      sunLight.intensity = 1.85 - 0.9 * t;
      hemiLight.intensity = 0.95 - 0.3 * t;
    }

    hemiLight.intensity *= 1.55;
    scene.fog.color.copy(skyColor);
  }

  const badgeProj = new THREE.Vector3();
  function updateBadge(frame, selectedId) {
    const targetId = selectedId ?? hoveredId;
    if (!targetId || !Array.isArray(frame?.people)) {
      badge.hidden = true;
      return;
    }
    const person = frame.people.find((p) => p && p.id === targetId);
    const anchor = residents.getResidentAnchor(targetId);
    if (!person || !anchor) {
      badge.hidden = true;
      return;
    }

    badgeProj.set(anchor.position.x, anchor.position.y + anchor.headHeight + 0.55, anchor.position.z);
    badgeProj.project(camera);

    if (badgeProj.z < -1 || badgeProj.z > 1) {
      badge.hidden = true;
      return;
    }

    const sx = (badgeProj.x * 0.5 + 0.5) * width;
    const sy = (-badgeProj.y * 0.5 + 0.5) * height;
    const label = person.name ? String(person.name) : person.id;
    if (badge.textContent !== label) badge.textContent = label;
    badge.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px) translate(-50%, -100%)`;
    badge.hidden = false;
  }

  let lastNow = performance.now();
  let elapsed = 0;

  function render(frame, viewOpts = {}) {
    if (destroyed) return;
    resizeIfNeeded();

    const now = performance.now();
    const dt = Math.min(0.1, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    const step = viewOpts.speed === 0 ? 0 : dt;
    elapsed += step;

    const selectedId = viewOpts?.selectedId ?? null;
    const follow = Boolean(viewOpts?.follow);
    if (viewOpts?.lang === 'en' || viewOpts?.lang === 'zh') {
      world.setLanguage(viewOpts.lang);
    }
    lastFrame = frame ?? null;
    lastSelectedId = selectedId;

    const timeMinutes = parseTimeMinutes(frame?.time);
    updateAtmosphere(timeMinutes);

    residents.sync(frame?.people, step, elapsed, selectedId, hoveredId);

    const selectedAnchor = selectedId ? residents.getResidentAnchor(selectedId) : null;
    const followAnchor = follow ? selectedAnchor : null;
    const followShop = followAnchor ? getShopAt(followAnchor.position.x, followAnchor.position.z, 1.4) : null;
    cameraController.update(
      dt,
      followAnchor
        ? { enabled: true, id: selectedId, position: followAnchor.position, insideShop: followShop }
        : null,
    );

    const viewState = cameraController.getViewState();
    world.update(
      elapsed,
      timeMinutes,
      followAnchor ? followAnchor.position : null,
      viewState.azimuth,
      selectedAnchor ? selectedAnchor.position : null,
    );

    renderer.render(scene, camera);
    updateBadge(frame, selectedId);
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    resizeObserver?.disconnect();
    cameraController.dispose();
    residents.dispose();
    world.dispose();
    renderer.dispose();
    root.remove();
    releaseScopedStyles();
  }

  // Expose minimal read-only inspection hooks on the root element for automated QA
  // without polluting globals or altering the public mountScene return contract.
  root.__fb2SceneDebug = {
    getCameraState: () => cameraController.getViewState(),
    setCameraView: (opts) => cameraController.setView(opts),
    getLanguage: () => world.getLanguage(),
    setForcedCutaway: (shopId) => world.setForcedCutaway(shopId),
    getActiveCutaways: () => world.getActiveCutaways(),
    getResidentScreenPos(id) {
      const anchor = residents.getResidentAnchor(id);
      if (!anchor) return null;
      const v = new THREE.Vector3(
        anchor.position.x,
        anchor.position.y + 1.0,
        anchor.position.z,
      ).project(camera);
      const rect = renderer.domElement.getBoundingClientRect();
      return {
        x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
        worldX: anchor.position.x, worldY: anchor.position.y,
        leftLegAngle: anchor.leftLegAngle,
        rightLegAngle: anchor.rightLegAngle,
        poseKind: anchor.poseKind,
        inFront: v.z >= -1 && v.z <= 1,
      };
    },
    getRendererInfo: () => {
      const gl = renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        mercer: Boolean(scene.getObjectByName('mod_base_street')?.getObjectByName('road_asphalt')),
        castCount: scene.getObjectsByProperty('isSkinnedMesh', true).length,
        gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        width,
        height,
      };
    },
    getLastSelectedId: () => lastSelectedId,
    hasFrame: () => Boolean(lastFrame),
  };

  return { render, destroy };
}
