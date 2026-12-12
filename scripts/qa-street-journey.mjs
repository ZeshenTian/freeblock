import { open, save } from './qa-street.mjs';
import assert from 'node:assert/strict';
import { execFileSync as exec } from 'node:child_process';
import { join } from 'node:path';

// Follow navigation waypoints using W and mouse deltas. Never assign player positions.
export async function journey(browser, base, out) {
  const { page, errors, meta } = await open(browser, base, 'tokyo_shibuya_rain', '', 3, out);
  const clip = page.video();
  const trace = [];
  try {
    const rooms = meta.rooms;
    await page.locator('[data-id="sound"]').click();
    const canvas = page.locator('#viewport');
    await canvas.click();
    const locked = await page.evaluate(() => !!document.pointerLockElement);
    if (!locked) await page.mouse.down();
    const travel = async (goal) => {
      const result = await page.evaluate((goal) => {
        const [x, y, z] = qa.getStudioState().player;
        return { start: { x, y, z }, path: qa.routeBetween({ x, y, z }, goal).points };
      }, goal);
      console.log(JSON.stringify(result));
      assert.ok(result.path);
      await page.keyboard.down('w');
      try {
        const next = await page.evaluate(async (path) => {
          const rows = [];
          for (const goal of path) {
            const t = performance.now();
            for (;;) {
              const {
                player: [x, y, z],
                yaw,
              } = qa.getStudioState();
              const change = Math.atan2(x - goal.x, z - goal.z) - yaw;
              const dx = Math.round(-Math.atan2(Math.sin(change), Math.cos(change)) / 0.002);
              if (Math.hypot(x - goal.x, z - goal.z) < 0.18) {
                rows.push([x, z]);
                break;
              }
              if (performance.now() - t > 16000) throw Error('Blocked ' + JSON.stringify({ x, z, goal, yaw, dx }));
              document
                .querySelector('#viewport')
                .dispatchEvent(new MouseEvent('mousemove', { bubbles: true, movementX: dx }));
              await new Promise(requestAnimationFrame);
            }
          }
          return rows;
        }, result.path);
        trace.push({ result, next });
      } finally {
        await page.keyboard.up('w');
      }
    };
    const wash = rooms.find((r) => r.moduleId === 'mod_laundromat'),
      game = rooms.find((r) => r.moduleId === 'mod_retro_arcade');
    await travel(wash.entry.outside);
    await travel(wash.entry.inside);
    await page.keyboard.press('f');
    await page.waitForFunction(() => qa.getStoryState().stage === 'carrying', null, { timeout: 7000 });
    await page.waitForTimeout(1300);
    await travel(wash.entry.outside);
    await travel(game.entry.outside);
    await travel(game.entry.inside);
    await page.waitForTimeout(800);
    await page.keyboard.press('f');
    for (const t of [1.55, 3.05, 4.55]) {
      await page.waitForFunction((t) => qa.getStoryState().elapsed >= t, t, { timeout: 4000 });
      await page.keyboard.press('f');
    }
    await page.waitForTimeout(2300);
    const state = await page.evaluate(() => qa.getStoryState());
    await save(out, 'journey', { trace, state, errors });
    assert.deepEqual(state.completed, ['token']);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  exec('ffmpeg', [
    '-loglevel',
    'error',
    '-i',
    await clip.path(),
    '-vf',
    'fps=25',
    '-c:v',
    'libx264',
    '-crf',
    '17',
    '-pix_fmt',
    'yuv420p',
    '-an',
    '-movflags',
    '+faststart',
    join(out, 'journey.mp4'),
  ]);
}
