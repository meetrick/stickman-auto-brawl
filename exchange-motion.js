// Renderer-only responses to recorded contacts. No anticipation of RNG outcomes.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const shape = (base, changes) => Object.assign([...base], changes);
const impact = age => age < .025 ? .45 + .55 * Math.sin(clamp(age / .025, 0, 1) * Math.PI / 2)
  : Math.max(0, 1 - (age - .025) / .155) ** 1.5;

export function contactCues(world) {
  const cues = new Map();
  for (const e of world.events) {
    const age = world.time - e.time;
    if (age < 0 || age > .24 || cues.has(e.fighter) || !['hit', 'block', 'dodge', 'guardBreak'].includes(e.type)) continue;
    const kind = e.type === 'hit' ? e.blocked ? 'block' : e.move === 'Uppercut' ? 'uppercut'
      : e.move === 'Dash' || e.move === 'Kick' && e.style === 'Kickboxing' ? 'body' : 'head' : e.type;
    cues.set(e.fighter, { kind, age, beat: `${e.time}:${e.type}:${e.source}`, strong: Boolean(e.crit || e.signature) });
  }
  return cues;
}

export function hitRig(f, ready, cue) {
  const age = cue?.age ?? Math.max(0, .16 - f.stun), weight = impact(age);
  const side = f.hitSide || -1, body = cue?.kind === 'body', upper = cue?.kind === 'uppercut';
  const r = [...ready], strength = weight * (cue?.strong ? 1.12 : 1);
  r[0] += side * strength * (body ? 3 : 6);
  r[1] += strength * (body ? 10 : upper ? -2 : 5);
  r[2] = (body ? -side * .38 : side * .25) * strength;
  r[3] = (body ? -side * .95 : side * (upper ? .38 : .82)) * strength;
  r[4] = (body ? -side * .55 : side * (upper ? 1.05 : .7)) * strength;
  r[5] += strength * (body ? .3 : -.3); r[6] -= strength * .4;
  r[7] += strength * .2; r[8] -= strength * (body ? .25 : .5);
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
  let r = mix(ready, target, smooth);
  if (d.kind === 'guard' && cue?.kind === 'block') {
    const force = impact(cue.age);
    r[0] -= force * 3; r[1] += force * 3; r[2] -= force * .12; r[3] -= force * .24;
    r[5] += force * .1; r[7] += force * .1;
  }
  // A successful defense regathers into a loaded guard for the existing counter.
  if (d.used && phase > .72) {
    const gather = Math.sin((phase - .72) / .28 * Math.PI) * .65;
    r[2] -= gather * .12; r[3] -= gather * .2;
    r[5] += gather * .12; r[7] += gather * .12;
  }
  return { rig: r, contacts: [true, true], clip: d.kind, beat: cue?.kind === 'block' ? cue.beat : undefined };
}
