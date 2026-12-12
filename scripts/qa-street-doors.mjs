import assert from 'node:assert/strict';
import { open, save, place } from './qa-street.mjs';
import { TOWN_THEME_IDS } from '../client/world/town-themes.js';

export async function doors(browser, base, out) {
  const rows = [];
  for (const theme of TOWN_THEME_IDS) {
    const { page, meta, errors } = await open(browser, base, theme, '');
    try {
      for (const room of meta.rooms) {
        await place(page, room, 0);
        const expected = await page.evaluate(
          (id) => qa.getStudioState().interactables.find((i) => i.id === id)?.type,
          room.id,
        );
        await page.keyboard.down('w');
        try {
          await page.waitForFunction((id) => qa.getSoundscapeState().zone === id, room.id, { timeout: 4500 });
        } finally {
          await page.keyboard.up('w');
        }
        await page.keyboard.press('f');
        const action = await page.evaluate(() => qa.getAmbientState().feedback?.type);
        assert.equal(action, expected, theme + ' ' + room.moduleId + ' ' + action + ' vs ' + expected);
        await page.keyboard.down('s');
        try {
          await page.waitForFunction(() => qa.getSoundscapeState().zone === 'street', null, { timeout: 4500 });
        } finally {
          await page.keyboard.up('s');
        }
        rows.push({ theme, shop: room.moduleId, action });
        await save(out, 'doors', rows);
      }
      assert.deepEqual(errors, []);
      console.log(theme, rows.length);
    } finally {
      await page.close();
    }
  }
  assert.equal(rows.length, 36);
}
