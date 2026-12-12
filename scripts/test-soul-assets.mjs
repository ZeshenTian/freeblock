import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import manifest from './soul-assets.json' with { type:'json' };

test('Only reviewed character and street assets ship', () => {
  const assets = readdirSync('public',{recursive:true}).filter(p => /\.(glb|gltf|hdr|woff2|fbx|onnx|pt|bin)$/i.test(p)).map(p => 'public/'+p);
  assert.deepEqual(assets.sort(), Object.keys(manifest).sort());
  for (const file of assets) assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'), manifest[file], file);
});
