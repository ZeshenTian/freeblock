import { cp, lstat, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import './build.mjs';

const root = path.resolve(import.meta.dirname, '..');
const output = path.join(root, 'dist-pages');
await rm(output, { recursive: true, force: true });
await mkdir(path.join(output, 'dist'), { recursive: true });
for (const file of ['index.html', 'style.css', 'dist/studio.js']) {
  await cp(path.join(root, file), path.join(output, file));
}
const worlds = path.join(root, 'public/worlds');
for (const file of ['room-catalog.json', 'scene-presets.json', 'assets']) {
  await cp(path.join(worlds, file), path.join(output, 'worlds', file), {
    recursive: true,
    filter: async source => {
      const stat = await lstat(source);
      return stat.isDirectory() || stat.isFile() && (source.endsWith('.glb') || path.dirname(source) === worlds);
    },
  });
}
await writeFile(path.join(output, '.nojekyll'), '');
console.log('Static site ready in dist-pages/');
