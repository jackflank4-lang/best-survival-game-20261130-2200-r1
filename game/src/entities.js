// Emberfall Isle — the living things and the rules that move them: the castaway,
// the ash-wolves, gathering, eating, fire and hunger. Rendering lives in render.js;
// this file only changes state.
import { CONFIG } from './config.js';
import { clamp, dist, distToSegment } from './random.js';
import { addFire, addFence, nearestFire, nearestResource, regrowOne, removeResource } from './world.js';

export function createPlayer() {
  return {
    x: 1200,
    y: 900,
    hp: CONFIG.hpMax,
    hunger: CONFIG.hungerMax,
    wood: 0,
    stone: 0,
    berries: 2,
    face: 1,
    moving: false,
    gather: null,
    wolvesDriven: 0,
    daysSurvived: 0,
  };
}

export function createWolf(x, y) {
  return { x, y, hp: CONFIG.wolfHp, attackCd: 0, howl: 0 };
}

export function addFloater(game, x, y, text, color = '#fff') {
  game.floaters.push({ x, y, text, color, life: 1.4 });
}

export function say(game, text) {
  game.message = text;
  game.messageT = 4;
}

/** Walk, gather, starve, warm up by the fire. Called every frame. */
export function updatePlayer(game, dt) {
  const p = game.player;
  const move = game.input.axis();
  p.moving = move.x !== 0 || move.y !== 0;
  if (p.moving) {
    p.x += move.x * CONFIG.playerSpeed * dt;
    p.y += move.y * CONFIG.playerSpeed * dt;
    if (move.x !== 0) p.face = move.x > 0 ? 1 : -1;
    p.gather = null;
  }
  p.x = clamp(p.x, 30, CONFIG.worldWidth - 30);
  p.y = clamp(p.y, 30, CONFIG.worldHeight - 30);
  pushOutOfFences(game.world, p);

  // Gathering: stand still and hold the rhythm until the resource gives.
  if (p.gather) {
    const g = p.gather;
    g.t += dt;
    if (g.t >= CONFIG.gatherTime) {
      const res = g.res;
      res.hits -= 1;
      if (res.kind === 'tree') {
        p.wood += CONFIG.treeYield;
        addFloater(game, res.x, res.y - 30, `+${CONFIG.treeYield} wood`, '#e8b25a');
      } else if (res.kind === 'rock') {
        p.stone += CONFIG.rockYield;
        addFloater(game, res.x, res.y - 30, `+${CONFIG.rockYield} stone`, '#cfd6dd');
      } else {
        p.berries += CONFIG.bushYield;
        addFloater(game, res.x, res.y - 30, `+${CONFIG.bushYield} glowberries`, '#ff7a9e');
      }
      game.sfx.pickup();
      if (res.hits <= 0) removeResource(game.world, res);
      p.gather = null;
    }
  }

  // Hunger always falls; rain makes the cold bite a little harder.
  const drain = CONFIG.hungerDrain * (game.raining ? 1.25 : 1);
  p.hunger = Math.max(0, p.hunger - drain * dt);
  if (p.hunger <= 0) {
    p.hp -= CONFIG.starveDrain * dt;
    if (game.hungerWarned !== true) {
      game.hungerWarned = true;
      say(game, 'You are starving — eat glowberries (F) or gather more.');
      game.sfx.hurt();
    }
  } else {
    game.hungerWarned = false;
  }

  // A lit fire warms and heals whoever stands in its light.
  const fire = nearestFire(game.world, p.x, p.y, CONFIG.fireRadius);
  if (fire && p.hp > 0) {
    p.hp = Math.min(CONFIG.hpMax, p.hp + CONFIG.fireHeal * dt);
  }
  if (p.hp <= 0) {
    p.hp = 0;
    game.over = true;
  }
}

/** A fence is a short wall: nothing walks through it, player or wolf. */
export function pushOutOfFences(world, body) {
  for (const f of world.fences) {
    const half = CONFIG.fenceLength / 2;
    const ax = f.x - Math.cos(f.angle) * half;
    const ay = f.y - Math.sin(f.angle) * half;
    const bx = f.x + Math.cos(f.angle) * half;
    const by = f.y + Math.sin(f.angle) * half;
    const hit = distToSegment(body.x, body.y, ax, ay, bx, by);
    const minD = (body.r ?? CONFIG.playerRadius) + 9;
    if (hit.d < minD && hit.d > 0.01) {
      const push = (minD - hit.d) / hit.d;
      body.x += (body.x - hit.cx) * push;
      body.y += (body.y - hit.cy) * push;
    }
  }
}

/** Click on a resource near the player to start gathering it. */
export function tryGather(game, wx, wy) {
  const p = game.player;
  if (dist(wx, wy, p.x, p.y) > CONFIG.gatherRange + 40) return false;
  const res = nearestResource(game.world, wx, wy, 70);
  if (!res) return false;
  if (dist(res.x, res.y, p.x, p.y) > CONFIG.gatherRange) {
    say(game, 'Too far — walk closer to gather it.');
    return true;
  }
  p.gather = { res, t: 0 };
  game.sfx.chop();
  return true;
}

/** Click on a wolf near the player to swing the axe at it. */
export function tryAttack(game, wx, wy) {
  const p = game.player;
  for (const w of game.wolves) {
    if (dist(wx, wy, w.x, w.y) > 34) continue;
    if (dist(w.x, w.y, p.x, p.y) > CONFIG.axeRange) {
      say(game, 'Too far — the ash-wolf is out of axe reach.');
      return true;
    }
    w.hp -= CONFIG.axeDamage;
    const a = Math.atan2(w.y - p.y, w.x - p.x);
    w.x += Math.cos(a) * 26;
    w.y += Math.sin(a) * 26;
    game.sfx.swing();
    addFloater(game, w.x, w.y - 24, `-${CONFIG.axeDamage}`, '#ffd34d');
    if (w.hp <= 0) {
      game.wolves = game.wolves.filter((x) => x !== w);
      p.wolvesDriven += 1;
      addFloater(game, w.x, w.y - 40, 'Wolf driven off!', '#ffd34d');
      say(game, 'Ash-wolf driven off. It will be back with the next night.');
    }
    return true;
  }
  return false;
}

/** Click on your own fire with wood in hand to feed it. */
export function tryRefuel(game, wx, wy) {
  const p = game.player;
  const fire = nearestFire(game.world, wx, wy, 40);
  if (!fire) return false;
  if (dist(fire.x, fire.y, p.x, p.y) > CONFIG.gatherRange) {
    say(game, 'Too far — walk closer to feed the fire.');
    return true;
  }
  if (p.wood <= 0) {
    say(game, 'No wood left — chop an ember pine first.');
    return true;
  }
  p.wood -= 1;
  fire.t = Math.min(90, fire.t + CONFIG.fireRefuel);
  addFloater(game, fire.x, fire.y - 34, `Fire +${CONFIG.fireRefuel}s`, '#ffb347');
  game.sfx.build();
  return true;
}

export function eatBerry(game) {
  const p = game.player;
  if (p.berries <= 0) {
    say(game, 'No glowberries — gather them from the pink bushes.');
    return;
  }
  if (p.hunger >= CONFIG.hungerMax) {
    say(game, 'Already full.');
    return;
  }
  p.berries -= 1;
  p.hunger = Math.min(CONFIG.hungerMax, p.hunger + CONFIG.berryFood);
  addFloater(game, p.x, p.y - 30, `+${CONFIG.berryFood} food`, '#ff7a9e');
  game.sfx.eat();
}

export function canAfford(player, cost) {
  return (player.wood >= (cost.wood ?? 0)) && (player.stone >= (cost.stone ?? 0));
}

export function payCost(player, cost) {
  player.wood -= cost.wood ?? 0;
  player.stone -= cost.stone ?? 0;
}

/** Place a campfire or a fence at a point, if the player can pay and reach it. */
export function tryBuild(game, kind, wx, wy) {
  const p = game.player;
  const cost = CONFIG.costs[kind];
  if (!canAfford(p, cost)) {
    say(game, kind === 'fire' ? 'A campfire needs 5 wood and 3 stone.' : 'A fence needs 4 wood.');
    return false;
  }
  if (dist(wx, wy, p.x, p.y) > CONFIG.buildRange) {
    say(game, 'Too far — build closer to yourself.');
    return false;
  }
  if (nearestResource(game.world, wx, wy, 46)) {
    say(game, 'Something grows there — pick a clear patch.');
    return false;
  }
  payCost(p, cost);
  if (kind === 'fire') {
    addFire(game.world, wx, wy);
    addFloater(game, wx, wy - 34, 'Campfire lit', '#ffb347');
    say(game, 'Campfire lit — its light keeps the ash-wolves back and warms you.');
  } else {
    const angle = Math.atan2(wy - p.y, wx - p.x) + Math.PI / 2;
    addFence(game.world, wx, wy, angle);
    addFloater(game, wx, wy - 30, 'Fence raised', '#d8a86a');
  }
  game.sfx.build();
  return true;
}

/** Night falls: ash-wolves slip out of the dark. */
export function spawnNightWolves(game, rng) {
  const count = 2 + Math.min(game.day - 1, 4);
  for (let i = 0; i < count; i += 1) {
    const a = rng.range(0, Math.PI * 2);
    const r = rng.range(420, 560);
    const x = clamp(game.player.x + Math.cos(a) * r, 40, CONFIG.worldWidth - 40);
    const y = clamp(game.player.y + Math.sin(a) * r, 40, CONFIG.worldHeight - 40);
    game.wolves.push(createWolf(x, y));
  }
  game.sfx.growl();
  say(game, `Night ${game.day}: ${count} ash-wolves are hunting. Stay by the fire.`);
}

export function updateWolves(game, dt) {
  const p = game.player;
  for (const w of [...game.wolves]) {
    w.attackCd = Math.max(0, w.attackCd - dt);
    const d = dist(w.x, w.y, p.x, p.y);
    const fire = nearestFire(game.world, w.x, w.y, CONFIG.fireRadius + 30);
    let vx = 0;
    let vy = 0;
    if (fire) {
      // Firelight turns them: they circle out of its reach.
      const a = Math.atan2(w.y - fire.y, w.x - fire.x);
      vx = Math.cos(a);
      vy = Math.sin(a);
      if (d < 60) {
        vx += (w.x - p.x) / 60;
        vy += (w.y - p.y) / 60;
      }
    } else if (d > CONFIG.wolfBiteRange) {
      const a = Math.atan2(p.y - w.y, p.x - w.x);
      vx = Math.cos(a);
      vy = Math.sin(a);
    }
    const len = Math.hypot(vx, vy) || 1;
    w.x += (vx / len) * CONFIG.wolfSpeed * dt;
    w.y += (vy / len) * CONFIG.wolfSpeed * dt;
    w.x = clamp(w.x, 30, CONFIG.worldWidth - 30);
    w.y = clamp(w.y, 30, CONFIG.worldHeight - 30);
    // Fences are walls for wolves too: push the wolf out of any segment it touches.
    for (const f of game.world.fences) {
      const half = CONFIG.fenceLength / 2;
      const ax = f.x - Math.cos(f.angle) * half;
      const ay = f.y - Math.sin(f.angle) * half;
      const bx = f.x + Math.cos(f.angle) * half;
      const by = f.y + Math.sin(f.angle) * half;
      const hit = distToSegment(w.x, w.y, ax, ay, bx, by);
      if (hit.d < 23 && hit.d > 0.01) {
        const push = (23 - hit.d) / hit.d;
        w.x += (w.x - hit.cx) * push;
        w.y += (w.y - hit.cy) * push;
      }
    }
    if (d <= CONFIG.wolfBiteRange && w.attackCd <= 0 && !fire) {
      w.attackCd = CONFIG.wolfAttackCooldown;
      p.hp -= CONFIG.wolfDamage;
      const a = Math.atan2(p.y - w.y, p.x - w.x);
      p.x += Math.cos(a) * 18;
      p.y += Math.sin(a) * 18;
      addFloater(game, p.x, p.y - 30, `-${CONFIG.wolfDamage} hp`, '#ff5a5a');
      game.sfx.hurt();
      say(game, 'An ash-wolf bit you! Swing back (click it) or get to the fire.');
      if (p.hp <= 0) {
        p.hp = 0;
        game.over = true;
      }
    }
  }
}

/** Fires burn down; regrow a resource now and then so the island never empties. */
export function updateWorld(game, dt, rng) {
  for (const f of [...game.world.fires]) {
    f.t -= dt;
    if (f.t <= 0) {
      game.world.fires = game.world.fires.filter((x) => x !== f);
      addFloater(game, f.x, f.y - 30, 'The fire dies', '#9aa5b1');
    }
  }
  game.regrowT = (game.regrowT ?? 0) + dt;
  if (game.regrowT > 20) {
    game.regrowT = 0;
    regrowOne(game.world, rng);
  }
  for (const fl of [...game.floaters]) {
    fl.life -= dt;
    fl.y -= 22 * dt;
    if (fl.life <= 0) game.floaters = game.floaters.filter((x) => x !== fl);
  }
  if (game.messageT > 0) game.messageT -= dt;
}
