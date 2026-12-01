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
