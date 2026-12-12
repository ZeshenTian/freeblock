import { open, place, save } from './qa-street.mjs';
import { TOWN_THEME_IDS } from '../client/world/town-themes.js';
import assert from 'node:assert/strict';
export async function play(page, meta, prefix, track = false) {
  const shop = (name) => meta.rooms.find((r) => r.moduleId === 'mod_' + name);
  const key = () => page.keyboard.press('f');
  const state = () => page.evaluate(() => qa.getStoryState());
  const walkIn = async (name) => {
    const room = shop(name);
    await place(page, room, 0);
    await page.keyboard.down('w');
    try {
      await page.waitForFunction((id) => qa.getSoundscapeState().zone === id, room.id, { timeout: 5000 });
    } finally {
      await page.keyboard.up('w');
    }
  };
  await walkIn('retro_arcade');
  await key();
  assert.equal((await state()).stage, 'idle');
  await walkIn('laundromat');
  await key();
  console.log('wash', await state());
  await page.waitForFunction(() => qa.getStoryState().stage === 'carrying', null, { timeout: 7000 });
  await page.waitForTimeout(330);
  const target = shop('retro_arcade').id;
  const citizen = await page.evaluate(() => qa.getCitizenState()[0]);
  console.log('citizen', citizen?.state, citizen?.targetSlotId, citizen?.guiding);
  assert.equal((await state()).target, target);
  assert.equal(await page.evaluate(() => qa.getMinimapStats().target), target);
  await page.screenshot({ path: prefix + '-found.jpg' });
  await page.keyboard.press('h');
  await walkIn('retro_arcade');
  await key();
  assert.equal((await state()).stage, 'playing');
  for (const t of [1.47, 2.97, 4.47]) {
    await page.waitForFunction((t) => qa.getStoryState().elapsed >= t, t, { timeout: 3000 });
    await key();
    if (t === 2.97) await page.screenshot({ path: prefix + '-flash.jpg' });
  }
  await page.waitForFunction(() => qa.getStoryState().completed.includes('token'), null, { timeout: 2500 });
  await page.waitForTimeout(290);
  await page.screenshot({ path: prefix + '-won.jpg' });
  assert.equal((await state()).score, 3);
  if (track) {
    await walkIn('antique_shop');
    await key();
    await page.waitForFunction(() => qa.getStoryState().stage === 'carrying', null, { timeout: 6500 });
    await walkIn('afterglow_bar');
    await key();
    assert.ok((await state()).completed.includes('record'));
    assert.ok(await page.evaluate(() => qa.getAmbientState().music));
    await key();
    assert.equal(await page.evaluate(() => qa.getAmbientState().music), false);
  }
  return { citizen, state: await state() };
}
export async function stories(browser, base, out) {
  const rows = [];
  for (const theme of TOWN_THEME_IDS) {
    const { page, meta, errors } = await open(browser, base, theme, '');
    try {
      await page.locator('[data-id="sound"]').click();
      const result = await play(page, meta, out + '/' + theme, process.env.STREET_TOKEN_ONLY !== '1');
      rows.push({ theme, ...result, errors });
      await save(out, 'stories', rows);
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
}
