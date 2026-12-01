import { clamp } from './random.js?v=20261201-discipline-motion';
import { styleProfile } from './styles.js?v=20261201-discipline-motion';
import { approachSide, readyOnLine } from './combat-line.js?v=20261201-discipline-motion';
import { areEnemies } from './teams.js?v=20261201-discipline-motion';

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function approachRadius(f) {
  const preferred = styleProfile(f.style).preferred;
  return preferred === 'Grab' ? 42 : preferred === 'Punch' ? 52 : 70;
}
export function approachGoal(f, target, bounds, side = approachSide(f, target), lane = 0) {
  const radius = approachRadius(f), goal = { x: target.x + side * radius, y: target.y + lane };
  if (bounds) { goal.x = clamp(goal.x, bounds.left + 8, bounds.right - 8); goal.y = clamp(goal.y, bounds.top + 8, bounds.bottom - 8); }
  return goal;
}
// Only free footwork participates. Throws, recoil, dodges and settled bodies
// belong to combat physics, never to crowd correction.
const movable = f => f.standing && !f.attack && !f.defense && !f.collateralActive
  && f.holdingId == null && f.vz === 0 && !f.landing;

export class CrowdNavigation {
  constructor() { this.nextPlan = 0; this.plans = new Map(); }
  plan(world) {
    if (world.time < this.nextPlan) return;
    this.nextPlan = world.time + .2;
    const alive = world.fighters.filter(f => f.alive && f.heldBy == null);
    const previous = this.plans; this.plans = new Map();
    this.bounds = world.bounds;
    if (alive.length <= 1) return;
    const load = new Map(), reserved = [], b = world.bounds;
    // Rotate priority deterministically, without consuming combat RNG.
    const offset = (world.seed + Math.floor(world.time * 5)) % alive.length;
    for (let n = 0; n < alive.length; n++) {
      const f = alive[(n + offset) % alive.length];
      const enemies = alive.filter(g => areEnemies(f, g));
      if (!enemies.length) continue;
      const nearest = enemies.reduce((a, g) => distance(f, g) < distance(f, a) ? g : a);
      const old = previous.get(f.id);
      const committed = enemies.find(g => g.id === f.attack?.targetId
        || g.id === f.counterTargetId && world.time < f.counterUntil
        || g.id === old?.targetId && (f.followUp && world.time < f.followUpUntil));
      let target = committed || nearest;
      if (!committed && distance(f, nearest) > 75 && !['Aggressive', 'Cowardly'].includes(f.personality)) {
        const score = g => distance(f, g) + (load.get(g.id) || 0) * 65 - (g.id === old?.targetId ? 35 : 0);
        target = enemies.reduce((a, g) => score(g) < score(a) ? g : a);
      }
      load.set(target.id, (load.get(target.id) || 0) + 1);
      const side = approachSide(f, target), candidates = [];
      const depth = Math.min(20, Math.floor((8 + approachRadius(f) * .22) * .9));
      const lanes = alive.length <= 2 ? [0] : [-depth, depth];
      for (const sector of [side, -side]) for (const lane of lanes) {
        const goal = approachGoal(f, target, b, sector, lane);
        if (!readyOnLine(goal, target)) continue;
        let score = distance(f, goal);
        for (const g of alive) if (g !== f && g !== target && g.z < 20) score += Math.max(0, 52 - distance(goal, g)) * 1.6;
        for (const g of reserved) score += Math.max(0, 40 - distance(goal, g)) * 2;
        if (old?.targetId === target.id && old.side === sector && old.lane === lane) score -= 18;
        candidates.push({ goal, side: sector, lane, score });
      }
      candidates.sort((a, b) => a.score - b.score);
      let best = candidates[0];
      const prior = candidates.find(p => old?.targetId === target.id && p.side === old.side && p.lane === old.lane);
      if (prior && world.time < old.holdUntil && prior.score <= best.score + 65) best = prior;
      if (!best) continue;
      const unchanged = old?.targetId === target.id && old.side === best.side && old.lane === best.lane;
      this.plans.set(f.id, { targetId: target.id, goal: best.goal, side: best.side, lane: best.lane,
        holdUntil: unchanged ? old.holdUntil : world.time + .35 });
      reserved.push(best.goal);
    }
  }
  targetFor(f, enemies) {
    return enemies.find(g => g.id === this.plans.get(f.id)?.targetId);
  }
  goalFor(f, target) {
    const plan = this.plans.get(f.id);
    return plan?.targetId === target.id ? plan.goal : approachGoal(f, target, this.bounds);
  }
  reconsider(f) { this.plans.delete(f.id); this.nextPlan = 0; }
  steer(f, world) {
    if (!movable(f)) return;
    const speed = Math.hypot(f.vx, f.vy);
    if (!speed) return;
    let x = 0, y = 0;
    for (const other of world.fighters) {
      if (other === f || !movable(other)) continue;
      const d = distance(f, other);
      if (d >= 46) continue;
      const angle = d > .01 ? Math.atan2(f.y - other.y, f.x - other.x) : this.pairAngle(f, other);
      const force = (46 - d) / 46;
      x += Math.cos(angle) * force; y += Math.sin(angle) * force;
    }
    const cap = Math.max(1, Math.hypot(x, y) / .65);
    f.vx += x / cap * speed; f.vy += y / cap * speed;
    const limit = Math.max(1, Math.hypot(f.vx, f.vy) / speed);
    f.vx /= limit; f.vy /= limit;
  }
  pairAngle(a, b) {
    const lo = Math.min(a.id, b.id), hi = Math.max(a.id, b.id);
    return ((lo * 73 + hi * 151) % 360) * Math.PI / 180 + (a.id > b.id ? Math.PI : 0);
  }
  separate(world, dt) {
    const free = world.fighters.filter(movable), b = world.bounds;
    for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
      const a = free[i], c = free[j], d = distance(a, c);
      if (d >= 32) continue;
      const angle = d > .01 ? Math.atan2(a.y - c.y, a.x - c.x) : this.pairAngle(a, c);
      const shift = Math.min((32 - d) / 2, 90 * dt);
      const dx = Math.cos(angle) * shift, dy = Math.sin(angle) * shift;
      a.x = clamp(a.x + dx, b.left, b.right); a.y = clamp(a.y + dy, b.top, b.bottom);
      c.x = clamp(c.x - dx, b.left, b.right); c.y = clamp(c.y - dy, b.top, b.bottom);
    }
  }
}
