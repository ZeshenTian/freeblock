import {
  AdditiveBlending, AgXToneMapping, BackSide, BufferAttribute, BufferGeometry, Color, DataTexture, DataUtils, DirectionalLight,
  EquirectangularReflectionMapping, FogExp2, HalfFloatType, HemisphereLight, LinearFilter,
  LinearSRGBColorSpace, MathUtils, Mesh, PCFSoftShadowMap, PMREMGenerator,
  PointLight, Points, RepeatWrapping, RGBAFormat, ShaderMaterial, SphereGeometry, Vector3,
} from 'three';
import { TOWN_THEMES } from '../client/world/town-themes.js';
import { createWeatherField } from './studio-weather.js';

export const STUDIO_WEATHER_PRESETS = Object.freeze({
  day_clear: {
    zenith: 0x438cca, horizon: 0xc3e2f3, ground: 0x7a8682, light: 0xffefd7, fill: 0xc2dffa,
    direction: [-0.48, 0.76, 0.55], direct: 3.1, ambient: 0.91, environment: 0.56, exposure: 1.04,
    wetness: 0, daylight: 1, cloud: 0.19, haze: 0.0021, lamps: 0, precipitation: 'none', particles: 0,
  },
  golden_afternoon: {
    zenith: 0x5889b8, horizon: 0xf4c69e, ground: 0x6f6772, light: 0xffca91, fill: 0xa3c3f0,
    direction: [-0.82, 0.35, 0.45], direct: 3.0, ambient: 0.72, environment: 0.61, exposure: 1.08,
    wetness: 0, daylight: 0.81, cloud: 0.25, haze: 0.0033, lamps: 0, precipitation: 'none', particles: 0,
  },
  dusk_wet: {
    zenith: 0x485981, horizon: 0xe8a18b, ground: 0x5d505d, light: 0xffb37a, fill: 0x9daede,
    direction: [-0.75, 0.24, 0.62], direct: 2.15, ambient: 0.57, environment: 0.75, exposure: 1.09,
    wetness: 0.83, daylight: 0.40, cloud: 0.39, haze: 0.0042, lamps: 42, precipitation: 'rain', particles: 0.47,
  },
  night_rain: {
    zenith: 0x17264e, horizon: 0x55577f, ground: 0x40465f, light: 0x9cb8f3, fill: 0x819bdc,
    direction: [-0.28, 0.72, 0.63], direct: 0.82, ambient: 0.52, environment: 0.82, exposure: 1.14,
    wetness: 1, daylight: 0.06, cloud: 0.50, haze: 0.0056, lamps: 78, precipitation: 'rain', particles: 0.88,
  },
  neon_blaze: {
    zenith: 0x2b254c, horizon: 0x775079, ground: 0x514252, light: 0xbbabd9, fill: 0x929bd1,
    direction: [-0.37, 0.62, 0.69], direct: 0.88, ambient: 0.48, environment: 0.87, exposure: 1.2,
    wetness: 0.74, daylight: 0.08, cloud: 0.37, haze: 0.0051, lamps: 94, precipitation: 'none', particles: 0,
  },
  snow_blizzard: {
    zenith: 0x77889f, horizon: 0xb9c6d4, ground: 0x9da7af, light: 0xc3d9f3, fill: 0xe2e9f2,
    direction: [-0.49, 0.66, 0.58], direct: 1.12, ambient: 1.15, environment: 0.59, exposure: 1.16,
    wetness: 0.37, daylight: 0.74, cloud: 0.62, haze: 0.014, lamps: 20, precipitation: 'snow', particles: 0.96,
  },
});

const LEGACY_WEATHER = {
  sunny_day: 'day_clear', overcast_day: 'golden_afternoon', full_moon: 'night_rain',
  snow_storm: 'snow_blizzard', winter_snow: 'snow_blizzard', blizzard: 'snow_blizzard',
};

const skyVertex = /* glsl */ `
  varying vec3 direction;
  void main() {
    direction = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const skyFragment = /* glsl */ `
  uniform vec3 zenith;
  uniform vec3 horizon;
  uniform vec3 ground;
  uniform vec3 sunColor;
  uniform vec3 sunDir;
  uniform float sunPower;
  uniform float cloudCover;
  varying vec3 direction;

  float hash(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 uv) {
    vec2 i = floor(uv), f = fract(uv);
    vec2 w = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), w.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), w.x), w.y);
  }

  void main() {
    vec3 ray = normalize(direction);
    float elevation = ray.y;
    float skyBlend = pow(clamp(elevation, 0.0, 1.0), 0.55);
    vec3 air = mix(horizon, zenith, skyBlend);
    air = mix(air, ground, smoothstep(0.0, 0.28, -elevation));
    vec2 cloudPlane = ray.xz / (max(elevation, 0.02) + 0.22) * 2.4;
    float coverage = noise(cloudPlane) * 0.63 + noise(cloudPlane * 2.86 + 7.0) * 0.28
      + noise(cloudPlane * 7.1) * 0.09;
    float cloud = smoothstep(0.53 - cloudCover * 0.17, 0.81, coverage) * smoothstep(0.04, 0.35, elevation);
    air = mix(air, mix(air * 0.62, horizon * 1.26, cloudCover * 0.8), cloud * 0.76);
    float dotSun = max(dot(ray, sunDir), 0.0);
    float halation = pow(dotSun, 46.0) * 0.21 + pow(dotSun, 10.0) * 0.10;
    float disc = smoothstep(0.99966, 0.99984, dotSun) * 2.2;
    air += sunColor * sunPower * (halation + disc) * (1.0 - cloud * 0.64);
    gl_FragColor = vec4(air, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createSky(scene) {
  const sky = new Mesh(new SphereGeometry(290, 32, 16), new ShaderMaterial({
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    side: BackSide,
    depthWrite: false,
    uniforms: {
      zenith: { value: new Color() }, horizon: { value: new Color() }, ground: { value: new Color() },
      sunColor: { value: new Color() }, sunDir: { value: new Vector3() }, sunPower: { value: 0 }, cloudCover: { value: 0 },
    },
  }));
  sky.name = 'Studio atmospheric dome';
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  scene.add(sky);
  return sky;
}

function createEnvironment(pmrem, uniforms, accentColors, preset) {
  const width = 256;
  const height = 128;
  const values = new Uint16Array(width * height * 4);
  const half = DataUtils.toHalfFloat;
  const sky = uniforms.zenith.value;
  const horizon = uniforms.horizon.value;
  const ground = uniforms.ground.value;
  const light = uniforms.sunColor.value;
  const direction = uniforms.sunDir.value;
  const accents = accentColors.map(color => new Color(color));
  const color = new Color();
  for (let py = 0; py < height; py++) {
    const lambda = ((py + 0.5) / height - 0.5) * Math.PI;
    const elevation = Math.sin(lambda);
    const horizontal = Math.cos(lambda);
    for (let px = 0; px < width; px++) {
      const azimuth = ((px + 0.5) / width - 0.5) * Math.PI * 2;
      const facing = Math.cos(azimuth) * horizontal * direction.x + Math.sin(azimuth) * horizontal * direction.z + elevation * direction.y;
      const glare = Math.max(0, facing) ** 84 * (0.35 + preset.direct * 0.37);
      color.copy(horizon).lerp(sky, Math.max(0, elevation) ** 0.55);
      color.lerp(ground, MathUtils.smoothstep(-elevation, 0, 0.32));
      if (preset.lamps > 0) {
        const blocks = (px * 11 / width) % 1;
        const stripe = Math.max(0, 1 - Math.abs(blocks - 0.5) * 4.4);
        const pool = stripe * Math.max(0, 1 - Math.abs(elevation - 0.024) * 11.0) ** 2;
        const accent = accents[Math.floor(px * 11 / width) % accents.length];
        color.r += accent.r * pool * preset.lamps / 72;
        color.g += accent.g * pool * preset.lamps / 72;
        color.b += accent.b * pool * preset.lamps / 72;
      }
      const index = (py * width + px) * 4;
      values[index] = half(color.r + light.r * glare);
      values[index + 1] = half(color.g + light.g * glare);
      values[index + 2] = half(color.b + light.b * glare);
      values[index + 3] = half(1);
    }
  }
  const texture = new DataTexture(values, width, height, RGBAFormat, HalfFloatType);
  texture.mapping = EquirectangularReflectionMapping;
  texture.colorSpace = LinearSRGBColorSpace;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.wrapS = RepeatWrapping;
  texture.needsUpdate = true;
  try {
    return pmrem.fromEquirectangular(texture);
  } finally {
    texture.dispose();
  }
}

const MERCER_LAMPS = [
  [-6.5, 4.8, -28.2, 0xffcc99], [6.3, 4.7, -23.8, 0xffbc85], [-6.65, 4.4, -15.7, 0xffd497],
  [7.7, 3.2, -5.4, 0x78cbef], [-7.8, 3.0, -2.3, 0xffbb86], [6.3, 4.9, 7.8, 0xffd1a3],
].map(([x, y, z, color]) => ({ position: { x, y, z }, color }));

function distanceToLamp(camera, lamp) {
  const { x, y, z } = lamp.position;
  return (camera.x - x) ** 2 + (camera.y - y) ** 2 * 2 + (camera.z - z) ** 2;
}

function createLampHalos(scene, count, pixelRatio) {
  const position = new BufferAttribute(new Float32Array(count * 3), 3);
  const color = new BufferAttribute(new Float32Array(count * 3), 3);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', position);
  geometry.setAttribute('tint', color);
  geometry.setDrawRange(0, 0);
  const material = new ShaderMaterial({
    blending: AdditiveBlending,
    depthWrite: false,
    transparent: true,
    uniforms: { pixelRatio: { value: pixelRatio } },
    vertexShader: /* glsl */ `
      attribute vec3 tint;
      uniform float pixelRatio;
      varying vec3 lightColor;
      void main() {
        lightColor = tint;
        vec4 projected = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * projected;
        gl_PointSize = clamp(260.0 / max(-projected.z, 1.0), 4.0, 38.0) * pixelRatio;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 lightColor;
      void main() {
        float radius = 2.0 * length(gl_PointCoord - 0.5);
        float opacity = 0.36 * exp(-5.2 * radius) * (1.0 - smoothstep(0.44, 1.0, radius));
        gl_FragColor = vec4(lightColor, opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const points = new Points(geometry, material);
  points.name = 'Studio lamp halos';
  points.frustumCulled = false;
  scene.add(points);
  return { points, position, color };
}

export function createStudioLighting(renderer, scene) {
  renderer.toneMapping = AgXToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  const sky = createSky(scene);
  const hemi = new HemisphereLight();
  const sun = new DirectionalLight();
  sun.name = 'Studio sun';
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00022;
  sun.shadow.normalBias = 0.058;
  sun.shadow.radius = 2;
  scene.add(hemi, sun, sun.target);
  scene.fog = new FogExp2();
  const weather = createWeatherField(scene);
  const pmrem = new PMREMGenerator(renderer);
  const pool = Array.from({ length: 6 }, () => {
    const light = new PointLight(0xffffff, 0, 14, 2);
    light.name = 'Studio street lamp';
    scene.add(light);
    return light;
  });
  const halos = createLampHalos(scene, pool.length, renderer.getPixelRatio());
  const keyDirection = new Vector3();
  const lastCameraPosition = new Vector3();
  let environment;
  let environmentKey;
  let lamps = [];
  let lampIntensity = 0;
  let generatedLamps = false;
  let activeLights = 0;
  let elapsed = 0;
  let presetId = 'day_clear';
  let preset = STUDIO_WEATHER_PRESETS[presetId];

  function set(world, requested = world.blueprint.weatherPreset) {
    const theme = TOWN_THEMES[world.blueprint.theme];
    presetId = LEGACY_WEATHER[requested] ?? requested;
    if (!Object.hasOwn(STUDIO_WEATHER_PRESETS, presetId)) presetId = theme.weatherPreset;
    preset = STUDIO_WEATHER_PRESETS[presetId];
    const moon = requested === 'full_moon';
    const cloudy = requested === 'overcast_day';
    const daylight = cloudy ? 0.58 : preset.daylight;
    const wetness = moon ? 0.19 : preset.wetness;
    lampIntensity = moon ? 32 : preset.lamps;
    const uniforms = sky.material.uniforms;
    uniforms.zenith.value.set(preset.zenith);
    uniforms.horizon.value.set(preset.horizon);
    uniforms.ground.value.set(preset.ground);
    uniforms.horizon.value.lerp(new Color(theme.skyTint), (1 - daylight) * 0.15);
    uniforms.sunColor.value.set(preset.light);
    uniforms.sunDir.value.set(...preset.direction).normalize();
    uniforms.sunPower.value = cloudy ? 0.14 : (0.25 + daylight * 0.45);
    uniforms.cloudCover.value = cloudy ? 0.85 : preset.cloud;
    renderer.toneMappingExposure = preset.exposure;
    scene.fog.color.copy(uniforms.horizon.value);
    scene.fog.density = preset.haze;
    hemi.color.set(preset.fill);
    hemi.groundColor.set(theme.shadowTint).lerp(uniforms.ground.value, 0.61);
    hemi.intensity = cloudy ? 1.02 : preset.ambient;
    sun.color.set(preset.light);
    sun.intensity = cloudy ? 0.7 : preset.direct;
    scene.environmentIntensity = preset.environment;
    const key = `${world.blueprint.theme}/${requested}`;
    if (key !== environmentKey) {
      const next = createEnvironment(pmrem, uniforms, theme.signColors, { ...preset, lamps: lampIntensity });
      next.texture.name = 'Studio procedural sky PMREM';
      scene.environment = next.texture;
      environment?.dispose();
      environment = next;
      environmentKey = key;
    }
    const bounds = world.walkBounds;
    const span = Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ);
    const extent = span * 0.79 + 10;
    // Fit the orthographic shadow volume around the playable land and tallest towers.
    sun.target.position.set((bounds.minX + bounds.maxX) / 2, Math.min(bounds.maxY * 0.23, 10),
      (bounds.minZ + bounds.maxZ) / 2);
    keyDirection.copy(uniforms.sunDir.value).multiplyScalar(span + 52);
    sun.position.copy(sun.target.position).add(keyDirection);
    Object.assign(sun.shadow.camera, {
      left: -extent, right: extent, top: extent, bottom: -extent, near: 0.5, far: span * 2.75 + 84,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.needsUpdate = true;
    world.setSurfaceWeather?.({ wetness, daylight });
    if (world.blueprint.baseLayout === 'mercer_flagship') {
      world.root.traverse(object => {
        if (object.material?.name === 'mat_road_asphalt') {
          object.material.roughness = MathUtils.lerp(0.92, 0.28, wetness);
          object.material.metalness = wetness * 0.29;
        }
      });
    }
    lamps = lampIntensity === 0 ? [] :
      world.blueprint.baseLayout === 'mercer_flagship' ? MERCER_LAMPS : world.lampSpecs ?? [];
    generatedLamps = world.blueprint.baseLayout !== 'mercer_flagship';
    activeLights = 0;
    halos.points.visible = false;
    for (const light of pool) light.intensity = 0;
    elapsed = 1;
    weather.set(moon ? 'none' : preset.precipitation, moon ? 0 : preset.particles,
      world.dryShelters, renderer.getPixelRatio());
  }

  function step(dt, camera) {
    sky.position.copy(camera.position);
    weather.step(dt, camera);
    if (!lamps.length) return;
    elapsed += dt;
    if (elapsed < 0.22 && lastCameraPosition.distanceToSquared(camera.position) < 1.5) return;
    elapsed = 0;
    lastCameraPosition.copy(camera.position);
    const nearest = lamps.map(lamp => ({ lamp, distance: distanceToLamp(camera.position, lamp) }))
      .filter(({ distance }) => distance <= 37 ** 2).sort((a, b) => a.distance - b.distance);
    activeLights = Math.min(nearest.length, pool.length);
    for (let index = 0; index < pool.length; index++) {
      const light = pool[index];
      const entry = nearest[index];
      if (!entry) {
        light.intensity = 0;
        continue;
      }
      const { lamp, distance } = entry;
      light.position.copy(lamp.position);
      light.color.set(lamp.color);
      light.intensity = lampIntensity * (1 - MathUtils.smoothstep(Math.sqrt(distance), 18, 39));
      if (generatedLamps) {
        const { x, y, z } = lamp.position;
        halos.position.setXYZ(index, x, y + 0.1, z);
        const gain = light.intensity / 80;
        halos.color.setXYZ(index, light.color.r * gain, light.color.g * gain, light.color.b * gain);
      }
    }
    halos.points.visible = generatedLamps && activeLights > 0;
    if (halos.points.visible) {
      halos.points.geometry.setDrawRange(0, activeLights);
      halos.position.needsUpdate = true;
      halos.color.needsUpdate = true;
    }
  }

  return {
    set,
    step,
    getState: () => ({
      preset: presetId,
      shadowEnabled: renderer.shadowMap.enabled,
      shadowMapEnabled: renderer.shadowMap.enabled,
      sunCastsShadow: sun.castShadow,
      shadowMapType: renderer.shadowMap.type,
      toneMapping: renderer.toneMapping,
      exposure: renderer.toneMappingExposure,
      environment: scene.environment?.name ?? null,
      pointLights: activeLights,
      pointLightCapacity: pool.length,
      weather: weather.getState(),
    }),
    dispose() {
      weather.dispose();
      scene.remove(sky, hemi, sun, sun.target, halos.points, ...pool);
      sky.geometry.dispose();
      sky.material.dispose();
      halos.points.geometry.dispose();
      halos.points.material.dispose();
      sun.shadow.dispose();
      if (environment && scene.environment === environment.texture) scene.environment = null;
      environment?.dispose();
      pmrem.dispose();
    },
  };
}
