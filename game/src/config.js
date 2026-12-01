// Emberfall Isle — tuning: one place for every number the game balances on.
// Changing a value here retunes the whole game; no other file hard-codes one.
export const CONFIG = {
  worldWidth: 2400,
  worldHeight: 1800,
  viewWidth: 960,
  viewHeight: 600,
  // Seconds for one full day/night cycle.
  dayLength: 90,
  playerSpeed: 175,
  playerRadius: 16,
  gatherRange: 130,
  gatherTime: 0.6,
  hpMax: 100,
  hungerMax: 100,
  // Hunger drains from full to empty in 240 seconds of play.
  hungerDrain: 100 / 240,
  starveDrain: 2.5,
  fireHeal: 3,
  wolfHp: 30,
  wolfSpeed: 96,
  wolfDamage: 12,
  wolfAttackCooldown: 1.2,
  wolfBiteRange: 30,
  axeDamage: 15,
  axeRange: 115,
  // Wolves will not come closer to a lit fire than this.
  fireRadius: 150,
  fireDuration: 60,
  fireRefuel: 30,
  buildRange: 260,
  costs: { fire: { wood: 5, stone: 3 }, fence: { wood: 4 } },
  berryFood: 30,
  treeYield: 2,
  rockYield: 2,
  bushYield: 3,
  resourceHits: 3,
  fenceLength: 46,
};
