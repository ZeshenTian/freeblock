# Drivable Coupe & Two-Way Street Traffic · 可驾驶跑车与双向实时车流

> Reusable, zero-UI-coupling Three.js modules for third-person vehicle driving, safe boarding/exiting, dynamic `SpotLight` headlights, Web Audio dual-tone horn, and yielding two-way street traffic with brake nose-dive pitch.
>
> 零 UI 耦合的 Three.js 独立驾驶与双向车流模块：支持安全上下车防卡墙、高速禁跳车、`SpotLight` 动态大灯、Web Audio 双音喇叭，以及会看红绿灯、礼让行人/阻挡并伴随急刹点头与刹车灯的 6 车双向实时车流。

---

## 1. Reusable Modules / 独立可复用模块

| Module | Exports | Responsibility |
| --- | --- | --- |
| `client/world/mercer-vehicle.js` | `mercerVehicle(scene, name, length, width)` | Clones a named vehicle template from a loaded street `.glb` (`veh_coupe_crimson_east`, `veh_nyc_yellow_taxi`, `veh_sedan_dark_west`), auto-orients headlights to `+Z`, scales to real-world meters, clones only lamp emissive materials (sharing body GPU buffers), and falls back to a clean procedural coupe when templates are absent. |
| `client/world/player-vehicle.js` | `createPlayerVehicle(options)` | Stateful drivable vehicle controller with 3-point multi-sample OBB collision (`-front, 0, +front`), speed-scaled steering, handbrake & brake taillights, `SpotLight` headlights (`L`), Web Audio dual-tone horn (`H`, 318 Hz + 405 Hz), glowing boarding beacon/perimeter highlight, high-speed exit guard (`|speed| > 1.6 m/s`), and 12-candidate safe door exit search. |
| `client/world/street-traffic.js` | `createStreetTraffic(street, { onEvent })` | 6-car two-way lane loop (`x = ±1.7 m`) driven by live traffic light red/green emissive cycles (`18 s` cycle, red `13–18 s`), yielding to the player vehicle, pedestrians, and leading cars with realistic brake-dive pitch (`rotation.x`), brake taillight surge, `car_brake` / `traffic_horn` events, and `isBlocked(x, z, r)` collision query. |

---

## 2. 10-Line Integration (Any Three.js Scene) / 十分钟接入任意 Three.js 场景

```js
import { mercerVehicle } from '../client/world/mercer-vehicle.js';
import { createPlayerVehicle } from '../client/world/player-vehicle.js';
import { createStreetTraffic } from '../client/world/street-traffic.js';

const traffic = createStreetTraffic(streetRoot, { onEvent: e => console.log(e.type) });
scene.add(traffic.root);

const car = createPlayerVehicle({
  scene,
  model: mercerVehicle(streetRoot, 'veh_coupe_crimson_east'),
  start: { x: -3.6, y: -0.16, z: -1.0, yaw: Math.PI },
  floorAt: (x, z) => walking.floorAt(x, z),
  blocked: (p, r) => walking.blocks(p, r, 1.3) || traffic.isBlocked(p.x, p.z, r),
  isDrivable: (p, r) => Math.abs(p.x) + r <= 5.75 && p.z >= -34 && p.z <= 9,
});

// Per-frame:
car.tick(dt, { throttle, steer, brake, playerPosition });
traffic.step(dt, car.dynamicEntity(), [playerPosition]);
```

---

## 3. Controls & Safety Guards / 操控与防卡死保护

| Key / Input | Action (EN) | 动作（中文） | Guard / Details |
| --- | --- | --- | --- |
| `E` | Board / Exit coupe | 上车 / 下车 | Boards within `3.75 m` (`|ΔY| ≤ 0.85 m`). Blocks exit while `|speed| > 1.6 m/s` (`blockedReason: 'speed'`). Tests 12 lateral/longitudinal door offsets against `floorAt`, `blocked`, and residents (`blockedReason: 'door'` if all blocked). |
| `W` / `S` or `↑` / `↓` | Accelerate / Reverse | 加速 / 倒车 | Top forward speed `9.1 m/s`, reverse `3.45 m/s`, coasting deceleration `2.15 m/s²`. |
| `A` / `D` or `←` / `→` | Steer Left / Right | 左转 / 右转 | Speed-coupled yaw rate (`min(1.55, |speed| * 0.47)`), automatically reversing steering direction in reverse gear. |
| `Space` | Handbrake | 手刹急停 | `14.5 m/s²` deceleration + taillight emissive boost (`2.35`). |
| `L` | Toggle Headlights | 开关大灯 | Toggles `SpotLight` (`intensity: 26`, `distance: 19 m`) + headlight emissive (`2.6`). |
| `H` | Dual-Tone Horn | 双音鸣笛 | `0.35 s` cooldown; plays `318 Hz + 405 Hz` triangle oscillators via Web Audio API and emits `{ type: 'horn_honk', sourceId: 'player-car' }`. |

---

## 4. Two-Way Traffic Yielding & Brake-Dive Physics / 双向车流让行与急刹点头

1. **Zero-Navmesh Lane Loop**: 6 cars (yellow NYC taxis, dark sedans, crimson coupes) circulate along opposite lanes (`x = -1.7 m` southbound, `x = +1.7 m` northbound) wrapping seamlessly across `z ∈ [-70, 11]`.
2. **Multi-Factor Gap Solver**: Each frame, every traffic vehicle computes the shortest forward gap across:
   - The player vehicle's rotated oriented bounding projection (`yaw`, `width`, `length`);
   - All live pedestrians (`walkPose` when on foot, plus NPCs such as Alex);
   - Leading same-lane vehicles (propagating jam/hard-braking states upstream);
   - Crosswalk stop lines (`z = -21`, `z = 5`) during red-light phases (`clock % 18 > 13`), synchronized with street `emissive_traffic_red` / `emissive_traffic_green` materials.
3. **Brake-Dive Pitch & Events**: When a live obstacle forces sudden deceleration, the car triggers a nose-dive pitch impulse (`brakeDive = 0.088 rad`, smoothly damped on `rotation.x`), surges brake taillights (`emissiveIntensity = 3.2`), emits `car_brake`, and if jammed for `≥ 0.8 s`, periodically emits `traffic_horn`.

---

## 5. Lifecycle & Teardown / 生命周期与资源释放

- Always call `car.forceExit()` and hide the vehicle root when switching away from Walk & Play mode so driving keys (`WASD`, `Space`, `E`, `L`, `H`) never leak into Lighting, Slots, or Inspector modes.
- Call `car.dispose()` and `traffic.dispose()` on teardown: they cleanly dispose cloned lamp materials, highlight geometries, `SpotLight` instances, and the Web Audio `AudioContext` without touching shared `.glb` body geometries owned by the street module.
