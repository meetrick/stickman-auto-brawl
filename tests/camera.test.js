import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../app.js?v=20261205-discipline-weight';
import { SpectatorCamera } from '../camera.js?v=20261205-discipline-weight';

test('overview keeps the entire arena visible without stretching in portrait and landscape', () => {
  for (const [width, height] of [[334, 430], [820, 200], [1000, 567]]) {
    const view = new SpectatorCamera().frame(new Match(72), width, height, false);
    assert.ok(view.x * view.scale <= width / 2 + .001);
    assert.ok((1200 - view.x) * view.scale <= width / 2 + .001);
    assert.ok(view.y * view.scale <= height / 2 + .001);
    assert.ok((680 - view.y) * view.scale <= height / 2 + .001);
  }
});
test('portrait close-up enlarges fighters and stays inside the arena horizontally', () => {
  const world = new Match(72, 8, { showcase: true });
  const camera = new SpectatorCamera();
  const overview = camera.frame(world, 334, 430, false);
  const closeUp = camera.frame(world, 334, 430, true);
  assert.ok(closeUp.scale > overview.scale * 2);
  assert.ok(closeUp.x - 334 / closeUp.scale / 2 >= -.001);
  assert.ok(closeUp.x + 334 / closeUp.scale / 2 <= 1200.001);
});
test('camera switches and rotations cannot change seeded combat or consume RNG', () => {
  const a = new Match(8), b = new Match(8), camera = new SpectatorCamera();
  for (let i = 0; i < 1600; i++) {
    a.update(); b.update();
    camera.frame(a, i % 2 ? 334 : 820, i % 2 ? 430 : 200, i % 3 > 0);
  }
  assert.deepEqual(a.fighters, b.fighters);
  assert.deepEqual(a.stats, b.stats);
  assert.equal(a.rng(), b.rng());
});
test('pause freezes framing but explicit Auto under reduced motion can reframe; new rounds reset focus', () => {
  const world = new Match(72), camera = new SpectatorCamera();
  const initial = camera.frame(world, 334, 430, true);
  world.fighters[0].x = 100;
  let view = camera.frame(world, 334, 430, true);
  assert.equal(view.x, initial.x);
  world.time = 3;
  view = camera.frame(world, 334, 430, true, true);
  assert.notEqual(view.x, initial.x);
  const reframed = view;
  world.time += .01;
  view = camera.frame(world, 334, 430, true, true);
  assert.equal(view.x, reframed.x);
  camera.reset();
  view = camera.frame(world, 334, 430, true);
  assert.ok(Number.isFinite(view.x) && Number.isFinite(view.scale));
  assert.notEqual(view.x, initial.x);
});

function duel() {
  const world = new Match(12, 2);
  Object.assign(world.fighters[0], { x: 200, y: 400, z: 0 });
  Object.assign(world.fighters[1], { x: 260, y: 400, z: 0 });
  return world;
}
test('Auto follows a moving fight in portrait, short landscape and desktop canvases', () => {
  for (const [width, height] of [[390, 500], [844, 250], [1100, 620]]) {
    const world = duel(), camera = new SpectatorCamera();
    const initial = camera.frame(world, width, height, true);
    for (let tick = 1; tick <= 120; tick++) {
      world.time = tick / 60;
      world.fighters.forEach((f, i) => { f.x = 200 + i * 60 + 700 * tick / 120; });
      camera.frame(world, width, height, true);
    }
    assert.ok(camera.view.x > initial.x + 150, `${width}/${height} must pan with combat`);
    assert.ok(width / camera.view.scale < 1200, 'close-up must crop horizontally even in short landscape');
    for (const f of world.fighters) {
      const x = (f.x - camera.view.x) * camera.view.scale + width / 2;
      assert.ok(x > 20 && x < width - 20);
    }
  }
});
test('reduced-motion Auto keeps a static safe shot, then reframes an offscreen fight without a tween', () => {
  const world = duel(), camera = new SpectatorCamera();
  const initial = camera.frame(world, 390, 500, true, true);
  world.time = .1; world.fighters.forEach(f => { f.x += 10; });
  assert.equal(camera.frame(world, 390, 500, true, true).x, initial.x);
  world.time = .2; world.fighters.forEach((f, i) => { f.x = 1000 + i * 60; });
  const view = camera.frame(world, 390, 500, true, true);
  assert.ok(view.x > initial.x + 600);
  for (const f of world.fighters) {
    const x = (f.x - view.x) * view.scale + 195; assert.ok(x > 20 && x < 370);
  }
  world.time = .3; assert.equal(camera.frame(world, 390, 500, true, true).x, view.x);
});
test('reduced-motion shots stay still at arena edges and after fitting a wide fighting pair', () => {
  for (const [ax, bx] of [[28, 88], [1112, 1172], [500, 820]]) {
    const world = duel(), camera = new SpectatorCamera();
    world.fighters[0].x = ax; world.fighters[1].x = bx;
    const initial = camera.frame(world, 390, 500, true, true);
    world.time = .1; world.fighters.forEach(f => { f.y += 1; });
    const next = camera.frame(world, 390, 500, true, true);
    assert.equal(next.x, initial.x); assert.equal(next.y, initial.y); assert.equal(next.scale, initial.scale);
  }
});
test('Auto uses the actual attack target instead of a nearer bystander and avoids distant empty midpoints', () => {
  const world = new Match(12, 3), [a, target, bystander] = world.fighters;
  Object.assign(a, { x: 500, y: 400, cooldown: 0 }); Object.assign(target, { x: 560, y: 400 });
  Object.assign(bystander, { x: 505, y: 400 }); assert.ok(a.startAttack('Punch', target));
  assert.equal(new SpectatorCamera().frame(world, 390, 500, true).x, 530);
  const far = duel(); far.fighters[1].x = 1000;
  assert.equal(new SpectatorCamera().frame(far, 390, 500, true).x, 230);
});
test('a lethal hit focuses its surviving source and ignores future events', () => {
  const world = new Match(12, 3), [victim, bystander, source] = world.fighters;
  Object.assign(victim, { hp: 0, x: 100 }); Object.assign(bystander, { x: 200, y: 400 });
  Object.assign(source, { x: 950, y: 400 });
  world.events = [{ type: 'hit', fighter: victim.id, source: source.id, time: 0 }];
  const camera = new SpectatorCamera(); camera.frame(world, 390, 500, true);
  assert.equal(camera.focusId, source.id);
  camera.reset(); world.events[0].time = 1; camera.frame(world, 390, 500, true);
  assert.equal(camera.focusId, bystander.id);
});
test('paused camera mode changes and resize reframe immediately; Overview remains fixed during combat', () => {
  const world = duel(), camera = new SpectatorCamera();
  camera.frame(world, 390, 500, true);
  const overview = camera.frame(world, 390, 500, false);
  assert.equal(overview.x, 600); assert.equal(overview.y, 340);
  for (let tick = 1; tick <= 10; tick++) {
    world.time = tick; world.fighters.forEach(f => { f.x += 20; });
    const view = camera.frame(world, 390, 500, false); assert.equal(view.x, 600); assert.equal(view.y, 340);
  }
  const close = camera.frame(world, 844, 250, true);
  assert.equal(close.width, 844); assert.equal(close.height, 250); assert.ok(close.scale > overview.scale * 2);
  assert.deepEqual(camera.frame(world, 844, 250, true), close);
});

test('signature windups bring the attacking pair into portrait view and hold against competing signatures',()=>{
 const w=new Match(12,8),camera=new SpectatorCamera();
 w.fighters.forEach((f,i)=>{f.x=180+i*100;f.y=400;});camera.frame(w,390,464,true);
 const actor=w.fighters[4],victim=w.fighters[5];actor.x=950;victim.x=1000;
 actor.style='Taekwondo';actor.cooldown=0;actor.age=2;actor.attackVariants.Kick=2;actor.startAttack('Kick',victim);
 w.time=.05;camera.frame(w,390,464,true);assert.equal(camera.focusId,actor.id);assert.equal(camera.opponentId,victim.id);
 const rival=w.fighters[1];rival.style='Boxing';rival.age=2;rival.cooldown=0;rival.attackVariants.Punch=2;rival.startAttack('Punch',w.fighters[2]);
 for(let i=0;i<8;i++){w.time+=.05;actor.attack.elapsed+=.05;camera.frame(w,390,464,true);}
 assert.equal(camera.focusId,actor.id,'another signature cannot immediately steal focus');
 for(const f of [actor,victim]){const x=(f.x-camera.view.x)*camera.view.scale+195;assert.ok(x>15&&x<375);}
 camera.reset();assert.equal(camera.signatureKey,null);assert.equal(camera.opponentId,null);
});
test('overview and reduced-motion never acquire a dramatic signature target',()=>{
 const w=new Match(1,4),a=w.fighters[0];a.style='Taekwondo';a.cooldown=0;a.age=2;a.attackVariants.Kick=2;a.startAttack('Kick',w.fighters[1]);
 for(const [close,reduced]of [[false,false],[true,true]]){
  const camera=new SpectatorCamera();camera.frame(w,390,464,close,reduced);assert.equal(camera.signatureKey,null);
 }
});
