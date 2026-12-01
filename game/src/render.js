// Emberfall Isle — everything the eye sees: the island, its plants and stones,
// the castaway, the ash-wolves, firelight, rain and the turning of day into night.
// This file only draws; it never changes game state.
import { CONFIG } from './config.js';
import { clamp, lerp } from './random.js';

function nightAlpha(time) {
  if (time < 0.5) return 0;
  if (time < 0.58) return lerp(0, 0.55, (time - 0.5) / 0.08);
  if (time < 0.95) return 0.55;
  return lerp(0.55, 0, (time - 0.95) / 0.05);
}

function drawTree(ctx, x, y, hits) {
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x - 4, y - 6, 8, 18);
  const sway = Math.sin(x * 0.01 + y * 0.013) * 2;
  ctx.fillStyle = hits >= 3 ? '#2f6b2a' : hits === 2 ? '#3a7d33' : '#4c8f3c';
  ctx.beginPath();
  ctx.arc(x + sway, y - 22, 20, 0, Math.PI * 2);
  ctx.arc(x - 12 + sway, y - 12, 13, 0, Math.PI * 2);
  ctx.arc(x + 12 + sway, y - 12, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e86a3c';
  ctx.beginPath();
  ctx.arc(x + 8, y - 28, 3, 0, Math.PI * 2);
  ctx.arc(x - 9, y - 16, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawRock(ctx, x, y, hits) {
  ctx.fillStyle = hits >= 3 ? '#8d97a3' : hits === 2 ? '#a3adb8' : '#bcc4cd';
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 8);
  ctx.lineTo(x - 10, y - 12);
  ctx.lineTo(x + 6, y - 16);
  ctx.lineTo(x + 17, y + 2);
  ctx.lineTo(x + 10, y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 10);
  ctx.lineTo(x + 4, y - 14);
  ctx.lineTo(x + 8, y - 6);
  ctx.lineTo(x - 4, y - 4);
  ctx.closePath();
  ctx.fill();
}

function drawBush(ctx, x, y, hits, glow) {
  ctx.fillStyle = '#2c5d33';
  ctx.beginPath();
  ctx.arc(x, y - 4, 15, 0, Math.PI * 2);
  ctx.arc(x - 11, y + 2, 10, 0, Math.PI * 2);
  ctx.arc(x + 11, y + 2, 10, 0, Math.PI * 2);
  ctx.fill();
  const n = hits >= 3 ? 5 : hits === 2 ? 3 : 1;
  for (let i = 0; i < n; i += 1) {
    const bx = x + Math.cos(i * 2.4) * 10;
    const by = y - 4 + Math.sin(i * 2.4) * 7;
    if (glow) {
      ctx.save();
      ctx.shadowColor = '#ff5a8a';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#ff5a8a';
      ctx.beginPath();
      ctx.arc(bx, by, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = '#ff7a9e';
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFire(ctx, x, y, t, flicker) {
  const glowR = 90 + Math.sin(flicker * 6) * 8;
  const grad = ctx.createRadialGradient(x, y - 8, 6, x, y - 8, glowR);
  grad.addColorStop(0, 'rgba(255,180,60,0.55)');
  grad.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y - 8, glowR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.arc(x, y, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d2f22';
  ctx.beginPath();
  ctx.arc(x, y, 14, 0, Math.PI * 2);
  ctx.fill();
  const fl = 16 + Math.sin(flicker * 9) * 4 + Math.sin(flicker * 23) * 2;
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 4);
  ctx.quadraticCurveTo(x - 4, y - 14 - fl, x, y - 22 - fl * 0.4);
  ctx.quadraticCurveTo(x + 4, y - 14 - fl, x + 9, y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath();
  ctx.moveTo(x - 5, y - 4);
  ctx.quadraticCurveTo(x - 2, y - 12 - fl * 0.6, x, y - 16 - fl * 0.3);
  ctx.quadraticCurveTo(x + 2, y - 12 - fl * 0.6, x + 5, y - 4);
  ctx.closePath();
  ctx.fill();
}

function drawFence(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(-CONFIG.fenceLength / 2, -5, CONFIG.fenceLength, 10);
  ctx.fillStyle = '#a5804f';
  ctx.fillRect(-CONFIG.fenceLength / 2, -7, 5, 14);
  ctx.fillRect(CONFIG.fenceLength / 2 - 5, -7, 5, 14);
  ctx.restore();
}

function drawWolf(ctx, x, y, t) {
  const bob = Math.sin(t * 7 + x) * 1.5;
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.ellipse(x, y + bob, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 16, y - 6 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 11, y - 13 + bob);
  ctx.lineTo(x + 14, y - 21 + bob);
  ctx.lineTo(x + 18, y - 13 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(x + 19, y - 8 + bob, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a3f4a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 4 + bob);
  ctx.lineTo(x - 24, y + 8 + bob);
  ctx.stroke();
}

function drawPlayer(ctx, x, y, face, moving, t, gathering) {
  const bob = moving ? Math.sin(t * 12) * 2 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e7f8a';
  ctx.beginPath();
  ctx.arc(x, y + bob, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 8 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath();
  ctx.arc(x, y - 12 + bob, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e7f8a';
  ctx.beginPath();
  ctx.arc(x + face * 15, y + 2 + bob, 5, 0, Math.PI * 2);
  ctx.fill();
  if (gathering) {
    const p = gathering.t / CONFIG.gatherTime;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y - 26, 12, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    ctx.stroke();
  }
}

export function render(game) {
  const { ctx } = game;
  const p = game.player;
  const camX = clamp(p.x - CONFIG.viewWidth / 2, 0, CONFIG.worldWidth - CONFIG.viewWidth);
  const camY = clamp(p.y - CONFIG.viewHeight / 2, 0, CONFIG.worldHeight - CONFIG.viewHeight);
  const t = game.clock;
  const alpha = nightAlpha(game.time);

  // Ground: mossy green with darker patches.
  ctx.fillStyle = '#6f9151';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  for (const d of game.world.decos) {
    const x = d.x - camX;
    const y = d.y - camY;
    if (x < -20 || x > CONFIG.viewWidth + 20 || y < -20 || y > CONFIG.viewHeight + 20) continue;
    if (d.kind === 'tuft') {
      ctx.strokeStyle = '#5d7f43';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 3, y - d.s);
      ctx.moveTo(x + 2, y);
      ctx.lineTo(x + 4, y - d.s);
      ctx.stroke();
    } else if (d.kind === 'flower') {
      ctx.fillStyle = '#e8e36a';
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#7d8a6a';
      ctx.beginPath();
      ctx.arc(x, y, d.s * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Resources, structures, wolves, player — far things first.
  const draws = [];
  for (const r of game.world.trees) draws.push({ y: r.y, fn: () => drawTree(ctx, r.x - camX, r.y - camY, r.hits) });
  for (const r of game.world.rocks) draws.push({ y: r.y, fn: () => drawRock(ctx, r.x - camX, r.y - camY, r.hits) });
  for (const r of game.world.bushes) draws.push({ y: r.y, fn: () => drawBush(ctx, r.x - camX, r.y - camY, r.hits, alpha > 0.25) });
  for (const f of game.world.fences) draws.push({ y: f.y, fn: () => drawFence(ctx, f.x - camX, f.y - camY, f.angle) });
  for (const f of game.world.fires) draws.push({ y: f.y, fn: () => drawFire(ctx, f.x - camX, f.y - camY, f.t, t) });
  for (const w of game.wolves) draws.push({ y: w.y, fn: () => drawWolf(ctx, w.x - camX, w.y - camY, t) });
  draws.push({ y: p.y, fn: () => drawPlayer(ctx, p.x - camX, p.y - camY, p.face, p.moving, t, p.gather) });
  draws.sort((a, b) => a.y - b.y);
  for (const d of draws) d.fn();

  // Floating pickup text.
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const fl of game.floaters) {
    ctx.globalAlpha = clamp(fl.life, 0, 1);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x - camX, fl.y - camY);
  }
  ctx.globalAlpha = 1;

  // Rain streaks.
  if (game.raining) {
    ctx.strokeStyle = 'rgba(180,200,230,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 90; i += 1) {
      const rx = (i * 97 + game.rainT * 340) % (CONFIG.viewWidth + 40) - 20;
      const ry = (i * 53 + game.rainT * 620) % (CONFIG.viewHeight + 30) - 15;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 12);
    }
    ctx.stroke();
  }

  // Night: stars, moon, then the dark itself.
  if (alpha > 0.02) {
    ctx.fillStyle = `rgba(255,255,255,${(alpha * 0.9).toFixed(2)})`;
    for (let i = 0; i < 60; i += 1) {
      const sx = (i * 173.3) % CONFIG.viewWidth;
      const sy = (i * 97.7) % (CONFIG.viewHeight * 0.6);
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.arc(CONFIG.viewWidth - 70, 56, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(8,12,34,${alpha.toFixed(2)})`;
    ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  } else if (game.time < 0.5) {
    // Day sun, high at noon, low at dawn and dusk.
    const sunX = lerp(80, CONFIG.viewWidth - 80, game.time / 0.5);
    const sunY = 70 - Math.sin((game.time / 0.5) * Math.PI) * 30;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  // Placement ghost while building.
  if (game.buildMode && game.input.mouse.inside) {
    const wx = game.input.mouse.x + camX;
    const wy = game.input.mouse.y + camY;
    const ok = dist(wx, wy, p.x, p.y) <= CONFIG.buildRange;
    ctx.globalAlpha = 0.55;
    if (game.buildMode === 'fire') drawFire(ctx, game.input.mouse.x, game.input.mouse.y, 30, t);
    else drawFence(ctx, game.input.mouse.x, game.input.mouse.y, 0);
    ctx.globalAlpha = 1;
    if (!ok) {
      ctx.strokeStyle = '#ff5a5a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(game.input.mouse.x, game.input.mouse.y, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Soft vignette so the world feels round at the edges.
  const vg = ctx.createRadialGradient(
    CONFIG.viewWidth / 2, CONFIG.viewHeight / 2, CONFIG.viewHeight * 0.45,
    CONFIG.viewWidth / 2, CONFIG.viewHeight / 2, CONFIG.viewHeight * 0.85,
  );
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
}
