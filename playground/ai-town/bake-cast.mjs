// Run with a Twinbridge source directory from FreeBlock main 6443c312.
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const source = resolve(process.argv[2]);
const result = await build({
  stdin: {
    contents: `export {buildResident} from './neighbours/model.js';
    export {town} from './neighbours/roster.js';`,
    resolveDir: source,
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  loader: { '.mesh': 'binary' },
});
const { town, buildResident } = await import(
  'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64')
);
const output = [];
const rgb = (n) => [n >> 16, (n >> 8) & 255, n & 255];
for (const id of [8, 19, 5, 3, 14, 10, 1, 12, 7, 15]) {
  const p = town[id],
    vertices = [],
    indices = [];
  for (const { data, index } of buildResident(p, 0.42, 'lean').batches) {
    const lookup = new Map();
    for (const i of index) {
      if (!lookup.has(i)) {
        lookup.set(i, vertices.length);
        const [x, y, z, nx, ny, nz, r, g, b, k, a, c, w] = data.subarray(i * 19, i * 19 + 13);
        let color = [r, g, b].map((v) => 255 * v);
        if ([1, 2, 6, 11].includes(k)) color = rgb(p.complexion);
        if (k === 3) color = rgb(p.hair);
        if (k === 2) color = rgb(0x352328);
        if (k === 6 && b > 72) {
          const u = Math.abs(r);
          if (Math.abs(g - 1563) < 2.4 && u > 11 && u < 48) color = rgb(p.brow);
          if ((u / 17) ** 2 + ((g - 1486) / 4) ** 2 < 1) color = rgb(0xb45851);
        }
        const v = Buffer.alloc(16);
        [x * 0.9, y, z * 0.95].forEach((n, j) => v.writeInt16LE(Math.round(n * 8), 2 * j));
        [nx, ny, nz].forEach((n, j) => v.writeInt8(Math.round(n * 127), 6 + j));
        color.forEach((n, j) => (v[9 + j] = Math.max(0, Math.min(255, n))));
        v[12] = a;
        v[13] = c;
        v[14] = Math.round(w * 255);
        vertices.push(v);
      }
      indices.push(lookup.get(i));
    }
  }
  if (vertices.length > 65535) throw Error('Cast exceeds uint16');
  console.log(id, vertices.length, indices.length);
  output.push(
    Buffer.from(new Uint32Array([vertices.length, indices.length]).buffer),
    ...vertices,
    Buffer.from(new Uint16Array(indices).buffer),
  );
}
writeFileSync(new URL('./scene/twinbridge.bin', import.meta.url), Buffer.concat(output));
