// Emberfall Isle — the island itself: where trees, rocks and glowberry bushes grow,
// where the player builds fires and fences, and how new resources regrow.
import { CONFIG } from './config.js';
import { dist, makeRng } from './random.js';

const SPAWN = { x: 1200, y: 900 };

function scatter(rng, count, minGap, placed, margin) {
  const out = [];
  let tries = 0;
  while (out.length < count && tries < count * 40) {
    tries += 1;
    const x = rng.range(margin, CONFIG.worldWidth - margin);
    const y = rng.range(margin, CONFIG.worldHeight - margin);
    if (dist(x, y, SPAWN.x, SPAWN.y) < 140) continue;
    let ok = true;
    for (const p of placed) {
      if (dist(x, y, p.x, p.y) < minGap) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    const spot = { x, y };
    out.push(spot);
    placed.push(spot);
  }
  return out;
}

export function genWorld(seed) {
  const rng = makeRng(seed);
  const placed = [];
  const trees = scatter(rng, 26, 85, placed, 70).map((p) => ({
    ...p,
    kind: 'tree',
    hits: CONFIG.resourceHits,
  }));
  const rocks = scatter(rng, 16, 85, placed, 70).map((p) => ({
    ...p,
    kind: 'rock',
    hits: CONFIG.resourceHits,
  }));
  const bushes = scatter(rng, 14, 85, placed, 70).map((p) => ({
    ...p,
    kind: 'bush',
    hits: CONFIG.resourceHits,
  }));
  const decos = [];
  for (let i = 0; i < 120; i += 1) {
    decos.push({
      x: rng.range(30, CONFIG.worldWidth - 30),
      y: rng.range(30, CONFIG.worldHeight - 30),
      kind: rng.pick(['tuft', 'tuft', 'flower', 'pebble', 'tuft']),
      s: rng.range(3, 8),
    });
  }
  return { seed, trees, rocks, bushes, decos, fires: [], fences: [] };
}

/** The nearest gatherable resource to a point, within maxDist, or null. */
export function nearestResource(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const list of [world.trees, world.rocks, world.bushes]) {
    for (const r of list) {
      const d = dist(x, y, r.x, r.y);
      if (d < bestD) {
        best = r;
        bestD = d;
      }
    }
  }
  return best;
}

export function removeResource(world, res) {
  for (const key of ['trees', 'rocks', 'bushes']) {
    const i = world[key].indexOf(res);
    if (i >= 0) {
      world[key].splice(i, 1);
      return;
    }
  }
}

/** Regrow one resource somewhere wild, keeping the island stocked. */
export function regrowOne(world, rng) {
  const kinds = ['tree', 'rock', 'bush'];
  const kind = kinds[Math.floor(rng.next() * kinds.length)];
  const list = kind === 'tree' ? world.trees : kind === 'rock' ? world.rocks : world.bushes;
  const cap = kind === 'tree' ? 26 : kind === 'rock' ? 16 : 14;
  if (list.length >= cap) return;
  const spot = scatter(rng, 1, 85, [...world.trees, ...world.rocks, ...world.bushes], 70)[0];
  if (spot) list.push({ ...spot, kind, hits: CONFIG.resourceHits });
}

export function addFire(world, x, y) {
  const fire = { x, y, t: CONFIG.fireDuration };
  world.fires.push(fire);
  return fire;
}

export function addFence(world, x, y, angle) {
  const fence = { x, y, angle };
  world.fences.push(fence);
  return fence;
}

/** The nearest lit fire to a point, within maxDist, or null. */
export function nearestFire(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const f of world.fires) {
    const d = dist(x, y, f.x, f.y);
    if (d < bestD) {
      best = f;
      bestD = d;
    }
  }
  return best;
}
