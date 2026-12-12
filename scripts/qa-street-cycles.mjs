import assert from 'node:assert/strict';
import { open, save } from './qa-street.mjs';
import { TOWN_THEME_IDS } from '../client/world/town-themes.js';

export async function cycles(browser, base, out) {
  const { page, errors } = await open(browser, base, TOWN_THEME_IDS[0], '', 9);
  const rows = [];
  try {
    const session = await page.context().newCDPSession(page);
    await session.send('Performance.enable');
    for (let i = 0; i < 10; i++) {
      const data = await page.evaluate(
        async (theme) => {
          const tick = () => new Promise(requestAnimationFrame);
          await qa.setTheme(theme);
          const state = qa.getStudioState();
          const first = state.loadedRooms.find((r) => r.moduleId === 'mod_corner_cafe');
          const old = qa.exportBlueprint();
          await qa.applyWorldPatch([
            {
              op: 'attach_room',
              slotId: first.id,
              url: './worlds/assets/shops/mod_laundromat.glb',
              profile: 'mercer_shop',
            },
          ]);
          const check = () => qa.getStudioState().loadedRooms.find((r) => r.id === first.id).moduleId;
          if (check() !== 'mod_laundromat') throw Error('Room replacement lost');
          await qa.undo();
          if (JSON.stringify(qa.exportBlueprint()) !== JSON.stringify(old)) throw Error('Undo mismatch');
          await qa.redo();
          if (check() !== 'mod_laundromat') throw Error('Redo mismatch');
          await qa.undo();
          await tick();
          await tick();
          let lights = 0;
          window.sceneQA?.traverse((n) => {
            if (n.isLight) lights++;
          });
          const { geometries, textures } = qa.getRenderStats();
          return { theme, lights, geometries, textures };
        },
        TOWN_THEME_IDS[i % 4],
      );
      await session.send('HeapProfiler.collectGarbage');
      const { metrics } = await session.send('Performance.getMetrics');
      data.listeners = metrics.find((r) => r.name === 'JSEventListeners')?.value;
      rows.push(data);
      await save(out, 'cycles', rows);
      console.log(i, data);
      if (i >= 4)
        for (const key of ['lights', 'geometries', 'textures', 'listeners'])
          assert.ok(data[key] <= rows[i - 4][key] + (key === 'lights' ? 0 : 5), key + ' grew');
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
