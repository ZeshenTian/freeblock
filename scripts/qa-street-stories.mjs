import { open, place, save } from './qa-street.mjs';
import { TOWN_THEME_IDS } from '../client/world/town-themes.js';
import assert from 'node:assert/strict';
import { stories as definitions } from '../client/director/shop-stories.js';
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
    await page.evaluate(() => {
      window.trackNotes = [];
      let armed = false;
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        // The switch cue marks the boundary between ambient jazz and the selected record.
        if (this.type === 'sine' && Math.abs(this.frequency.value - 493.88) < 0.01) armed = true;
        if (armed && this.type === 'triangle' && this.context.state === 'running')
          window.trackNotes.push(this.frequency.value);
        return start.apply(this, args);
      };
    });
    await key();
    assert.ok((await state()).completed.includes('record'));
    assert.ok(await page.evaluate(() => qa.getAmbientState().music));
    await page.waitForFunction(() => window.trackNotes.length >= 3, null, { timeout: 4500 });
    const notes = await page.evaluate(() => window.trackNotes.map((n) => Math.round(n * 100) / 100));
    console.log('record', notes);
    const expected = definitions.find((s) => s.id === 'record').notes.slice(0, 3);
    assert.deepEqual(
      notes.slice(0, 3),
      expected.map((n) => Math.round(n * 100) / 100),
    );
    assert.ok(await page.evaluate(() => qa.getAmbientState().jukeboxLights > 0));
    const scale = (value) =>
      page.waitForFunction((n) => qa.getSoundscapeState().musicScale === n, value, { timeout: 2500 });
    await scale(1);
    await page.screenshot({ path: prefix + '-record.jpg' });
    await key();
    assert.equal(await page.evaluate(() => qa.getAmbientState().music), false);
    await scale(0);
    const off = await page.evaluate(() => window.trackNotes.length);
    await page.waitForTimeout(650);
    assert.equal(await page.evaluate(() => window.trackNotes.length), off);
    await key();
    await scale(1);
    const sound = page.locator('[data-id="sound"]');
    await sound.click();
    await scale(0);
    await sound.click();
    await scale(1);
    await page.keyboard.down('s');
    try {
      await scale(0.25);
    } finally {
      await page.keyboard.up('s');
    }
    await place(page, shop('antique_shop'), 0);
    await scale(0);
  }
  return { citizen, state: await state(), notes: await page.evaluate(() => window.trackNotes) };
}
export async function stories(browser, base, out) {
  const rows = [];
  for (const theme of TOWN_THEME_IDS) {
    const { page, meta, errors } = await open(browser, base, theme, '');
    try {
      await page.locator('[data-id="sound"]').click();
      const result = await play(page, meta, out + '/' + theme, true);
      rows.push({ theme, ...result, errors });
      await save(out, 'stories', rows);
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
}
