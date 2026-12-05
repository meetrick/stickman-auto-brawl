import test from 'node:test';
import assert from 'node:assert/strict';
import { Renderer } from '../renderer.js?v=20261205-discipline-weight';
import { Match } from '../app.js?v=20261205-discipline-weight';

test('real renderer tracks Auto on desktop and phone layouts, including explicit reduced-motion Auto', () => {
  const keys = ['matchMedia', 'ResizeObserver', 'devicePixelRatio'];
  const saved = Object.fromEntries(keys.map(k => [k, globalThis[k]]));
  let reduced = false;
  globalThis.matchMedia = query => ({ get matches() { return query.includes('reduced-motion') ? reduced : false; } });
  globalThis.ResizeObserver = class { observe() {} }; globalThis.devicePixelRatio = 2;
  const ctx = new Proxy({ globalAlpha: 1 }, {
    get: (o, k) => k in o ? o[k] : k === 'measureText' ? s => ({ width: s.length * 6 }) : (...args) => {
      for (const v of args) if (typeof v === 'number') assert.ok(Number.isFinite(v));
    },
    set: (o, k, v) => (o[k] = v, true),
  });
  try {
    for (const preference of [false, true]) for (const [width, height] of [[390, 500], [844, 250], [1100, 620]]) {
      reduced = preference;
      const renderer = new Renderer({ getContext: () => ctx, getBoundingClientRect: () => ({ width, height }) });
      assert.equal(renderer.overview, reduced, 'reduced-motion users still start with Overview');
      renderer.overview = false; // The existing camera button selects Auto.
      const world = new Match(12, 2), before = structuredClone(world.fighters);
      Object.assign(world.fighters[0], { x: 200, y: 400 }); Object.assign(world.fighters[1], { x: 260, y: 400 });
      renderer.draw(world); const initialX = renderer.camera.view.x;
      for (let tick = 1; tick <= 90; tick++) {
        world.time = tick / 60;
        world.fighters.forEach((f, i) => { f.x = 200 + i * 60 + 700 * tick / 90; });
        const snapshot = structuredClone(world.fighters); renderer.draw(world);
        assert.deepEqual(structuredClone(world.fighters), snapshot);
      }
      assert.equal(renderer.camera.view.closeUp, true, 'Auto must not depend on a mobile media query');
      assert.ok(renderer.camera.view.x > initialX + 150);
      renderer.overview = true; renderer.draw(world);
      assert.equal(renderer.camera.view.closeUp, false); assert.equal(renderer.camera.view.x, 600);
      assert.equal(world.stats.hits, 0); assert.equal(world.eliminations.length, 0);
      assert.deepEqual(world.fighters.map(f => f.hp), before.map(f => f.hp));
    }
  } finally {
    for (const k of keys) if (saved[k] === undefined) delete globalThis[k]; else globalThis[k] = saved[k];
  }
});
