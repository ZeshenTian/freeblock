import { build } from 'esbuild';
import { randomUUID } from 'node:crypto';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
async function bundle(entry, filename) {
  const output = path.join(root, 'dist', filename);

  const result = await build({
    entryPoints: [path.join(root, 'src', entry)],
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
}
await Promise.all([bundle('main.js', 'app.js'), bundle('studio.js', 'studio.js')]);
console.log('[FreeBlock] Built play and studio entries');
