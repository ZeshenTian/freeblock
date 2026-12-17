import * as T from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { createModel } from './model.js';
import { poseFor } from './pose.js';

const clamp = T.MathUtils.clamp;
const presets = [
  [0xfff5eb, 0xffd2bf, 0.54, 0xfff7ee, 1.64, 0xffe8db, 0.86, 0xe2e5ff, 3.6, 0xffdfbf, 1.6, 0x343638],
  [0xffead9, 0xffccb8, 0.45, 0xffddb2, 2.21, 0xf9e4d8, 0.77, 0xffdeb2, 4.1, 0xedc18d, 2.8, 0x4c4039],
  [0xdce7ff, 0xf1cfcb, 0.32, 0xd2e2ff, 1.13, 0xffe5df, 0.87, 0xa4caff, 6.2, 0xccefff, 4.8, 0x212c39],
];
export function stage(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1.065;
  const world = new T.Scene(),
    camera = new T.PerspectiveCamera(23, 1, 0.01, 20);
  world.background = new T.Color();
  const reflections = new HDRLoader().loadAsync('./soul/environment/studio.hdr').then((source) => {
    const pmrem = new T.PMREMGenerator(renderer);
    world.environment = pmrem.fromEquirectangular(source).texture;
    world.environmentIntensity = 0.26;
    world.environmentRotation.y = 1.16;
    pmrem.dispose();
    source.dispose();
  });
  const hemi = new T.HemisphereLight();
  world.add(hemi);
  const lamps = [
    [3, 4, 4],
    [-3, 1, 3],
    [4, 3, -3],
    [-3, 3, -3],
  ].map((p) => {
    const light = new T.DirectionalLight();
    light.position.set(...p);
    world.add(light);
    return light;
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.VSMShadowMap;
  const key = lamps[0];
  world.add(key.target);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.blurSamples = 12;
  key.shadow.bias = -0.00027;
  key.shadow.normalBias = 0.0018;
  let model,
    shape,
    pose,
    stance = 0,
    yaw = 0,
    pitch = 0.025,
    zoom = 0,
    scale = 1,
    shift = 0;
  const canvasMap = document.createElement('canvas');
  canvasMap.width = canvasMap.height = 128;
  const ctx = canvasMap.getContext('2d'),
    ramp = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
  ramp.addColorStop(0, '#0009');
  ramp.addColorStop(1, '#0000');
  ctx.fillStyle = ramp;
  ctx.fillRect(0, 0, 128, 128);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.36, 0.76),
    new T.MeshBasicMaterial({
      transparent: true,
      map: new T.CanvasTexture(canvasMap),
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.015;
  world.add(shadow);
  function render(sample) {
    if (!model) return;
    const h = shape.height,
      ratio = h / (shape.gender === 'male' ? 1.76 : 1.65);
    const narrow = canvas.clientWidth < 520 || canvas.clientHeight < 580;
    // A fixed full-length frame makes height comparisons meaningful.
    const height = [(narrow ? 0.48 : 0.435) * ratio, 0.89 * ratio, narrow ? 2.75 : 2.36, 0.102 * ratio][zoom];
    const span =
      Math.max(height, [0.255, 0.54, stance === 2 ? 1.24 : 0.72, 0.143 * ratio][zoom] / camera.aspect) * scale;
    const dist = span / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const target = [h - 0.15 * ratio, h - 0.355 * ratio, 0.9, h - 0.123 * ratio][zoom] + shift;
    const radius = [0.32, 0.65, 1.34, 0.194][zoom],
      lampCam = key.shadow.camera;
    key.shadow.radius = zoom === 2 ? 15 : 9;
    key.shadow.intensity = zoom === 2 ? 0.34 : 0.63;
    key.target.position.set(0, target, 0);
    key.position.set(3 + (sample?.u || 0) * 2.6, 4 + target + (sample?.v || 0) * 2.1, 4);
    Object.assign(lampCam, { left: -radius, right: radius, top: radius, bottom: -radius, near: 4, far: 9 });
    lampCam.updateProjectionMatrix();
    const z = zoom === 3 ? 0.128 * ratio : zoom === 0 ? 0.062 : 0.026;
    camera.position.set(
      Math.sin(yaw) * dist * Math.cos(pitch),
      target + Math.sin(pitch) * dist,
      z + Math.cos(yaw) * dist * Math.cos(pitch)
    );
    camera.lookAt(0, target, z);
    if (sample) camera.setViewOffset(canvas.width, canvas.height, sample.u, sample.v, canvas.width, canvas.height);
    renderer.render(world, camera);
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, Math.max(1.5, devicePixelRatio), 2048 / Math.max(w, h)));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    render();
  }
  function light(index) {
    const row = presets[index];
    hemi.color.set(row[0]);
    hemi.groundColor.set(row[1]);
    hemi.intensity = row[2];
    lamps.forEach((lamp, i) => {
      lamp.color.set(row[3 + i * 2]);
      lamp.intensity = row[4 + i * 2];
    });
    world.background.set(row[11]);
    render();
  }
  function view(index) {
    zoom = index;
    shift = 0;
    scale = 1;
    pitch = zoom === 2 ? 0.064 : 0.025;
    document
      .querySelectorAll('[data-zoom]')
      .forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.zoom) === index));
    render();
  }
  function rotate(angle) {
    yaw = angle;
    document
      .querySelectorAll('[data-angle]')
      .forEach((b) => b.setAttribute('aria-pressed', Math.cos(T.MathUtils.degToRad(+b.dataset.angle) - yaw) > 0.999));
    render();
  }
  const fingers = new Map();
  let drag;
  function gesture() {
    const [a, b] = fingers.values();
    if (!a) return null;
    return { x: a.x, y: a.y, yaw, pitch, shift, scale, distance: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 };
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag = gesture();
  };
  canvas.onpointermove = (e) => {
    if (!drag || !fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (drag.distance) {
      scale = clamp((drag.scale * drag.distance) / Math.max(1, gesture().distance), 0.49, 2.4);
      return render();
    }
    const dy = e.clientY - drag.y;
    if (e.shiftKey) shift = clamp(drag.shift + dy * 0.0016, -1.45, 1);
    else pitch = clamp(drag.pitch + dy * 0.005, -0.92, 0.92);
    rotate(drag.yaw - (e.clientX - drag.x) * 0.009);
  };
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
    fingers.delete(e.pointerId);
    drag = gesture();
  };
  function magnify(amount) {
    scale = clamp(scale * amount, 0.49, 2.4);
    render();
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    magnify(Math.exp(e.deltaY * 0.0014));
  };
  canvas.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') rotate(yaw + (e.key === 'ArrowLeft' ? -0.12 : 0.12));
    else if (['=', '+', '-'].includes(e.key)) magnify(e.key === '-' ? 1.1 : 0.91);
    else return;
    e.preventDefault();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
  light(0);
  rotate(0);
  view(0);
  let generation = 0;
  return {
    async load(state) {
      const token = ++generation;
      const [next] = await Promise.all([createModel(state), reflections]);
      if (token !== generation) {
        next.dispose();
        return false;
      }
      model?.dispose();
      model = next;
      world.add(model.scene);
      shape = state;
      model.scene.traverse((o) => {
        if (o.isMesh && o.name !== 'Lashes') {
          o.receiveShadow = true;
          o.castShadow = true;
        }
      });
      pose = poseFor(model.scene);
      pose(stance, state.values);
      model.drape?.();
      render();
      return true;
    },
    update(state) {
      shape = state;
      model.update(state);
      pose(stance, state.values);
      model.drape?.();
      render();
    },
    view,
    light,
    angle(degrees) {
      pitch = 0.025;
      rotate(T.MathUtils.degToRad(degrees));
    },
    stance(i) {
      stance = i;
      pose?.(stance, shape.values);
      model?.drape?.();
      render();
    },
    capture() {
      // Accumulate eight subpixel views with a finite-area key light.
      // Only an explicit export pays for the larger buffer and extra samples.
      const result = document.createElement('canvas');
      const ctx = result.getContext('2d', { alpha: false });
      const aspect = camera.aspect,
        ratio = renderer.getPixelRatio();
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      try {
        renderer.setPixelRatio(2048 / Math.max(w, h));
        result.width = canvas.width;
        result.height = canvas.height;
        for (let i = 0; i < 8; i++) {
          render({ u: (i + 0.5) / 8 - 0.5, v: (((i * 3) % 8) + 0.5) / 8 - 0.5 });
          ctx.globalAlpha = 1 / (i + 1);
          ctx.drawImage(canvas, 0, 0);
        }
        return result.toDataURL('image/png');
      } finally {
        camera.aspect = aspect;
        camera.clearViewOffset();
        renderer.setPixelRatio(ratio);
        render();
      }
    },
  };
}
