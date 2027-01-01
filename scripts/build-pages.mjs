// Assemble a self-contained static site in dist-pages/ ready for GitHub Pages (subpath-safe).
import { execFileSync } from 'node:child_process';
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { releaseFiles, checkedFile } from './soul-public.mjs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'dist-pages');

execFileSync(process.execPath, [path.join(root, 'scripts/build.mjs')], {
  cwd: root,
  stdio: 'inherit',
});

await rm(outDir, { recursive: true, force: true });
await mkdir(path.join(outDir, 'dist'), { recursive: true });

const characterFiles = ['character.html', 'character/studio.css', ...[0,1,2,3].map(i => 'character/'+i+'.webp')];
const behaviorFiles = ['behavior.html', 'behavior/style.css'];
for (const file of [...releaseFiles, ...[...characterFiles, ...behaviorFiles].map(name => 'public/' + name)]) {
  const target = path.join(outDir,file.slice('public/'.length));
  await mkdir(path.dirname(target),{recursive:true});
  await writeFile(target,await checkedFile(root,file));
}
for (const file of ['index.html','style.css','dist/ai-town.html','LICENSE','ASSETS.md','dist/app.js','dist/character.js','dist/studio.js','dist/soul.js','dist/behavior.js',
  'dist/basis/basis_transcoder.js','dist/basis/basis_transcoder.wasm']) {
  await cp(path.join(root,file),path.join(outDir,file));
}
await mkdir(path.join(outDir, 'generations'));
for (const file of ['index.html','style.css','app.js','game.js','i18n.js','story.js','town.js']) {
  await writeFile(path.join(outDir,'generations',file),await checkedFile(root,'examples/generations/'+file));
}
await mkdir(path.join(outDir,'playground/ai-town'),{recursive:true});
await cp(path.join(root,'playground/ai-town/NOTICE.txt'),path.join(outDir,'playground/ai-town/NOTICE.txt'));
for (const name of ['three','three-mesh-bvh']) {
  await cp(path.join(root,'node_modules',name,'LICENSE'),path.join(outDir,name+'-LICENSE.txt'));
}
await writeFile(path.join(outDir, '.nojekyll'), '');

console.log('[FreeBlock] Static GitHub Pages bundle ready at dist-pages/');
