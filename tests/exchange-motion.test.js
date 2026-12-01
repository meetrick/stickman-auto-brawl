import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../app.js?v=20261121-name-teams';
import { cinematicSample, rigPose } from '../cinematic-rig.js?v=20261121-name-teams';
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
    assert.ok(hit.pose.hip[0] > load.pose.hip[0] + 10);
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
import { contactCues } from '../exchange-motion.js?v=20261121-name-teams';
import { MotionDirector } from '../motion-director.js?v=20261121-name-teams';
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
