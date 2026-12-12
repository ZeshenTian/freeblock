import { join } from 'node:path';
import { execFileSync as exec } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { open, place, save } from './qa-street.mjs';
import { TOWN_THEME_IDS } from '../client/world/town-themes.js';

export async function walks(browser, base, out) {
  const video = join(out, 'walks');
  await mkdir(video, { recursive: true });
  const list = [];
  for (const theme of TOWN_THEME_IDS) {
    const { page, meta, errors } = await open(browser, base, theme, '&hud=0', 9, video);
    const room = meta.rooms.find((r) => r.moduleId === 'mod_corner_cafe');
    const clip = page.video();
    try {
      await place(page, room, 6);
      await page.evaluate(() => {
        const samples = (window.walkQA = []);
        const canvas = document.querySelector('canvas');
        const c = document.createElement('canvas');
        c.width = 32;
        c.height = 18;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        let last = 0;
        function sample(t) {
          if (t - last > 100) {
            ctx.drawImage(canvas, 0, 0, 32, 18);
            const pixels = ctx.getImageData(0, 0, 32, 18).data;
            let light = 0;
            for (let i = 0; i < pixels.length; i += 4)
              light += 0.213 * pixels[i] + 0.715 * pixels[i + 1] + 0.072 * pixels[i + 2];
            const fill = window.sceneQA?.getObjectByName('Studio shop interior fill');
            samples.push({
              t,
              light: light / 576,
              player: qa.getStudioState().player,
              fill: fill?.position.toArray(),
              intensity: fill?.intensity,
            });
            last = t;
          }
          requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      });
      await page.waitForTimeout(1050);
      await page.keyboard.down('w');
      await page.waitForFunction((id) => qa.getSoundscapeState().zone === id, room.id, { timeout: 5500 });
      await page.waitForTimeout(740);
      await page.keyboard.up('w');
      await page.waitForTimeout(1050);
      await page.keyboard.down('s');
      await page.waitForTimeout(2070);
      await page.keyboard.up('s');
      await page.waitForTimeout(1000);
      const trace = await page.evaluate(() => walkQA);
      await save(video, theme, trace);
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
    const file = await clip.path();
    exec('ffmpeg', [
      '-loglevel',
      'error',
      '-sseof',
      '-7.3',
      '-i',
      file,
      '-vf',
      'fps=25',
      '-c:v',
      'libx264',
      '-crf',
      '17',
      '-pix_fmt',
      'yuv420p',
      '-an',
      join(video, theme + '.mp4'),
    ]);
    list.push("file '" + theme + ".mp4'");
  }
  await writeFile(join(video, 'clips.txt'), list.join('\n'));
  exec('ffmpeg', [
    '-loglevel',
    'error',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    join(video, 'clips.txt'),
    '-c',
    'copy',
    '-movflags',
    '+faststart',
    join(out, 'four-cities.mp4'),
  ]);
}
