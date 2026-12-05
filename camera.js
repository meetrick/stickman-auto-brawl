import { clamp } from './random.js?v=20261205-discipline-weight';
import { areEnemies } from './teams.js?v=20261205-discipline-weight';

// Presentation only: never consumes match RNG or changes the simulation.
export class SpectatorCamera {
  reset() { this.focusId = null; this.holdUntil = 0; this.view = null; this.opponentId = null; this.signatureKey = null; this.spotlightUntil = 0; }
  constructor() { this.reset(); }
  frame(world, width, height, closeUp, reducedMotion = false) {
    const alive = world.fighters.filter(f => f.alive);
    let actor = alive.find(f => f.id === this.focusId);
    const dramatic = closeUp && !reducedMotion && (!actor || world.time >= this.spotlightUntil)
      ? alive.find(f => f.attack?.signature && f.attack.elapsed < f.getMove(f.attack.name).windup
        && `${f.id}:${f.attack.serial}` !== this.signatureKey) : null;
    if (dramatic) {
      actor = dramatic; this.focusId = actor.id; this.opponentId = actor.attack.targetId;
      this.signatureKey = `${actor.id}:${actor.attack.serial}`;
      this.spotlightUntil = this.holdUntil = world.time + 1.1;
    } else if (closeUp && (!actor || world.time >= this.holdUntil)) {
      const event = world.events.find(e => world.time >= e.time && world.time - e.time < 2 && ['hit', 'grab', 'domino', 'demo', 'wall', 'bar'].includes(e.type));
      actor = alive.find(f => f.id === event?.fighter) || alive.find(f => f.id === event?.source)
        || alive.find(f => f.attack || f.stun > 0) || alive[0];
      this.focusId = actor?.id; this.holdUntil = world.time + 2;
      this.opponentId = null;
    }
    let scale = Math.min(width / 1200, height / 680), x = 600, y = 340, bounds;
    if (closeUp && actor) {
      const targetId = this.opponentId ?? actor.holdingId ?? actor.attack?.targetId;
      const buddy = alive.find(f => areEnemies(actor, f) && f.id === targetId)
        || alive.filter(f => areEnemies(actor, f)).sort((a, b) => Math.hypot(a.x - actor.x, a.y - actor.y) - Math.hypot(b.x - actor.x, b.y - actor.y))[0] || actor;
      // Do not frame empty space halfway to an opponent across the arena.
      const subjects = Math.hypot(buddy.x - actor.x, buddy.y - actor.y) <= 360 ? [actor, buddy] : [actor];
      bounds = { left: Math.min(...subjects.map(f => f.x - 40)), right: Math.max(...subjects.map(f => f.x + 40)),
        top: Math.min(...subjects.map(f => f.y - f.z - 145)), bottom: Math.max(...subjects.map(f => f.y - f.z + 16)) };
      // A short landscape canvas still needs a close shot, rather than a
      // 480-world-pixel height limit that effectively fits the whole arena.
      scale = Math.min(width / (width < height ? 460 : 640), height / 240,
        Math.max(1, width - 48) / (bounds.right - bounds.left), Math.max(1, height - 32) / (bounds.bottom - bounds.top));
      const halfW = width / scale / 2, halfH = height / scale / 2;
      x = halfW >= 600 ? 600 : clamp((bounds.left + bounds.right) / 2, halfW, 1200 - halfW);
      const targetY = (bounds.top + bounds.bottom) / 2;
      y = halfH >= 420 ? 320 : clamp(targetY, -100 + halfH, 740 - halfH);
    }
    const previous = this.view;
    const changed = !previous || previous.closeUp !== closeUp || previous.reducedMotion !== reducedMotion
      || previous.width !== width || previous.height !== height || world.time < previous.time;
    if (previous && !changed) {
      const dt = Math.max(0, Math.min(world.time - previous.time, .1));
      // Explicit Auto under reduced motion uses static shots that reframe only
      // when the subjects leave a safe inset. Never freeze an offscreen fight.
      const atLeft = previous.x - width / previous.scale / 2 <= .001;
      const atRight = previous.x + width / previous.scale / 2 >= 1199.999;
      const safe = bounds && (Math.max(0, bounds.left) - previous.x) * previous.scale + width / 2 >= (atLeft ? -.001 : 20)
        && (Math.min(1200, bounds.right) - previous.x) * previous.scale + width / 2 <= width - (atRight ? -.001 : 20)
        && (bounds.top - previous.y) * previous.scale + height / 2 >= 12
        && (bounds.bottom - previous.y) * previous.scale + height / 2 <= height - 12;
      const blend = !dt ? 0 : reducedMotion ? safe ? 0 : 1 : 1 - Math.exp(-dt * (world.time < this.spotlightUntil ? 8 : 3));
      x = previous.x + (x - previous.x) * blend;
      y = previous.y + (y - previous.y) * blend;
      scale = previous.scale + (scale - previous.scale) * blend;
    }
    this.view = { x, y, scale, width, height, closeUp, reducedMotion, time: world.time };
    return this.view;
  }
}
