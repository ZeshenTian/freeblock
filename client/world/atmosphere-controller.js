// FreeBlock Day 3 — Real-Time Drag-to-Light & Continuous 24h Atmosphere Engine.
// Zero-allocation live TSL uniforms for continuous sunlight, moonlight, neon sweep,
// wet asphalt planar reflections, raindrop ripples, and emissive/interior sync.
// Works seamlessly on both WebGPU and WebGL2 backends via Three.js TSL.

import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  Color,
  DataTexture,
  DataUtils,
  DirectionalLight,
  DoubleSide,
  EquirectangularReflectionMapping,
  FogExp2,
  Group,
  HalfFloatType,
  HemisphereLight,
  InstancedMesh,
  LinearFilter,
  LinearSRGBColorSpace,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PointLight,
  RenderTarget,
  RepeatWrapping,
  RGBAFormat,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import {
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  PMREMGenerator,
} from 'three/webgpu';
import {
  cameraPosition,
  color,
  float,
  mix,
  normalMap,
  output,
  pmremTexture,
  positionWorld,
  screenSize,
  screenUV,
  texture,
  time,
  transformNormalToView,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';

export const REFLECTION_LAYER = 2;
const REFLECTION_SCALE = 0.5;

const DEFAULT_DRY_SHELTERS = [
  { id: 'overpass_main_deck', minX: -14.0, maxX: 14.0, minZ: -38.8, maxZ: -30.8 },
  { id: 'awning_afterglow', minX: 6.8, maxX: 9.2, minZ: -7.0, maxZ: 1.6 },
  { id: 'awning_grocer_west', minX: -9.2, maxX: -6.7, minZ: -31.5, maxZ: -17.6 },
  { id: 'awning_laundry_east', minX: 6.8, maxX: 9.2, minZ: -31.5, maxZ: -12.0 },
  { id: 'bus_shelter_west', minX: -7.3, maxX: -5.3, minZ: -18.2, maxZ: -13.6 },
];

export const ATMOSPHERE_PRESETS = {
  golden_hour: {
    id: 'golden_hour',
    labelEn: 'Golden Hour',
    labelZh: '黄金落日',
    timeOfDay: 17.55,
    lightMode: 'sun',
    manualLightAngle: true,
    sunAzimuthDeg: 118,
    sunElevationDeg: 21,
    wetness: 0.06,
    puddleStrength: 0.0,
    neonIntensity: 0.28,
    neonHueShift: 0.0,
    rainIntensity: 0.0,
    moonIntensity: 0.0,
    exposure: 1.06,
    fogDensity: 0.0020,
  },
  clear_day: {
    id: 'clear_day',
    labelEn: 'Clear Day',
    labelZh: '晴朗正午',
    timeOfDay: 12.6,
    lightMode: 'sun',
    manualLightAngle: true,
    sunAzimuthDeg: 142,
    sunElevationDeg: 58,
    wetness: 0.0,
    puddleStrength: 0.0,
    neonIntensity: 0.06,
    neonHueShift: 0.0,
    rainIntensity: 0.0,
    moonIntensity: 0.0,
    exposure: 1.02,
    fogDensity: 0.0010,
  },
  cyber_dusk: {
    id: 'cyber_dusk',
    labelEn: 'Cyber Dusk',
    labelZh: '赛博暮色',
    timeOfDay: 19.35,
    lightMode: 'neon',
    manualLightAngle: false,
    wetness: 0.90,
    puddleStrength: 0.86,
    neonIntensity: 1.32,
    neonHueShift: 0.0,
    rainIntensity: 0.0,
    moonIntensity: 0.40,
    exposure: 1.06,
    fogDensity: 0.0028,
  },
  neon_rain: {
    id: 'neon_rain',
    labelEn: 'Neon Rain',
    labelZh: '霓虹雨夜',
    timeOfDay: 22.6,
    lightMode: 'neon',
    manualLightAngle: false,
    wetness: 0.96,
    puddleStrength: 0.95,
    neonIntensity: 1.62,
    neonHueShift: 0.0,
    rainIntensity: 0.78,
    moonIntensity: 0.28,
    exposure: 1.05,
    fogDensity: 0.0036,
  },
  moonlight: {
    id: 'moonlight',
    labelEn: 'Moonlight',
    labelZh: '清冷月夜',
    timeOfDay: 23.4,
    lightMode: 'moon',
    manualLightAngle: true,
    sunAzimuthDeg: -124,
    sunElevationDeg: 28,
    wetness: 0.78,
    puddleStrength: 0.72,
    neonIntensity: 0.36,
    neonHueShift: 0.0,
    rainIntensity: 0.0,
    moonIntensity: 2.35,
    exposure: 1.02,
    fogDensity: 0.0024,
  },
};

// 8 cyclic 24-hour keyframes with dramatic cinema contrast:
// deep cobalt pre-dawn -> rose-gold sunrise -> crisp high noon -> fiery golden hour -> cyber dusk -> dark neon midnight.
const DAY_KEYFRAMES = [
  {
    hour: 0.0,
    skyZenith: '#020612',
    skyHorizon: '#0a1228',
    skyGlow: '#1b2c5e',
    skyGlowStrength: 0.28,
    sunColor: '#78a8ff',
    sunIntensity: 0.55,
    sunElevation: 28,
    sunAzimuth: -122,
    hemiSky: '#111e42',
    hemiGround: '#070610',
    hemiIntensity: 0.11,
    envBlend: 1.0,
    envIntensity: 0.18,
    fogColor: '#091024',
    fogDensity: 0.0034,
    exposure: 1.04,
    nightFactor: 1.0,
    neonAuto: 1.55,
    wetAuto: 0.95,
    puddleAuto: 0.92,
    sunDisk: 0.0,
    moonDisk: 1.05,
    stars: 0.95,
  },
  {
    hour: 5.25,
    skyZenith: '#050d28',
    skyHorizon: '#18244d',
    skyGlow: '#b85674',
    skyGlowStrength: 0.55,
    sunColor: '#8e9ce6',
    sunIntensity: 0.42,
    sunElevation: 8,
    sunAzimuth: -148,
    hemiSky: '#1c2b5c',
    hemiGround: '#0c0b16',
    hemiIntensity: 0.13,
    envBlend: 0.94,
    envIntensity: 0.19,
    fogColor: '#131b38',
    fogDensity: 0.0030,
    exposure: 1.00,
    nightFactor: 0.92,
    neonAuto: 1.05,
    wetAuto: 0.58,
    puddleAuto: 0.44,
    sunDisk: 0.10,
    moonDisk: 0.35,
    stars: 0.50,
  },
  {
    hour: 7.0,
    skyZenith: '#2052a2',
    skyHorizon: '#f0a67e',
    skyGlow: '#ff7e3a',
    skyGlowStrength: 1.35,
    sunColor: '#ff9648',
    sunIntensity: 4.4,
    sunElevation: 18,
    sunAzimuth: -124,
    hemiSky: '#789ed8',
    hemiGround: '#3e2d24',
    hemiIntensity: 0.34,
    envBlend: 0.28,
    envIntensity: 0.42,
    fogColor: '#d99a78',
    fogDensity: 0.0022,
    exposure: 1.05,
    nightFactor: 0.24,
    neonAuto: 0.32,
    wetAuto: 0.14,
    puddleAuto: 0.06,
    sunDisk: 0.95,
    moonDisk: 0.0,
    stars: 0.0,
  },
  {
    hour: 10.0,
    skyZenith: '#1e68cc',
    skyHorizon: '#bdddf7',
    skyGlow: '#ffe6be',
    skyGlowStrength: 0.42,
    sunColor: '#ffefd6',
    sunIntensity: 5.2,
    sunElevation: 44,
    sunAzimuth: -138,
    hemiSky: '#98cbff',
    hemiGround: '#544a42',
    hemiIntensity: 0.50,
    envBlend: 0.0,
    envIntensity: 0.55,
    fogColor: '#bad6ee',
    fogDensity: 0.0012,
    exposure: 1.03,
    nightFactor: 0.02,
    neonAuto: 0.08,
    wetAuto: 0.0,
    puddleAuto: 0.0,
    sunDisk: 0.82,
    moonDisk: 0.0,
    stars: 0.0,
  },
  {
    hour: 13.0,
    skyZenith: '#165cc8',
    skyHorizon: '#cde5fa',
    skyGlow: '#fff4de',
    skyGlowStrength: 0.26,
    sunColor: '#fff8ec',
    sunIntensity: 5.6,
    sunElevation: 62,
    sunAzimuth: 146,
    hemiSky: '#a8d5ff',
    hemiGround: '#5c554c',
    hemiIntensity: 0.56,
    envBlend: 0.0,
    envIntensity: 0.58,
    fogColor: '#c4ddf2',
    fogDensity: 0.0009,
    exposure: 1.02,
    nightFactor: 0.0,
    neonAuto: 0.05,
    wetAuto: 0.0,
    puddleAuto: 0.0,
    sunDisk: 0.72,
    moonDisk: 0.0,
    stars: 0.0,
  },
  {
    hour: 17.4,
    skyZenith: '#2458a8',
    skyHorizon: '#f2b068',
    skyGlow: '#ff7e28',
    skyGlowStrength: 1.48,
    sunColor: '#ffa23e',
    sunIntensity: 6.2,
    sunElevation: 20,
    sunAzimuth: 118,
    hemiSky: '#729ad4',
    hemiGround: '#402a1a',
    hemiIntensity: 0.30,
    envBlend: 0.28,
    envIntensity: 0.40,
    fogColor: '#dc9f6c',
    fogDensity: 0.0022,
    exposure: 1.06,
    nightFactor: 0.22,
    neonAuto: 0.36,
    wetAuto: 0.10,
    puddleAuto: 0.04,
    sunDisk: 1.05,
    moonDisk: 0.0,
    stars: 0.0,
  },
  {
    hour: 19.35,
    skyZenith: '#081e5c',
    skyHorizon: '#3a2b5c',
    skyGlow: '#f97e42',
    skyGlowStrength: 1.24,
    sunColor: '#8c9ce8',
    sunIntensity: 0.72,
    sunElevation: 10,
    sunAzimuth: 18,
    hemiSky: '#1e3268',
    hemiGround: '#110c1c',
    hemiIntensity: 0.16,
    envBlend: 0.92,
    envIntensity: 0.24,
    fogColor: '#192040',
    fogDensity: 0.0028,
    exposure: 1.06,
    nightFactor: 0.88,
    neonAuto: 1.32,
    wetAuto: 0.88,
    puddleAuto: 0.84,
    sunDisk: 0.18,
    moonDisk: 0.35,
    stars: 0.40,
  },
  {
    hour: 21.75,
    skyZenith: '#030818',
    skyHorizon: '#0d1632',
    skyGlow: '#293568',
    skyGlowStrength: 0.36,
    sunColor: '#7aa8ff',
    sunIntensity: 0.58,
    sunElevation: 26,
    sunAzimuth: -116,
    hemiSky: '#132148',
    hemiGround: '#080712',
    hemiIntensity: 0.12,
    envBlend: 1.0,
    envIntensity: 0.19,
    fogColor: '#0b1228',
    fogDensity: 0.0034,
    exposure: 1.05,
    nightFactor: 1.0,
    neonAuto: 1.56,
    wetAuto: 0.96,
    puddleAuto: 0.94,
    sunDisk: 0.0,
    moonDisk: 0.98,
    stars: 0.92,
  },
];

function hashN(n) {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function buildHdrEnv(renderer, mood) {
  const width = 512;
  const height = 256;
  const pixels = new Uint16Array(width * height * 4);
  const half = DataUtils.toHalfFloat;
  const halfOne = half(1);

  for (let x = 0; x < width; x++) {
    const u = (x + 0.5) / width;
    const angle = u * Math.PI * 2;
    const block = Math.floor(u * 24);
    const f = u * 24 - block;
    const sunBand = Math.pow(Math.max(0, Math.cos(angle - 0.6)), 4);
    const signTint = [
      [1.0, 0.16, 0.58],
      [0.10, 0.92, 1.0],
      [1.0, 0.66, 0.22],
    ][block % 3];

    for (let y = 0; y < height; y++) {
      const elev = (y + 0.5) / height - 0.5;
      const above = Math.abs(elev);
      let r;
      let g;
      let b;

      if (mood === 'day') {
        if (elev >= 0) {
          const horizon = Math.exp(-4.6 * elev);
          r = 0.42 + 0.56 * horizon + 0.96 * sunBand * horizon;
          g = 0.60 + 0.38 * horizon + 0.68 * sunBand * horizon;
          b = 0.96 + 0.10 * horizon + 0.28 * sunBand * horizon;
        } else {
          r = 0.25;
          g = 0.23;
          b = 0.22;
        }
      } else {
        const cornice = 0.16 + hashN(block + 19) * 0.16;
        if (above > cornice) {
          const horizon = Math.exp(-5.0 * above);
          r = 0.08 + 1.05 * sunBand * horizon;
          g = 0.13 + 0.44 * sunBand * horizon;
          b = 0.42 + 0.34 * horizon;
        } else {
          const base = 0.045 + 0.04 * hashN(block + 7);
          r = base * 0.85;
          g = base;
          b = base * 1.32;
          if (above < 0.095 && f > 0.10 && f < 0.90) {
            r += signTint[0] * 2.15;
            g += signTint[1] * 2.15;
            b += signTint[2] * 2.15;
          }
        }
        if (elev < 0) {
          const road = 0.10 + 0.24 * Math.exp(elev * 14);
          r *= road;
          g *= road;
          b *= road;
        }
      }

      const idx = (y * width + x) * 4;
      pixels[idx] = half(r);
      pixels[idx + 1] = half(g);
      pixels[idx + 2] = half(b);
      pixels[idx + 3] = halfOne;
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
  rt.texture.name = `FreeBlock ${mood} HDR IBL`;
  pmrem.dispose();
  eq.dispose();
  return rt;
}

function createStreetDrainageMap() {
  const resX = 256;
  const resZ = 512;
  const data = new Uint8Array(resX * resZ * 4);

  const smooth = (lo, hi, v) => {
    const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
    return t * t * (3 - 2 * t);
  };
  const hash2 = (ix, iz) => {
    let n = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 0xffffffff;
  };
  const vnoise = (x, z) => {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const u = smooth(0, 1, x - ix);
    const v = smooth(0, 1, z - iz);
    const a = hash2(ix, iz);
    const b = hash2(ix + 1, iz);
    const c = hash2(ix, iz + 1);
    const d = hash2(ix + 1, iz + 1);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  };

  for (let row = 0; row < resZ; row++) {
    const z = -115 + ((row + 0.5) / resZ) * 135;
    for (let col = 0; col < resX; col++) {
      const x = -16 + ((col + 0.5) / resX) * 34;

      const macro = vnoise(x * 0.22 + 11.2, z * 0.18 - 5.7);
      const mid = vnoise(x * 0.62 - 4.3, z * 0.56 + 18.1);
      const fine = vnoise(x * 1.55 + 2.1, z * 1.48 - 7.3);
      const micro = vnoise(x * 3.6 - 9.4, z * 3.4 + 4.2);
      const fbm = macro * 0.46 + mid * 0.28 + fine * 0.16 + micro * 0.10;

      const absX = Math.abs(x);
      const wheel = Math.min(Math.abs(absX - 1.55), Math.abs(absX - 3.65));
      const rut = 1 - smooth(0.14, 0.55, wheel);
      const gutter = 1 - smooth(0.05, 0.95, Math.abs(absX - 4.85));

      const warpX = x + (mid - 0.5) * 3.2 + (fine - 0.5) * 1.4;
      const warpZ = z + (macro - 0.5) * 4.0 + (fine - 0.5) * 1.7;
      const low1 = (1 - smooth(0.22, 1.38, Math.hypot((warpX - 2.3) / 2.2, (warpZ + 2.8) / 4.2))) * 0.36;
      const low2 = (1 - smooth(0.22, 1.34, Math.hypot((warpX + 2.4) / 2.1, (warpZ + 1.4) / 3.8))) * 0.34;
      const low3 = (1 - smooth(0.25, 1.35, Math.hypot((warpX - 0.4) / 2.6, (warpZ + 13.5) / 5.2))) * 0.30;

      const basin = Math.min(1, fbm * 0.62 + gutter * 0.24 + rut * 0.14 + low1 + low2 + low3);
      const idx = (row * resX + col) * 4;
      data[idx] = Math.round(basin * 255);
      data[idx + 1] = Math.round(rut * 255);
      data[idx + 2] = Math.round(gutter * 255);
      data[idx + 3] = Math.round(mid * 255);
    }
  }

  const tex = new DataTexture(data, resX, resZ);
  tex.name = 'FreeBlock drainage/puddle profile';
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function buildShelterMaskNode(pXZ, shelters) {
  let exposed = float(1);
  for (const r of shelters) {
    const cx = (r.minX + r.maxX) * 0.5;
    const cz = (r.minZ + r.maxZ) * 0.5;
    const hx = (r.maxX - r.minX) * 0.5;
    const hz = (r.maxZ - r.minZ) * 0.5;
    const d = pXZ.sub(vec2(cx, cz)).abs().sub(vec2(hx, hz)).max(vec2(0, 0)).length();
    exposed = exposed.min(d.smoothstep(0.0, 0.72));
  }
  return exposed;
}

function sampleDayKeyframes(hours) {
  const h = ((hours % 24) + 24) % 24;
  let k0 = DAY_KEYFRAMES[DAY_KEYFRAMES.length - 1];
  let k1 = DAY_KEYFRAMES[0];
  let span = (k1.hour + 24) - k0.hour;
  let offset = h >= k0.hour ? h - k0.hour : h + 24 - k0.hour;

  for (let i = 0; i < DAY_KEYFRAMES.length - 1; i++) {
    const a = DAY_KEYFRAMES[i];
    const b = DAY_KEYFRAMES[i + 1];
    if (h >= a.hour && h <= b.hour) {
      k0 = a;
      k1 = b;
      span = b.hour - a.hour;
      offset = h - a.hour;
      break;
    }
  }
  const rawT = span > 0 ? offset / span : 0;
  // Smooth Hermite blend so time-lapse transitions never show linear kinks.
  const t = rawT * rawT * (3 - 2 * rawT);
  const lerp = (a, b) => a + (b - a) * t;
  const lerpCol = (c0, c1) => new Color(c0).lerp(new Color(c1), t);

  return {
    skyZenith: lerpCol(k0.skyZenith, k1.skyZenith),
    skyHorizon: lerpCol(k0.skyHorizon, k1.skyHorizon),
    skyGlow: lerpCol(k0.skyGlow, k1.skyGlow),
    skyGlowStrength: lerp(k0.skyGlowStrength, k1.skyGlowStrength),
    sunColor: lerpCol(k0.sunColor, k1.sunColor),
    sunIntensity: lerp(k0.sunIntensity, k1.sunIntensity),
    sunElevation: lerp(k0.sunElevation, k1.sunElevation),
    sunAzimuth: lerp(k0.sunAzimuth, k1.sunAzimuth),
    hemiSky: lerpCol(k0.hemiSky, k1.hemiSky),
    hemiGround: lerpCol(k0.hemiGround, k1.hemiGround),
    hemiIntensity: lerp(k0.hemiIntensity, k1.hemiIntensity),
    envBlend: lerp(k0.envBlend, k1.envBlend),
    envIntensity: lerp(k0.envIntensity, k1.envIntensity),
    fogColor: lerpCol(k0.fogColor, k1.fogColor),
    fogDensity: lerp(k0.fogDensity, k1.fogDensity),
    exposure: lerp(k0.exposure, k1.exposure),
    nightFactor: lerp(k0.nightFactor, k1.nightFactor),
    neonAuto: lerp(k0.neonAuto, k1.neonAuto),
    wetAuto: lerp(k0.wetAuto, k1.wetAuto),
    puddleAuto: lerp(k0.puddleAuto, k1.puddleAuto),
    sunDisk: lerp(k0.sunDisk, k1.sunDisk),
    moonDisk: lerp(k0.moonDisk, k1.moonDisk),
    stars: lerp(k0.stars, k1.stars),
  };
}

// Continuous cyberpunk neon palette along t in [0, 1] — strictly avoiding muddy yellow-green:
// Electric Cyan -> Royal Electric Blue -> Cyber Violet -> Hot Afterglow Magenta -> Neon Amber.
function sampleNeonPalette(t, target = new Color()) {
  const u = MathUtils.clamp(t, 0, 1);
  const stops = [
    new Color('#00e8ff'), // Electric cyan
    new Color('#2b68ff'), // Cobalt neon blue
    new Color('#9d38ff'), // Cyber violet
    new Color('#ff1e8a'), // Hot Afterglow magenta
    new Color('#ff6c24'), // Sunset neon coral-amber
  ];
  const scaled = u * 4;
  const idx = Math.min(3, Math.floor(scaled));
  const frac = scaled - idx;
  const s = frac * frac * (3 - 2 * frac);
  return target.copy(stops[idx]).lerp(stops[idx + 1], s);
}

export class AtmosphereController {
  constructor({ scene, renderer, shelters = DEFAULT_DRY_SHELTERS }) {
    this.scene = scene;
    this.renderer = renderer;
    this.shelters = shelters && shelters.length > 0 ? shelters : DEFAULT_DRY_SHELTERS;

    // Live TSL uniforms (updated in place with zero GPU allocations).
    this.uWetness = uniform(0.0);
    this.uPuddleStrength = uniform(0.0);
    this.uNeonGlow = uniform(0.08);
    this.uRainIntensity = uniform(0.0);
    this.uNightEnvBlend = uniform(0.0);
    this.uNightFactor = uniform(0.0);

    // Dynamic sky uniforms.
    this.uSkyZenith = uniform(new Color('#1d66cc'));
    this.uSkyHorizon = uniform(new Color('#cde5fa'));
    this.uSkyGlow = uniform(new Color('#ffe4b8'));
    this.uSkyGlowStrength = uniform(0.42);
    this.uSunDir = uniform(new Vector3(0.4, 0.7, -0.5).normalize());
    this.uSunDiskColor = uniform(new Color('#fff3d4'));
    this.uSunDiskStrength = uniform(0.8);
    this.uMoonDir = uniform(new Vector3(-0.35, 0.45, -0.82).normalize());
    this.uMoonColor = uniform(new Color('#b4d6ff'));
    this.uMoonStrength = uniform(0.0);
    this.uStarsStrength = uniform(0.0);

    // Live cursor-dragged 3D neon reflection & spill uniforms.
    this.uCursorLightPos = uniform(new Vector3(0, 3.2, -5.0));
    this.uCursorLightColor = uniform(new Color('#ff2a94'));
    this.uCursorLightStrength = uniform(0.0);
    this.uStoreNeonColor = uniform(new Color('#26f0ff'));
    this.uBarNeonColor = uniform(new Color('#ff2e93'));
    this.uBankNeonColor = uniform(new Color('#ffc268'));

    // Pre-baked dual HDR PMREM environments blended continuously in TSL.
    this.dayEnv = buildHdrEnv(renderer, 'day');
    this.duskEnv = buildHdrEnv(renderer, 'dusk');
    this.drainageMap = createStreetDrainageMap();

    // Planar reflection RT for wet street.
    this.reflectionTarget = new RenderTarget(1, 1, {
      type: HalfFloatType,
      depthBuffer: true,
      samples: 0,
    });
    this.reflectionTarget.texture.name = 'FreeBlock wet planar reflection';
    this.mirrorCam = new PerspectiveCamera();
    this.mirrorCam.layers.set(REFLECTION_LAYER);
    this.tmpDir = new Vector3();
    this.tmpUp = new Vector3();
    this.tmpSize = new Vector2();

    // Scene fog + blended HDR IBL.
    this.scene.background = new Color('#b8d4ee');
    this.scene.fog = new FogExp2('#c6dcf0', 0.0012);
    this.scene.environment = null;
    this.scene.environmentNode = mix(
      pmremTexture(this.dayEnv.texture),
      pmremTexture(this.duskEnv.texture),
      this.uNightEnvBlend,
    );
    this.scene.environmentIntensity = 0.56;

    // Main directional sun / moon shadow rig (2048x2048 crisp architectural shadows).
    this.sun = new DirectionalLight('#fff4e0', 5.0);
    this.sun.position.set(24, 34, 22);
    this.sun.target.position.set(0, 1.5, -14);
    this.sun.castShadow = true;
    this.sun.layers.enable(REFLECTION_LAYER);
    const sh = this.sun.shadow;
    sh.mapSize.set(2048, 2048);
    sh.bias = -0.00038;
    sh.normalBias = 0.026;
    sh.camera.left = -46;
    sh.camera.right = 46;
    sh.camera.top = 68;
    sh.camera.bottom = -68;
    sh.camera.near = 2;
    sh.camera.far = 210;
    sh.autoUpdate = false;
    sh.needsUpdate = true;

    this.hemi = new HemisphereLight('#98cbff', '#4b433c', 0.54);
    this.hemi.layers.enable(REFLECTION_LAYER);

    // Practical streetlamp & storefront pools (localized warm + neon contrast).
    this.lampPoolSpecs = [
      { pos: new Vector3(7.4, 2.75, -2.5), color: 0xff3da2, distance: 15, maxIntensity: 26, kind: 'bar' },
      { pos: new Vector3(-7.4, 2.65, -2.5), color: 0x3ef4ff, distance: 15, maxIntensity: 22, kind: 'store' },
      { pos: new Vector3(-7.2, 3.6, -12.0), color: 0xffc878, distance: 16, maxIntensity: 22, kind: 'bank' },
      { pos: new Vector3(6.4, 3.1, -13.2), color: 0xffe0a4, distance: 16, maxIntensity: 28, kind: 'lamp' },
      { pos: new Vector3(-3.4, 5.4, -14.5), color: 0xffba66, distance: 24, maxIntensity: 36, kind: 'lamp' },
      { pos: new Vector3(3.8, 5.4, -32.0), color: 0xffb85c, distance: 24, maxIntensity: 34, kind: 'lamp' },
    ];
    this.nightPoolLights = this.lampPoolSpecs.map(spec => {
      const pl = new PointLight(spec.color, 0, spec.distance, 1.85);
      pl.position.copy(spec.pos);
      return pl;
    });

    // Roaming interactive 3D neon lights (driven when dragging in neon mode!).
    this.cursorNeonKey = new PointLight('#ff2a94', 0, 26, 1.45);
    this.cursorNeonKey.position.set(0, 3.4, -5.0);
    this.cursorNeonFill = new PointLight('#00f0ff', 0, 22, 1.6);
    this.cursorNeonFill.position.set(0, 2.2, -13.0);

    // Dynamic TSL sky dome with real-time moving sun disk, moon glow, and night stars.
    this.skyDome = this._buildDynamicSkyDome();

    // Pre-allocated 3D rain streaks (opacity fades smoothly with uRainIntensity).
    this.rainGroup = new Group();
    this.rainGroup.name = 'FreeBlockRainParticles';
    this.rainGroup.userData.__ignoreStats = true;
    this.rainCount = 460;
    this.rainDrops = [];
    this.rainDummy = new Matrix4();
    this.rainMat = null;
    this.rainMesh = null;
    this._initRainSystem();

    this.scene.add(
      this.skyDome,
      this.sun,
      this.sun.target,
      this.hemi,
      ...this.nightPoolLights,
      this.cursorNeonKey,
      this.cursorNeonFill,
      this.rainGroup,
    );

    // Registries for emissive materials, interior lights, and upgraded wet road materials.
    this.trackedEmissives = new Map(); // material -> { baseColor, dayFactor, nightFactor, kind, owner }
    this.trackedInteriorLights = new Map(); // PointLight -> { baseIntensity, owner }
    this.upgradedMaterials = [];
    this.dioramaSuppressed = false;
    this.interiorExposureScale = { env: 1.0, hemi: 1.0, exposureOffset: 0.0 };

    // Authoritative continuous lookdev state.
    this.state = {
      preset: 'clear_day',
      lightMode: 'sun',
      timeOfDay: 12.6,
      manualLightAngle: false,
      sunAzimuthDeg: 18,
      sunElevationDeg: 65,
      wetness: 0.0,
      puddleStrength: 0.0,
      neonIntensity: 0.08,
      neonHueShift: 0.0,
      rainIntensity: 0.0,
      moonIntensity: 0.0,
      exposure: 1.03,
      fogDensity: 0.0012,
      autoFromClock: true,
      cursorNeonActive: false,
      cursorNormX: 0.5,
      cursorNormY: 0.45,
    };

    // Computed lighting target values (stored so interior exposure blending stays accurate).
    this.resolvedEnvIntensity = 0.56;
    this.resolvedHemiIntensity = 0.54;
    this.resolvedExposure = 1.03;

    this.applyPreset('clear_day');
  }

  _buildDynamicSkyDome() {
    const geom = new SphereGeometry(340, 48, 24);
    const mat = new MeshBasicNodeMaterial({
      side: BackSide,
      depthWrite: false,
      fog: false,
    });

    const ray = positionWorld.sub(cameraPosition).normalize();
    const up = ray.y.clamp(0, 1);
    const horizon = up.mul(-4.0).exp();

    // Base zenith <-> horizon sky gradient.
    const baseSky = mix(this.uSkyHorizon, this.uSkyZenith, up.pow(0.55));

    // Directional sunset / dawn horizon glow tracking the sun azimuth.
    const sunHorizDir = vec3(this.uSunDir.x, float(0.12), this.uSunDir.z).normalize();
    const glowAlign = ray.dot(sunHorizDir).max(0);
    const horizonGlow = this.uSkyGlow
      .mul(horizon.pow(1.22))
      .mul(glowAlign.pow(2.2).mul(0.76).add(0.24))
      .mul(this.uSkyGlowStrength);

    // Moving sun halo + crisp solar disk.
    const sunDot = ray.dot(this.uSunDir).max(0);
    const sunHalo = sunDot.pow(12.0).mul(0.55).add(sunDot.pow(72.0).mul(0.85));
    const sunCore = sunDot.pow(360.0).mul(2.8);
    const sunContribution = this.uSunDiskColor.mul(sunHalo.add(sunCore)).mul(this.uSunDiskStrength);

    // Moving silver-blue moon halo + crisp lunar disk.
    const moonDot = ray.dot(this.uMoonDir).max(0);
    const moonHalo = moonDot.pow(18.0).mul(0.32).add(moonDot.pow(90.0).mul(0.52));
    const moonCore = moonDot.pow(620.0).mul(2.4);
    const moonContribution = this.uMoonColor.mul(moonHalo.add(moonCore)).mul(this.uMoonStrength);

    // Subtle urban neon skyglow along low skyline at night.
    const urbanNeon = mix(this.uStoreNeonColor, this.uBarNeonColor, ray.x.mul(0.5).add(0.5).clamp(0, 1))
      .mul(horizon.pow(2.4))
      .mul(this.uNightFactor)
      .mul(this.uNeonGlow.clamp(0, 1.8))
      .mul(0.12);

    // Crisp subtle starfield high in the night sky (zero noisy shimmer).
    const starGrid = ray.mul(135.0);
    const starCell = starGrid.floor();
    const starHash = starCell.dot(vec3(127.1, 311.7, 74.7)).sin().mul(43758.5453).fract();
    const starPos = starGrid.fract().sub(0.5).length();
    const starDot = starPos.smoothstep(0.16, 0.02).mul(starHash.smoothstep(0.992, 0.999));
    const stars = vec3(0.82, 0.90, 1.0)
      .mul(starDot)
      .mul(up.smoothstep(0.16, 0.42))
      .mul(this.uStarsStrength)
      .mul(1.25);

    const finalRgb = baseSky
      .add(horizonGlow)
      .add(sunContribution)
      .add(moonContribution)
      .add(urbanNeon)
      .add(stars);
    mat.colorNode = vec4(finalRgb, 1);

    const mesh = new Mesh(geom, mat);
    mesh.name = 'FreeBlockDynamicSky';
    mesh.frustumCulled = false;
    mesh.renderOrder = -20;
    mesh.layers.enable(REFLECTION_LAYER);
    mesh.userData.__ignoreStats = true;
    return mesh;
  }

  _initRainSystem() {
    this.rainGroup.visible = false;
    const geo = new BoxGeometry(0.011, 0.56, 0.011);
    this.rainMat = new MeshBasicMaterial({
      color: 0xc4dcff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const inst = new InstancedMesh(geo, this.rainMat, this.rainCount);
    inst.frustumCulled = false;
    inst.userData.__ignoreStats = true;
    for (let i = 0; i < this.rainCount; i++) {
      const x = (Math.random() - 0.5) * 26;
      const y = Math.random() * 17;
      // Spawn raindrops in [-54, +4.0] so streaks never pass millimeters from the hero street camera lens.
      const z = 4.0 - Math.random() * 58;
      const speed = 13 + Math.random() * 6;
      this.rainDrops.push({ x, y, z, speed });
      this.rainDummy.makeTranslation(x, y, z);
      inst.setMatrixAt(i, this.rainDummy);
    }
    inst.instanceMatrix.needsUpdate = true;
    this.rainMesh = inst;
    this.rainGroup.add(inst);
  }

  _classifyEmissive(mat, owner) {
    const n = mat.name || '';
    const hasEmissive =
      n.startsWith('emissive_') ||
      n.startsWith('light_') ||
      /LED|OpalGlass|Screen|Glow|Numeral/i.test(n) ||
      (mat.emissive && (mat.emissive.r + mat.emissive.g + mat.emissive.b) > 0.02);
    if (!hasEmissive) return null;

    const baseColor = mat.emissive ? mat.emissive.clone() : new Color('#ffffff');
    const baseStr = Math.max(0.4, mat.emissiveIntensity || 1.0);

    if (n === 'emissive_street_lamp') return { baseColor, dayFactor: 0.14, nightFactor: 3.6, kind: 'lamp', owner };
    if (n === 'emissive_subway_globe') return { baseColor, dayFactor: 0.75, nightFactor: 3.8, kind: 'lamp', owner };
    if (n === 'emissive_subway_sign') return { baseColor, dayFactor: 0.35, nightFactor: 2.1, kind: 'neon_cyan', owner };
    if (n === 'emissive_traffic_red') return { baseColor, dayFactor: 2.0, nightFactor: 3.2, kind: 'static', owner };
    if (n === 'emissive_traffic_amber' || n === 'emissive_traffic_green') {
      return { baseColor, dayFactor: 0.0, nightFactor: 0.0, kind: 'off', owner };
    }
    if (n === 'emissive_ped_hand') return { baseColor, dayFactor: 1.4, nightFactor: 2.6, kind: 'static', owner };
    if (n === 'emissive_neon_cyan' || n === 'emissive_neon_247' || n === 'emissive_neon_cove_cyan' || n === 'emissive_sign_interior_cyan') {
      return { baseColor, dayFactor: 1.15, nightFactor: 4.2, kind: 'neon_cyan', owner };
    }
    if (n === 'emissive_neon_magenta' || n === 'emissive_sign_afterglow' || n === 'emissive_sign_afterglow_frame' || n === 'emissive_neon_cove_magenta' || n === 'emissive_bar_underglow') {
      return { baseColor, dayFactor: 1.25, nightFactor: 4.4, kind: 'neon_magenta', owner };
    }
    if (n === 'emissive_neon_amber' || n === 'emissive_backbar_led' || n === 'emissive_edison_bulb') {
      return { baseColor, dayFactor: 0.9, nightFactor: 3.6, kind: 'neon_amber', owner };
    }
    if (n === 'emissive_window_warm') return { baseColor, dayFactor: 0.06, nightFactor: 2.1, kind: 'window', owner };
    if (n.startsWith('emissive_skyline_')) return { baseColor, dayFactor: 0.03, nightFactor: 0.92, kind: 'skyline', owner };
    if (n.startsWith('emissive_sign_')) return { baseColor, dayFactor: 0.25, nightFactor: 2.6, kind: 'sign', owner };
    if (n.startsWith('light_') || /LED|OpalGlass/i.test(n)) {
      return { baseColor, dayFactor: baseStr * 0.55, nightFactor: Math.max(2.6, baseStr * 1.15), kind: 'interior', owner };
    }
    return { baseColor, dayFactor: Math.min(0.4, baseStr * 0.25), nightFactor: Math.max(1.8, baseStr * 1.2), kind: 'generic', owner };
  }

  _createDynamicWetSurfaceMaterial(src, isRoad) {
    const mat = new MeshStandardNodeMaterial({ metalness: 0.01 });
    mat.name = `${src.name}_dynamic_tsl`;

    const texUv = uv();
    const pXZ = positionWorld.xz;

    // Sample drainage/puddle profile texture across Mercer Ave (X: [-16..+18], Z: [-115..+20]).
    const drainUv = vec2(pXZ.x.add(16).div(34), pXZ.y.add(115).div(135)).clamp(0.002, 0.998);
    const field = texture(this.drainageMap, drainUv);

    const baseAlb = src.map ? texture(src.map, texUv).rgb : color(src.color);
    const baseRgh = src.roughnessMap ? texture(src.roughnessMap, texUv).g : float(src.roughness);

    const shelterExposure = buildShelterMaskNode(pXZ, this.shelters);
    const localWet = this.uWetness.mul(shelterExposure.mul(0.86).add(0.14));

    const basin = field.r;
    const rut = field.g;
    const gutter = field.b;
    const microBreakup = baseRgh.sub(0.5).mul(0.28);
    const noisyBasin = basin.add(microBreakup);
    const puddleEdge = float(0.75).sub(this.uPuddleStrength.mul(0.24));
    const puddleMask = isRoad
      ? noisyBasin.smoothstep(puddleEdge.sub(0.10), puddleEdge.add(0.14)).mul(this.uPuddleStrength).mul(shelterExposure)
      : noisyBasin.smoothstep(0.66, 0.88).mul(this.uPuddleStrength).mul(shelterExposure).mul(0.32);
    const dampHalo = noisyBasin.smoothstep(puddleEdge.sub(0.32), puddleEdge.add(0.06)).mul(localWet);

    // Sidewalk facade-contact & curb gutter AO darkening.
    const absX = pXZ.x.abs();
    const wallGrime = isRoad ? float(0) : absX.smoothstep(7.95, 8.85).mul(0.24);
    const curbGrime = isRoad ? float(0) : absX.smoothstep(5.85, 5.18).mul(0.18);
    const contactAO = float(1.0).sub(wallGrime).sub(curbGrime);

    // Rich dark charcoal wet asphalt contrast so mirror reflections & neon streaks look deep and photographic.
    const wetDarken = float(1.0)
      .sub(localWet.mul(isRoad ? 0.76 : 0.44))
      .sub(dampHalo.mul(isRoad ? 0.14 : 0.08))
      .max(0.11);
    const gutterDarken = isRoad ? float(1.0).sub(gutter.mul(0.28)).sub(rut.mul(0.15)) : float(1.0);
    const finalAlbedo = baseAlb.mul(wetDarken).mul(gutterDarken).mul(contactAO);
    mat.colorNode = finalAlbedo;

    const dryRough = baseRgh.mul(0.54).add(0.42);
    const dampRough = dryRough.sub(localWet.mul(0.48)).sub(rut.mul(localWet).mul(0.08)).max(0.14);
    const finalRough = mix(dampRough, float(0.022), puddleMask);
    mat.roughnessNode = finalRough;

    if (isRoad) {
      // Animated TSL concentric raindrop ripples in open-sky puddles.
      const cells = pXZ.mul(1.85);
      const cell = cells.floor();
      const seed = cell.dot(vec2(127.1, 311.7)).sin().mul(43758.5453).fract();
      const age = time.mul(seed.mul(0.35).add(0.55)).add(seed).fract();
      const xy = cells.fract().sub(0.5).add(vec2(seed.sub(0.5), seed.mul(7.13).fract().sub(0.5)).mul(0.2));
      const radius = xy.length().max(0.001);
      const front = radius.sub(age.mul(0.38));
      const ripple = front
        .mul(96)
        .cos()
        .mul(front.abs().mul(-26).exp())
        .mul(age.oneMinus())
        .mul(age.smoothstep(0.0, 0.12))
        .mul(puddleMask)
        .mul(this.uRainIntensity)
        .mul(shelterExposure)
        .mul(0.024);

      const nTex = src.normalMap ? texture(src.normalMap, texUv).rg.mul(2).sub(1) : vec2(0, 0);
      const slope = nTex.mul(puddleMask.oneMinus()).mul(0.66).add(xy.div(radius).mul(ripple));
      const wNorm = vec3(slope.x, 1, slope.y).normalize();
      mat.normalNode = transformNormalToView(wNorm);

      // 0.5x Planar reflection blended via Schlick Fresnel onto wet asphalt & mirror puddles.
      // Because mirrorCam flips both position.y and up.y, screenUV.flipX() aligns buildings & signs 1:1 vertically!
      const eye = cameraPosition.sub(positionWorld).normalize();
      const ndv = wNorm.dot(eye).clamp(0, 1);
      const schlick = ndv.oneMinus().pow(5).mul(0.94).add(0.06);
      const rUv = screenUV
        .flipX()
        .add(vec2(slope.x, slope.y).mul(vec2(0.028, 0.018)))
        .clamp(0.002, 0.998);
      const blurPx = finalRough.mul(finalRough).mul(30).add(0.4);
      const blur = vec2(blurPx.mul(0.75), blurPx).div(screenSize);
      const sRefl = (ox, oy) =>
        texture(this.reflectionTarget.texture, rUv.add(blur.mul(vec2(ox, oy))).clamp(0.001, 0.999)).rgb;
      const reflRgb = sRefl(0, 0)
        .mul(0.4)
        .add(sRefl(1, 0.5).add(sRefl(-1, -0.5)).mul(0.15))
        .add(sRefl(-0.4, 1).add(sRefl(0.4, -1)).mul(0.15));

      const waterFilm = localWet.mul(0.22).add(dampHalo.mul(0.24)).add(puddleMask.mul(0.48)).mul(localWet.smoothstep(0.08, 0.50));
      const reflWeight = schlick.mul(waterFilm).clamp(0, 0.78);
      const glints = reflRgb.mul(reflWeight);

      // Parameterized wet storefront neon reflections (24/7 cyan, Afterglow magenta, Bank warm brass).
      const neonVis = localWet.mul(this.uNeonGlow.smoothstep(0.18, 1.15));
      const wetBoost = puddleMask.mul(0.95).add(0.30);

      const storeDist = vec2(pXZ.x.sub(-6.8).div(4.6), pXZ.y.sub(-2.5).div(5.6)).lengthSq();
      const storeSpill = this.uStoreNeonColor
        .mul(storeDist.mul(-1.25).exp())
        .mul(neonVis)
        .mul(wetBoost)
        .mul(0.76);

      const barDist = vec2(pXZ.x.sub(6.8).div(4.8), pXZ.y.sub(-2.75).div(5.8)).lengthSq();
      const barSpill = this.uBarNeonColor
        .mul(barDist.mul(-1.2).exp())
        .mul(neonVis)
        .mul(wetBoost)
        .mul(0.92);

      const bankDist = vec2(pXZ.x.sub(-6.8).div(5.0), pXZ.y.sub(-12.0).div(6.0)).lengthSq();
      const bankSpill = this.uBankNeonColor
        .mul(bankDist.mul(-1.15).exp())
        .mul(neonVis)
        .mul(wetBoost)
        .mul(0.48);

      // Real-time cursor-tracked roaming neon specular reflection streak across wet puddles & road grain!
      const cDx = pXZ.x.sub(this.uCursorLightPos.x).div(2.2);
      const cDz = pXZ.y.sub(this.uCursorLightPos.z).div(8.5);
      const cStreak = cDx.mul(cDx).add(cDz.mul(cDz)).mul(-1.45).exp();
      const cCore = vec2(pXZ.x.sub(this.uCursorLightPos.x).div(1.25), pXZ.y.sub(this.uCursorLightPos.z).div(2.4)).lengthSq().mul(-1.9).exp();
      const cursorNeonRefl = this.uCursorLightColor
        .mul(cStreak.mul(0.92).add(cCore.mul(1.15)))
        .mul(this.uCursorLightStrength)
        .mul(localWet.mul(0.85).add(0.15))
        .mul(puddleMask.mul(0.90).add(0.32))
        .mul(schlick.mul(0.65).add(0.35));

      const neonEmissive = storeSpill.add(barSpill).add(bankSpill).add(cursorNeonRefl);
      mat.emissiveNode = glints.add(neonEmissive);
      const baseLit = output.rgb.sub(glints).sub(neonEmissive).max(0);
      mat.outputNode = vec4(baseLit.mul(float(1).sub(reflWeight)).add(glints).add(neonEmissive), output.a);
    } else if (src.normalMap) {
      const flatN = normalMap(texture(src.normalMap, texUv), vec2(0.82, 0.82).mul(puddleMask.mul(-0.68).add(1)));
      mat.normalNode = flatN;
    }

    return mat;
  }

  attachStreet(root) {
    if (!root || root.userData.__atmosphereAttached) return;
    root.userData.__atmosphereAttached = true;

    const roadMatsUpgraded = new Map();
    root.traverse(obj => {
      if (!obj.isMesh) return;
      const name = obj.name || '';
      const isRoad = name.startsWith('road_asphalt') || name.startsWith('far_city_ground');
      const isSidewalk = name.startsWith('sidewalk_concrete');
      const isSkyline = name.startsWith('manhattan_skyline');
      const isReflectable =
        !isRoad &&
        !isSidewalk &&
        (name.startsWith('bldg_') ||
          name.startsWith('static_buildings') ||
          name.startsWith('bank_upper') ||
          name.startsWith('elevated_steel_overpass') ||
          name.startsWith('prop_neon') ||
          name.startsWith('prop_nyc_subway') ||
          name.startsWith('static_street_props') ||
          name.startsWith('tree_') ||
          name.startsWith('proxy_') ||
          isSkyline);

      obj.receiveShadow = !isSkyline;
      obj.castShadow = !isRoad && !isSidewalk && !isSkyline;

      if (isReflectable) obj.layers.enable(REFLECTION_LAYER);
      else obj.layers.disable(REFLECTION_LAYER);

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const nextMats = mats.map(m => {
        if (!m || !m.isMeshStandardMaterial) return m;

        if (m.name === 'mat_road_asphalt' || m.name === 'mat_sidewalk_concrete') {
          let upgraded = roadMatsUpgraded.get(m);
          if (!upgraded) {
            upgraded = this._createDynamicWetSurfaceMaterial(m, m.name === 'mat_road_asphalt');
            roadMatsUpgraded.set(m, upgraded);
            this.upgradedMaterials.push(upgraded);
          }
          if (isRoad) obj.renderOrder = 100;
          return upgraded;
        }

        if (m.name === 'mat_tree_foliage') {
          m.alphaTest = 0.36;
          m.transparent = false;
          m.depthWrite = true;
          m.side = DoubleSide;
          m.needsUpdate = true;
        } else if (m.name === 'mat_glass_storefront' || m.name === 'mat_glass_shelter') {
          m.transparent = true;
          m.opacity = m.name === 'mat_glass_shelter' ? 0.24 : 0.16;
          m.depthWrite = false;
          m.roughness = 0.04;
          m.metalness = 0.16;
          m.side = DoubleSide;
          m.needsUpdate = true;
        }

        if (!this.trackedEmissives.has(m)) {
          const info = this._classifyEmissive(m, root);
          if (info) this.trackedEmissives.set(m, info);
        }
        return m;
      });
      obj.material = Array.isArray(obj.material) ? nextMats : nextMats[0];
    });

    this._syncSceneLighting();
  }

  attachModule(root) {
    if (!root) return;
    root.traverse(obj => {
      if (obj.isPointLight && !this.trackedInteriorLights.has(obj)) {
        this.trackedInteriorLights.set(obj, { baseIntensity: obj.intensity, owner: root });
      }
      if (!obj.isMesh) return;
      // Allow mounted shop storefronts & glowing signs to reflect in the wet road puddles!
      const n = obj.name || '';
      if (/storefront|facade|awning|sign|neon|door|frame|wall|brick|shell|glass/i.test(n)) {
        obj.layers.enable(REFLECTION_LAYER);
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m || !m.isMeshStandardMaterial) continue;
        if (/glass_storefront|Mat_GlassStorefront/i.test(m.name || '')) {
          m.transparent = true;
          m.opacity = 0.14;
          m.depthWrite = false;
          m.roughness = 0.06;
          m.metalness = 0.12;
          m.needsUpdate = true;
        }
        if (!this.trackedEmissives.has(m)) {
          const info = this._classifyEmissive(m, root);
          if (info) this.trackedEmissives.set(m, info);
        }
      }
    });
    this._syncSceneLighting();
  }

  detachModule(root) {
    if (!root) return;
    for (const [mat, info] of this.trackedEmissives.entries()) {
      if (info.owner === root) this.trackedEmissives.delete(mat);
    }
    for (const [light, info] of this.trackedInteriorLights.entries()) {
      if (info.owner === root) this.trackedInteriorLights.delete(light);
    }
  }

  setDioramaSuppressed(suppressed) {
    this.dioramaSuppressed = Boolean(suppressed);
    this.skyDome.visible = !this.dioramaSuppressed;
    if (this.dioramaSuppressed) {
      this.rainGroup.visible = false;
    } else {
      this._syncSceneLighting();
    }
  }

  setInteriorBlend({ envScale = 1.0, hemiScale = 1.0, exposureOffset = 0.0 }) {
    this.interiorExposureScale.env = envScale;
    this.interiorExposureScale.hemi = hemiScale;
    this.interiorExposureScale.exposureOffset = exposureOffset;
    this.scene.environmentIntensity = this.resolvedEnvIntensity * envScale;
    this.hemi.intensity = this.resolvedHemiIntensity * hemiScale;
    this.renderer.toneMappingExposure = this.resolvedExposure + exposureOffset;
  }

  applyPreset(presetId) {
    const p = ATMOSPHERE_PRESETS[presetId];
    if (!p) return this.getState();
    this.state.preset = p.id;
    this.state.lightMode = p.lightMode;
    this.state.timeOfDay = p.timeOfDay;
    this.state.manualLightAngle = Boolean(p.manualLightAngle);
    if (Number.isFinite(p.sunAzimuthDeg)) this.state.sunAzimuthDeg = p.sunAzimuthDeg;
    if (Number.isFinite(p.sunElevationDeg)) this.state.sunElevationDeg = p.sunElevationDeg;
    this.state.wetness = p.wetness;
    this.state.puddleStrength = p.puddleStrength;
    this.state.neonIntensity = p.neonIntensity;
    this.state.neonHueShift = p.neonHueShift;
    this.state.rainIntensity = p.rainIntensity;
    this.state.moonIntensity = p.moonIntensity;
    this.state.exposure = p.exposure;
    this.state.fogDensity = p.fogDensity;
    this.state.autoFromClock = false;
    this.state.cursorNeonActive = false;
    this._syncSceneLighting();
    return this.getState();
  }

  setTimeOfDay(hours, { autoAtmosphere = true } = {}) {
    this.state.timeOfDay = ((Number(hours) % 24) + 24) % 24;
    this.state.manualLightAngle = false;
    this.state.autoFromClock = autoAtmosphere;
    if (autoAtmosphere) {
      const kf = sampleDayKeyframes(this.state.timeOfDay);
      this.state.wetness = kf.wetAuto;
      this.state.puddleStrength = kf.puddleAuto;
      this.state.neonIntensity = kf.neonAuto;
      this.state.exposure = kf.exposure;
      this.state.fogDensity = kf.fogDensity;
      this.state.moonIntensity = kf.moonDisk * 1.1;
      // Gentle rain starts softly in late midnight hours.
      this.state.rainIntensity = MathUtils.smoothstep(kf.nightFactor, 0.88, 1.0) * 0.38;
    }
    this._syncSceneLighting();
    return this.getState();
  }

  /**
   * Direct viewport drag-to-light interaction (normX in [0..1] left->right, normY in [0..1] top->bottom).
   * Modes:
   *  - 'sun': drag sun azimuth & elevation across the street canyon (low fiery sunset <-> crisp high noon)
   *  - 'daycycle': scrub continuously through 24 hours (05:15 dawn -> 12:30 noon -> 17:30 sunset -> 22:45 neon night)
   *  - 'moon': drag cool silver-blue moonlight across dark wet city facades & overpass lattice shadows
   *  - 'neon': drag a 3D roaming neon hero light + hue palette sweep across the wet rain-slicked avenue
   */
  dragLight(normX, normY, mode = this.state.lightMode) {
    const nx = MathUtils.clamp(Number(normX), 0, 1);
    const ny = MathUtils.clamp(Number(normY), 0, 1);
    this.state.lightMode = mode;
    this.state.cursorNormX = nx;
    this.state.cursorNormY = ny;

    if (mode === 'sun') {
      this.state.manualLightAngle = true;
      this.state.autoFromClock = false;
      this.state.cursorNeonActive = false;
      // Sweep sun across the South-facing canyon arc (-125° West-SW -> ±180° overhead -> +125° East-SE)
      // while low edges dip toward dramatic canyon backlight/rim so brick facades, crosswalk & trees swing 180° in shadow!
      const elevT = MathUtils.clamp(1.0 - (ny - 0.12) / 0.72, 0, 1);
      // Horizontal sweep from -112° (golden light bathing East brick wall & casting shadows right->left)
      // through center (0°/+180° overhead) to +112° (golden light bathing West Bank travertine & casting shadows left->right)!
      const sideBias = (nx - 0.5) * 2.0; // -1 .. +1
      this.state.sunAzimuthDeg = sideBias * MathUtils.lerp(136, 162, elevT);
      this.state.sunElevationDeg = MathUtils.lerp(15.0, 64.0, elevT);
      this.state.timeOfDay = MathUtils.lerp(17.9, 12.6, elevT);
      this.state.wetness = MathUtils.lerp(0.12, 0.0, elevT);
      this.state.puddleStrength = MathUtils.lerp(0.06, 0.0, elevT);
      this.state.rainIntensity = 0.0;
      this.state.neonIntensity = MathUtils.lerp(0.55, 0.05, elevT);
      this.state.moonIntensity = 0.0;
      this.state.exposure = MathUtils.lerp(1.02, 1.04, elevT);
    } else if (mode === 'daycycle') {
      this.state.manualLightAngle = false;
      this.state.cursorNeonActive = false;
      const hours = MathUtils.lerp(5.25, 23.0, nx);
      this.setTimeOfDay(hours, { autoAtmosphere: true });
      return this.getState();
    } else if (mode === 'moon') {
      this.state.manualLightAngle = true;
      this.state.autoFromClock = false;
      this.state.cursorNeonActive = false;
      this.state.timeOfDay = 23.4;
      const elevT = MathUtils.clamp(1.0 - (ny - 0.12) / 0.72, 0, 1);
      const sideBias = (nx - 0.5) * 2.0;
      // Rake strong silver-blue moonlight down the avenue & across opposite canyon walls!
      this.state.sunAzimuthDeg = sideBias * MathUtils.lerp(136, 162, elevT);
      this.state.sunElevationDeg = MathUtils.lerp(18.0, 56.0, elevT);
      this.state.moonIntensity = MathUtils.lerp(2.6, 3.6, elevT);
      this.state.wetness = 0.80;
      this.state.puddleStrength = 0.74;
      this.state.rainIntensity = 0.0;
      this.state.neonIntensity = 0.34;
      this.state.exposure = 1.02;
      this.state.fogDensity = 0.0024;
    } else if (mode === 'neon') {
      this.state.manualLightAngle = true;
      this.state.autoFromClock = false;
      this.state.cursorNeonActive = true;
      this.state.timeOfDay = 22.8;
      this.state.sunAzimuthDeg = MathUtils.lerp(-45, 45, nx);
      this.state.sunElevationDeg = 22;
      this.state.wetness = 0.96;
      this.state.puddleStrength = 0.95;
      this.state.rainIntensity = 0.68;
      this.state.moonIntensity = 0.18;
      this.state.neonIntensity = MathUtils.lerp(1.35, 1.80, 1.0 - Math.abs(ny - 0.5) * 1.2);
      // Sweep neon color along the pure cyberpunk Cyan -> Blue -> Violet -> Magenta -> Coral spectrum.
      this.state.neonHueShift = nx;
      this.state.exposure = 1.04;
      this.state.fogDensity = 0.0034;
    }

    this._syncSceneLighting();
    return this.getState();
  }

  setParams(patch = {}) {
    if (patch.lightMode) this.state.lightMode = patch.lightMode;
    if (Number.isFinite(patch.timeOfDay)) {
      this.state.timeOfDay = ((patch.timeOfDay % 24) + 24) % 24;
      if (patch.autoFromClock) {
        this.setTimeOfDay(this.state.timeOfDay, { autoAtmosphere: true });
        return this.getState();
      }
    }
    if (typeof patch.manualLightAngle === 'boolean') this.state.manualLightAngle = patch.manualLightAngle;
    if (Number.isFinite(patch.sunAzimuthDeg)) {
      this.state.sunAzimuthDeg = patch.sunAzimuthDeg;
      this.state.manualLightAngle = true;
    }
    if (Number.isFinite(patch.sunElevationDeg)) {
      this.state.sunElevationDeg = patch.sunElevationDeg;
      this.state.manualLightAngle = true;
    }
    if (Number.isFinite(patch.wetness)) this.state.wetness = MathUtils.clamp(patch.wetness, 0, 1);
    if (Number.isFinite(patch.puddleStrength)) this.state.puddleStrength = MathUtils.clamp(patch.puddleStrength, 0, 1);
    if (Number.isFinite(patch.neonIntensity)) this.state.neonIntensity = MathUtils.clamp(patch.neonIntensity, 0, 2.2);
    if (Number.isFinite(patch.neonHueShift)) this.state.neonHueShift = ((patch.neonHueShift % 1) + 1) % 1;
    if (Number.isFinite(patch.rainIntensity)) this.state.rainIntensity = MathUtils.clamp(patch.rainIntensity, 0, 1);
    if (Number.isFinite(patch.moonIntensity)) this.state.moonIntensity = MathUtils.clamp(patch.moonIntensity, 0, 2.5);
    if (Number.isFinite(patch.exposure)) this.state.exposure = MathUtils.clamp(patch.exposure, 0.7, 1.5);
    if (Number.isFinite(patch.fogDensity)) this.state.fogDensity = MathUtils.clamp(patch.fogDensity, 0, 0.008);
    if (typeof patch.cursorNeonActive === 'boolean') this.state.cursorNeonActive = patch.cursorNeonActive;
    if (Number.isFinite(patch.cursorNormX)) this.state.cursorNormX = MathUtils.clamp(patch.cursorNormX, 0, 1);
    if (Number.isFinite(patch.cursorNormY)) this.state.cursorNormY = MathUtils.clamp(patch.cursorNormY, 0, 1);

    this.state.autoFromClock = false;
    this._syncSceneLighting();
    return this.getState();
  }

  _syncSceneLighting() {
    const s = this.state;
    const kf = sampleDayKeyframes(s.timeOfDay);
    const isMoonMode = s.lightMode === 'moon' && s.manualLightAngle;
    const isSunDrag = s.lightMode === 'sun' && s.manualLightAngle;

    let skyZenith = kf.skyZenith.clone();
    let skyHorizon = kf.skyHorizon.clone();
    let skyGlow = kf.skyGlow.clone();
    let skyGlowStrength = kf.skyGlowStrength;
    let sunCol = kf.sunColor.clone();
    let sunIntensity = kf.sunIntensity;
    let hemiSky = kf.hemiSky.clone();
    let hemiGround = kf.hemiGround.clone();
    let hemiIntensity = kf.hemiIntensity;
    let envBlend = kf.envBlend;
    let envIntensity = kf.envIntensity;
    let fogColor = kf.fogColor.clone();
    let nightFactor = kf.nightFactor;
    let sunDisk = kf.sunDisk;
    let moonDisk = kf.moonDisk;
    let stars = kf.stars;

    const elevDeg = s.manualLightAngle ? s.sunElevationDeg : kf.sunElevation;
    const azDeg = s.manualLightAngle ? s.sunAzimuthDeg : kf.sunAzimuth;

    // In direct sun-drag mode, drive dramatic physical temperature, shadow contrast & sky glow from elevation!
    if (isSunDrag) {
      const eT = MathUtils.clamp((elevDeg - 13.0) / 53.0, 0, 1);
      const lowGold = Math.pow(1 - eT, 1.55);
      skyZenith = new Color('#132c68').lerp(new Color('#165cc8'), Math.pow(eT, 0.62));
      skyHorizon = new Color('#f48b48').lerp(new Color('#cde5fa'), Math.pow(eT, 0.68));
      skyGlow = new Color('#ff5c1a').lerp(new Color('#fff3db'), Math.pow(eT, 0.72));
      skyGlowStrength = MathUtils.lerp(1.75, 0.25, eT);
      sunCol = new Color('#ff6c24')
        .lerp(new Color('#ffb45c'), MathUtils.smoothstep(eT, 0.0, 0.45))
        .lerp(new Color('#fff8ee'), MathUtils.smoothstep(eT, 0.40, 0.92));
      sunIntensity = MathUtils.lerp(6.8, 5.4, eT);
      hemiSky = new Color('#465f9e').lerp(new Color('#a8d5ff'), eT);
      hemiGround = new Color('#361b12').lerp(new Color('#5a534a'), eT);
      hemiIntensity = MathUtils.lerp(0.18, 0.56, eT);
      envBlend = lowGold * 0.48;
      envIntensity = MathUtils.lerp(0.24, 0.58, eT);
      fogColor = new Color('#d68452').lerp(new Color('#c4ddf2'), Math.pow(eT, 0.72));
      nightFactor = lowGold * 0.42;
      sunDisk = 1.15;
      moonDisk = 0.0;
      stars = 0.0;
    } else if (isMoonMode) {
      const eT = MathUtils.clamp((elevDeg - 16.0) / 40.0, 0, 1);
      skyZenith = new Color('#020510').lerp(new Color('#060f26'), eT);
      skyHorizon = new Color('#0a1430').lerp(new Color('#172a54'), eT);
      skyGlow = new Color('#5890e8');
      skyGlowStrength = MathUtils.lerp(0.58, 0.34, eT);
      sunCol = new Color('#7ab6ff').lerp(new Color('#b8daff'), eT);
      sunIntensity = Math.max(2.6, s.moonIntensity * 1.65);
      hemiSky = new Color('#162854');
      hemiGround = new Color('#060812');
      hemiIntensity = MathUtils.lerp(0.08, 0.15, eT);
      envBlend = 0.96;
      envIntensity = MathUtils.lerp(0.11, 0.18, eT);
      fogColor = new Color('#091228');
      nightFactor = 1.0;
      sunDisk = 0.0;
      moonDisk = 1.35;
      stars = 1.0;
    } else if (s.lightMode === 'neon' && s.cursorNeonActive) {
      // Deep obsidian Blade-Runner midnight sky so wet puddles mirror dark contrast & neon streaks blaze!
      skyZenith = new Color('#01030a');
      skyHorizon = new Color('#060b1c');
      skyGlow = sampleNeonPalette(s.neonHueShift).multiplyScalar(0.45);
      skyGlowStrength = 0.36;
      sunCol = new Color('#5a7cd4');
      sunIntensity = 0.16 + s.moonIntensity * 0.22;
      hemiSky = new Color('#0c1430');
      hemiGround = new Color('#05040a');
      hemiIntensity = 0.07;
      envBlend = 1.0;
      envIntensity = 0.12;
      fogColor = new Color('#060a18');
      nightFactor = 1.0;
      sunDisk = 0.0;
      moonDisk = 0.25;
      stars = 0.85;
    }

    // Compute world-space directional sun / moon vector.
    const elevRad = MathUtils.degToRad(elevDeg);
    const azRad = MathUtils.degToRad(azDeg);
    const lightDir = new Vector3(
      Math.cos(elevRad) * Math.sin(azRad),
      Math.sin(elevRad),
      -Math.cos(elevRad) * Math.cos(azRad),
    ).normalize();

    // Update sky dome uniforms — project sun/moon visual disk into the visible canyon sky gap (-Z)
    // so viewers see the atmospheric glow & orb respond to cursor motion while directional light rakes the facades!
    this.uSkyZenith.value.copy(skyZenith);
    this.uSkyHorizon.value.copy(skyHorizon);
    this.uSkyGlow.value.copy(skyGlow);
    this.uSkyGlowStrength.value = skyGlowStrength;
    if (isMoonMode) {
      const skyAz = MathUtils.degToRad(MathUtils.lerp(-22, 22, s.cursorNormX));
      const skyEl = MathUtils.degToRad(MathUtils.lerp(11, 34, MathUtils.clamp(1 - s.cursorNormY, 0, 1)));
      this.uMoonDir.value.set(Math.cos(skyEl) * Math.sin(skyAz), Math.sin(skyEl), -Math.cos(skyEl) * Math.cos(skyAz)).normalize();
      this.uSunDir.value.set(0.3, -0.4, -0.8).normalize();
    } else if (isSunDrag) {
      const skyAz = MathUtils.degToRad(MathUtils.lerp(-24, 24, s.cursorNormX));
      const skyEl = MathUtils.degToRad(MathUtils.lerp(6, 36, MathUtils.clamp(1 - s.cursorNormY, 0, 1)));
      this.uSunDir.value.set(Math.cos(skyEl) * Math.sin(skyAz), Math.sin(skyEl), -Math.cos(skyEl) * Math.cos(skyAz)).normalize();
      this.uMoonDir.value.set(-0.28, 0.42, -0.86).normalize();
    } else {
      const skyAz = MathUtils.degToRad(MathUtils.clamp(azDeg * 0.22, -26, 26));
      const skyEl = MathUtils.degToRad(MathUtils.clamp(elevDeg * 0.65, 5, 42));
      this.uSunDir.value.set(Math.cos(skyEl) * Math.sin(skyAz), Math.sin(skyEl), -Math.cos(skyEl) * Math.cos(skyAz)).normalize();
      this.uMoonDir.value.set(-0.18, 0.34, -0.92).normalize();
    }
    this.uSunDiskColor.value.copy(sunCol);
    this.uSunDiskStrength.value = sunDisk;
    this.uMoonStrength.value = moonDisk;
    this.uStarsStrength.value = stars;

    // Update main directional shadow caster.
    this.sun.position.copy(lightDir).multiplyScalar(86).add(new Vector3(0, 0, -14));
    this.sun.target.position.set(0, 1.5, -14);
    this.sun.target.updateMatrixWorld();
    this.sun.color.copy(sunCol);
    this.sun.intensity = sunIntensity;
    this.sun.shadow.needsUpdate = true;

    // Update hemisphere, IBL blend, fog & exposure.
    this.hemi.color.copy(hemiSky);
    this.hemi.groundColor.copy(hemiGround);
    this.resolvedHemiIntensity = hemiIntensity;
    this.resolvedEnvIntensity = envIntensity;
    this.resolvedExposure = s.exposure;

    this.uNightEnvBlend.value = envBlend;
    this.uNightFactor.value = nightFactor;
    this.uWetness.value = s.wetness;
    this.uPuddleStrength.value = s.puddleStrength;
    this.uNeonGlow.value = s.neonIntensity;
    this.uRainIntensity.value = s.rainIntensity;

    if (!this.dioramaSuppressed) {
      this.scene.background.copy(skyHorizon);
      this.scene.fog.color.copy(fogColor);
      this.scene.fog.density = s.fogDensity;
      this.scene.environmentIntensity = this.resolvedEnvIntensity * this.interiorExposureScale.env;
      this.hemi.intensity = this.resolvedHemiIntensity * this.interiorExposureScale.hemi;
      this.renderer.toneMappingExposure = this.resolvedExposure + this.interiorExposureScale.exposureOffset;
    }

    // Keep iconic storefront neon palette vivid & photographic (cyan / magenta / brass),
    // gently tinted toward the active roaming neon accent without ever turning olive-green!
    const cStore = new Color('#12f0ff');
    const cBar = new Color('#ff228a');
    const cBank = new Color('#ffbe64');
    if (s.cursorNeonActive) {
      const heroTint = sampleNeonPalette(s.neonHueShift);
      cStore.lerp(heroTint, 0.35);
      cBar.lerp(heroTint, 0.35);
    }
    this.uStoreNeonColor.value.copy(cStore);
    this.uBarNeonColor.value.copy(cBar);
    this.uBankNeonColor.value.copy(cBank);

    // Update practical streetlamp & storefront point lights.
    const lampStrength = MathUtils.clamp((s.neonIntensity - 0.10) / 1.15, 0, 1.6);
    this.nightPoolLights.forEach((pl, i) => {
      const spec = this.lampPoolSpecs[i];
      pl.intensity = spec.maxIntensity * lampStrength * (isMoonMode ? 0.55 : 1.0);
      if (spec.kind === 'store') pl.color.copy(cStore);
      else if (spec.kind === 'bar') pl.color.copy(cBar);
      else if (spec.kind === 'bank') pl.color.copy(cBank);
    });

    // Update cursor-tracked 3D roaming neon lights.
    if (s.cursorNeonActive) {
      const worldX = MathUtils.lerp(-7.4, 7.4, s.cursorNormX);
      const worldY = MathUtils.lerp(6.8, 1.6, s.cursorNormY);
      const worldZ = MathUtils.lerp(-0.8, -14.5, (1 - s.cursorNormY) * 0.65);
      const primaryNeon = sampleNeonPalette(s.neonHueShift);
      const secondaryNeon = sampleNeonPalette((s.neonHueShift + 0.55) % 1);

      this.cursorNeonKey.position.set(worldX, worldY, worldZ);
      this.cursorNeonKey.color.copy(primaryNeon);
      this.cursorNeonKey.intensity = 115.0 * Math.max(0.65, s.neonIntensity * 0.72);

      this.cursorNeonFill.position.set(-worldX * 0.5, 2.8, worldZ - 8.5);
      this.cursorNeonFill.color.copy(secondaryNeon);
      this.cursorNeonFill.intensity = 42.0 * Math.max(0.5, s.neonIntensity * 0.60);

      this.uCursorLightPos.value.set(worldX, worldY, worldZ);
      this.uCursorLightColor.value.copy(primaryNeon);
      this.uCursorLightStrength.value = 1.85 * Math.max(0.65, s.neonIntensity * 0.72);
    } else {
      this.cursorNeonKey.intensity = 0;
      this.cursorNeonFill.intensity = 0;
      this.uCursorLightStrength.value = 0;
    }

    // Update all tracked emissive materials (keep Afterglow & 24/7 crisp iconic neon hues!).
    const neonFactor = MathUtils.clamp(s.neonIntensity, 0, 1.8);
    const heroAccent = sampleNeonPalette(s.neonHueShift);
    const tmpEmissive = new Color();
    for (const [mat, info] of this.trackedEmissives.entries()) {
      if (info.kind === 'off') {
        mat.emissiveIntensity = 0;
        continue;
      }
      const mixT = info.kind === 'skyline' || info.kind === 'window'
        ? MathUtils.clamp(nightFactor * 1.15, 0, 1.3)
        : MathUtils.clamp(neonFactor, 0, 1.45);
      mat.emissiveIntensity = info.dayFactor + (info.nightFactor - info.dayFactor) * mixT;
      if (mat.emissive) {
        if (s.cursorNeonActive && (info.kind === 'neon_cyan' || info.kind === 'neon_magenta')) {
          tmpEmissive.copy(info.baseColor).lerp(heroAccent, 0.25);
          mat.emissive.copy(tmpEmissive);
        } else {
          mat.emissive.copy(info.baseColor);
        }
      }
    }

    // Boost shop interior lights smoothly at dusk/night so interiors glow invitingly through glass storefronts.
    const interiorBoost = MathUtils.lerp(0.75, 1.55, MathUtils.clamp(nightFactor * 0.8 + neonFactor * 0.25, 0, 1));
    for (const [light, info] of this.trackedInteriorLights.entries()) {
      light.intensity = info.baseIntensity * interiorBoost;
    }

    // Smooth rain streaks visibility & opacity.
    const rainOn = !this.dioramaSuppressed && s.rainIntensity > 0.02;
    this.rainGroup.visible = rainOn;
    if (this.rainMat) {
      this.rainMat.opacity = MathUtils.clamp(s.rainIntensity * 0.42, 0, 0.44);
    }
  }

  update(dt, camera) {
    if (camera) {
      this.skyDome.position.copy(camera.position);
    }
    if (this.rainGroup.visible && this.rainMesh) {
      const fall = Math.min(dt, 0.05) * (0.65 + this.state.rainIntensity * 0.9);
      for (let i = 0; i < this.rainCount; i++) {
        const drop = this.rainDrops[i];
        drop.y -= drop.speed * fall;
        if (drop.y < -0.2) drop.y = 17.0;
        this.rainDummy.makeTranslation(drop.x, drop.y, drop.z);
        this.rainMesh.setMatrixAt(i, this.rainDummy);
      }
      this.rainMesh.instanceMatrix.needsUpdate = true;
    }
  }

  renderReflection(camera) {
    if (this.dioramaSuppressed || this.uWetness.value < 0.08) return;

    this.renderer.getDrawingBufferSize(this.tmpSize);
    this.reflectionTarget.setSize(
      Math.max(1, Math.floor(this.tmpSize.x * REFLECTION_SCALE)),
      Math.max(1, Math.floor(this.tmpSize.y * REFLECTION_SCALE)),
    );

    const planeY = -0.16;
    camera.updateMatrixWorld();
    this.mirrorCam.coordinateSystem = camera.coordinateSystem;
    this.mirrorCam.position.copy(camera.position);
    this.mirrorCam.position.y = 2 * planeY - camera.position.y;
    camera.getWorldDirection(this.tmpDir);
    this.tmpDir.y *= -1;
    this.tmpUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
    this.tmpUp.y *= -1;
    this.mirrorCam.up.copy(this.tmpUp);
    this.mirrorCam.lookAt(this.tmpDir.add(this.mirrorCam.position));
    this.mirrorCam.near = camera.near;
    this.mirrorCam.far = camera.far;
    this.mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
    this.mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    this.mirrorCam.updateMatrixWorld();

    const prevTarget = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.reflectionTarget);
    this.renderer.render(this.scene, this.mirrorCam);
    this.renderer.setRenderTarget(prevTarget);
  }

  getClockString() {
    const totalMins = Math.round(((this.state.timeOfDay % 24) + 24) % 24 * 60) % (24 * 60);
    const hh = String(Math.floor(totalMins / 60)).padStart(2, '0');
    const mm = String(totalMins % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  getState() {
    return {
      ...this.state,
      clock: this.getClockString(),
    };
  }

  exportRecipe() {
    return {
      schema: 'freeblock.atmosphere.v1',
      preset: this.state.preset,
      lightMode: this.state.lightMode,
      timeOfDay: Number(this.state.timeOfDay.toFixed(2)),
      clock: this.getClockString(),
      sunAzimuthDeg: Number(this.state.sunAzimuthDeg.toFixed(1)),
      sunElevationDeg: Number(this.state.sunElevationDeg.toFixed(1)),
      wetness: Number(this.state.wetness.toFixed(2)),
      puddleStrength: Number(this.state.puddleStrength.toFixed(2)),
      neonIntensity: Number(this.state.neonIntensity.toFixed(2)),
      neonHueShift: Number(this.state.neonHueShift.toFixed(2)),
      rainIntensity: Number(this.state.rainIntensity.toFixed(2)),
      moonIntensity: Number(this.state.moonIntensity.toFixed(2)),
      exposure: Number(this.state.exposure.toFixed(2)),
      fogDensity: Number(this.state.fogDensity.toFixed(4)),
    };
  }

  dispose() {
    this.skyDome.removeFromParent();
    this.skyDome.geometry.dispose();
    this.skyDome.material.dispose();
    this.sun.removeFromParent();
    this.sun.target.removeFromParent();
    this.hemi.removeFromParent();
    for (const pl of this.nightPoolLights) pl.removeFromParent();
    this.cursorNeonKey.removeFromParent();
    this.cursorNeonFill.removeFromParent();
    this.rainGroup.removeFromParent();
    this.dayEnv.dispose();
    this.duskEnv.dispose();
    this.drainageMap.dispose();
    this.reflectionTarget.dispose();
    for (const m of this.upgradedMaterials) m.dispose();
    if (this.rainMesh) {
      this.rainMesh.geometry.dispose();
      this.rainMat?.dispose();
    }
  }
}
