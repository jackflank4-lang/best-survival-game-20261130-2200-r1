// Emberfall Isle — screenshot scenes: ?shot=start|gather|build|night (&seed=, &still=1)
// sets the island up so a screenshot shows the game at its best. The scenes use
// only the game's own state — nothing is drawn that the game itself cannot do.
import { CONFIG } from './config.js';
import { addFire, addFence, nearestResource } from './world.js';
import { createWolf } from './entities.js';

export function applyShot(game, name) {
  const p = game.player;
  const w = game.world;
  if (name === 'start') {
    game.time = 0.12;
    game.day = 1;
    p.x = 1200;
    p.y = 900;
    p.wood = 2;
    p.stone = 1;
    p.berries = 2;
    addFire(w, 1200, 830);
    game.message = 'Morning on Emberfall Isle. Gather wood and stone before dark.';
    game.messageT = 30;
  } else if (name === 'gather') {
    game.time = 0.3;
    game.day = 1;
    p.wood = 6;
    p.stone = 4;
    p.berries = 3;
    const tree = nearestResource(w, 1200, 900, 900);
    if (tree) {
      p.x = tree.x;
      p.y = tree.y + 84;
      p.gather = { res: tree, t: 0.38 };
    }
    game.message = 'Chopping an ember pine — every swing is wood for the night.';
    game.messageT = 30;
  } else if (name === 'build') {
    game.time = 0.52;
    game.day = 1;
    p.wood = 3;
    p.stone = 2;
    p.berries = 4;
    p.x = 1200;
    p.y = 900;
    addFire(w, 1200, 850);
    addFence(w, 1130, 860, 0);
    addFence(w, 1270, 860, 0);
    addFence(w, 1200, 790, Math.PI / 2);
    game.message = 'Dusk. The campfire is lit and the fences are up — night is coming.';
    game.messageT = 30;
  } else if (name === 'night') {
    game.time = 0.72;
    game.day = 2;
    p.hp = 68;
    p.hunger = 55;
    p.wood = 4;
    p.stone = 5;
    p.berries = 1;
    p.x = 1200;
    p.y = 900;
    addFire(w, 1200, 840);
    const spots = [
      [1020, 780],
      [1390, 820],
      [1180, 1060],
    ];
    for (const [x, y] of spots) game.wolves.push(createWolf(x, y));
    game.message = 'Night 2: ash-wolves circle the firelight. Hold the line.';
    game.messageT = 30;
  }
}
