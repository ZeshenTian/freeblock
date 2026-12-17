// Export to a new local fixture. Never overwrite a checkout or copy live data.
import { build } from 'esbuild';
import { mkdir, readdir, realpath, writeFile, readFile, lstat } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { releaseFiles, checkedFile } from './soul-public.mjs';

const root = path.resolve(import.meta.dirname,'..');
const {values} = parseArgs({options:{out:{type:'string'},check:{type:'boolean'}}});
const scratch = path.join(root,'artifacts/day11');
const out = path.resolve(values.out || path.join(scratch,'standalone'));
if (path.dirname(out)!==scratch) throw Error('Use --out artifacts/day11/<unique-name>');
await mkdir(scratch,{recursive:true});
if (await realpath(scratch)!==scratch) throw Error('Unexpected symlink');
const graph = await build({absWorkingDir:root,entryPoints:['src/soul/studio.js','src/studio.js'],
  outdir:'dist',write:false,metafile:true,bundle:true,format:'esm',loader:{'.html':'text'}});
const files = new Set([...releaseFiles,'style.css','LICENSE','ASSETS.md','package.json','package-lock.json',
  'scripts/soul-api.mjs','scripts/soul-public.mjs','scripts/soul-assets.json','scripts/dev.mjs','scripts/dev-world.mjs',
  'scripts/build.mjs','scripts/build-pages.mjs','scripts/test-soul-assets.mjs','scripts/test-soul-core.mjs',
  'scripts/test-soul-life.mjs','skills/soul-studio/SKILL.md','docs/drops/day11.json']);
for (const file of Object.keys(graph.metafile.inputs)) {
  if (file.startsWith('node_modules/')) continue;
  if (!/^(?:src\/(?:soul\/|studio|soul-life)|client\/(?:world|npc|director|audio|soul-core)\/|public\/worlds\/)/.test(file)
      || /cassette|god-menu|night-story|world-logic|rumor-|detective-|\.env|\.\.\//i.test(file)) throw Error(file);
  files.add(file);
}
const result = new Map();
for (const file of files) {
  if (!(await lstat(path.join(root,file))).isFile()) throw Error(file);
  let data = await checkedFile(root,file);
  if (file==='scripts/build.mjs') data = data.toString().replace("bundle('main.js', 'app.js'), bundle('character/main.js', 'character.js'), ",'');
  if (file==='scripts/build-pages.mjs') data = data.toString().replace("'dist/app.js','dist/character.js',",'')
    .replace(/^const characterFiles = .*$/m,'const characterFiles = [];');
  if (file==='src/studio.js') data = data.toString().replace('?mode=play&lang=', '?mode=studio&soul=1&lang=');
  if (/^package(-lock)?\.json$/.test(file)) {
    const pkg = JSON.parse(data);
    pkg.name='freeblock-soul-studio';
    if (pkg.packages) pkg.packages[''].name=pkg.name;
    else pkg.scripts.test='node --test scripts/test-*.mjs';
    data=JSON.stringify(pkg,null,2)+'\n';
  }
  result.set(file,Buffer.from(data));
}
const html = await readFile(path.join(root,'scripts/world-studio/index.html'),'utf8');
result.set('index.html',Buffer.from(html.replace('World Studio','Soul Studio').replace(
  '<script type="module" src="./dist/studio.js"></script>',
  `<script type="module">await import(new URLSearchParams(location.search).get('soul')==='town'?'./dist/studio.js':'./dist/soul.js')</script>`)));
for (const suffix of ['','.zh-CN']) result.set('README'+suffix+'.md',await readFile(path.join(root,'docs/drops/day-11'+suffix+'.md')));
if (values.check) {
  if (await realpath(out)!==out) throw Error('Unexpected symlink');
  const scan = async (folder='') => {
    for (const entry of await readdir(path.join(out,folder),{withFileTypes:true})) {
      const key = folder+entry.name;
      if (entry.isDirectory() && ['node_modules','dist','dist-pages'].includes(key)) continue;
      if (entry.isDirectory()) await scan(key+'/');
      else if (!entry.isFile() || !result.has(key)) throw Error('Unexpected file: '+key);
    }
  };
  await scan();
  for (const [key,data] of result) if (!data.equals(await readFile(path.join(out,key)))) throw Error('Mismatch: '+key);
} else {
  await mkdir(out);
  for (const [key,data] of result) {
    await mkdir(path.dirname(path.join(out,key)),{recursive:true});
    await writeFile(path.join(out,key),data,{flag:'wx'});
  }
}
console.log(values.check?'Verified':'Exported',result.size,'files');
