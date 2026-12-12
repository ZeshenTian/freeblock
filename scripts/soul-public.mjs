import hashes from './soul-assets.json' with { type:'json' };
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const releaseFiles = [
  ...Object.keys(hashes),
  'public/worlds/room-catalog.json', 'public/worlds/scene-presets.json',
  'public/worlds/assets/mercer/street-slots.json',
  ...['studio.css','workbench-panels.css','GEIST-LICENSE.txt','BASIS-LICENSE.txt','CIW-LICENSE.txt'].map(f => 'public/soul/'+f),
];
export async function checkedFile(root,file) {
  const data = await readFile(path.join(root,file));
  if (hashes[file] && createHash('sha256').update(data).digest('hex') !== hashes[file]) throw Error('Asset changed: '+file);
  return data;
}
