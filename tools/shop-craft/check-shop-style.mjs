import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import catalog from '../../public/worlds/room-catalog.json' with { type: 'json' };
import { shopProfiles, finishes } from '../../client/world/shop-style.js';
import { TOWN_THEME_IDS } from '../../client/world/town-themes.js';

export async function inspectShops(profiles = shopProfiles, rows = catalog) {
  const seen = new Set(),
    ids = new Set(),
    report = [];
  for (const row of rows.filter((r) => r.profile === 'mercer_shop')) {
    if (!/^\.\/worlds\/assets\/(?:mercer|shops)\/mod_\w+\.glb$/.test(row.url)) throw Error(row.id + ' invalid URL');
    const moduleId = row.url.split('/').pop().slice(0, -4);
    const anchors = profiles[moduleId];
    const fail = (key) => {
      throw Error(moduleId + ' ' + key);
    };
    if (seen.has(moduleId) || ids.has(row.id)) fail('duplicate identity');
    ids.add(row.id);
    seen.add(moduleId);
    if (!anchors) fail('missing profile');
    const bytes = await readFile(new URL('../../public/' + row.url, import.meta.url));
    if (
      bytes.toString('ascii', 0, 4) !== 'glTF' ||
      bytes.readUInt32LE(8) !== bytes.length ||
      bytes.toString('ascii', 16, 20) !== 'JSON'
    )
      fail('GLB');
    if (row.url.includes('/shops/') && bytes.length >= 4000000) fail('size');
    const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
    const materials = gltf.materials.map((m) => m.name),
      nodes = gltf.nodes.map((n) => n.name).filter(Boolean);
    if (!materials.includes(anchors.protect)) fail('missing material ' + anchors.protect);
    const { jamb, offset = 0, sill, top } = anchors;
    if (
      ![jamb, offset, sill, top].every(Number.isFinite) ||
      jamb < 0.75 ||
      Math.abs(offset) + jamb >= row.footprintHint.width / 2 ||
      sill < 0 ||
      top < 2.25 ||
      sill >= top
    )
      fail('entry bounds');
    const previews = TOWN_THEME_IDS.map((theme) => {
      if (!finishes[theme]) fail(theme);
      return [2, -2].map((d) => theme + '_' + moduleId + '_day_' + d + '.jpg');
    });
    report.push({
      moduleId,
      anchors,
      clearX: [offset - jamb + 0.05, offset + jamb - 0.05],
      protectedAbove: top,
      bytes: bytes.length,
      nodes,
      materials,
      previews,
    });
  }
  if (seen.size !== 9 || Object.keys(profiles).some((id) => !seen.has(id)))
    throw Error('Expected one profile for each of nine catalog GLBs');
  return report;
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ?? 'artifacts/street';
  const rows = await inspectShops();
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'shop-index.json'), JSON.stringify(rows, null, 2) + '\n');
  console.log(rows.length + ' shops / ' + rows.reduce((n, row) => n + row.previews.length, 0) + ' storefronts indexed');
}
