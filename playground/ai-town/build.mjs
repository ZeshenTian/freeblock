import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createStaticServer } from '../../scripts/dev.mjs';

const root = resolve(import.meta.dirname, '../..');
const target = resolve(root, 'dist/ai-town.html');
const notice = await readFile(resolve(root,'node_modules/three/LICENSE'),'utf8');
const castNotice = await readFile(new URL('./NOTICE.txt', import.meta.url),'utf8');
const css = await readFile(new URL('./notebook.css', import.meta.url),'utf8');
const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
const bundle = await build({
  entryPoints: [resolve(import.meta.dirname, 'main.js')], bundle: true, loader:{'.bin':'binary','.glb':'binary'}, minify: true,
  target: 'es2022', format: 'iife', write: false, legalComments: 'inline',
});
await mkdir(resolve(root, 'dist'), { recursive: true });
await writeFile(target, html.replace('</head>', () => '<!-- Three.js\n'+notice+'--><script type="text/plain" id="cast-notice">'+castNotice+'</script></head>').replace('</style>',css+'</style>').replace('<script type="module" src="./main.js"></script>',
  () => '<script>' + bundle.outputFiles[0].text + '</script>'));
console.log(target);
if (process.argv.includes('--serve')) {
  const server = createStaticServer(root);
  server.listen(Number(process.env.PORT ?? 0), '127.0.0.1', () => {
    console.log('http://127.0.0.1:' + server.address().port + '/dist/ai-town.html');
  });
}
