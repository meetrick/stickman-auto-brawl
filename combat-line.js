// One committed floor corridor for simulation and contact posing.
// Unarmed fighters turn only a shallow amount; deeper approaches need a step.
export const STRIKE_DEPTH = Object.freeze({ Punch: 14, Uppercut: 14, Kick: 18, Grab: 14, Dash: 20, JumpKick: 20 });
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function approachSide(f, target) {
  return Math.abs(f.x - target.x) > 8 ? Math.sign(f.x - target.x) : f.id < target.id ? -1 : 1;
}
export function readyOnLine(f, target) {
  const dx = Math.abs(target.x - f.x), dy = Math.abs(target.y - f.y);
  return dx >= 20 && dy <= Math.min(24, 8 + dx * .22);
}
export function captureLine(f, target, name, move) {
  const side = -approachSide(f, target), dx = target.x - f.x, dy = target.y - f.y;
  if (name === 'WeaponStrike') {
    const distance = Math.hypot(dx, dy) || 1;
    return { dx: dx / distance, dy: dy / distance, legacy: true, reach: move.reach + 12, halfWidth: move.arcWidth || 40 };
  }
  const slope = clamp(dy / Math.max(1, Math.abs(dx)), -.22, .22), norm = Math.hypot(1, slope);
  return { dx: side / norm, dy: slope / norm, reach: move.reach + 12, halfWidth: STRIKE_DEPTH[name] || 14 };
}
export function floorProjection(f, point, line = f.attack?.line) {
  if (!line) return null;
  const x = point.x - f.x, y = point.y - f.y;
  const along = x * line.dx + y * line.dy, lateral = -x * line.dy + y * line.dx;
  return { along, lateral, x: f.x + along * line.dx, y: f.y + along * line.dy };
}
export function strikeContains(f, target, move = f.attack ? f.getMove(f.attack.name) : null, padding = 0) {
  const a = f.attack, line = a?.line;
  if (!a) return false;
  if (Math.abs(target.z - f.z) >= 85) return false;
  if (!line || line.legacy) {
    const dx = target.x - f.x, dy = target.y - f.y;
    return Math.hypot(dx, dy) <= move.reach + 12 && dx * a.dx + dy * a.dy > (a.name === 'JumpKick' ? -28 : -15)
      && (a.name !== 'WeaponStrike' || Math.abs(dx * a.dy - dy * a.dx) < move.arcWidth);
  }
  const p = floorProjection(f, target, line);
  const travel = a.name === 'Dash' ? Math.max(0, (f.x - (a.lastX ?? f.x)) * line.dx + (f.y - (a.lastY ?? f.y)) * line.dy) : 0;
  return p.along >= -10 - travel && p.along <= line.reach + padding && Math.abs(p.lateral) <= line.halfWidth
    && Math.hypot(target.x - f.x, target.y - f.y) <= line.reach + travel + padding;
}
