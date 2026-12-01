import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../app.js?v=20261201-grounded-exchanges';
import { Renderer } from '../renderer.js?v=20261201-grounded-exchanges';

test('the actual Canvas renderer handles 24-fighter team exchanges, trails, reduced motion and mobile aspect ratios', () => {
  const originals = { matchMedia: globalThis.matchMedia, ResizeObserver: globalThis.ResizeObserver, devicePixelRatio: globalThis.devicePixelRatio };
  let reduced = false, calls = 0, saves = 0;
  globalThis.matchMedia = query => ({ get matches() { return query.includes('reduced-motion') ? reduced : true; } });
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.devicePixelRatio = 2;
  const ctx = new Proxy({ globalAlpha: 1 }, {
    get(object, key) {
      if (key in object) return object[key];
      if (key === 'measureText') return text => ({ width: Array.from(text).length * 6 });
      return (...args) => {
        calls++;
        if (key === 'save') saves++; if (key === 'restore') saves--;
        for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `${key} must receive finite geometry`);
        if (['arc', 'ellipse'].includes(key)) assert.ok(args[2] >= 0);
      };
    },
    set(object, key, value) { if (typeof value === 'number') assert.ok(Number.isFinite(value), `${key} must be finite`); object[key] = value; return true; },
  });
  try {
    const canvas = { width: 0, height: 0, getContext: () => ctx, getBoundingClientRect: () => ({ width: 390, height: 500 }) };
    const renderer = new Renderer(canvas);
    const opts = { names: Array.from({ length: 24 }, (_, i) => `TEAM ${i % 3}`) };
    const a = new Match(72, 24, opts), b = new Match(72, 24, opts);
    for (let frame = 0; frame < 600; frame++) {
      for (let tick = 0; tick < 4; tick++) { a.update(); b.update(); }
      reduced = frame >= 300;
      renderer.rect = frame % 200 < 100 ? { width: 390, height: 500 } : { width: 844, height: 250 };
      renderer.draw(a);
    }
    while (!a.finished) { a.update(); b.update(); }
    renderer.draw(a);
    assert.ok(calls > 100000); assert.equal(saves, 0);
    assert.deepEqual(a.fighters, b.fighters); assert.deepEqual(a.stats, b.stats);
    assert.deepEqual(a.teamStandings, b.teamStandings); assert.equal(a.rng(), b.rng());
  } finally { Object.assign(globalThis, originals); }
});
