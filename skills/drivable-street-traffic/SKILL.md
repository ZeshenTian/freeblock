---
name: drivable-street-traffic
description: Add a third-person drivable vehicle (safe boarding/exiting, multi-sample OBB collision, SpotLight headlights, Web Audio dual-tone horn) and yielding two-way AI street traffic with traffic-light sync and brake-dive pitch to any Three.js WebGPU/WebGL scene. Trigger when adding drivable cars, GTA-style street traffic, vehicle enter/exit safety checks, or car headlights/horn feedback in Three.js.
license: MIT
---

# Drivable Coupe & Yielding Two-Way Street Traffic (Three.js WebGPU / WebGL)

Drop **GTA-style vehicle boarding & driving** (`E` board/exit, `WASD`, `Space` handbrake, `L` `SpotLight` headlights, `H` dual-tone Web Audio horn) and **6-car two-way yielding street traffic** (red/green traffic light sync, pedestrian/car yielding, sudden-brake nose-dive pitch, and brake taillight surge) into any Three.js scene with zero UI coupling.

## Reusable Modules in This Repo

- `client/world/mercer-vehicle.js` (`mercerVehicle`) — Clones named vehicle meshes from an existing street `.glb` (or synthesizes a clean fallback coupe), normalizes orientation to `+Z` forward, and clones only lamp emissive materials so GPU geometry buffers stay shared.
- `client/world/player-vehicle.js` (`createPlayerVehicle`) — Full player-drivable car controller with substepped 3-point collision checks, high-speed exit lock, 12-candidate safe door exit search, approach beacon/perimeter highlight, `SpotLight` headlights, and procedural dual-tone Web Audio horn.
- `client/world/street-traffic.js` (`createStreetTraffic`) — Two-way 6-car lane loop with OBB player-car yielding, pedestrian yielding, red/green signal lamp sync, brake-dive pitch animation (`rotation.x`), `car_brake` / `traffic_horn` callbacks, and `isBlocked(x, z, radius)` collision checks.

## 10-Line Integration (Any Three.js Scene)

```js
import { mercerVehicle } from './client/world/mercer-vehicle.js';
import { createPlayerVehicle } from './client/world/player-vehicle.js';
import { createStreetTraffic } from './client/world/street-traffic.js';

const traffic = createStreetTraffic(streetRoot, { onEvent: e => console.log(e) });
scene.add(traffic.root);
const car = createPlayerVehicle({
  scene, model: mercerVehicle(streetRoot), start: { x: -3.6, y: -0.16, z: -1, yaw: Math.PI },
  floorAt: (x, z) => walking.floorAt(x, z),
  blocked: (p, r) => walking.blocks(p, r, 1.3) || traffic.isBlocked(p.x, p.z, r),
  isDrivable: (p, r) => Math.abs(p.x) + r <= 5.75 && p.z >= -34 && p.z <= 9,
});
// Per-frame: car.tick(dt, { throttle, steer, brake, playerPosition }); traffic.step(dt, car.dynamicEntity(), [playerPosition]);
```

## Architecture Blueprint

1. **Share Vehicle Geometry, Clone Only Lamp Materials**:
   - Cloning `.glb` vehicle templates without cloning `emissive_car_headlight` and `emissive_car_taillight` causes every car on the street to flash brake lights simultaneously. Clone only the two emissive lamp materials per car instance while keeping body geometries and textures shared with the loaded street.
2. **Substepped 3-Point OBB Clearance**:
   - Sample `[-front, 0, +front]` along the car's heading at `dt` substeps (`≤ 0.16 m` per step) against `floorAt` (`|ΔY| ≤ 0.28 m`), `isDrivable`, static colliders, traffic `isBlocked`, and nearby residents. Never allow high-speed tunneling through curbs, cars, or pedestrians.
3. **Anti-Trap Safe Boarding & Exiting**:
   - Block exiting when `|speed| > 1.6 m/s` (`blockedReason: 'speed'`) so players must brake before stepping out.
   - When exiting, probe 12 ordered lateral/longitudinal door offsets (`door`, `wide`, `±0.85 m`, `far`, `±bumper`) against `floorAt`, `blocked`, and residents before placing the player back on foot—returning `blockedReason: 'door'` if boxed in.
4. **Two-Way Yielding & Brake-Dive Feel**:
   - Project the player vehicle's rotated `width`/`length` onto each traffic lane so diagonal blocks stop oncoming or following cars cleanly without clipping.
   - On sudden live-obstacle stops, inject a short pitch impulse (`rotation.x` nose-dive with `rotation.order = 'YXZ'`) and spike `tailMat.emissiveIntensity = 3.2` so yielding reads unmistakably even at 1080p chase distance.

## Non-Negotiable Engineering Guardrails

- **Isolate Driving & Walking Mode State**: While `car.driving` is true, disable first-person foot movement, pointer-look drag, and proximity shop-fixture prompts; on switching workspace modes or entering Ghost Mode (`G`), call `car.forceExit()` immediately.
- **Prevent `Space` Page Scroll & Guard Text Inputs**: Call `event.preventDefault()` on `Space` only while `car.driving` is true, and ignore `E`/`L`/`H`/`WASD` when focus is inside `<input>`, `<textarea>`, or `<select>`.
- **Exclude Vehicles from Static Nav/Physics Bakes**: Attach `playerVehicle` and `streetTraffic` under a dedicated group marked `userData.ciwNavigationExcluded = true` (outside static trimesh roots) so Rapier/BVH rebuilds never freeze dynamic cars in place.
- **Clean Disposal**: Call `car.dispose()` and `traffic.dispose()` on teardown to release `SpotLight`, highlight geometries, cloned lamp materials, and the Web Audio `AudioContext`.
