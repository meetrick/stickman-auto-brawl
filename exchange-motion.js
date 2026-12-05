import { floorProjection, strikeContains } from './combat-line.js?v=20261205-discipline-weight';
// Renderer-only responses to recorded contacts. No anticipation of RNG outcomes.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const shape = (base, changes) => Object.assign([...base], changes);
const impact = age => age < 0 ? 0 : age < .025 ? .45 + .55 * Math.sin(clamp(age / .025, 0, 1) * Math.PI / 2)
  : Math.max(0, 1 - (age - .025) / .155) ** 1.5;
export const boxingStrike = attack => attack?.style !== 'Boxing' ? undefined
  : attack.name === 'Uppercut' ? 'uppercut' : attack.name !== 'Punch' ? undefined
    : attack.signature ? 'hook' : attack.variant === 1 ? 'cross' : 'jab';
const BOXING_RECOIL = { jab: [.82, .7, 4, 3], cross: [.96, .94, 6, 5],
  hook: [1.12, 1.18, 8, 7], uppercut: [.38, 1.22, 5, -2] };
export function strikeIdentity(a) {
  if (!a) return undefined;
  if (a.style === 'Boxing') return boxingStrike(a);
  if (a.style === 'Ninja') return { Punch: a.variant === 1 ? 'backPalm' : 'palm', Kick: 'sweep', Uppercut: 'risingPalm', Dash: 'rush' }[a.name];
  if (a.style === 'Judo') return { Punch: a.variant === 1 ? 'collarPush' : 'judoPush', Kick: 'reap', Uppercut: 'judoLift', Grab: 'hipThrow' }[a.name];
  if (a.style === 'Kickboxing') return { Punch: a.variant === 1 ? 'kickCross' : 'kickJab', Kick: a.signature || a.variant === 1 ? 'heelKick' : 'bodyKick', Uppercut: 'kickUpper' }[a.name];
  if (a.style === 'Taekwondo' && a.name === 'Kick') return a.signature ? 'hookKick' : a.variant === 1 ? 'roundhouse' : 'sideKick';
}
// Waist/chest/neck turn, horizontal response and knee compression. Body/low
// contacts start at the base; head contacts travel down through the torso.
const DISCIPLINE_RECOIL = {
  palm: [-.32, -.88, -.48, 3, 8], backPalm: [-.35, -.98, -.52, 4, 9],
  risingPalm: [.18, .45, .92, 4, -1], rush: [-.38, -1.02, -.5, 5, 11],
  sweep: [.12, -.25, .1, 2, 13], reap: [.2, -.4, .22, 4, 10],
  judoPush: [.22, .62, .45, 5, 4], collarPush: [.25, .73, .58, 6, 5], judoLift: [.2, .42, .98, 4, -1],
  kickJab: [.24, .86, .72, 4, 3], kickCross: [.28, 1, .96, 6, 5], kickUpper: [.22, .45, 1.15, 5, -2],
  bodyKick: [-.4, -1.12, -.6, 8, 14], heelKick: [-.33, -1, -.68, 7, 8],
  sideKick: [-.3, -1.06, -.55, 8, 7], roundhouse: [.28, 1, 1.02, 6, 4], hookKick: [.34, 1.14, 1.2, 8, 5],
};
export const contactLevel = attack => attack?.name === 'Dash' ? 'body' : attack?.name === 'Kick'
  ? ['Ninja', 'Judo'].includes(attack.style) ? 'low' : attack.style === 'Kickboxing' || attack.style === 'Taekwondo' && !attack.signature && attack.variant !== 1 ? 'body' : 'head'
    : attack?.name === 'Punch' && attack.style === 'Ninja' ? 'body' : 'head';

export function contactCues(world) {
  const cues = new Map();
  for (const e of world.events) {
    const age = world.time - e.time;
    if (age < 0 || age > .24 || cues.has(e.fighter) || !['hit', 'block', 'dodge', 'guardBreak'].includes(e.type)) continue;
    const level = contactLevel({ name: e.move, style: e.style, signature: e.signature,
      variant: e.variant });
    const kind = e.type === 'hit' ? e.blocked ? 'block' : e.move === 'Uppercut' ? 'uppercut'
      : level === 'body' ? 'body' : level === 'low' ? 'low' : 'head' : e.type;
    const strike = strikeIdentity({ name: e.move, style: e.style, signature: e.signature, variant: e.variant });
    cues.set(e.fighter, { kind, level, strike, age, beat: `${e.time}:${e.type}:${e.source}`, strong: Boolean(e.crit || e.signature) });
  }
  return cues;
}

export function hitRig(f, ready, cue) {
  const age = cue?.age ?? Math.max(0, .16 - f.stun), weight = impact(age);
  const side = f.hitSide || -1, body = cue?.kind === 'body', upper = cue?.kind === 'uppercut', low = cue?.kind === 'low';
  const r = [...ready], strength = weight * (cue?.strong ? 1.12 : 1);
  r[0] += side * strength * (body ? 3 : 6);
  r[1] += strength * (body ? 10 : upper ? -2 : 5);
  r[2] = (body ? -side * .38 : side * .25) * strength;
  r[3] = (body ? -side * .95 : side * (upper ? .38 : .82)) * strength;
  r[4] = (body ? -side * .55 : side * (upper ? 1.05 : .7)) * strength;
  r[5] += strength * (body ? .3 : -.3); r[6] -= strength * .4;
  r[7] += strength * .2; r[8] -= strength * (body ? .25 : .5);
  if (low) { r[0] = side * 2 * strength; r[1] = ready[1] + 13 * strength; r[2] = side * .12 * strength; r[3] = -side * .25 * strength; r[4] = side * .1 * strength; }
  if (cue?.strike && !body && !low) {
    const profile = BOXING_RECOIL[cue.strike];
    if (profile) {
      const power = cue.strong ? 1.12 : 1;
      const chest = impact(age - .008) * power, hips = impact(age - .016) * power;
      r[0] = ready[0] + side * profile[2] * hips;
      r[1] = ready[1] + profile[3] * hips;
      r[2] = side * .25 * hips;
      r[3] = side * profile[0] * chest;
      r[4] = side * profile[1] * strength;
    }
  }
  const profile = DISCIPLINE_RECOIL[cue?.strike];
  if (profile) {
    const power = cue.strong ? 1.12 : 1;
    const baseFirst = body || low, hips = impact(age - (baseFirst ? 0 : .016)) * power;
    const chest = impact(age - .008) * power, head = impact(age - (baseFirst ? .014 : 0)) * power;
    r[0] = ready[0] + side * profile[3] * hips; r[1] = ready[1] + profile[4] * hips;
    r[2] = side * profile[0] * hips; r[3] = side * profile[1] * chest; r[4] = side * profile[2] * head;
  }
  return { rig: r, contacts: [true, true], clip: 'hit', beat: cue?.beat, reaction: cue?.kind || 'head' };
}

const GUARDS = {
  Boxing: { 1: -44, 2: -.1, 3: -.22, 4: .05, 5: 1.45, 6: 1.75, 7: 1.2, 8: 1.95 },
  Taekwondo: { 1: -47, 2: -.16, 3: -.3, 4: -.05, 5: 1.6, 6: 1.3, 7: 1.05, 8: 1.85 },
  Ninja: { 1: -29, 2: .15, 3: .2, 5: 1.25, 6: 1.8, 7: 1.0, 8: 2.1 },
  Judo: { 1: -39, 2: .12, 3: .15, 5: 1.35, 6: 1.0, 7: 1.0, 8: 1.2 },
  Kickboxing: { 1: -43, 2: -.08, 3: -.16, 5: 1.4, 6: 1.8, 7: 1.1, 8: 2.05 },
};
const SLIPS = {
  Boxing: { 0: -6, 1: -32, 2: .18, 3: -.84, 4: -.04, 5: 1.3, 6: 1.9, 7: 1.3, 8: 1.9 },
  Taekwondo: { 0: -8, 1: -48, 2: -.35, 3: -.95, 4: -.2, 5: .8, 6: 2.1, 7: -.7, 8: -2.0 },
  Ninja: { 0: -9, 1: -23, 2: .3, 3: .6, 4: .1, 5: .8, 6: 1.2, 7: -.8, 8: .6 },
  Judo: { 0: -3, 1: -32, 2: -.2, 3: -.42, 4: .1, 5: 1.4, 6: .8, 7: 1.1, 8: .8 },
  Kickboxing: { 0: -5, 1: -36, 2: -.1, 3: -.65, 4: -.1, 5: 1.35, 6: 1.8, 7: 1.15, 8: 2.0 },
};
export function defenseRig(f, ready, cue) {
  const d = f.defense, phase = clamp(d.elapsed / d.duration, 0, 1);
  // Raise protection early; stay protected through the actual active window.
  const enter = clamp(phase / .12, 0, 1), leave = clamp((1 - phase) / .3, 0, 1);
  const weight = Math.min(enter, leave), smooth = weight * weight * (3 - 2 * weight);
  const target = shape(ready, (d.kind === 'guard' ? GUARDS : SLIPS)[f.style]);
  if (d.kind === 'guard' && (cue?.level || d.level) === 'body') {
    target[1] += 3; target[5] = .65; target[6] = 1.9; target[7] = 1.4; target[8] = 1.65;
  }
  const lowCheck = d.kind === 'guard' && (cue?.level || d.level) === 'low';
  if (lowCheck) { target[1] += 3; target[9] = 1.6; target[10] = -1.8; }
  let r = mix(ready, target, smooth);
  if (d.kind === 'guard' && cue?.kind === 'block') {
    const stiffness = { Ninja: .8, Boxing: 1, Judo: .9, Kickboxing: .95, Taekwondo: 1.1 }[f.style] || 1;
    const force = impact(cue.age) * stiffness * (cue.level === 'body' ? 1.25 : cue.level === 'low' ? .8 : 1);
    r[0] -= force * 3; r[1] += force * 3; r[2] -= force * .12; r[3] -= force * .24;
    r[5] += force * .1; r[7] += force * .1;
  }
  // A successful defense regathers into a loaded guard for the existing counter.
  if (d.used && phase > .72) {
    const gather = Math.sin((phase - .72) / .28 * Math.PI) * .65;
    r[2] -= gather * .12; r[3] -= gather * .2;
    r[5] += gather * .12; r[7] += gather * .12;
  }
  return { rig: r, contacts: [!(lowCheck && smooth > .35), true], clip: d.kind, beat: cue?.kind === 'block' ? cue.beat : undefined };
}

export function reachLimb(root, tip, originalJoint, length, maxReach = length * 2 - .001) {
  const dx = tip[0] - root[0], dy = tip[1] - root[1], distance = clamp(Math.hypot(dx, dy), .01, Math.min(maxReach, length * 2 - .001));
  const angle = Math.atan2(dy, dx), bend = Math.acos(distance / (2 * length));
  const candidates = [-1, 1].map(sign => [root[0] + Math.cos(angle + sign * bend) * length, root[1] + Math.sin(angle + sign * bend) * length]);
  const near = p => Math.hypot(p[0] - originalJoint[0], p[1] - originalJoint[1]);
  return { joint: near(candidates[0]) <= near(candidates[1]) ? candidates[0] : candidates[1],
    tip: [root[0] + Math.cos(angle) * distance, root[1] + Math.sin(angle) * distance] };
}

// Aim only the striking limb. Never move the body, support foot or collision box.
export function alignContact(f, p, target, targetPose, scale, targetScale) {
  const a = f.attack;
  if (!a || !['Punch', 'Uppercut', 'Kick'].includes(a.name) || !target?.alive || target.z > 1
    || (!a.line && Math.abs(target.y - f.y) > 36) || f.z > 1) return p;
  if (target.defense?.kind === 'dodge' && target.defense.elapsed <= .16) return p;
  if (a.line && !a.contactPoint && (a.resolved || !strikeContains(f, target))) return p;
  const floor = a.line ? floorProjection(f, a.contactPoint || target) : target;
  const contact = a.contactAt;
  if (!(contact > 0)) return p;
  const turning = a.name === 'Kick' && (a.signature || a.variant === 1);
  const start = turning ? .88 : .62;
  const ramp = clamp((a.elapsed / contact - start) / (1 - start), 0, 1);
  const weight = ramp * ramp * (3 - 2 * ramp) * clamp((contact + .09 - a.elapsed) / .09, 0, 1);
  if (!weight) return p;
  const level = contactLevel({ ...a, style: f.style });
  let aim = level === 'low' ? targetPose.front.joint : level === 'body'
    ? mix(targetPose.hip, targetPose.shoulder, .55) : [targetPose.head[0], targetPose.head[1] + 5];
  if (target.defense?.kind === 'guard' && level !== 'low') {
    aim = mix(targetPose.main.joint, targetPose.main.tip, level === 'body' ? .25 : .65);
  }
  const goal = [(floor.x + aim[0] * targetScale * target.facing - f.x) / (scale * f.facing),
    (floor.y - (a.contactPoint?.z ?? target.z) + aim[1] * targetScale - f.y + f.z) / scale];
  const limb = a.name === 'Kick' ? 'front' : a.name === 'Punch' && a.variant === 1 ? 'off' : 'main';
  const root = limb === 'front' ? p.hip : p.shoulder, length = limb === 'front' ? 29 : 23;
  // Keep the authored arc when a recoiling head is already out of reach.
  // A distant correction otherwise flattens a high kick into a horizontal poke.
  const distance = Math.hypot(goal[0] - root[0], goal[1] - root[1]);
  const reachWeight = clamp((length * 2 + 12 - distance) / 12, 0, 1);
  if (!reachWeight) return p;
  // A curved hook must not become a straight jab when the opponent is distant.
  const hook = f.style === 'Boxing' && a.name === 'Punch' && a.signature;
  return { ...p, [limb]: reachLimb(root, mix(p[limb].tip, goal, weight * reachWeight), p[limb].joint, length, hook ? 39 : undefined) };
}
