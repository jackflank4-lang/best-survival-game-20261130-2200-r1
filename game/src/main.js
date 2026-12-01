// Emberfall Isle — the loop, the HUD and the rules that tie the modules together:
// day turns to night, wolves come with it, and the player gathers, builds and eats
// to see another dawn.
import { CONFIG } from './config.js';
import { makeRng } from './random.js';
import { genWorld } from './world.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import {
  addFloater,
  createPlayer,
  eatBerry,
  say,
  spawnNightWolves,
  tryAttack,
  tryBuild,
  tryGather,
  tryRefuel,
  updatePlayer,
  updateWolves,
  updateWorld,
} from './entities.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? Date.now() % 2147483647) || 1;
const rng = makeRng(seed);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  ctx,
  input: new Input(canvas),
  sfx: new Sfx(),
  world: genWorld(seed),
  player: createPlayer(),
  wolves: [],
  floaters: [],
  time: 0.1,
  day: 1,
  clock: 0,
  rainT: 0,
  raining: false,
  over: false,
  won: false,
  message: 'Welcome to Emberfall Isle. Gather wood and stone before dark.',
  messageT: 6,
  buildMode: null,
  nightSpawned: false,
  regrowT: 0,
  hungerWarned: false,
  still: params.get('still') === '1',
};

const shot = params.get('shot');
if (shot) applyShot(game, shot);

// ---- HUD ----
const $ = (id) => document.getElementById(id);
const hpFill = $('hpFill');
const hungerFill = $('hungerFill');
const hpText = $('hpText');
const hungerText = $('hungerText');
const dayLabel = $('dayLabel');
const clockLabel = $('clockLabel');
const weatherLabel = $('weatherLabel');
const scoreLabel = $('scoreLabel');
const invWood = $('invWood');
const invStone = $('invStone');
const invBerry = $('invBerry');
const msgLine = $('msg');
const btnFire = $('btnFire');
const btnFence = $('btnFence');
const btnEat = $('btnEat');
const overBox = $('over');
const overStats = $('overStats');
const helpBox = $('help');

function clockName(time) {
  if (time < 0.25) return 'Morning';
  if (time < 0.5) return 'Afternoon';
  if (time < 0.58) return 'Dusk';
  if (time < 0.95) return 'Night';
  return 'Dawn';
}

function updateHud() {
  const p = game.player;
  hpFill.style.width = `${p.hp}%`;
  hungerFill.style.width = `${p.hunger}%`;
  hpText.textContent = `${Math.ceil(p.hp)} / ${CONFIG.hpMax}`;
  hungerText.textContent = `${Math.ceil(p.hunger)} / ${CONFIG.hungerMax}`;
  hpFill.style.background = p.hp > 50 ? '#5da85a' : p.hp > 25 ? '#e8a13c' : '#d94f3d';
  hungerFill.style.background = p.hunger > 50 ? '#e8a13c' : '#d94f3d';
  dayLabel.textContent = `Day ${game.day}`;
  clockLabel.textContent = clockName(game.time);
  weatherLabel.textContent = game.raining ? 'Rain' : 'Clear';
  scoreLabel.textContent = `Wolves driven off: ${p.wolvesDriven}`;
  invWood.textContent = p.wood;
  invStone.textContent = p.stone;
  invBerry.textContent = p.berries;
  msgLine.textContent = game.messageT > 0 ? game.message : '';
  btnFire.disabled = p.wood < CONFIG.costs.fire.wood || p.stone < CONFIG.costs.fire.stone;
  btnFence.disabled = p.wood < CONFIG.costs.fence.wood;
  btnEat.disabled = p.berries <= 0 || p.hunger >= CONFIG.hungerMax;
  btnFire.classList.toggle('active', game.buildMode === 'fire');
  btnFence.classList.toggle('active', game.buildMode === 'fence');
}

function setBuildMode(mode) {
  game.buildMode = game.buildMode === mode ? null : mode;
  game.sfx.ensure();
  game.sfx.click();
  if (game.buildMode) {
    say(game, game.buildMode === 'fire'
      ? 'Placing campfire — click a clear patch near you (5 wood, 3 stone).'
      : 'Placing fence — click a clear patch near you (4 wood).');
  }
}

btnFire.addEventListener('click', () => setBuildMode('fire'));
btnFence.addEventListener('click', () => setBuildMode('fence'));
btnEat.addEventListener('click', () => {
  game.sfx.ensure();
  eatBerry(game);
});
$('helpClose').addEventListener('click', () => {
  helpBox.classList.add('hidden');
});
$('againBtn').addEventListener('click', () => restart());
if (shot) helpBox.classList.add('hidden');

function restart() {
  const fresh = genWorld((Math.random() * 2147483647) | 0);
  game.world = fresh;
  game.player = createPlayer();
  game.wolves = [];
  game.floaters = [];
  game.time = 0.1;
  game.day = 1;
  game.over = false;
  game.buildMode = null;
  game.nightSpawned = false;
  game.raining = false;
  game.message = 'A new dawn on Emberfall Isle. Gather wood and stone before dark.';
  game.messageT = 6;
  overBox.classList.add('hidden');
  game.sfx.chime();
}

function worldClick(wx, wy) {
  game.sfx.ensure();
  if (game.buildMode) {
    if (tryBuild(game, game.buildMode, wx, wy)) game.buildMode = null;
    return;
  }
  if (tryRefuel(game, wx, wy)) return;
  if (tryAttack(game, wx, wy)) return;
  tryGather(game, wx, wy);
}

function update(dt) {
  // Keys that act once per press.
  if (game.input.consumePress('KeyF')) eatBerry(game);
  if (game.input.consumePress('Digit1')) setBuildMode('fire');
  if (game.input.consumePress('Digit2')) setBuildMode('fence');
  if (game.input.consumePress('Escape')) game.buildMode = null;
  if (game.input.consumePress('KeyM')) {
    game.sfx.ensure();
    game.sfx.muted = !game.sfx.muted;
    say(game, game.sfx.muted ? 'Sound off.' : 'Sound on.');
  }
  if (game.over && game.input.consumePress('KeyR')) restart();

  const click = game.input.consumeClick();
  if (click && !game.over) {
    const camX = Math.max(0, Math.min(game.player.x - CONFIG.viewWidth / 2, CONFIG.worldWidth - CONFIG.viewWidth));
    const camY = Math.max(0, Math.min(game.player.y - CONFIG.viewHeight / 2, CONFIG.worldHeight - CONFIG.viewHeight));
    worldClick(click.x + camX, click.y + camY);
  }

  if (game.over) return;

  // The day turns: 0 is dawn, 0.5 dusk, 0.58 night, 0.95 dawn again.
  const prevTime = game.time;
  game.time += dt / CONFIG.dayLength;
  if (game.time >= 1) {
    game.time -= 1;
    game.day += 1;
    game.player.daysSurvived += 1;
    game.nightSpawned = false;
    game.raining = rng.chance(0.3);
    game.sfx.chime();
    say(game, `Dawn of day ${game.day}. You survived the night.`);
    for (const w of [...game.wolves]) {
      addFloater(game, w.x, w.y - 30, 'The wolves retreat', '#9aa5b1');
    }
    game.wolves = [];
  }
  if (!game.nightSpawned && prevTime < 0.55 && game.time >= 0.55) {
    game.nightSpawned = true;
    spawnNightWolves(game, rng);
  }

  updatePlayer(game, dt);
  updateWolves(game, dt);
  updateWorld(game, dt, rng);
  game.rainT += dt;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.clock = now / 1000;
  if (!game.still) update(dt);
  render(game);
  updateHud();
  if (game.over && overBox.classList.contains('hidden')) {
    const p = game.player;
    overStats.textContent = `You survived ${p.daysSurvived} day${p.daysSurvived === 1 ? '' : 's'} and drove off ${p.wolvesDriven} ash-wolf${p.wolvesDriven === 1 ? '' : 'ves'}.`;
    overBox.classList.remove('hidden');
  }
  requestAnimationFrame(frame);
}

updateHud();
requestAnimationFrame(frame);
