import { reachLimb } from './exchange-motion.js?v=20261205-discipline-weight';
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => { const t = clamp(x); return t * t * (3 - 2 * t); };
const rotate = (point, pivot, angle) => {
  const x = point[0] - pivot[0], y = point[1] - pivot[1], c = Math.cos(angle), s = Math.sin(angle);
  return [pivot[0] + x * c - y * s, pivot[1] + x * s + y * c];
};
export function judoTurn(f) {
  const a = f.attack;
  if (!f.alive || f.weapon !== 'None' || f.style !== 'Judo' || a?.name !== 'Grab' || a.resolved
    || a.attempted && f.holdingId == null) return 0;
  const move = f.getMove('Grab'), windup = a.contactAt ?? move.windup, release = move.throwAt || .55;
  const progress = clamp((a.elapsed - windup) / Math.max(.001, release - windup));
  return Math.sin(progress * Math.PI) * Math.PI * .9;
}

// Follow an actual held state. Local posing never changes the held body's physics.
export function judoHeldPose(f, raw) {
  if (!f.alive || f.heldBy == null || f.heldStyle !== 'Judo') return raw;
  const t = clamp(f.heldProgress || 0), p = { ...raw };
  // Short pull, tuck onto the loaded hip, hold the weight, then drive through
  // release. This follows heldProgress, never a clock after detachment.
  const turn = smooth(t / .35) * .2 + smooth((t - .35) / .3) * .35 + smooth((t - .82) / .18) * .45;
  const tuck = smooth(t / .65);
  p.rotation = -.15 - turn * (f.heldSignature ? 1.4 : 1.25);
  p.waist = [p.hip[0] + (p.shoulder[0] - p.hip[0]) * 18 / 39, p.hip[1] + (p.shoulder[1] - p.hip[1]) * 18 / 39];
  p.main = reachLimb(p.shoulder, [p.hip[0] + 15, p.hip[1] - 12], p.main.joint, 23);
  p.off = reachLimb(p.shoulder, [p.hip[0] - 8, p.hip[1] - 18], p.off.joint, 23);
  p.front = reachLimb(p.hip, [p.hip[0] + 27 - tuck * 10, p.hip[1] + 25 - tuck * 12], p.front.joint, 29);
  p.back = reachLimb(p.hip, [p.hip[0] - 20, p.hip[1] + 24 - tuck * 12], p.back.joint, 29);
  // Ease the existing instantaneous 23px hold lift into the first short pull.
  const settle = 23 * (1 - smooth(t / .25));
  for (const key of ['hip', 'waist', 'shoulder', 'head']) p[key] = [p[key][0], p[key][1] + settle];
  for (const key of ['main', 'off', 'front', 'back']) p[key] = { joint: [p[key].joint[0], p[key].joint[1] + settle], tip: [p[key].tip[0], p[key].tip[1] + settle] };
  p.clip = 'heldJudo'; return p;
}

export function alignJudoGrip(f, p, target, tp, scale, targetScale) {
  if (!f.alive || f.style !== 'Judo' || f.attack?.name !== 'Grab' || f.holdingId !== target?.id
    || target.heldBy !== f.id || !target.alive) return p;
  const goal = point => {
    const q = rotate(point, tp.hip, tp.rotation || 0);
    return [(target.x + q[0] * targetScale * target.facing - f.x) / (scale * f.facing),
      (target.y - target.z + q[1] * targetScale - f.y + f.z) / scale];
  };
  return { ...p, main: reachLimb(p.shoulder, goal(tp.hip), p.main.joint, 23),
    off: reachLimb(p.shoulder, goal(tp.waist || tp.shoulder), p.off.joint, 23) };
}
