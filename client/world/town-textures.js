import { CanvasTexture, Color, MeshBasicMaterial, RepeatWrapping, SRGBColorSpace } from 'three';
import { townRandom } from './world-blueprint.js';

function surface(width, height, paint, { srgb = true, repeat = false } = {}) {
  const canvas = globalThis.document?.createElement?.('canvas')
    ?? (globalThis.OffscreenCanvas ? new OffscreenCanvas(width, height) : null);
  if (!canvas) return null;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  paint(ctx, width, height);
  const result = new CanvasTexture(canvas);
  if (srgb) result.colorSpace = SRGBColorSpace;
  if (repeat) result.wrapS = result.wrapT = RepeatWrapping;
  result.anisotropy = 4;
  return result;
}

function grain(ctx, width, height, seed, base, amplitude) {
  const random = townRandom(seed);
  const pixels = ctx.createImageData(width, height);
  for (let index = 0; index < pixels.data.length; index += 4) {
    const coarse = Math.sin((index / 4 % width) * 0.131) * Math.cos(Math.floor(index / 4 / width) * 0.173);
    const shade = base + (random() - 0.5 + coarse * 0.18) * amplitude;
    pixels.data[index] = shade;
    pixels.data[index + 1] = shade;
    pixels.data[index + 2] = shade;
    pixels.data[index + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
}

function masonry(ctx, width, height, seed, style, roughness) {
  grain(ctx, width, height, seed, roughness ? 232 : 220, roughness ? 32 : 36);
  const random = townRandom(seed ^ 0x9e3779b9);
  if (style === 'brick') {
    const rows = 18;
    const step = width / 9;
    for (let row = 0; row < rows; row += 1) {
      const y = row * height / rows;
      ctx.fillStyle = roughness ? 'rgba(255,255,255,.28)' : 'rgba(37,31,34,.40)';
      ctx.fillRect(0, y, width, 1.4);
      for (let column = -1; column < 9; column += 1) {
        const x = (column + (row % 2) * 0.5) * step;
        ctx.fillRect(x, y, 1.4, height / rows);
        ctx.fillStyle = `rgba(35,26,26,${random() * (roughness ? 0.055 : 0.17)})`;
        ctx.fillRect(x + 1.5, y + 1.5, step - 1.5, height / rows - 1.5);
        ctx.fillStyle = roughness ? 'rgba(255,255,255,.28)' : 'rgba(37,31,34,.40)';
      }
    }
  } else if (style === 'shutters') {
    for (let row = 0; row < height; row += 12) {
      ctx.fillStyle = roughness ? 'rgba(255,255,255,.21)' : 'rgba(51,61,58,.26)';
      ctx.fillRect(0, row, width, 2);
      ctx.fillStyle = roughness ? 'rgba(22,22,22,.09)' : 'rgba(255,255,255,.25)';
      ctx.fillRect(0, row + 2, width, 2);
    }
  } else {
    ctx.strokeStyle = roughness ? 'rgba(255,255,255,.2)' : 'rgba(55,59,64,.3)';
    for (let row = 0; row < height; row += 43) {
      ctx.strokeRect(0, row, width, 1);
      for (let x = row % 2 ? 22 : 0; x < width; x += 64) ctx.strokeRect(x, row, 1, 43);
    }
  }
}

function towerWindows(ctx, width, height, seed, emissive) {
  const random = townRandom(seed ^ 59273);
  ctx.fillStyle = emissive ? '#000000' : '#c7c4bf';
  ctx.fillRect(0, 0, width, height);
  for (let row = 0; row < 5; row++) for (let column = 0; column < 6; column++) {
    const x = column * 32;
    const y = row * 32;
    const lit = random() > 0.67;
    const shade = Math.round(174 + random() * 45);
    if (!emissive) {
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x, y, 32, 32);
      ctx.fillStyle = '#a4a4a6';
      ctx.fillRect(x, y + 26, 32, 2);
      ctx.fillStyle = '#535962';
      ctx.fillRect(x + 5, y + 4, 22, 21);
      ctx.fillStyle = lit ? '#a1a5ad' : '#748796';
      ctx.fillRect(x + 7, y + 5, 18, 17);
      ctx.fillStyle = '#565f69';
      ctx.fillRect(x + 15, y + 5, 1.3, 17);
      ctx.fillRect(x + 7, y + 17, 18, 1);
    } else if (lit) {
      ctx.fillStyle = (row + column) % 3 ? '#b99872' : '#8eb1cc';
      ctx.fillRect(x + 8, y + 6, 6.5, 15);
      if ((row + column) % 4) ctx.fillRect(x + 17, y + 6, 7.2, 15);
    }
  }
}

function seaNormal(ctx, width, height) {
  const pixels = ctx.createImageData(width, height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const u = x / width * Math.PI * 2;
    const v = y / height * Math.PI * 2;
    const slopeX = Math.cos(u * 9 + v * 4) * 0.12 + Math.cos(u * 14 - v * 7) * 0.04;
    const slopeY = Math.cos(v * 11 + u * 2) * 0.14 + Math.cos(v * 23 - u * 4) * 0.08;
    const index = (y * width + x) * 4;
    pixels.data[index] = (slopeX * 0.5 + 0.5) * 255;
    pixels.data[index + 1] = (slopeY * 0.5 + 0.5) * 255;
    pixels.data[index + 2] = 250;
    pixels.data[index + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
}

function shoreFoam(ctx, width, height, seed) {
  const random = townRandom(seed ^ 7516);
  for (let strand = 0; strand < 6; strand++) {
    const middle = height * (0.22 + strand * 0.11);
    ctx.strokeStyle = `rgba(214,245,241,${0.24 - strand * 0.032})`;
    ctx.lineWidth = 1.1 + random() * 2.6;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 4) {
      const phase = x / width * Math.PI * 2;
      const y = middle + Math.sin(phase * 3 + strand) * 5 + Math.sin(phase * 11) * 1.7;
      if (!x) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  for (let index = 0; index < 270; index++) {
    const x = random() * width;
    const y = 9 + (random() + random()) * height * 0.32;
    ctx.fillStyle = `rgba(231,252,247,${random() * 0.44})`;
    ctx.fillRect(x, y, 0.5 + random() * 5, 0.5 + random() * 1.4);
  }
}

function createSigns(theme, language) {
  const atlas = surface(1024, 512, ctx => {
    theme.signs.forEach((sign, index) => {
      const x = (index % 2) * 512;
      const y = Math.floor(index / 2) * 256;
      const palette = theme.signColors ?? theme.neon;
      const accent = `#${palette[index % palette.length].toString(16).padStart(6, '0')}`;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(2, 2);
      ctx.fillStyle = '#211d2a';
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 8, 240, 112);
      ctx.fillStyle = accent;
      ctx.fillRect(12, 13, 4, 102);
      const zhFirst = language === 'zh';
      ctx.fillStyle = '#fff7dd';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.font = 'bold 35px sans-serif';
      ctx.fillText(zhFirst ? sign.zh : sign.en, 128, 51, 214);
      ctx.fillStyle = accent;
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(zhFirst ? sign.en : sign.zh, 128, 90, 195);
      ctx.restore();
    });
  });
  if (!atlas) return [];
  return theme.signs.map((_, index) => {
    const tile = index === 0 ? atlas : atlas.clone();
    tile.repeat.set(0.5, 0.5);
    tile.offset.set((index % 2) * 0.5, (1 - Math.floor(index / 2)) * 0.5);
    return tile;
  });
}

function createRoomAtlas() {
  return surface(384, 96, (ctx, width, height) => {
    const size = width / 4;
    const palettes = [['#af9276', '#71606a'], ['#6f8491', '#9db0aa'], ['#918d91', '#c3b49e'], ['#735d59', '#ad7865']];
    palettes.forEach(([base, detail], face) => {
      ctx.save();
      ctx.translate(face * size, 0);
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, size, height);
      ctx.strokeStyle = detail;
      if (face === 0) {
        ctx.lineWidth = 3;
        ctx.strokeRect(14, 21, 30, 25);
        ctx.fillStyle = '#78645e';
        ctx.fillRect(17, 24, 24, 19);
        ctx.fillStyle = '#5a4043';
        ctx.fillRect(12, 75, 65, 14);
        const glow = ctx.createRadialGradient(71, 33, 2, 71, 33, 32);
        glow.addColorStop(0, '#ffe5a8');
        glow.addColorStop(1, '#f3c77f00');
        ctx.fillStyle = glow;
        ctx.fillRect(40, 0, 56, 64);
        ctx.fillStyle = '#fff0ba';
        ctx.fillRect(64, 32, 14, 5);
        ctx.fillStyle = '#442f38';
        ctx.fillRect(70, 0, 2, 28);
      } else if (face === 1) {
        ctx.fillStyle = detail;
        for (let y = 20; y < 80; y += 17) {
          ctx.fillRect(8, y, 80, 3);
          for (let x = 10; x < 85; x += 9) ctx.fillRect(x, y - (x % 7 + 5), 4, x % 7 + 5);
        }
      } else if (face === 2) {
        ctx.fillStyle = '#e7dacc';
        ctx.fillRect(30, 38, 36, 20);
        ctx.fillStyle = '#fff3c5';
        ctx.fillRect(36, 42, 24, 12);
      } else {
        ctx.lineWidth = 1;
        for (let y = 10; y < size; y += 10) ctx.strokeRect(0, y, 96, 1);
        ctx.fillStyle = '#976c61';
        ctx.fillRect(20, 25, 54, 46);
        ctx.strokeRect(23, 28, 48, 40);
      }
      const shade = ctx.createRadialGradient(48, 45, 21, 48, 45, 68);
      shade.addColorStop(0, '#160f1d00');
      shade.addColorStop(1, '#160f1d99');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, size, height);
      ctx.restore();
    });
  });
}

export function createTownTextures(theme, seed, language = 'en') {
  const facadeStyle = theme.windowStyle === 'shutters' ? 'panel' : theme.windowStyle;
  const periodic = { repeat: true };
  const data = { srgb: false, repeat: true };
  const facade = surface(256, 288, (ctx, w, h) => masonry(ctx, w, h, seed, facadeStyle, false), periodic);
  const facadeRoughness = surface(256, 288, (ctx, w, h) => masonry(ctx, w, h, seed, facadeStyle, true), data);
  const concrete = surface(256, 256, (ctx, w, h) => masonry(ctx, w, h, seed ^ 57, 'panel', false), periodic);
  const concreteRoughness = surface(256, 256, (ctx, w, h) => masonry(ctx, w, h, seed ^ 57, 'panel', true), data);
  const shutters = surface(128, 144, (ctx, w, h) => masonry(ctx, w, h, seed, 'shutters', false), periodic);
  const shutterRoughness = surface(128, 144, (ctx, w, h) => masonry(ctx, w, h, seed, 'shutters', true), data);
  const asphalt = surface(256, 256, (ctx, w, h) => grain(ctx, w, h, seed ^ 11, 211, 44), periodic);
  const asphaltRoughness = surface(256, 256, (ctx, w, h) => grain(ctx, w, h, seed ^ 11, 236, 30), data);
  const wetAsphaltRoughness = surface(256, 256, (ctx, w, h) => {
    grain(ctx, w, h, seed ^ 11, 192, 67);
    const random = townRandom(seed ^ 6029);
    for (let index = 0; index < 32; index++) {
      const x = random() * w;
      const y = random() * h;
      const size = 9 + random() * 38;
      const puddle = ctx.createRadialGradient(x, y, 1, x, y, size);
      puddle.addColorStop(0, '#222222c4');
      puddle.addColorStop(0.58, '#3333338a');
      puddle.addColorStop(1, '#33333300');
      ctx.fillStyle = puddle;
      ctx.fillRect(x - size, y - size, size * 2, size * 2);
    }
  }, data);
  const skyline = surface(192, 160, (ctx, w, h) => towerWindows(ctx, w, h, seed, false), periodic);
  const skylineLit = surface(192, 160, (ctx, w, h) => towerWindows(ctx, w, h, seed, true), periodic);
  const hasCoast = theme.landmark === 'coastal_pier';
  const oceanNormal = hasCoast ? surface(256, 256, seaNormal, data) : null;
  const foam = hasCoast ? surface(384, 64, (ctx, w, h) => shoreFoam(ctx, w, h, seed)) : null;
  const deck = surface(512, 256, (ctx, w, h) => {
    grain(ctx, w, h, seed ^ 937, 193, 28);
    const random = townRandom(seed ^ 295);
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = `rgba(53,34,22,${0.05 + random() * 0.24})`;
      ctx.fillRect(0, y, w, 16);
      ctx.fillStyle = '#584331';
      ctx.fillRect(0, y, w, 1.4);
      ctx.fillStyle = '#e0c7a3';
      ctx.fillRect(0, y + 1.5, w, 0.9);
      for (let index = 0; index < 13; index++) {
        const x = random() * w;
        const lineY = y + 3 + random() * 11;
        ctx.strokeStyle = index % 2 ? '#54391b28' : '#fff0c634';
        ctx.beginPath();
        ctx.moveTo(x, lineY);
        ctx.quadraticCurveTo(x + 30, lineY + 2, x + 60 + random() * 115, lineY - 0.7);
        ctx.stroke();
      }
      for (const x of [5, 118, 252, 374, 501]) {
        ctx.fillStyle = '#4f514c';
        ctx.fillRect(x, y + 6, 2, 2);
      }
    }
  }, periodic);
  const crossing = surface(256, 40, (ctx, w, h) => {
    const random = townRandom(seed ^ 92);
    ctx.fillStyle = '#e2ded5';
    ctx.fillRect(0, 0, w, h);
    for (let index = 0; index < 48; index += 1) {
      ctx.fillStyle = 'rgba(98,96,102,.19)';
      ctx.fillRect(random() * w, random() * h, 2 + random() * 6, 1 + random() * 2);
    }
  });
  const contact = surface(64, 64, (ctx, w, h) => {
    const pixels = ctx.createImageData(w, h);
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const index = (y * w + x) * 4;
      const edge = Math.max(Math.abs((x + 0.5) / w - 0.5), Math.abs((y + 0.5) / h - 0.5)) * 2;
      const fade = Math.min(1, Math.max(0, (1 - edge) * 5));
      pixels.data[index] = pixels.data[index + 1] = pixels.data[index + 2] = 255;
      pixels.data[index + 3] = fade * fade * 190;
    }
    ctx.putImageData(pixels, 0, 0);
  });
  const lampPool = surface(64, 64, (ctx, w, h) => {
    const glow = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    glow.addColorStop(0, '#ffffffc0');
    glow.addColorStop(0.42, '#ffffff5a');
    glow.addColorStop(1, '#ffffff00');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  });
  const signs = createSigns(theme, language);
  const roomAtlas = createRoomAtlas();
  const landmarkScreen = theme.landmark === 'scramble_jumbo' ? createJumboScreen() : null;
  const knifeSign = ['scramble_jumbo', 'chinatown_arch'].includes(theme.landmark) ? createKnifeSign(theme.landmark) : null;
  const arch = theme.landmark === 'chinatown_arch' ? createArch() : null;
  const lantern = theme.landmark === 'chinatown_arch' ? createLantern() : null;
  const all = [facade, facadeRoughness, concrete, concreteRoughness, shutters, shutterRoughness, asphalt,
    asphaltRoughness, wetAsphaltRoughness, skyline, skylineLit, oceanNormal, foam, deck, crossing, contact, lampPool, ...signs, roomAtlas,
    landmarkScreen, knifeSign, arch, lantern].filter(Boolean);
  return { facade, facadeRoughness, concrete, concreteRoughness, shutters, shutterRoughness, asphalt,
    asphaltRoughness, wetAsphaltRoughness, skyline, skylineLit, oceanNormal, foam, deck, crossing, contact, lampPool, signs, roomAtlas,
    landmarkScreen, knifeSign, arch, lantern, dispose: () => all.forEach(item => item.dispose()) };
}

function createJumboScreen() {
  return surface(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#14213b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#8fe9dd';
    ctx.beginPath();
    ctx.arc(230, 228, 154, 0, Math.PI * 2);
    ctx.fill();
    for (let index = 0; index < 7; index++) {
      ctx.strokeStyle = index % 2 ? '#ff8ba4' : '#d06bb6';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(0, 325 + index * 24);
      ctx.bezierCurveTo(211, 266 + index * 24, 323, 516 + index * 22, 608, 357 + index * 22);
      ctx.stroke();
    }
    ctx.fillStyle = '#effdf5';
    ctx.font = 'bold 113px sans-serif';
    ctx.fillText('渋谷', 493, 195);
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('SHIBUYA AFTER DARK', 494, 268, 485);
    ctx.fillStyle = '#8fe9dd';
    ctx.font = '28px sans-serif';
    ctx.fillText('TOKYO  •  CROSSING LIVE', 495, 315);
    ctx.fillStyle = '#10132060';
    for (let y = 0; y < h; y += 5) ctx.fillRect(0, y, w, 1);
  });
}

function createKnifeSign(landmark) {
  const chinese = landmark === 'chinatown_arch';
  return surface(144, 384, (ctx, w, h) => {
    ctx.fillStyle = chinese ? '#612c38' : '#2b2860';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = chinese ? '#f5b555' : '#75e4f8';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = chinese ? '#ffdb83' : '#f4c3f5';
    ctx.font = 'bold 70px sans-serif';
    ctx.textAlign = 'center';
    [...(chinese ? '翡翠麵家' : '東京夜街')].forEach((character, index) => {
      ctx.fillText(character, w / 2, 87 + index * 87);
    });
  });
}

function createArch() {
  return surface(1024, 224, (ctx, w, h) => {
    ctx.fillStyle = '#702437';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d7a24d';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    for (const x of [114, w - 114]) {
      for (let index = 0; index < 6; index++) {
        ctx.beginPath();
        const y = 61 + index * 19;
        ctx.moveTo(x - 70, y);
        ctx.bezierCurveTo(x - 38, y - 40, x + 32, y + 48, x + 70, y);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#ffda83';
    ctx.textAlign = 'center';
    ctx.font = 'bold 105px serif';
    ctx.fillText('唐 人 街', w / 2, 126);
    ctx.font = 'bold 27px sans-serif';
    ctx.fillText('CHINATOWN', w / 2, 175);
  });
}

function createLantern() {
  return surface(128, 64, (ctx, w, h) => {
    const glow = ctx.createLinearGradient(0, 0, 0, h);
    glow.addColorStop(0, '#8c1630');
    glow.addColorStop(0.5, '#ff9b62');
    glow.addColorStop(1, '#a12639');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#912239';
    for (let x = 0; x < w; x += 12) ctx.fillRect(x, 0, 1, h);
  });
}

export function createWindowMaterial(atlas, windowColor, skyColor, daylight) {
  const material = new MeshBasicMaterial({ color: atlas ? 0xffffff : windowColor });
  if (!atlas) return material;
  material.customProgramCacheKey = () => 'town-parallax-room-v2';
  const glassDay = { value: daylight ? 1 : 0 };
  const roomTint = { value: new Color(windowColor) };
  material.userData.setDaylight = amount => {
    glassDay.value = amount;
    roomTint.value.set(windowColor).multiplyScalar(1.55 - 0.88 * amount);
  };
  material.userData.setDaylight(glassDay.value);
  material.onBeforeCompile = shader => {
    shader.uniforms.townRoomAtlas = { value: atlas };
    shader.uniforms.townRoomTint = roomTint;
    shader.uniforms.townGlassTint = { value: new Color(skyColor) };
    shader.uniforms.townGlassDay = glassDay;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `
      #include <common>
      varying vec2 townWindowUv;
      varying vec3 townWindowPoint;
      varying vec3 townWindowNormal;
    `).replace('#include <project_vertex>', `
      #include <project_vertex>
      vec4 townPoint = vec4(transformed, 1.0);
      vec3 townNormal = vec3(0.0, 0.0, 1.0);
      #ifdef USE_INSTANCING
        townPoint = instanceMatrix * townPoint;
        townNormal = mat3(instanceMatrix) * townNormal;
      #endif
      townWindowUv = uv;
      townWindowPoint = (modelMatrix * townPoint).xyz;
      townWindowNormal = normalize(mat3(modelMatrix) * townNormal);
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `
      #include <common>
      uniform sampler2D townRoomAtlas;
      uniform vec3 townRoomTint;
      uniform vec3 townGlassTint;
      uniform float townGlassDay;
      varying vec2 townWindowUv;
      varying vec3 townWindowPoint;
      varying vec3 townWindowNormal;
      vec3 townParallaxRoom() {
        vec2 st = townWindowUv;
        vec3 normal = normalize(townWindowNormal);
        vec3 tangent = vec3(normal.z, 0.0, -normal.x);
        vec3 incoming = normalize(townWindowPoint - cameraPosition);
        vec3 ray = vec3(dot(incoming, tangent) * 0.48, incoming.y * 0.65, -dot(incoming, normal));
        vec3 wall = vec3(ray.x > 0.0 ? 1.0 - st.x : st.x, ray.y > 0.0 ? 1.0 - st.y : st.y, 1.0);
        vec3 t = wall / max(abs(ray), vec3(0.0001));
        vec3 hit = vec3(st, 0.0) + min(min(t.x, t.y), t.z) * ray;
        float face = 0.0;
        vec2 inside = hit.xy;
        if (t.x < min(t.y, t.z)) {
          face = 1.0;
          inside = vec2(ray.x > 0.0 ? hit.z : 1.0 - hit.z, hit.y);
        } else if (t.y < min(t.x, t.z)) {
          face = ray.y > 0.0 ? 2.0 : 3.0;
          inside = vec2(hit.x, hit.z);
        }
        inside = clamp(inside, 0.025, 0.975);
        vec3 room = texture2D(townRoomAtlas, vec2((inside.x + face) / 4.0, inside.y)).rgb;
        float facing = clamp(-dot(incoming, normal), 0.0, 1.0);
        vec3 reflected = reflect(incoming, normal);
        float horizon = smoothstep(-0.28, 0.28, reflected.y + (st.y - 0.5) * 0.24);
        vec3 reflectedSky = townGlassTint * mix(0.56, 1.26, horizon);
        float reflection = pow(1.0 - facing, 3.0) * mix(0.30, 0.46, townGlassDay) + mix(0.08, 0.35, townGlassDay);
        float mullion = min(smoothstep(0.013, 0.025, abs(st.x - 0.5)), smoothstep(0.013, 0.022, abs(st.y - 0.54)));
        return mix(vec3(0.075, 0.064, 0.078), mix(room * townRoomTint, reflectedSky, reflection), mullion);
      }
    `).replace('#include <map_fragment>', 'diffuseColor.rgb *= townParallaxRoom();');
  };
  return material;
}
