import * as T from 'three';
import { mount } from './studio.js';
import { district, elevation } from './district.js';
import { figure } from './people.js';
import { miniTown } from './walk.js';
import { roster } from '../lake/life/town.js';

mount((container) => {
  const scene = new T.Scene();
  scene.background = new T.Color('#b9dedc');
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  container.append(renderer.domElement);
  const cam = new T.OrthographicCamera(-6, 6, 5, -5, 0.05, 80);
  const sun = new T.DirectionalLight(0xffecd0, 2.5);
  sun.position.set(12, 17, -2);
  sun.target.position.set(-6, 0, -8);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 20, bottom: -20, near: 0.1, far: 55 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.022;
  sun.shadow.bias = -0.0003;
  scene.add(sun, sun.target, new T.HemisphereLight(0xe9f8ff, 0xffceb4, 1.82));
  const sail = district(scene);
  const figures = Object.fromEntries(Object.keys(roster).map((id) => [id, figure(scene, id)]));
  let game,
    selected,
    rate = 1,
    then = performance.now(),
    pending = 0,
    cut = true,
    orbit = 0,
    zoom = 1;
  function resize() {
    const { clientWidth: w, clientHeight: h } = container;
    const ratio = w / Math.max(h, 1);
    const height = Math.max(7.45, 6.3 / ratio) * zoom;
    Object.assign(cam, {
      left: (-height * ratio) / 2,
      right: (height * ratio) / 2,
      top: height / 2,
      bottom: -height / 2,
    });
    cam.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  new ResizeObserver(resize).observe(container);
  resize();
  const target = new T.Vector3(),
    focus = new T.Vector3();
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.onpointerdown = (e) => renderer.domElement.setPointerCapture(e.pointerId);
  renderer.domElement.onpointermove = (e) => {
    if (e.buttons) orbit = Math.max(-1, Math.min(0.6, orbit - 0.005 * e.movementX));
  };
  renderer.domElement.onwheel = (e) => {
    zoom = Math.min(1.8, Math.max(0.74, zoom + e.deltaY * 0.001));
    resize();
  };
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - then) / 1000);
    then = now;
    if (!game) return;
    pending += rate * dt;
    while (pending >= 1 / 30) {
      game.tick(1 / 30);
      pending -= 1 / 30;
    }
    const t = game.state.t;

    for (const a of game.actors) figures[a.p.id](a, elevation(a.x, a.z), t, a.p.id === selected);
    const a = game.byId[selected],
      other = game.byId[a.p.task.face];
    focus.set(a.x, 1 + elevation(a.x, a.z), a.z);
    if (other && Math.hypot(a.x - other.x, a.z - other.z) < 2.65) {
      focus.x += 0.37 * (other.x - a.x);
      focus.z += 0.37 * (other.z - a.z);
    }
    target.lerp(focus, cut ? 1 : 1 - Math.exp(-dt * 7));
    cut = false;
    const angle = orbit + 0.62 + 0.67 * T.MathUtils.smoothstep(elevation(a.x, a.z), 0, 0.65);
    sail(t, target, angle);
    cam.position.set(target.x + 14 * Math.cos(angle), target.y + 11.4, target.z + 14 * Math.sin(angle));
    cam.lookAt(target);
    renderer.render(scene, cam);
  }
  requestAnimationFrame(frame);
  const watch = (id) => {
    selected = id;
    cut = true;
    orbit = 0;
  };
  return {
    restart(values, id) {
      game = miniTown(values);
      watch(id);
      pending = 0;
    },
    watch,
    speed: (n) => (rate = n),
    get state() {
      return game.state;
    },
  };
});
