import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../app.js?v=20261205-discipline-weight';
import { cinematicSample, rigPose } from '../cinematic-rig.js?v=20261205-discipline-weight';
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function attack(style, name, variant = 0) {
  const [f, target] = new Match(12, 2, { styles: [style, style] }).fighters;
  f.cooldown = 0; f.attackVariants[name] = variant; f.startAttack(name, target); return f;
}
function at(f, elapsed) { f.attack.elapsed = elapsed; const s = cinematicSample(f); return { ...s, pose: rigPose(s.rig, s.contacts) }; }
test('boxing coils before a late acceleration and reaches extension at actual contact', () => {
  for (const variant of [0, 1]) {
    const f = attack('Boxing', 'Punch', variant), hand = variant ? 'off' : 'main';
    const load = at(f, f.attack.contactAt * .75), hit = at(f, f.attack.contactAt);
    assert.ok(distance(load.pose.shoulder, load.pose[hand].tip) < 34);
    assert.ok(distance(hit.pose.shoulder, hit.pose[hand].tip) > 45);
    // The pelvis now begins driving before the late hand acceleration.
    assert.ok(hit.pose.hip[0] > load.pose.hip[0] + 4);
    assert.ok(load.rig[3] < 0 && hit.rig[3] > .6);
    assert.equal(hit.contact, f.getMove('Punch').windup);
    assert.deepEqual(hit.contacts, [true, true]); assert.equal(f.z, 0);
  }
});
test('taekwondo kicks rechamber after extension while retaining a grounded support', () => {
  for (const variant of [0, 1]) {
    const f = attack('Taekwondo', 'Kick', variant), contact = f.attack.contactAt;
    const load = at(f, contact * .75), hit = at(f, contact), recovery = at(f, contact + (f.attack.duration - contact) * .42);
    assert.ok(Math.abs(load.rig[10]) > 1.9); assert.ok(Math.abs(hit.rig[10]) < .1);
    assert.ok(Math.abs(recovery.rig[10]) > 1.8);
    for (const p of [load, hit, recovery]) { assert.equal(p.contacts[1], true); assert.ok(Math.abs(p.pose.back.tip[1]) < 1e-6); }
    assert.ok(hit.pose.front.tip[1] < -65); assert.equal(f.z, 0);
  }
});

// Real contacts, not staged poses, choose the live victim's response.
import { contactCues } from '../exchange-motion.js?v=20261205-discipline-weight';
import { MotionDirector } from '../motion-director.js?v=20261205-discipline-weight';
function contact(style, name, guard = false) {
  const w = new Match(12, 2, { styles: [style, 'Boxing'] }), [a, f] = w.fighters;
  Object.assign(a, { x: 500, y: 400 }); Object.assign(f, { x: 550, y: 400, facing: -1 });
  w.rng = () => .5;
  if (guard) { assert.ok(f.startDefense('guard', a, w)); f.defense.elapsed = .08; }
  assert.ok(a.hit(f, w, name)); w.time = .025;
  return { w, a, f, cue: contactCues(w).get(f.id) };
}
test('actual head and body contacts produce opposite torso reactions without adding launches', () => {
  const head = contact('Boxing', 'Punch'), body = contact('Kickboxing', 'Kick'), upper = contact('Boxing', 'Uppercut');
  const h = cinematicSample(head.f, head.cue), b = cinematicSample(body.f, body.cue), u = cinematicSample(upper.f, upper.cue);
  assert.equal(head.cue.kind, 'head'); assert.equal(body.cue.kind, 'body'); assert.equal(upper.cue.kind, 'uppercut');
  assert.ok(h.rig[3] * head.f.hitSide > .7); assert.ok(b.rig[3] * body.f.hitSide < -.8);
  assert.ok(Math.abs(u.rig[4]) > Math.abs(h.rig[4]));
  for (const scene of [head, body, upper]) { assert.equal(scene.f.z, 0); assert.equal(scene.f.vz, 0); }
});
test('a recorded block compresses the guard, retains counterplay and never becomes a hit reaction', () => {
  const { w, a, f, cue } = contact('Boxing', 'Punch', true), before = structuredClone(f);
  assert.equal(cue.kind, 'block'); assert.equal(f.stun, 0); assert.equal(f.counterTargetId, a.id);
  const compressed = cinematicSample(f, cue), plain = cinematicSample(f);
  assert.equal(compressed.clip, 'guard'); assert.ok(compressed.rig[1] > plain.rig[1] + 2);
  const director = new MotionDirector(); director.observe(w); director.poseFor(f, w.time);
  assert.deepEqual(structuredClone(f), before);
  w.time = .4; assert.equal(contactCues(w).size, 0);
});
test('event cues ignore future contacts and recover from a truncated or empty event feed', () => {
  const { w, f } = contact('Boxing', 'Punch');
  w.time = -.01; assert.equal(contactCues(w).size, 0);
  w.time = .03; assert.equal(contactCues(w).get(f.id).kind, 'head');
  w.events = []; assert.equal(contactCues(w).size, 0);
  assert.ok(cinematicSample(f).rig.every(Number.isFinite));
});
test('all style guard and dodge cycles stay grounded and preserve exact bone lengths', () => {
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const style of ['Ninja', 'Boxing', 'Judo', 'Kickboxing', 'Taekwondo']) for (const kind of ['guard', 'dodge']) {
    const [f] = new Match(12, 2, { styles: [style] }).fighters;
    f.defense = { kind, duration: .36, elapsed: 0, used: true };
    for (let frame = 0; frame <= 120; frame++) {
      f.defense.elapsed = .36 * frame / 120;
      const s = cinematicSample(f), p = rigPose(s.rig, s.contacts);
      for (const arm of [p.main, p.off]) {
        assert.ok(Math.abs(dist(p.shoulder, arm.joint) - 23) < 1e-6);
        assert.ok(Math.abs(dist(arm.joint, arm.tip) - 23) < 1e-6);
      }
      for (const leg of [p.front, p.back]) {
        assert.ok(Math.abs(dist(p.hip, leg.joint) - 29) < 1e-6);
        assert.ok(Math.abs(dist(leg.joint, leg.tip) - 29) < 1e-6);
        assert.ok(Math.abs(leg.tip[1]) < 1e-6);
      }
    }
  }
});
test('observing and rendering real team exchanges cannot change attacks, RNG, KOs or team results', () => {
  const options = { names: Array.from({ length: 12 }, (_, i) => `TEAM ${i % 3}`) };
  const a = new Match(72, 12, options), b = new Match(72, 12, options), director = new MotionDirector();
  let cues = 0;
  while (!a.finished) {
    a.update(); b.update(); director.observe(a); cues += director.cues.size;
    for (const f of a.fighters) director.poseFor(f, a.time);
  }
  assert.ok(cues > 100); assert.deepEqual(a.fighters, b.fighters); assert.deepEqual(a.stats, b.stats);
  assert.deepEqual(a.teamStandings, b.teamStandings); assert.deepEqual(a.eliminations, b.eliminations); assert.equal(a.rng(), b.rng());
});

import { alignContact } from '../exchange-motion.js?v=20261205-discipline-weight';
import { visualPose, fighterScale } from '../motion-director.js?v=20261205-discipline-weight';
import { sampleStudyActor } from '../motion-study.js?v=20261205-discipline-weight';
test('near punches meet the opponent instead of passing through their head, without moving support feet', () => {
  const w = new Match(12, 2, { styles: ['Boxing', 'Taekwondo'] }), [f, target] = w.fighters;
  Object.assign(f, { x: 500, y: 400, cooldown: 0 }); Object.assign(target, { x: 555, y: 400, facing: -1 });
  f.startAttack('Punch', target); f.attack.elapsed = f.attack.contactAt;
  const raw = visualPose(f), targetPose = visualPose(target), before = structuredClone(w.fighters);
  const director = new MotionDirector(); director.observe(w); const p = director.poseFor(f, .1);
  const scale = fighterScale(f), ts = fighterScale(target);
  const hand = [f.x + p.main.tip[0] * scale, f.y + p.main.tip[1] * scale];
  const head = [target.x + targetPose.head[0] * ts * target.facing, target.y + (targetPose.head[1] + 5) * ts];
  assert.ok(distance(hand, head) < .01);
  assert.ok(distance(p.front.tip, raw.front.tip) < 1e-6); assert.ok(distance(p.back.tip, raw.back.tip) < 1e-6);
  assert.ok(Math.abs(distance(p.shoulder, p.main.joint) - 23) < 1e-6);
  assert.ok(Math.abs(distance(p.main.joint, p.main.tip) - 23) < 1e-6);
  assert.deepEqual(structuredClone(w.fighters), before);
});
test('contact correction respects reach and depth and cannot lengthen an arm or leg', () => {
  for (const [style, name] of [['Boxing', 'Punch'], ['Taekwondo', 'Kick']]) {
    const w = new Match(12, 2, { styles: [style, 'Boxing'] }), [f, target] = w.fighters;
    Object.assign(f, { x: 500, y: 400, cooldown: 0 }); Object.assign(target, { x: 900, y: 400, facing: -1 });
    f.startAttack(name, target); f.attack.elapsed = f.attack.contactAt;
    const raw = visualPose(f), tp = visualPose(target), p = alignContact(f, raw, target, tp, 1, 1);
    const limb = name === 'Kick' ? 'front' : 'main', root = name === 'Kick' ? p.hip : p.shoulder, size = name === 'Kick' ? 29 : 23;
    assert.ok(Math.abs(distance(root, p[limb].joint) - size) < 1e-6);
    assert.ok(Math.abs(distance(p[limb].joint, p[limb].tip) - size) < 1e-6);
    assert.deepEqual(p.back, raw.back);
    target.y = 480; assert.equal(alignContact(f, raw, target, tp, 1, 1), raw);
    target.y = 400; target.hp = 0; assert.equal(alignContact(f, raw, target, tp, 1, 1), raw);
  }
});
test('the study pairs a successful counter and three connected-looking grounded combo beats without scoring', () => {
  const w = new Match(12, 2, { styles: ['Boxing', 'Taekwondo'] }), before = structuredClone(w.fighters);
  const beats = [5.44, 9.15, 9.5, 10.2];
  for (const [i, t] of beats.entries()) {
    const fighters = w.fighters.map((base, id) => sampleStudyActor(base, id, t + .0001));
    assert.ok(fighters[0].attack); assert.ok(fighters[1].visualCue);
    assert.equal(fighters[1].state, 'hit');
    if (!i) assert.equal(fighters[0].attack.counter, true);
    else assert.equal(fighters[0].attack.chain, i);
    const director = new MotionDirector(); director.observe({ fighters, events: [], time: t });
    for (const f of fighters) { const p = director.poseFor(f, t); assert.ok(p.head.every(Number.isFinite)); assert.equal(f.z, 0); }
  }
  assert.deepEqual(structuredClone(w.fighters), before); assert.equal(w.stats.hits, 0);
});
test('recorded kick height remains stable when the attacker changes variant after the hit', () => {
  const w = new Match(12, 2, { styles: ['Taekwondo', 'Boxing'] }), [a, f] = w.fighters;
  Object.assign(a, { x: 500, y: 400, cooldown: 0 }); Object.assign(f, { x: 550, y: 400 });
  a.attackVariants.Kick = 1; a.startAttack('Kick', f); w.rng = () => .5; assert.ok(a.hit(f, w, 'Kick'));
  assert.equal(contactCues(w).get(f.id).level, 'head');
  a.attack = null; w.time = .1; assert.equal(contactCues(w).get(f.id).level, 'head');
});

test('braking into ready replants a crowded stance without moving the body or sliding a planted foot', () => {
  const base = new Match(12, 2, { styles: ['Boxing', 'Taekwondo'] }).fighters[0], director = new MotionDirector();
  let prior = null, unplanted = 0;
  for (let frame = 0; frame < 3.3 * 120; frame++) {
    const t = frame / 120, f = sampleStudyActor(base, 0, t), p = director.poseFor(f, t, base), s = fighterScale(f);
    const feet = [p.front, p.back].map(l => [f.x + l.tip[0] * s, f.y + l.tip[1] * s]);
    if (t > 2 && t < 2.4 && p.planted.some(value => !value)) unplanted++;
    if (prior) for (let i = 0; i < 2; i++) if (prior.planted[i] && p.planted[i]) assert.ok(distance(prior.feet[i], feet[i]) < 1e-6);
    if (t > 3.2) assert.ok(Math.abs(feet[0][0] - feet[1][0]) > 18 * s);
    prior = { feet, planted: p.planted };
  }
  assert.ok(unplanted > 0, 'a repositioned foot must visibly step rather than slide');
});
