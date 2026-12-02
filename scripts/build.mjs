import { build } from 'esbuild';
import { randomUUID } from 'node:crypto';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const output = path.join(root, 'dist/app.js');

const result = await build({
  entryPoints: [path.join(root, 'src/main.js')],
  outfile: output,
  format: 'esm',
  bundle: true,
  minify: true,
  target: 'es2022',
  write: false,
});

await mkdir(path.dirname(output), { recursive: true });
const tempFile = `${output}.${randomUUID()}`;
await writeFile(tempFile, result.outputFiles[0].contents, { flag: 'wx' });
await rename(tempFile, output);
console.log('[FreeBlock] Built dist/app.js');
