// Static, deterministic floor silhouettes. No animation clock or combat RNG.
export const DEFEAT_KINDS = ['back', 'curl', 'trip', 'stretch', 'prone'];
const variationOf = f => ((f.id * 97 + f.maxHp * 31 + Math.round(f.speed * 100) + Math.round(f.power * 1000)) >>> 0) % 8;
export function captureDefeat(f, vx, vy, vz, context = {}) {
  const move = context?.move, style = context?.style;
  const kind = move === 'Grab' || f.heldBy != null ? 'prone'
    : context?.type === 'domino' || move === 'Dash' || move === 'JumpKick' ? 'stretch'
    : move === 'Kick' && style === 'Ninja' ? 'trip'
    : move === 'Kick' && (style === 'Kickboxing' || style === 'Taekwondo' && !context.signature && context.variant !== 1)
      || move === 'Punch' && style === 'Ninja' ? 'curl'
    : !move && vz > 180 ? 'prone' : !move && Math.hypot(vx, vy) > 270 ? 'stretch' : 'back';
  return Object.freeze({ kind, direction: Math.abs(vx) > 1 ? Math.sign(vx * f.facing) : Math.abs(vy) > 1 ? Math.sign(vy * f.facing) : -1,
    variation: variationOf(f), style: f.style, landingHeight: Math.max(1, Math.min(24, (Math.max(f.z, vz > 0 ? 2 : 0) + Math.max(0, vz) ** 2 / 2560) * .6)) });
}
const offset = (root, angle, length) => [root[0] + Math.cos(angle) * length, root[1] + Math.sin(angle) * length];
const limb = (root, upper, bend, length) => {
  const joint = offset(root, upper, length); return { joint, tip: offset(joint, upper + bend, length) };
};
// waist/chest/neck angles; main/off upper/bend; front/back thigh/bend.
const FORMS = {
  back: [-.03, -.02, .01, -1.9, -1.1, 1.6, -1.0, 2.9, .35, 3.35, -.25],
  curl: [-.12, -.2, .1, 3.3, -2.5, 2.9, -1.7, .65, 2.65, -.15, 2.9],
  trip: [.1, -.08, -.06, .2, -.65, 3.4, -.6, 2.8, -1.1, 3.3, -.15],
  stretch: [0, -.02, .02, -.1, .15, 3.3, -.15, 3.0, .12, 3.35, -.1],
  prone: [-.02, .04, -.02, -.6, 3.3, .65, 2.1, 2.9, -.8, 3.25, .1],
};
export function restingDefeatPose(f) {
  const d = f.defeat || captureDefeat(f, 0, 0, 0), source = FORMS[d.kind] || FORMS.back;
  const k = (d.variation - 3.5) / 3.5, form = [...source];
  form[2] += k * .035; form[3] += k * .08; form[5] -= k * .09;
  form[8] += k * .1; form[10] -= k * .08;
  // Small discipline accents, separate from the lethal move's main silhouette.
  if (d.style === 'Boxing' || d.style === 'Kickboxing') form[4] += .12;
  if (d.style === 'Judo') form[6] -= .1;
  const hip = [0, -11], waist = offset(hip, form[0], 18), shoulder = offset(waist, form[1], 21), head = offset(shoulder, form[2], 16);
  const p = { hip, waist, shoulder, head, main: limb(shoulder, form[3], form[4], 23), off: limb(shoulder, form[5], form[6], 23),
    front: limb(hip, form[7], form[8], 29), back: limb(hip, form[9], form[10], 29),
    rotation: 0, yaw: 0, torsoYaw: 0, weaponAngle: .35, corpse: true, faceDown: d.kind === 'prone', defeatKind: d.kind };
  if (d.direction < 0) {
    for (const key of ['hip', 'waist', 'shoulder', 'head']) p[key] = [-p[key][0], p[key][1]];
    for (const key of ['main', 'off', 'front', 'back']) p[key] = { joint: [-p[key].joint[0], p[key].joint[1]], tip: [-p[key].tip[0], p[key].tip[1]] };
  }
  return p;
}

const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const lerp = (a, b, t) => a + (b - a) * t;
export function landingDefeatPose(f, airborne) {
  const height = f.defeat?.landingHeight || 24;
  if (f.alive || f.z <= 0 || f.z >= height || f.vz >= 0) return airborne;
  const rest = restingDefeatPose(f), u = Math.max(0, Math.min(1, 1 - f.z / height)), t = u * u * (3 - 2 * u);
  const spin = airborne.rotation || 0;
  // Use the predicted landing turn to choose a stable angle branch through a spin.
  const remaining = (f.vz + Math.sqrt(f.vz ** 2 + 2560 * f.z)) / 1280;
  const endTurn = spin + (f.angularVelocity || 0) * remaining, tau = Math.PI * 2;
  const blendAngle = (a, b) => {
    const end = b + Math.round((a + endTurn - b) / tau) * tau;
    return lerp(a + spin, end, t);
  };
  const startWaist = airborne.waist || [lerp(airborne.hip[0], airborne.shoulder[0], 18 / 39), lerp(airborne.hip[1], airborne.shoulder[1], 18 / 39)];
  const hip = airborne.hip.map((v, i) => lerp(v, rest.hip[i], t));
  const waist = offset(hip, blendAngle(angle(airborne.hip, startWaist), angle(rest.hip, rest.waist)), 18);
  const shoulder = offset(waist, blendAngle(angle(startWaist, airborne.shoulder), angle(rest.waist, rest.shoulder)), 21);
  const head = offset(shoulder, blendAngle(angle(airborne.shoulder, airborne.head), angle(rest.shoulder, rest.head)), 16);
  const solve = (key, sourceRoot, root, restRoot, length) => {
    const joint = offset(root, blendAngle(angle(sourceRoot, airborne[key].joint), angle(restRoot, rest[key].joint)), length);
    return { joint, tip: offset(joint, blendAngle(angle(airborne[key].joint, airborne[key].tip), angle(rest[key].joint, rest[key].tip)), length) };
  };
  return { ...rest, hip, waist, shoulder, head, main: solve('main', airborne.shoulder, shoulder, rest.shoulder, 23),
    off: solve('off', airborne.shoulder, shoulder, rest.shoulder, 23), front: solve('front', airborne.hip, hip, rest.hip, 29),
    back: solve('back', airborne.hip, hip, rest.hip, 29), faceDown: t > .75 && rest.faceDown, landingBlend: t };
}
