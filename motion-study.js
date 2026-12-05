import { MOVES } from './fighter.js?v=20261205-discipline-weight';
import { STYLES } from './styles.js?v=20261205-discipline-weight';
import { strikeIdentity, contactLevel } from './exchange-motion.js?v=20261205-discipline-weight';

// Match a staged response to its authored source contact using the same move
// metadata as a real event. Do not inspect a later attack or consume RNG.
export function studyContact(attacks, styles, response) {
  for (const a of attacks) {
    if (a.actor === response.actor) continue;
    const style = styles[a.actor], profile = STYLES[style];
    const special = a.finisher ? profile.finisher : a.signature ? profile.signature : null;
    const windup = special?.timing.windup ?? MOVES[a.name].windup;
    if (Math.abs(response.at - a.start - windup) < .002) {
      const strike = { ...a, style };
      return { strike: strikeIdentity(strike), level: contactLevel(strike) };
    }
  }
  return {};
}

export const STUDY_DURATION = 14;
export const STUDY_MARKS = { run: .9, ready: 2.3, jab: 3.4, kick: 4.48, counter: 5.44, hook: 7.23, reaction: 8.27, combo: 9.5 };
const attacks = [
  { start: 3.3, actor: 0, name: 'Punch', variant: 0 },
  { start: 3.66, actor: 0, name: 'Punch', variant: 1 },
  { start: 4.3, actor: 1, name: 'Kick', variant: 0 },
  { start: 4.95, actor: 1, name: 'Kick', variant: 1 },
  { start: 5.34, actor: 0, name: 'Punch', variant: 0, counter: true },
  { start: 5.7, actor: 1, name: 'Kick', variant: 0, signature: true },
  { start: 7, actor: 0, name: 'Punch', variant: 0, signature: true },
  { start: 8, actor: 0, name: 'Uppercut', variant: 0 },
  { start: 9.05, actor: 0, name: 'Punch', variant: 0, chain: 1 },
  { start: 9.4, actor: 0, name: 'Punch', variant: 1, chain: 2 },
  { start: 9.95, actor: 0, name: 'Uppercut', variant: 0, chain: 3, finisher: true },
];
const defenses = [
  { start: 3.22, actor: 1, kind: 'dodge', duration: .36 },
  { start: 3.7, actor: 1, kind: 'guard', duration: .32 },
  { start: 4.36, actor: 0, kind: 'guard', duration: .32, level: 'body' },
  { start: 4.98, actor: 0, kind: 'dodge', duration: .36 },
  { start: 7.08, actor: 1, kind: 'guard', duration: .32 },
];
const responses = [
  { at: 3.76, actor: 1, kind: 'block' },
  { at: 4.48, actor: 0, kind: 'block', level: 'body' },
  { at: 5.44, actor: 1, kind: 'head' },
  { at: 5.97, actor: 0, kind: 'head', strong: true },
  { at: 7.23, actor: 1, kind: 'block' },
  { at: 8.23, actor: 1, kind: 'uppercut' },
  { at: 9.15, actor: 1, kind: 'head' },
  { at: 9.5, actor: 1, kind: 'head' },
  { at: 10.2, actor: 1, kind: 'uppercut', strong: true },
];
export function studyPhase(t) { return t < 2 ? 'run' : t < 3.3 ? 'ready' : t < 11 ? 'exchange' : 'reset'; }

// A labeled, scripted study. These snapshots never update or score a Match.
export function sampleStudyActor(base, index, t) {
  const run = Math.min(2, t), u = Math.max(0, run - 1.5), sign = index ? -1 : 1;
  const traveled = run < 1.5 ? (360 / 7) * run : 540 / 7 + 360 / 7 * u - 360 / 7 * u * u;
  const step = t > 2.4 && t < 3.0;
  const stepT = Math.max(0, Math.min(1, (t - 2.4) / .6));
  let x = -150 + traveled + 25 * stepT;
  let moving = t < 2 || step, retreat = false;
  let speed = t < 2 ? run < 1.5 ? 360 / 7 : 360 / 7 - 720 / 7 * u : step ? 25 / .6 : 0;
  let stride = traveled * .15 + 25 * stepT * .15;
  if (index === 0 && t >= 6.35) {
    const v = Math.min(1, (t - 6.35) / .4); x += 18 * v;
    if (v < 1) { moving = true; speed = 45; stride += 18 * v * .15; }
  }
  if (t >= 11) {
    const v = Math.min(1, t - 11); x -= 22 * v;
    if (v < 1) { moving = true; retreat = true; speed = -22; stride += 22 * v * .15; }
  }
  const f = Object.assign(Object.create(Object.getPrototypeOf(base)), base, { x: x * sign, y: 400, facing: sign,
    age: t, vx: sign * speed, vy: 0, vz: 0, z: 0, stun: 0, landing: 0, defense: null,
    stridePhase: stride, state: moving ? t < 2 ? 'run' : 'walk' : 'idle', intent: retreat ? 'flee' : 'chase', attack: null, visualCue: null });
  for (const event of attacks) if (event.actor === index) {
    const special = event.finisher ? STYLES[f.style].finisher : event.signature ? STYLES[f.style].signature : null;
    const move = { ...MOVES[event.name], ...special?.timing };
    if (t >= event.start && t < event.start + move.duration) {
      f.attack = { name: event.name, variant: event.variant, signature: special?.text || null, finisher: Boolean(event.finisher), counter: Boolean(event.counter), chain: event.chain || 1,
        serial: Math.round(event.start * 100), elapsed: t - event.start, duration: move.duration,
        contactAt: move.windup, targetId: index ? 0 : 1, resolved: t - event.start >= move.windup };
      f.state = 'attack'; f.intent = 'attack';
    }
  }
  for (const event of defenses) if (event.actor === index && t >= event.start && t < event.start + event.duration) {
    f.defense = { kind: event.kind, elapsed: t - event.start, duration: event.duration, level: event.level };
    f.state = event.kind; f.intent = event.kind;
  }
  for (const response of responses) if (response.actor === index && t >= response.at && t < response.at + .16) {
    f.visualCue = { ...studyContact(attacks, ['Boxing', 'Taekwondo'], response), kind: response.kind,
      age: t - response.at, beat: `study:${response.at}`, strong: Boolean(response.strong),
      ...(response.level ? { level: response.level } : {}) };
    if (response.kind === 'block') { if (f.defense) f.defense.used = true; }
    else { f.stun = .16 - (t - response.at); f.state = 'hit'; f.hitSide = -1; f.attack = null; f.defense = null; }
  }
  return f;
}
