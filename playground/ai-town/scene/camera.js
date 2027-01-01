import * as THREE from 'three';
import { TOWN_BOUNDS } from './geography.js';

// Unified desktop & landscape-touchscreen orbital camera controller with strict
// click-vs-drag disambiguation (orbit, pan, wheel/pinch zoom, and smooth follow).

const CLICK_DRAG_THRESHOLD_PX = 8;
const MIN_POLAR = 0.36; // High angle limit (~21 deg from vertical)
const MAX_POLAR = 1.12; // Low angle limit (~26 deg above ground) to keep sightlines clear of roofs
const MIN_DISTANCE = 8.5;
const MAX_DISTANCE = 44;

// Opening aerial overview centered on the Flower Bridge so both riverbanks,
// bakery, bookstall, flower shop, flower cart, and residences are clearly visible.
const INITIAL_VIEW = Object.freeze({
  targetX: 0,
  targetY: 0.6,
  targetZ: -8.8,
  azimuth: 0.12,
  polar: 0.85,
  distance: 31.5,
});

export function createCameraController(domElement, camera, { onTap, onHover } = {}) {
  const target = new THREE.Vector3(INITIAL_VIEW.targetX, INITIAL_VIEW.targetY, INITIAL_VIEW.targetZ);
  let azimuth = INITIAL_VIEW.azimuth;
  let polar = INITIAL_VIEW.polar;
  let distance = INITIAL_VIEW.distance;

  let desiredAzimuth = azimuth;
  let desiredPolar = polar;
  let desiredDistance = distance;

  let wasFollowing = false;
  let followIdCache = null;
  let lastInsideShopId = null;

  const activePointers = new Map();
  let gestureDragged = false;
  let gestureMultiTouch = false;
  let lastPinchDist = 0;
  let lastPinchMidX = 0;
  let lastPinchMidY = 0;

  function clampTarget() {
    target.x = THREE.MathUtils.clamp(target.x, TOWN_BOUNDS.minX, TOWN_BOUNDS.maxX);
    target.z = THREE.MathUtils.clamp(target.z, TOWN_BOUNDS.minZ, TOWN_BOUNDS.maxZ);
    target.y = THREE.MathUtils.clamp(target.y, 0.2, 4.0);
  }

  function panByPixels(dx, dy) {
    const scale = (desiredDistance * 0.00145);
    const rightX = Math.cos(desiredAzimuth);
    const rightZ = -Math.sin(desiredAzimuth);
    const forwardX = -Math.sin(desiredAzimuth);
    const forwardZ = -Math.cos(desiredAzimuth);

    target.x -= (dx * rightX - dy * forwardX) * scale;
    target.z -= (dx * rightZ - dy * forwardZ) * scale;
    clampTarget();
  }

  function twoPointerMetrics() {
    const pts = [...activePointers.values()];
    const dx = pts[1].x - pts[0].x;
    const dy = pts[1].y - pts[0].y;
    return {
      dist: Math.hypot(dx, dy),
      midX: (pts[0].x + pts[1].x) * 0.5,
      midY: (pts[0].y + pts[1].y) * 0.5,
    };
  }

  function onPointerDown(event) {
    if (event.pointerType === 'mouse' && event.button > 2) return;
    domElement.setPointerCapture?.(event.pointerId);

    const record = {
      id: event.pointerId,
      type: event.pointerType,
      button: event.button,
      shiftKey: event.shiftKey,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
    };
    activePointers.set(event.pointerId, record);

    if (activePointers.size === 1) {
      gestureDragged = false;
      gestureMultiTouch = false;
    } else if (activePointers.size >= 2) {
      gestureMultiTouch = true;
      gestureDragged = true;
      const m = twoPointerMetrics();
      lastPinchDist = m.dist;
      lastPinchMidX = m.midX;
      lastPinchMidY = m.midY;
    }
  }

  function onPointerMove(event) {
    const rec = activePointers.get(event.pointerId);
    if (!rec) {
      if (event.pointerType === 'mouse' && onHover) {
        onHover(event.clientX, event.clientY);
      }
      return;
    }

    const dx = event.clientX - rec.x;
    const dy = event.clientY - rec.y;
    rec.x = event.clientX;
    rec.y = event.clientY;

    if (!gestureDragged) {
      const totalDist = Math.hypot(rec.x - rec.startX, rec.y - rec.startY);
      if (totalDist > CLICK_DRAG_THRESHOLD_PX) {
        gestureDragged = true;
      }
    }

    if (activePointers.size >= 2) {
      const m = twoPointerMetrics();
      if (lastPinchDist > 10 && m.dist > 10) {
        const ratio = lastPinchDist / m.dist;
        desiredDistance = THREE.MathUtils.clamp(desiredDistance * ratio, MIN_DISTANCE, MAX_DISTANCE);
      }
      if (!wasFollowing) {
        panByPixels(m.midX - lastPinchMidX, m.midY - lastPinchMidY);
      }
      lastPinchDist = m.dist;
      lastPinchMidX = m.midX;
      lastPinchMidY = m.midY;
      return;
    }

    if (!gestureDragged) return;

    const isPan = rec.type === 'mouse' && (rec.button === 2 || rec.button === 1 || rec.shiftKey);
    if (isPan) {
      if (!wasFollowing) panByPixels(dx, dy);
    } else {
      desiredAzimuth -= dx * 0.0068;
      desiredPolar = THREE.MathUtils.clamp(desiredPolar - dy * 0.0056, MIN_POLAR, MAX_POLAR);
    }
  }

  function finishPointer(event, cancelled) {
    const rec = activePointers.get(event.pointerId);
    if (!rec) return;

    const wasPrimaryTap =
      !cancelled &&
      !gestureDragged &&
      !gestureMultiTouch &&
      activePointers.size === 1 &&
      (rec.type !== 'mouse' || rec.button === 0);

    activePointers.delete(event.pointerId);
    if (domElement.hasPointerCapture?.(event.pointerId)) {
      domElement.releasePointerCapture(event.pointerId);
    }

    if (activePointers.size === 2) {
      const m = twoPointerMetrics();
      lastPinchDist = m.dist;
      lastPinchMidX = m.midX;
      lastPinchMidY = m.midY;
    }

    if (wasPrimaryTap && onTap) {
      onTap(event.clientX, event.clientY);
    }
  }

  function onPointerUp(event) {
    finishPointer(event, false);
  }

  function onPointerCancel(event) {
    finishPointer(event, true);
  }

  function onLostPointerCapture(event) {
    // Guard against leaked pointers if touch cancellation skips pointerup.
    activePointers.delete(event.pointerId);
  }

  function onPointerLeave() {
    if (onHover) onHover(null, null);
  }

  function onWheel(event) {
    event.preventDefault();
    const delta = event.deltaMode === 1 ? event.deltaY * 18 : event.deltaY;
    const factor = Math.exp(THREE.MathUtils.clamp(delta, -240, 240) * 0.0014);
    desiredDistance = THREE.MathUtils.clamp(desiredDistance * factor, MIN_DISTANCE, MAX_DISTANCE);
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  domElement.addEventListener('pointerdown', onPointerDown);
  domElement.addEventListener('pointermove', onPointerMove);
  domElement.addEventListener('pointerup', onPointerUp);
  domElement.addEventListener('pointercancel', onPointerCancel);
  domElement.addEventListener('lostpointercapture', onLostPointerCapture);
  domElement.addEventListener('pointerleave', onPointerLeave);
  domElement.addEventListener('wheel', onWheel, { passive: false });
  domElement.addEventListener('contextmenu', onContextMenu);

  const followPos = new THREE.Vector3();

  function update(dt, followState) {
    const damping = 1 - Math.exp(-Math.max(dt, 0.016) * 10);
    const activeFollow = Boolean(followState?.enabled && followState?.position);

    if (activeFollow) {
      followPos.set(
        followState.position.x,
        followState.position.y + 1.05,
        followState.position.z,
      );
      if (!wasFollowing || followIdCache !== followState.id) {
        // Gently bring camera closer when initiating follow from far aerial overview.
        if (desiredDistance > 19) desiredDistance = 8.8;
        followIdCache = followState.id;
        lastInsideShopId = null;
      }

      // When the followed resident enters a walk-in shop, ease into a clean elevated
      // cutaway framing from the canal doorway side without locking user orbit.
      const insideShop = followState.insideShop ?? null;
      const shopId = insideShop ? insideShop.id : null;
      if (shopId && shopId !== lastInsideShopId) {
        if (desiredDistance > 13.5) desiredDistance = 11.4;
        if (desiredPolar > 0.76) desiredPolar = 0.64;
        // View nearly perpendicular from the river/doorway side so adjacent roofs stay clear.
        const preferredAzimuth =
          insideShop.id === 'pottery' ? -Math.PI * 0.5 : insideShop.faceDir > 0 ? 1.44 : -1.44;
        desiredAzimuth = preferredAzimuth;
      }
      lastInsideShopId = shopId;

      target.lerp(followPos, 1 - Math.exp(-Math.max(dt, 0.016) * 7.5));
    } else {
      followIdCache = null;
      lastInsideShopId = null;
    }
    wasFollowing = activeFollow;

    azimuth += (desiredAzimuth - azimuth) * damping;
    polar += (desiredPolar - polar) * damping;
    distance += (desiredDistance - distance) * damping;

    const sinP = Math.sin(polar);
    camera.position.set(
      target.x + distance * sinP * Math.sin(azimuth),
      target.y + distance * Math.cos(polar),
      target.z + distance * sinP * Math.cos(azimuth),
    );
    camera.lookAt(target);
  }

  function setView({ x, y, z, distance: nextDist, azimuth: nextAz, polar: nextPolar } = {}) {
    if (Number.isFinite(x)) target.x = x;
    if (Number.isFinite(y)) target.y = y;
    if (Number.isFinite(z)) target.z = z;
    clampTarget();
    if (Number.isFinite(nextDist)) {
      desiredDistance = THREE.MathUtils.clamp(nextDist, MIN_DISTANCE, MAX_DISTANCE);
      distance = desiredDistance;
    }
    if (Number.isFinite(nextAz)) {
      desiredAzimuth = nextAz;
      azimuth = desiredAzimuth;
    }
    if (Number.isFinite(nextPolar)) {
      desiredPolar = THREE.MathUtils.clamp(nextPolar, MIN_POLAR, MAX_POLAR);
      polar = desiredPolar;
    }
    const sinP = Math.sin(polar);
    camera.position.set(
      target.x + distance * sinP * Math.sin(azimuth),
      target.y + distance * Math.cos(polar),
      target.z + distance * sinP * Math.cos(azimuth),
    );
    camera.lookAt(target);
  }

  function getViewState() {
    return {
      azimuth,
      polar,
      distance,
      target: { x: target.x, y: target.y, z: target.z },
      following: wasFollowing,
    };
  }

  function dispose() {
    domElement.removeEventListener('pointerdown', onPointerDown);
    domElement.removeEventListener('pointermove', onPointerMove);
    domElement.removeEventListener('pointerup', onPointerUp);
    domElement.removeEventListener('pointercancel', onPointerCancel);
    domElement.removeEventListener('lostpointercapture', onLostPointerCapture);
    domElement.removeEventListener('pointerleave', onPointerLeave);
    domElement.removeEventListener('wheel', onWheel);
    domElement.removeEventListener('contextmenu', onContextMenu);
    activePointers.clear();
  }

  // Apply initial camera transform immediately before the first frame.
  update(0.016, null);

  return { update, setView, getViewState, dispose };
}
