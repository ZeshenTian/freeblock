import { build } from 'esbuild';
import { randomUUID } from 'node:crypto';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const output = path.join(root, 'dist/studio.js');
const result = await build({
  entryPoints: [path.join(root, 'src/studio.js')],
  outfile: output, bundle: true, format: 'esm', minify: true, target: 'es2022', write: false,
});
await mkdir(path.dirname(output), { recursive: true });
const temp = output + '.' + randomUUID();
await writeFile(temp, result.outputFiles[0].contents, { flag: 'wx' });
await rename(temp, output);
console.log('Built dist/studio.js');
