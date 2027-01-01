import { build } from 'esbuild';
import { randomUUID } from 'node:crypto';
import { cp, mkdir, rename, writeFile } from 'node:fs/promises';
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
    loader: { '.html': 'text' },
    write: false,
  });

  await mkdir(path.dirname(output), { recursive: true });
  const tempFile = `${output}.${randomUUID()}`;
  await writeFile(tempFile, result.outputFiles[0].contents, { flag: 'wx' });
  await rename(tempFile, output);
}
await cp(path.join(root, 'node_modules/three/examples/jsm/libs/basis'), path.join(root, 'dist/basis'), {recursive:true});
await Promise.all([bundle('main.js', 'app.js'), bundle('character/main.js', 'character.js'), bundle('soul/studio.js', 'soul.js'), bundle('studio.js', 'studio.js'), bundle('behavior/mini.js', 'behavior.js')]);
await import('../playground/ai-town/build.mjs');
console.log('[FreeBlock] Built town, play and studio entries');
