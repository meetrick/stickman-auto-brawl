import { hitRig, defenseRig } from './exchange-motion.js?v=20261205-discipline-weight';
import { styleProfile } from './styles.js?v=20261205-discipline-weight';

// Forward-kinematic full-body channels. Angles are radians from vertical;
// elbows/knees are relative bends. IK only corrects a contacting foot.
// hip X/Y, waist, chest, neck, main upper/bend, off upper/bend,
// front thigh/bend, back thigh/bend.
export const READY_RIGS = {
  Ninja: [0, -34, .35, .55, .15, 1.2, 1.0, -1, .7, 1.1, -1.3, -.8, .65],
  Boxing: [0, -49, .05, .13, .1, 1.18, 1.96, 1.0, 2.25, .8, -.85, -.65, .5],
  Judo: [0, -43, .2, .25, .12, 1.4, .9, 1, .7, 1.1, -1.1, -.85, .6],
  Kickboxing: [0, -47, .1, .25, .1, 1.1, 1.9, .7, 2.3, .95, -1, -.8, .5],
  Taekwondo: [0, -51, -.12, -.25, -.18, .85, 2.05, -.55, -2.15, .72, -.6, -.55, .38],
};
const channels = { x: 0, y: 1, waist: 2, chest: 3, neck: 4, main: 5, elbow: 6, off: 7, offElbow: 8, thigh: 9, knee: 10, rear: 11, rearKnee: 12 };
const pose = (style, values) => {
  const r = [...READY_RIGS[style]];
  for (const [key, value] of Object.entries(values)) r[channels[key]] = value;
  return r;
};
// Phase, pelvis, chest, hands, legs. Every style releases at the same real
// contact marker (.4), but the path into it is authored independently.
const CADENCE = {
  Ninja: { load: .1, drive: [[.21, .4, 0, 0, 0], [.30, .8, .35, .12, .08], [.355, 1, .8, .35, .16]], follow: .435, gather: .56, recover: .69 },
  Judo: { load: .16, drive: [[.21, .1, .05, .45, 0], [.30, .42, .18, .7, .1], [.35, .82, .68, .9, .3]], follow: .49, gather: .63, recover: .78 },
  Kickboxing: { load: .15, drive: [[.23, .4, .08, 0, 0], [.31, .8, .4, .1, .12], [.355, 1, .82, .35, .22]], follow: .47, gather: .61, recover: .73 },
  Taekwondo: { load: .13, drive: [[.22, .35, .12, .1, 0], [.31, .76, .58, .25, .03], [.36, 1, .9, .65, .14]], follow: .45, gather: .60, recover: .72 },
};
const clip = (style, load, strike, follow, recover) => {
  const c = CADENCE[style], l = pose(style, load), s = pose(style, strike), r = pose(style, recover);
  const drive = ([phase, hips, chest, hands, legs]) => [phase, l.map((v, i) =>
    v + (s[i] - v) * (i <= 2 ? hips : i <= 4 ? chest : i <= 8 ? hands : legs))];
  const gather = pose(style, follow);
  // Rechamber before lowering the foot; hands regather while weight unwinds.
  for (let i = 0; i < 13; i++) gather[i] += (r[i] - gather[i]) * (i <= 4 ? .5 : 1);
  return [[0, READY_RIGS[style]], [c.load, l], ...c.drive.map(drive), [.4, s],
    [c.follow, pose(style, follow)], [c.gather, gather], [c.recover, r], [1, READY_RIGS[style]]];
};
// Boxing drives from the floor up instead of moving all channels in unison.
// These are presentation phases: .4 is still the simulation's exact contact.
const boxingClip = (load, strike, follow, recover) => {
  const l = pose('Boxing', load), s = pose('Boxing', strike), r = pose('Boxing', recover);
  const drive = (hips, chest, arms) => l.map((v, i) => v + (s[i] - v)
    * (i <= 2 || i >= 9 ? hips : i <= 4 ? chest : arms));
  const regather = pose('Boxing', follow);
  // Recover the hands first while the torso still carries the strike's weight.
  // Begin unwinding the body too, so a recovering guard does not crowd the
  // opponent's returning head after a heavy hook.
  for (let i = 0; i <= 4; i++) regather[i] += (r[i] - regather[i]) * .45;
  for (let i = 5; i <= 8; i++) regather[i] = r[i];
  return [[0, READY_RIGS.Boxing], [.14, l], [.23, drive(.28, 0, 0)],
    [.31, drive(.62, .22, 0)], [.355, drive(.9, .72, .22)], [.4, s],
    [.46, pose('Boxing', follow)], [.59, regather], [.75, r], [1, READY_RIGS.Boxing]];
};
export const CINEMATIC_CLIPS = {
  sweep: clip('Ninja', { x: -5, y: -25, waist: -.25, chest: -.45, thigh: 2.1, knee: -1.9, main: -.8, elbow: 1.2 },
    { x: 10, y: -23, waist: .48, chest: .95, neck: -.1, thigh: 1.14, knee: .04, main: 1.1, elbow: 1.25, off: -1.1, offElbow: .4 },
    { x: 12, y: -24, waist: .55, chest: 1.05, thigh: 1.03, knee: .08, main: .95, elbow: 1.3 },
    { x: 2, y: -26, chest: .35, thigh: 2.15, knee: -1.85, main: 1.1, elbow: 1.2 }),
  ninjaPalm: clip('Ninja', { x: -5, y: -28, waist: -.1, chest: -.25, main: -.6, elbow: 1.4, off: 1.0, offElbow: 1.0 },
    { x: 11, y: -30, waist: .4, chest: .9, neck: .1, main: 1.45, elbow: .04, off: .9, offElbow: 1.2 },
    { x: 12, y: -29, waist: .5, chest: 1.0, main: 1.58, elbow: .12 },
    { x: 2, y: -29, chest: .3, main: 1.1, elbow: 1.2 }),
  ninjaBackPalm: clip('Ninja', { x: -5, y: -27, waist: -.2, chest: -.4, off: -.9, offElbow: 1.2, main: 1.2, elbow: 1.1 },
    { x: 11, y: -30, waist: .45, chest: .95, neck: .1, off: 1.5, offElbow: .06, main: 1.0, elbow: 1.2 },
    { x: 13, y: -28, chest: 1.05, off: 1.62, offElbow: .12 },
    { y: -29, chest: .35, off: -.7, offElbow: .8 }),
  risingPalm: clip('Ninja', { x: -4, y: -23, waist: -.2, chest: -.4, main: -.4, elbow: 1.5 },
    { x: 10, y: -36, waist: .35, chest: .6, neck: .05, main: 2.05, elbow: .14 },
    { x: 11, y: -35, waist: .4, chest: .7, main: 2.2, elbow: .25 },
    { y: -28, chest: .35, main: 1.2, elbow: 1.1 }),
  silentRush: clip('Ninja', { x: -4, y: -25, waist: .25, chest: .5, main: -.8, elbow: .7, off: -.9, offElbow: .6 },
    { x: 10, y: -26, waist: .6, chest: 1.05, neck: .1, main: 1.4, elbow: .1, off: -.9, offElbow: .6 },
    { x: 12, y: -25, waist: .65, chest: 1.1, main: 1.45, elbow: .12 },
    { x: 3, y: -28, waist: .35, chest: .65, main: 1.0, elbow: 1.0 }),
  kickJab: clip('Kickboxing', { x: -3, y: -42, waist: -.12, chest: -.25, main: 1.0, elbow: 2.1, off: 1.1, offElbow: 2.1 },
    { x: 9, y: -44, waist: .32, chest: .65, neck: .15, main: 1.54, elbow: .04, off: 1.1, offElbow: 2.1 },
    { x: 11, y: -43, waist: .38, chest: .75, main: 1.62, elbow: .1 },
    { x: 3, y: -42, waist: .15, chest: .3, main: 1.2, elbow: 1.95 }),
  kickCross: clip('Kickboxing', { x: -4, y: -41, waist: -.25, chest: -.45, off: .65, offElbow: 2.0 },
    { x: 12, y: -43, waist: .4, chest: .8, neck: .2, off: 1.54, offElbow: .05, main: 1.1, elbow: 2.0 },
    { x: 13, y: -42, waist: .45, chest: .85, off: 1.65, offElbow: .1 },
    { x: 3, y: -41, waist: -.1, chest: -.15, off: 1.0, offElbow: 2.15 }),
  kickUpper: clip('Kickboxing', { x: -3, y: -34, waist: -.2, chest: -.4, main: .15, elbow: 1.8 },
    { x: 10, y: -44, waist: .35, chest: .6, neck: .1, main: 2.1, elbow: .3, off: 1.05, offElbow: 2.1 },
    { x: 11, y: -43, waist: .4, chest: .7, main: 2.3, elbow: .4 },
    { x: 2, y: -41, chest: .25, main: 1.1, elbow: 1.9 }),
  bodyKick: clip('Kickboxing', { x: -4, y: -39, waist: -.12, chest: -.2, thigh: 2.45, knee: -1.95, main: 1.15, elbow: 2.0 },
    { x: 11, y: -45, waist: .24, chest: .45, neck: .1, thigh: 1.82, knee: .03, main: 1.15, elbow: 2.0, off: -.35, offElbow: 1.25 },
    { x: 13, y: -43, waist: .4, chest: .7, thigh: 1.55, knee: .1, off: -.5, offElbow: 1.25 },
    { x: 3, y: -40, chest: .25, thigh: 2.45, knee: -1.95, main: 1.15, elbow: 1.95 }),
  heelKick: clip('Kickboxing', { x: -5, y: -39, waist: -.25, chest: -.4, thigh: 2.65, knee: -2.0, main: .9, elbow: 1.9, off: -.7, offElbow: 1.2 },
    { x: 10, y: -45, waist: -.1, chest: -.2, neck: -.1, thigh: 1.85, knee: .03, main: 1.15, elbow: 1.9, off: -.5, offElbow: 1.3 },
    { x: 13, y: -42, waist: .35, chest: .65, thigh: 1.3, knee: .15, main: 1.2, elbow: 1.9 },
    { x: 3, y: -40, thigh: 2.4, knee: -1.95, main: 1.1, elbow: 1.95 }),
  judoPush: clip('Judo', { x: -5, y: -37, waist: -.18, chest: -.3, main: .7, elbow: 1.35, off: 1.2, offElbow: 1.0 },
    { x: 10, y: -39, waist: .35, chest: .62, main: 1.3, elbow: .1, off: 1.1, offElbow: .8 },
    { x: 11, y: -38, waist: .4, chest: .7, main: 1.35, elbow: .2 },
    { x: 2, y: -38, waist: .12, chest: .2, main: 1.25, elbow: .8 }),
  judoCollar: clip('Judo', { x: -5, y: -37, chest: -.3, off: .5, offElbow: 1.35, main: 1.2, elbow: .8 },
    { x: 10, y: -39, waist: .3, chest: .55, off: 1.4, offElbow: .1, main: .9, elbow: 1.2 },
    { x: 11, y: -38, waist: .4, chest: .65, off: 1.5, offElbow: .2 },
    { y: -38, chest: .2, off: 1.1, offElbow: .9 }),
  judoLift: clip('Judo', { y: -30, waist: -.18, chest: -.4, main: .5, elbow: 1.2, off: .7, offElbow: 1.1 },
    { x: 8, y: -43, waist: .25, chest: .45, main: 2.0, elbow: .2, off: 1.6, offElbow: .45 },
    { x: 9, y: -41, chest: .55, main: 2.15, elbow: .3 },
    { y: -37, chest: .2, main: 1.25, elbow: .9 }),
  footReap: clip('Judo', { x: -3, y: -37, chest: .1, thigh: 1.8, knee: -1.6, main: 1.3, elbow: .6 },
    { x: 8, y: -36, waist: .32, chest: .55, thigh: .9, knee: .08, main: 1.4, elbow: .3, off: 1.1, offElbow: .6 },
    { x: 9, y: -36, chest: .6, thigh: .65, knee: .15 },
    { y: -37, thigh: 1.7, knee: -1.5 }),
  hipThrow: [[0, READY_RIGS.Judo], [.18, pose('Judo', { x: 6, y: -39, chest: .45, main: 1.35, elbow: .2, off: 1.15, offElbow: .35 })],
    [.25, pose('Judo', { x: 4, y: -36, waist: .1, chest: .12, main: 1.8, elbow: .85, off: 1.6, offElbow: .9 })],
    [.3, pose('Judo', { x: -5, y: -34, waist: -.15, chest: -.35, main: 1.9, elbow: 1.0, off: 1.7, offElbow: 1.1 })],
    [.37, pose('Judo', { x: -6, y: -28, waist: -.25, chest: -.35, main: 2, elbow: 1, off: 1.8, offElbow: 1.1 })],
    [.46, pose('Judo', { x: -6, y: -27, waist: -.28, chest: -.5, neck: -.1, main: 2.0, elbow: 1.0, off: 1.8, offElbow: 1.1 })],
    [.53, pose('Judo', { x: 1, y: -32, waist: .25, chest: -.35, neck: -.1, main: 2, elbow: 1, off: 1.8, offElbow: 1.1 })],
    [.57, pose('Judo', { x: 4, y: -35, waist: .4, chest: .65, main: 1.3, elbow: .4, off: 1.1, offElbow: .5 })],
    [.63, pose('Judo', { x: 10, y: -40, waist: .55, chest: .95, neck: .25, main: 1.0, elbow: .2, off: .8, offElbow: .3 })],
    [.8, pose('Judo', { x: 7, y: -35, waist: .4, chest: .7, main: .6, elbow: .4, off: .5, offElbow: .5 })], [1, READY_RIGS.Judo]],
  jab: boxingClip({ x: -3, y: -44, waist: -.15, chest: -.32, neck: .05, main: 1.1, elbow: 2.1 },
    { x: 10, y: -47, waist: .25, chest: .64, neck: .1, main: 1.59, elbow: -.03, thigh: 1, knee: -.95 },
    { x: 11, y: -46, waist: .29, chest: .69, neck: .2, main: 1.62, elbow: .1 },
    { x: 2, y: -45, waist: .04, chest: .1, main: 1.22, elbow: 1.96 }),
  cross: boxingClip({ x: -5, y: -42, waist: -.3, chest: -.53, neck: -.1, off: .55, offElbow: 2.1 },
    { x: 12, y: -46, waist: .4, chest: .78, neck: .2, off: 1.57, offElbow: -.02, thigh: 1.05, knee: -1.0 },
    { x: 13, y: -44, waist: .44, chest: .85, off: 1.68, offElbow: .13 },
    { x: 3, y: -44, waist: -.08, chest: -.16, off: 1.0, offElbow: 2.25 }),
  hook: boxingClip({ x: -6, y: -37, waist: -.4, chest: -.73, neck: -.25, main: -.5, elbow: 2.1 },
    { x: 11, y: -44, waist: .45, chest: .82, neck: .25, main: 1.2, elbow: 1.55 },
    { x: 12, y: -42, waist: .55, chest: .98, main: 1.6, elbow: 2.35 },
    { x: 2, y: -43, waist: .08, chest: .16, main: 1.2, elbow: 1.96 }),
  uppercut: boxingClip({ x: -4, y: -32, waist: -.32, chest: -.65, neck: -.1, main: -.35, elbow: 1.8 },
    { x: 9, y: -49, waist: .28, chest: .48, neck: .12, main: 2.4, elbow: .16 },
    { x: 10, y: -48, waist: .34, chest: .62, main: 2.65, elbow: .35 },
    { x: 2, y: -43, waist: .05, chest: .14, main: 1.25, elbow: 1.9 }),
  sideKick: clip('Taekwondo', { x: -4, y: -45, waist: -.3, chest: -.5, neck: -.15, thigh: 2.8, knee: -2.25 },
    { x: 7, y: -51, waist: -.38, chest: -.72, neck: -.28, thigh: 1.94, knee: .015, main: 1.1, elbow: 1.8 },
    { x: 8, y: -50, waist: -.4, chest: -.75, thigh: 1.88, knee: .04 },
    { x: 1, y: -45, waist: -.2, chest: -.35, thigh: 2.8, knee: -2.25 }),
  roundhouse: clip('Taekwondo', { y: -45, waist: -.32, chest: -.5, neck: -.3, thigh: 2.8, knee: -2.0, main: -.6, elbow: 1.8 },
    { x: 4, y: -51, waist: -.4, chest: -.8, neck: -.5, thigh: 2.3, knee: -.06, main: -.9, elbow: 1.7 },
    { x: 6, y: -49, waist: -.15, chest: -.35, thigh: 1.95, knee: .1, main: .3, elbow: 2.1 },
    { y: -46, waist: .1, chest: .1, thigh: 2.4, knee: -2.0, main: .7, elbow: 2.0 }),
  backKick: clip('Taekwondo', { y: -44, waist: -.38, chest: -.6, neck: -.3, thigh: 2.9, knee: -2.1, main: -.8, elbow: 1.8 },
    { x: 5, y: -51, waist: -.45, chest: -.78, neck: -.45, thigh: 2.22, knee: -.02, main: -1.0, elbow: 1.7 },
    { x: 5, y: -48, waist: .1, chest: .25, thigh: 1.6, knee: .12, main: .8, elbow: 2.1 },
    { y: -45, waist: .15, chest: .2, thigh: 2.5, knee: -2.0, main: .75, elbow: 2.0 }),
};
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function sampleRig(keys, t) {
  if (t <= keys[0][0]) return [...keys[0][1]];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [a, av] = keys[i - 1], [b, bv] = keys[i];
    const u = clamp((t - a) / (b - a), 0, 1), s = u * u * (3 - 2 * u);
    return av.map((v, j) => lerp(v, bv[j], s));
  }
  return [...keys.at(-1)[1]];
}
const offset = (root, angle, length, up = false) => [root[0] + Math.sin(angle) * length, root[1] + Math.cos(angle) * length * (up ? -1 : 1)];
const chain = (root, upper, bend, length) => {
  const joint = offset(root, upper, length);
  return { joint, tip: offset(joint, upper + bend, length) };
};
export function contactLeg(root, tip, bend = -1) {
  const dx = tip[0] - root[0], dy = tip[1] - root[1], d = clamp(Math.hypot(dx, dy), .001, 57.9999);
  const angle = Math.atan2(dy, dx), knee = angle + bend * Math.acos(d / 58);
  const joint = [root[0] + Math.cos(knee) * 29, root[1] + Math.sin(knee) * 29];
  return { joint, tip: [root[0] + Math.cos(angle) * d, root[1] + Math.sin(angle) * d] };
}
export function rigPose(rig, contacts = [true, true]) {
  const [x, y, waistAngle, chestAngle, neckAngle, mu, mb, ou, ob, ft, fb, bt, bb] = rig;
  const original = [x, y], legs = [chain(original, ft, fb, 29), chain(original, bt, bb, 29)];
  let height = -y;
  for (let i = 0; i < 2; i++) if (contacts[i]) {
    const dx = clamp(legs[i].tip[0] - x, -52, 52);
    height = Math.min(height, Math.sqrt(57.9 ** 2 - dx ** 2));
  }
  const hip = [x, -height], waist = offset(hip, waistAngle, 18, true);
  const shoulder = offset(waist, chestAngle, 21, true), head = offset(shoulder, neckAngle, 16, true);
  const solve = (i, thigh, bend) => {
    if (contacts[i]) return contactLeg(hip, [x + clamp(legs[i].tip[0] - x, -52, 52), 0]);
    const swing = chain(hip, thigh, bend, 29);
    return swing.tip[1] > 0 ? contactLeg(hip, [swing.tip[0], 0]) : swing;
  };
  return { hip, waist, shoulder, head, main: chain(shoulder, mu, mb, 23), off: chain(shoulder, ou, ob, 23),
    front: solve(0, ft, fb), back: solve(1, bt, bb), rotation: 0, yaw: 0, torsoYaw: 0, weaponAngle: -.7,
    rig: [...rig], contacts: [...contacts], cinematic: true };
}

function runRig(style, phase, retreat) {
  const r = READY_RIGS[style], p = (((retreat ? -phase : phase) / (Math.PI * 2)) % 1 + 1) % 1;
  // Contact, compression, passing, push-off, then the opposite leg repeats.
  const legs = [[0, [1, -1, -.85, -.5]], [.125, [.3, -.5, -.3, -1.7]],
    [.25, [-.5, .65, .9, -1.8]], [.375, [-.85, .8, 1.35, -1.3]],
    [.5, [-.85, -.5, 1, -1]], [.625, [-.3, -1.7, .3, -.5]],
    [.75, [.9, -1.8, -.5, .65]], [.875, [1.35, -1.3, -.85, .8]], [1, [1, -1, -.85, -.5]]];
  const leg = sampleRig(legs, p), swing = Math.sin(p * Math.PI * 2);
  const rig = [...r]; rig[1] = r[1] + 2 + Math.abs(Math.sin(p * Math.PI * 4)) * 2;
  rig[2] = retreat ? -.12 : style === 'Ninja' ? .45 : .2;
  rig[3] = retreat ? -.22 : { Ninja: .72, Boxing: .38, Judo: .38, Kickboxing: .45, Taekwondo: .22 }[style];
  rig[4] = retreat ? -.1 : .2;
  rig[5] = .5 + swing * .75; rig[6] = 1.65; rig[7] = .5 - swing * .75; rig[8] = 1.65;
  if (style === 'Ninja' && !retreat) { rig[5] = -.7 + swing * .2; rig[6] = .6; rig[7] = -1 - swing * .2; rig[8] = .65; }
  if (style === 'Judo') { rig[5] = .9 + swing * .4; rig[6] = 1.0; rig[7] = .9 - swing * .4; rig[8] = 1.0; }
  rig.splice(9, 4, ...leg);
  return { rig, contacts: [p < .46, p >= .5 && p < .96], clip: retreat ? 'retreat' : 'run', phase: p };
}

export function cinematicSample(f, cue = f.visualCue) {
  const ready = READY_RIGS[f.style];
  if (!ready || f.weapon !== 'None' || !f.alive || f.z > 1 || f.heldBy != null || f.landing > 0) return null;
  if (f.stun > 0) {
    if (f.state !== 'hit') return null;
    return hitRig(f, ready, cue);
  }
  if (f.defense) return defenseRig(f, ready, cue);
  if (f.attack) {
    const a = f.attack, special = a.finisher ? styleProfile(f.style).finisher : styleProfile(f.style).signature;
    const contact = a.contactAt ?? (a.signature ? special.timing.windup : { Punch: .1, Kick: .18, Uppercut: .23, Dash: .12 }[a.name]);
    if (a.name === 'Grab') {
      const windup = a.contactAt ?? (a.signature ? special.timing.windup : .16), release = a.signature ? special.timing.throwAt || .55 : .55;
      if (a.attempted && f.holdingId == null && !a.resolved) {
        const u = clamp((a.elapsed - windup) / Math.max(.001, a.duration - windup), 0, 1);
        const entry = sampleRig(CINEMATIC_CLIPS.hipThrow, .18);
        return { rig: entry.map((v, i) => lerp(v, ready[i], u)), contacts: [true, true], clip: 'gripMiss', contact: windup };
      }
      const p = a.elapsed <= windup ? a.elapsed / windup * .18 : a.elapsed <= release ? .18 + (a.elapsed - windup) / (release - windup) * .45
        : .63 + (a.elapsed - release) / Math.max(.001, a.duration - release) * .37;
      return { rig: sampleRig(CINEMATIC_CLIPS.hipThrow, p), contacts: [true, true], clip: 'hipThrow', contact: windup };
    }
    if (!contact || !['Punch', 'Kick', 'Uppercut', 'Dash'].includes(a.name)) return null;
    if (a.name === 'Dash') {
      const running = runRig(f.style, f.stridePhase || a.elapsed * 22, false);
      if (f.style === 'Ninja') {
        const progress = a.elapsed <= contact ? a.elapsed / contact * .4 : .4 + (a.elapsed - contact) / Math.max(.001, a.duration - contact) * .6;
        const rush = sampleRig(CINEMATIC_CLIPS.silentRush, progress);
        if (a.elapsed >= contact && a.elapsed < .36) rush.splice(9, 4, ...running.rig.slice(9));
        return { rig: rush, contacts: running.contacts, clip: 'rush', contact };
      }
      running.rig[2] = .35; running.rig[3] = .7; running.clip = 'rush'; return running;
    }
    const name = a.name === 'Uppercut' ? f.style === 'Ninja' ? 'risingPalm' : f.style === 'Judo' ? 'judoLift' : f.style === 'Kickboxing' ? 'kickUpper' : 'uppercut' : f.style === 'Ninja' ? a.name === 'Kick' ? 'sweep' : a.variant === 1 ? 'ninjaBackPalm' : 'ninjaPalm'
      : f.style === 'Judo' ? a.name === 'Kick' ? 'footReap' : a.variant === 1 ? 'judoCollar' : 'judoPush'
      : f.style === 'Kickboxing' ? a.name === 'Kick' ? a.signature || a.variant === 1 ? 'heelKick' : 'bodyKick' : a.variant === 1 ? 'kickCross' : 'kickJab'
      : f.style === 'Boxing' ? a.signature ? 'hook' : a.variant === 1 ? 'cross' : 'jab'
      : a.name === 'Kick' ? a.signature ? 'backKick' : a.variant === 1 ? 'roundhouse' : 'sideKick' : 'jab';
    const progress = a.elapsed <= contact ? a.elapsed / contact * .4 : .4 + (a.elapsed - contact) / Math.max(.001, a.duration - contact) * .6;
    const rig = sampleRig(CINEMATIC_CLIPS[name], progress);
    // Rare Taekwondo punches retain its side-on foundation.
    if (f.style === 'Taekwondo' && a.name !== 'Kick') { rig[2] -= .15; rig[7] = ready[7]; rig[8] = ready[8]; }
    return { rig, contacts: a.name === 'Kick' ? [progress >= .96, true] : [true, true], clip: name, contact };
  }
  if (['walk', 'run', 'evade'].includes(f.state)) {
    const sample = runRig(f.style, f.stridePhase || 0, f.intent === 'flee');
    if (f.state !== 'run') {
      for (let i = 9; i < 13; i++) sample.rig[i] *= .65;
      for (let i = 5; i < 9; i++) sample.rig[i] = lerp(ready[i], sample.rig[i], .3);
      sample.clip = f.intent === 'flee' ? 'backstep' : f.state === 'evade' ? 'shuffle' : 'walk';
    }
    return sample;
  }
  const rig = [...ready]; rig[3] += Math.sin(f.age * 2.5 + f.id) * .018;
  return { rig, contacts: [true, true], clip: 'ready' };
}
