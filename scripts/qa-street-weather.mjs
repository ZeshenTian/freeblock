import assert from 'node:assert/strict';
import { join } from 'node:path';
import { play } from './qa-street-stories.mjs';
import { WORLD_TIMES, WORLD_WEATHERS_KIND } from '../client/world/world-blueprint.js';
import { open, place, save } from './qa-street.mjs';

export async function weather(browser, base, out) {
  const { page, meta, errors } = await open(browser, base, 'tokyo_shibuya_rain', '');
  const rows = [];
  try {
    const washer = meta.rooms.find((r) => r.moduleId === 'mod_laundromat');
    await place(page, washer, -2);
    await page.keyboard.press('f');
    await page.waitForFunction(() => qa.getStoryState().stage === 'carrying', null, { timeout: 7500 });
    const before = await page.evaluate(() => qa.getStoryState().target);
    await place(page, washer, 2);
    for (const time of WORLD_TIMES) {
      for (const kind of WORLD_WEATHERS_KIND) {
        await page.evaluate(
          ([time, kind]) => {
            qa.setTimeOfDay(time);
            qa.setWeatherKind(kind);
          },
          [time, kind],
        );
        await page.waitForTimeout(400);
        const row = await page.evaluate(() => qa.getLightingState());
        assert.equal(row.timeOfDay, time);
        assert.equal(row.weather, kind);
        assert.equal(row.snowCover, Number(kind === 'snow'));
        assert.equal(row.precipitation.visible, ['rain', 'snow'].includes(kind));
        assert.equal(row.precipitation.kind, ['rain', 'snow'].includes(kind) ? kind : 'none');
        if (kind === 'clear') assert.equal(row.wetness, 0);
        if (kind === 'rain') assert.ok(row.wetness > 0.8);
        assert.equal(await page.evaluate(() => qa.getStoryState().target), before);
        await page.screenshot({ path: join(out, 'weather-' + time + '-' + kind + '.jpg') });
        rows.push(row);
      }
    }
    const reset = await page.evaluate(() => {
      qa.setTimeOfDay('day');
      return qa.setWeatherKind('clear');
    });
    for (const key of [
      'snowCover',
      'wetness',
      'exposure',
      'sunIntensity',
      'lampIntensity',
      'zenithColor',
      'horizonColor',
    ])
      assert.equal(reset[key], rows[0][key]);
    assert.equal(reset.precipitation.visible, false);
    assert.equal(await page.evaluate(() => qa.getStoryState().stage), 'carrying');
    const arcade = meta.rooms.find((r) => r.moduleId === 'mod_retro_arcade');
    await page.evaluate(
      (id) =>
        qa.applyWorldPatch([
          { op: 'attach_room', slotId: id, url: './worlds/assets/shops/mod_corner_cafe.glb', profile: 'mercer_shop' },
        ]),
      arcade.id,
    );
    assert.equal(await page.evaluate(() => qa.getStoryState().stage), 'idle');
    assert.ok(!(await page.evaluate(() => qa.getMinimapStats().target)));
    await place(page, washer, -2);
    await page.keyboard.press('f');
    assert.equal(await page.evaluate(() => qa.getAmbientState().feedback?.type), 'laundromat_drum');
    assert.equal(await page.evaluate(() => qa.getStoryState().stage), 'idle');
    await page.evaluate(() => qa.undo());
    await page.evaluate(() => qa.applyWorldPatch([{ op: 'remove_npc' }]));
    assert.deepEqual(await page.evaluate(() => qa.getCitizenState()), []);
    const solo = await play(page, meta, join(out, 'silent-solo'), false);
    assert.deepEqual(solo.state.completed, ['token']);
    await page.evaluate(() => qa.setTheme('ny_neon_dusk'));
    assert.equal(await page.evaluate(() => qa.getStoryState().stage), 'idle');
    assert.ok(!(await page.evaluate(() => qa.getMinimapStats().target)));
    assert.deepEqual(errors, []);
    await save(out, 'weather', { rows, reset, solo, errors });
  } finally {
    await page.close();
  }
}
