# TSL Shaders, Physical Curves & Real-GPU Verification Reference

Copy-ready Three.js (`r180+`, `three/webgpu` + `three/tsl`) recipes distilled from FreeBlock's standalone [`client/world/atmosphere-controller.js`](../../../client/world/atmosphere-controller.js).

---

## 1. Procedural Sky, Clouds & Crisp Full Moon (TSL)

```js
import {
  Fn, cameraPosition, float, mix, positionWorld, time, vec2, vec3, vec4,
} from 'three/tsl';

const tslHash2 = Fn(([p]) =>
  p.dot(vec2(127.1, 311.7)).sin().mul(43758.5453123).fract()
);

const tslValueNoise2 = Fn(([p]) => {
  const i = p.floor();
  const f = p.fract();
  const u = f.mul(f).mul(float(3.0).sub(f.mul(2.0)));
  return mix(
    mix(tslHash2(i), tslHash2(i.add(vec2(1, 0))), u.x),
    mix(tslHash2(i.add(vec2(0, 1))), tslHash2(i.add(vec2(1, 1))), u.x),
    u.y,
  );
});

const tslCloudFbm = Fn(([p]) =>
  tslValueNoise2(p).mul(0.54)
    .add(tslValueNoise2(p.mul(2.08).add(vec2(13.4, -7.1))).mul(0.30))
    .add(tslValueNoise2(p.mul(4.35).add(vec2(-5.2, 21.8))).mul(0.16))
);

// Inside MeshBasicNodeMaterial ({ side: BackSide, depthWrite: false, fog: false }):
const ray = positionWorld.sub(cameraPosition).normalize();
const up = ray.y.clamp(0.0, 1.0);
const sunClear = float(1.0).sub(uCloudCover.smoothstep(0.35, 0.92));

// Crisp circular full moon disk + tight lunar halo (avoids milky over-bright sky!)
const moonDot = ray.dot(uMoonDir).max(0);
const moonHalo = moonDot.pow(88.0).mul(0.28).add(moonDot.pow(320.0).mul(0.55));
const moonDisk = moonDot.smoothstep(0.9985, 0.9992).mul(3.2);
const moonRgb = uMoonColor.mul(moonHalo.add(moonDisk)).mul(uMoonStrength).mul(sunClear);

// Projected drifting cloud canopy
const cloudUv = ray.xz.div(up.add(0.18)).mul(0.55).add(vec2(time.mul(0.012), time.mul(0.005)));
const cloudNoise = tslCloudFbm(cloudUv);
const cloudThresh = float(0.92).sub(uCloudCover.mul(0.82));
const cloudDensity = cloudNoise
  .smoothstep(cloudThresh.sub(0.22), cloudThresh.add(0.24))
  .mul(uCloudCover.smoothstep(0.02, 0.30))
  .mul(up.smoothstep(0.02, 0.22));
```

---

## 2. Soft Dry-Shelter SDF Mask (Overpasses, Awnings, Bus Shelters)

```js
function buildShelterMaskNode(pXZ, shelters) {
  let exposed = float(1.0);
  for (const r of shelters) {
    const cx = (r.minX + r.maxX) * 0.5;
    const cz = (r.minZ + r.maxZ) * 0.5;
    const hx = (r.maxX - r.minX) * 0.5;
    const hz = (r.maxZ - r.minZ) * 0.5;
    const d = pXZ.sub(vec2(cx, cz)).abs().sub(vec2(hx, hz)).max(vec2(0, 0)).length();
    // 0.72 m soft wind-blown feather avoids artificial hard cutoff lines!
    exposed = exposed.min(d.smoothstep(0.0, 0.72));
  }
  return exposed;
}
```

---

## 3. Planar Wet Reflection + Rain Ripples + Slushy Tire-Rut Snow + AgX-Safe Neon Bounce

### Mirror Camera Setup (0.5× HalfFloat RenderTarget)

```js
mirrorCam.layers.set(REFLECTION_LAYER); // macro silhouettes only (sky, facades, signs, overpass)
mirrorCam.coordinateSystem = camera.coordinateSystem;
mirrorCam.position.copy(camera.position);
mirrorCam.position.y = 2 * planeY - camera.position.y;
camera.getWorldDirection(tmpDir);
tmpDir.y *= -1;
tmpUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
tmpUp.y *= -1;
mirrorCam.up.copy(tmpUp);
mirrorCam.lookAt(tmpDir.add(mirrorCam.position));
mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
```

### Key TSL Road Shader Formulas

```js
// 1. Suppress wetness/puddles as snow freezes over the asphalt:
const snowSuppress = float(1.0).sub(uSnowAccum.smoothstep(0.25, 0.85));
const localWet = uWetness.mul(shelterExposure.mul(0.86).add(0.14)).mul(snowSuppress.mul(0.75).add(0.25));

// 2. Realistic road snow: drifts along curb gutters (+gutter), dark slushy tire ruts (-rut):
const snowNoise = noiseMid.mul(0.42).add(basin.mul(0.32)).add(gutter.mul(0.42)).sub(rut.mul(0.48));
const snowThresh = float(1.06).sub(uSnowAccum.mul(1.18));
const snowCoverage = snowNoise.smoothstep(snowThresh.sub(0.20), snowThresh.add(0.22))
  .mul(uSnowAccum.smoothstep(0.02, 0.28))
  .mul(shelterExposure)
  .clamp(0, 0.86);

// 3. Concentric raindrop ripples in open puddles:
const cells = pXZ.mul(1.85);
const cell = cells.floor();
const seed = cell.dot(vec2(127.1, 311.7)).sin().mul(43758.5453).fract();
const age = time.mul(seed.mul(0.35).add(0.55)).add(seed).fract();
const xy = cells.fract().sub(0.5).add(vec2(seed.sub(0.5), seed.mul(7.13).fract().sub(0.5)).mul(0.2));
const radius = xy.length().max(0.001);
const front = radius.sub(age.mul(0.38));
const ripple = front.mul(96).cos().mul(front.abs().mul(-26).exp())
  .mul(age.oneMinus()).mul(age.smoothstep(0.0, 0.12))
  .mul(puddleMask).mul(uRainIntensity).mul(shelterExposure).mul(0.026);

// 4. CRITICAL WebGPU planar reflection UV: use screenUV.flipX() (NOT 1 - screenUV.y!):
const rUv = screenUV
  .flipX()
  .add(vec2(slope.x, slope.y).mul(vec2(0.028, 0.018)))
  .clamp(0.002, 0.998);

// 5. AgX chroma-preserving neon bounce soft compression (prevents milky white centers!):
const rawNeon = storeSpill.add(barSpill).add(bankSpill).add(violetSpill).add(emeraldSpill);
const neonEmissive = rawNeon.div(rawNeon.mul(0.55).add(1.0)).mul(1.22);
```

---

## 4. Synchronized Electrical Neon Flicker & Faint Twinkling Sparks

```js
// Low end (0..0.35): subtle scattered twinkling city sparks
function evalSparkFlicker(t, phase) {
  const slow = 0.55 + 0.45 * Math.sin(t * 2.4 + phase * 6.28);
  const pulse = Math.pow(Math.max(0, Math.sin(t * 5.2 + phase * 11.3)), 4) * 0.35;
  return 0.45 + 0.55 * slow + pulse;
}

// High end (0.58..1.0): organic ballast hum + dip + surge (zero harsh strobe)
function evalNeonTubeFlicker(t, phase, strength) {
  if (strength <= 0.001) return 1.0;
  const hum = 1.0 + Math.sin(t * 19.0 + phase * 9.1) * 0.14 * strength;
  const wave = Math.sin(t * 8.2 + phase * 4.7) * Math.sin(t * 15.3 + phase * 17.3);
  const dip = wave > 0.52 ? -0.52 * strength : (wave < -0.58 ? 0.42 * strength : 0.0);
  const breathe = Math.sin(t * 4.2 + phase * 3.1) * 0.18 * strength;
  return Math.max(0.28, hum + dip + breathe);
}
```

Feed the **same** `barFlk` / `storeFlk` / `violetFlk` values into:
1. Emissive material `emissiveIntensity` (with pure spectral target lerp in neon mode),
2. Matching `PointLight.intensity` (never `.visible`), and
3. Road TSL uniforms `uBarFlicker` / `uStoreFlicker` / `uVioletFlicker`.

---

## 5. Continuous Weather Crossfade Curve (`weatherLevel ∈ [0..1]`)

```js
const dampT = MathUtils.smoothstep(v, 0.04, 0.32);
const rainIn = MathUtils.smoothstep(v, 0.22, 0.56);
const rainOut = 1.0 - MathUtils.smoothstep(v, 0.58, 0.76);
const rainIntensity = rainIn * rainOut;

const snowIntensity = MathUtils.smoothstep(v, 0.58, 0.84);
const snowAccum = MathUtils.smoothstep(v, 0.64, 0.98);
const wetness = dampT * (1.0 - snowAccum * 0.62);
const puddleStrength = MathUtils.smoothstep(v, 0.14, 0.52) * (1.0 - snowAccum * 0.78);
```

---

## 6. Headless Hardware WebGPU Capture Checklist

```js
const browser = await chromium.launch({
  headless: true,
  args: [
    '--headless=new',
    '--use-gl=angle',
    '--use-angle=metal',       // macOS Metal; use --use-angle=vulkan on Linux/Windows
    '--enable-webgl',
    '--enable-unsafe-webgpu',
    '--ignore-gpu-blocklist',
  ],
});
// 1. Prevent external font/icon CDNs from stalling domcontentloaded:
await page.route('https://**', r => r.abort());
// 2. Serve from http://127.0.0.1 (secure context required for navigator.gpu).
// 3. Warm up async WebGPU pipeline compilation across 2 spaced frames before baseline captures:
await page.evaluate(() => { debug.setManualClock(true); atmo.dragLight(0, 0.5, 'nightlight'); debug.stepFrame(1 / 30); });
await page.waitForTimeout(160);
await page.evaluate(() => debug.stepFrame(1 / 30));
await page.waitForTimeout(120);
```
