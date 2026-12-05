import { MOVES } from './fighter.js?v=20261205-discipline-weight';
import { STYLES } from './styles.js?v=20261205-discipline-weight';
import { sampleStudyActor, STUDY_DURATION, STUDY_MARKS, studyPhase, studyContact } from './motion-study.js?v=20261205-discipline-weight';

// These are explicitly staged studies, never alternate rules for a live match.
export const STUDY_PAIRS = {
  classic: { styles: ['Boxing', 'Taekwondo'], duration: STUDY_DURATION, marks: STUDY_MARKS },
  boxing: { styles: ['Boxing', 'Boxing'], duration: 7, gap: 29,
    marks: { boxingChain: 2.18, boxingHook: 2.98, boxingCounter: 4.58 },
    attacks: [{ start: 1.6, actor: 0, name: 'Punch' },
      { start: 2.08, actor: 0, name: 'Punch', variant: 1, chain: 2 },
      { start: 2.75, actor: 0, name: 'Punch', signature: true, chain: 3 },
      { start: 4.1, actor: 1, name: 'Punch', variant: 1 },
      { start: 4.48, actor: 0, name: 'Punch', variant: 1, counter: true }],
    defenses: [{ start: 1.62, actor: 1, kind: 'guard' },
      { start: 4.12, actor: 0, kind: 'dodge' }],
    responses: [{ at: 1.7, actor: 1, kind: 'block' },
      { at: 2.18, actor: 1, kind: 'head' },
      { at: 2.98, actor: 1, kind: 'head', strong: true },
      { at: 4.58, actor: 1, kind: 'head' }],
  },
  taekwondo: { styles: ['Taekwondo', 'Kickboxing'], duration: 7, gap: 16,
    marks: { chamber: 1.3, highKick: 2.18, hookKick: 3.47, kickCounter: 5.48 },
    attacks: [{ start: 1.2, actor: 0, name: 'Kick' },
      { start: 2, actor: 0, name: 'Kick', variant: 1, chain: 2 },
      { start: 3.2, actor: 0, name: 'Kick', signature: true, chain: 3 },
      { start: 4.9, actor: 1, name: 'Punch' },
      { start: 5.3, actor: 0, name: 'Kick', counter: true }],
    defenses: [{ start: 1.25, actor: 1, kind: 'guard', level: 'body' },
      { start: 4.92, actor: 0, kind: 'dodge' }],
    responses: [{ at: 1.38, actor: 1, kind: 'block', level: 'body' },
      { at: 2.18, actor: 1, kind: 'head' }, { at: 3.47, actor: 1, kind: 'head', strong: true },
      { at: 5.48, actor: 1, kind: 'body' }],
  },
  ninja: { styles: ['Ninja', 'Kickboxing'], duration: 6, gap: 38,
    marks: { palm: 1.3, sweep: 2.18, slip: 3.1, rush: 3.66 },
    attacks: [{ start: 1.2, actor: 0, name: 'Punch' }, { start: 2, actor: 0, name: 'Kick' },
      { start: 3, actor: 1, name: 'Punch' }, { start: 3.5, actor: 0, name: 'Dash', finisher: true }],
    defenses: [{ start: 1.22, actor: 1, kind: 'guard', level: 'body' }, { start: 3.02, actor: 0, kind: 'dodge' }],
    responses: [{ at: 1.3, actor: 1, kind: 'block', level: 'body' }, { at: 2.18, actor: 1, kind: 'low' }, { at: 3.66, actor: 1, kind: 'body', strong: true }],
  },
  judo: { styles: ['Judo', 'Kickboxing'], duration: 8, gap: 24,
    marks: { grip: 2.18, load: 2.38, throw: 2.54, hipTurn: 4.95 },
    attacks: [{ start: 1, actor: 0, name: 'Punch' }, { start: 2, actor: 0, name: 'Grab' }, { start: 4.3, actor: 0, name: 'Grab', signature: true }],
    defenses: [{ start: 1.02, actor: 1, kind: 'guard', level: 'body' }],
    responses: [{ at: 1.1, actor: 1, kind: 'block', level: 'body' }],
  },
  kickboxing: { styles: ['Kickboxing', 'Boxing'], duration: 7, gap: 35,
    marks: { kickChain: 2.23, bodyGuard: 3.1, heel: 3.63, heelFinish: 4.84 },
    attacks: [{ start: 1, actor: 0, name: 'Punch' }, { start: 1.5, actor: 0, name: 'Punch', variant: 1, chain: 2 },
      { start: 2.05, actor: 0, name: 'Kick', chain: 3 }, { start: 3, actor: 1, name: 'Punch' },
      { start: 3.45, actor: 0, name: 'Kick', variant: 1, counter: true }, { start: 4.55, actor: 0, name: 'Kick', finisher: true }],
    defenses: [{ start: 3.02, actor: 0, kind: 'guard' }],
    responses: [{ at: 1.1, actor: 1, kind: 'head' }, { at: 1.6, actor: 1, kind: 'head' },
      { at: 2.23, actor: 1, kind: 'body' }, { at: 3.1, actor: 0, kind: 'block' },
      { at: 3.63, actor: 1, kind: 'body' }, { at: 4.84, actor: 1, kind: 'body', strong: true }],
  },
};
export const normalizeStudyPair = key => Object.hasOwn(STUDY_PAIRS, key) ? key : 'classic';
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => { const t = clamp(x); return t * t * (3 - 2 * t); };
export function disciplinePhase(key, t) {
  if (key === 'classic') return studyPhase(t);
  return t < .7 ? 'run' : t < 1 ? 'ready' : t < STUDY_PAIRS[normalizeStudyPair(key)].duration - 1 ? 'exchange' : 'reset';
}

export function sampleDisciplineStudy(bases, key, time) {
  key = normalizeStudyPair(key);
  if (key === 'classic') return bases.map((f, i) => sampleStudyActor(f, i, time));
  const config = STUDY_PAIRS[key], t = Math.max(0, Math.min(config.duration, time));
  const fighters = bases.map((base, i) => {
    const sign = i ? -1 : 1, u = clamp(t / .7), enter = smooth(u), distance = (100 - config.gap) * enter;
    return Object.assign(Object.create(Object.getPrototypeOf(base)), base, {
      x: (-100 + distance) * sign, y: 400, z: 0, vx: u < 1 ? sign * (100 - config.gap) * 6 * u * (1 - u) / .7 : 0, vy: 0, vz: 0,
      facing: sign, age: t, state: u < 1 ? 'walk' : 'idle', intent: 'chase', stridePhase: distance * .15,
      attack: null, defense: null, stun: 0, landing: 0, heldBy: null, holdingId: null, visualCue: null,
    });
  });
  for (const event of config.attacks) {
    const f = fighters[event.actor], special = event.finisher ? STYLES[f.style].finisher : event.signature ? STYLES[f.style].signature : null;
    const move = { ...MOVES[event.name], ...special?.timing }, elapsed = t - event.start;
    if (elapsed < 0 || elapsed >= move.duration) continue;
    f.attack = { name: event.name, variant: event.variant || 0, signature: special?.text || null, finisher: Boolean(event.finisher), counter: Boolean(event.counter),
      chain: event.chain || 1, serial: Math.round(event.start * 100), elapsed, duration: move.duration, contactAt: move.windup,
      targetId: fighters[1 - event.actor].id, resolved: event.name === 'Grab' ? elapsed >= (move.throwAt || .55) : elapsed >= move.windup };
    f.state = 'attack'; f.intent = 'attack';
  }
  for (const event of config.defenses) {
    const f = fighters[event.actor], elapsed = t - event.start, duration = event.kind === 'guard' ? .32 : .36;
    if (elapsed < 0 || elapsed >= duration) continue;
    f.defense = { kind: event.kind, elapsed, duration, level: event.level }; f.state = event.kind;
  }
  for (const event of config.responses) {
    const f = fighters[event.actor], age = t - event.at;
    if (age < 0 || age >= .16) continue;
    f.visualCue = { ...studyContact(config.attacks, config.styles, event), kind: event.kind,
      ...(event.level ? { level: event.level } : {}), age, strong: Boolean(event.strong), beat: `${key}:${event.at}` };
    if (event.kind === 'block') { if (f.defense) f.defense.used = true; }
    else { f.stun = .16 - age; f.hitSide = -1; f.state = 'hit'; f.attack = null; f.defense = null; }
  }
  if (key === 'ninja' && t >= 3.5 && t < 4.5) {
    const u = clamp((t - 3.5) / .35), retreat = clamp((t - 4.15) / .35);
    fighters[0].x += 18 * smooth(u) * (1 - smooth(retreat));
  }
  if (key === 'judo') {
    const [holder, victim] = fighters;
    for (const event of config.attacks.filter(e => e.name === 'Grab')) {
      const special = event.signature ? STYLES.Judo.signature : null, move = { ...MOVES.Grab, ...special?.timing };
      const elapsed = t - event.start, release = move.throwAt || .55, flight = (145 + Math.sqrt(145 ** 2 + 4 * 640 * 43)) / 1280;
      if (elapsed >= move.windup && elapsed < release && holder.attack?.name === 'Grab') {
        holder.attack.attempted = true; holder.holdingId = victim.id; victim.heldBy = holder.id; victim.heldStyle = 'Judo'; victim.heldSignature = special?.text || null;
        victim.heldProgress = clamp((elapsed - move.windup) / (release - move.windup));
        victim.x = holder.x + 24; victim.y = holder.y + 1; victim.z = 23 + clamp((elapsed - move.windup) / (move.liftDuration || .32)) * 20;
        victim.state = 'held'; victim.attack = victim.defense = null;
      } else if (elapsed >= release && elapsed < release + flight + .85) {
        const age = elapsed - release, reset = smooth((age - flight - .12) / .6), end = holder.x + 24 + flight * 190;
        victim.x = age < flight ? holder.x + 24 + age * 190 : end + (config.gap - end) * reset;
        victim.z = Math.max(0, 43 + 145 * age - 640 * age ** 2);
        victim.vz = victim.z > 0 ? 145 - 1280 * age : 0; victim.vx = victim.z > 0 ? 190 : 0;
        victim.state = victim.z > 0 ? 'down' : reset < 1 ? 'walk' : 'idle'; victim.stun = victim.z > 0 ? .3 : 0;
        victim.collateralActive = victim.z > 0; victim.tumble = age * 2.3;
        victim.stridePhase += (end - victim.x) * .15; victim.intent = 'flee';
      }
    }
  }
  return fighters;
}
