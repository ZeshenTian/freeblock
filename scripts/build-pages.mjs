// Assemble a self-contained static site in dist-pages/ ready for GitHub Pages (subpath-safe).
import { execFileSync } from 'node:child_process';
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'dist-pages');

execFileSync(process.execPath, [path.join(root, 'scripts/build.mjs')], {
  cwd: root,
  stdio: 'inherit',
});

await rm(outDir, { recursive: true, force: true });
await mkdir(path.join(outDir, 'dist'), { recursive: true });

for (const file of ['dist/basis', 'dist/soul.js', 'public/soul']) {
  await cp(path.join(root, file), path.join(outDir, file.replace('public/', '')), {recursive:true});
}
await cp(path.join(root, 'index.html'), path.join(outDir, 'index.html'));
await cp(path.join(root, 'style.css'), path.join(outDir, 'style.css'));
await cp(path.join(root, 'dist/studio.js'), path.join(outDir, 'dist/studio.js'));
await cp(path.join(root, 'dist/app.js'), path.join(outDir, 'dist/app.js'));
await cp(path.join(root, 'public/worlds'), path.join(outDir, 'worlds'), { recursive: true });
await writeFile(path.join(outDir, '.nojekyll'), '');

console.log('[FreeBlock] Static GitHub Pages bundle ready at dist-pages/');
