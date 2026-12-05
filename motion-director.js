import { contactCues, contactLevel, alignContact } from './exchange-motion.js?v=20261205-discipline-weight';
import { cinematicSample, rigPose, contactLeg } from './cinematic-rig.js?v=20261205-discipline-weight';
import { computePose, projectPose, attackTurn } from './pose.js?v=20261205-discipline-weight';
import { judoTurn, judoHeldPose, alignJudoGrip } from './grappling-motion.js?v=20261205-discipline-weight';

export const fighterScale = f => .83 + (f.y - 245) / 335 * .23;
const projectRig = (f, rig, contacts) => {
  const turn = attackTurn(f);
  // The new rig already authors shoulder loading and extension. Applying the
  // old torso squash as well would shorten a fully extended jab a second time.
  const depth = f.attack?.line && f.attack.name !== 'Grab' && !turn.yaw ? Math.atan2(f.attack.line.dy, Math.abs(f.attack.line.dx)) * .45 : 0;
  return projectPose({ ...rigPose(rig, contacts), yaw: f.style === 'Judo' && f.attack?.name === 'Grab' ? judoTurn(f) : turn.yaw, torsoYaw: depth });
};
export function visualPose(f) {
  const sample = cinematicSample(f);
  if (!sample) return judoHeldPose(f, projectPose(computePose(f)));
  return projectRig(f, sample.rig, sample.contacts);
}

// Renderer-owned state only: never writes to a Fighter or consumes world RNG.
export class MotionDirector {
  constructor() { this.reset(); }
  reset() { this.states = new WeakMap(); this.holds = new WeakMap(); this.cues = new Map(); this.targets = new Map(); }
  observe(world) {
    this.cues = contactCues(world); this.targets = new Map(world.fighters.map(f => [f.id, f]));
    for (const f of world.fighters) {
      const source = this.targets.get(f.defense?.sourceId), a = source?.attack;
      if (f.defense && !f.defense.used && a && a.serial === f.defense.serial && this.cues.get(f.id)?.kind !== 'block')
        this.cues.set(f.id, { kind: 'threat', level: contactLevel({ ...a, style: source.style }) });
    }
  }
  contactPose(f, p) {
    if (f.style === 'Judo' && f.attack?.name === 'Grab') {
      const target = this.targets.get(f.holdingId);
      return target ? alignJudoGrip(f, p, target, visualPose(target), fighterScale(f), fighterScale(target)) : p;
    }
    if (!['Punch', 'Uppercut', 'Kick'].includes(f.attack?.name)) return p;
    const target = this.targets.get(f.attack?.contactPoint?.targetId ?? f.attack?.targetId);
    if (!target?.alive) return p;
    const sample = cinematicSample(target, this.cues.get(target.id) || target.visualCue);
    if (!sample) return p;
    return alignContact(f, p, target, projectRig(target, sample.rig, sample.contacts), fighterScale(f), fighterScale(target));
  }
  snapshotPose(f) { return this.contactPose(f, visualPose(f)); }
  poseFor(f, time, identity = f) {
    const sample = cinematicSample(f, this.cues.get(f.id) || f.visualCue);
    if (!sample) {
      this.states.delete(identity);
      const p = visualPose(f), held = this.holds.get(identity);
      if (p.clip === 'heldJudo') this.holds.set(identity, { time, rotation: p.rotation });
      else if (held && f.alive && f.z > 1 && time >= held.time && time - held.time < .12)
        p.rotation = held.rotation + (p.rotation - held.rotation) * (time - held.time) / .12;
      else this.holds.delete(identity);
      return p;
    }
    this.holds.delete(identity);
    let state = this.states.get(identity);
    if (!state || time < state.time || time - state.time > .25 || state.facing !== f.facing) {
      state = { key: '', current: sample.rig, from: sample.rig, entered: time, time,
        facing: f.facing, anchors: [null, null], contacts: [false, false] };
      this.states.set(identity, state);
    }
    if (time === state.time && state.output) return state.output;
    const key = `${f.style}:${sample.clip}:${f.attack?.serial ?? ''}:${sample.beat ?? ''}`;
    if (key !== state.key) {
      state.key = key; state.from = [...state.current]; state.entered = time;
      state.duration = f.attack ? Math.min(f.attack.counter || f.attack.chain > 1 ? .035 : .055, (sample.contact || .12) * .45)
        : sample.clip === 'hit' ? .02 : f.defense ? .045 : time < f.counterUntil || f.followUp ? .08 : .14;
      state.priorContacts = [...state.contacts];
    }
    let mix = Math.min(1, (time - state.entered) / state.duration);
    if (f.attack && f.attack.elapsed >= (sample.contact || .12)) mix = 1;
    const smooth = mix * mix * (3 - 2 * mix);
    const rig = sample.rig.map((v, i) => state.from[i] + (v - state.from[i]) * smooth);
    const contacts = sample.contacts.map((contact, i) => contact && (mix >= .7 || state.priorContacts[i] || !state.output));
    const scale = fighterScale(f), world = p => ({ x: f.x + p[0] * scale * f.facing, y: f.y + p[1] * scale });
    let p = projectRig(f, rig, contacts);
    for (let i = 0; i < 2; i++) {
      if (state.replant?.leg === i) { state.anchors[i] = null; continue; }
      if (!contacts[i] || sample.clip === 'rush') { state.anchors[i] = null; continue; }
      if (!state.anchors[i]) state.anchors[i] = world((i ? p.back : p.front).tip);
    }
    if (f.attack || f.defense || f.stun > 0) state.replant = null;
    if (!state.replant && sample.clip === 'ready' && state.anchors.every(Boolean)
      && Math.abs(state.anchors[0].x - state.anchors[1].x) < 18 * scale) {
      const leg = (state.anchors[1].x - f.x) * f.facing > 0 ? 1 : 0;
      state.replant = { leg, from: state.anchors[leg], entered: time };
      state.anchors[leg] = null;
    }
    const targets = state.anchors.map(anchor => anchor ? [(anchor.x - f.x) / (scale * f.facing), (anchor.y - f.y) / scale] : null);
    let height = -rig[1];
    targets.forEach((target, i) => {
      if (!target) return;
      const dx = target[0] - rig[0], available = 57.8 ** 2 - dx ** 2;
      const limit = available > 0 ? Math.sqrt(available) - target[1] : 0;
      if (limit < 27) { state.anchors[i] = null; targets[i] = null; }
      else height = Math.min(height, limit);
    });
    height = Math.min(height, (state.height ?? height) + Math.max(0, time - state.time) * 120);
    rig[1] = -height;
    p = projectRig(f, rig, contacts);
    targets.forEach((target, i) => { if (target) p[i ? 'back' : 'front'] = contactLeg(p.hip, target); });
    if (state.replant) {
      const step = state.replant, u = Math.min(1, (time - step.entered) / .14), smooth = u * u * (3 - 2 * u);
      const limb = step.leg ? 'back' : 'front', end = world(p[limb].tip), other = state.anchors[1 - step.leg];
      if (other && Math.abs(end.x - other.x) < 22 * scale) end.x = other.x + (step.leg ? -1 : 1) * f.facing * 26 * scale;
      const goal = [
        (step.from.x + (end.x - step.from.x) * smooth - f.x) / (scale * f.facing),
        (step.from.y + (end.y - step.from.y) * smooth - f.y) / scale - Math.sin(u * Math.PI) * 6,
      ];
      p[limb] = contactLeg(p.hip, goal);
      if (u === 1) { state.anchors[step.leg] = world(p[limb].tip); state.replant = null; }
    }
    p = this.contactPose(f, p);
    p.planted = state.anchors.map(Boolean); p.clip = sample.clip;
    state.height = height; state.current = rig; state.contacts = contacts; state.time = time; state.output = p;
    return p;
  }
}
