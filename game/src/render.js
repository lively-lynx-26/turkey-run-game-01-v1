// Pepper's Great Escape — the renderer. One job: paint everything on the canvas
// (the farmyard, the barn, the kitchen, Pepper, Otis, the oven, the knives, the
// HUD, the title and the end screens) from the world state, in warm autumn colour.
//
// Nothing here changes the world; it only reads it. Every screen is drawn from
// the same world, so a screenshot is always a real frame of the game.

import { GROUND_Y, PEPPER, STAGE_NAMES, STAGE_PALETTES, STAGE_SUBS, VIEW } from './config.js';
import { distanceMetres, displayScore } from './world.js';
import { farmerAlertMark } from './farmer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TITLE_FONT = '"Georgia", "Times New Roman", serif';
const HUD_FONT = 'Verdana, "DejaVu Sans", sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** The turkey, drawn facing `face` (1 right, -1 left), mid-stride. */
export function drawTurkey(ctx, x, y, opts = {}) {
  const face = opts.face ?? 1;
  const cycle = opts.runCycle ?? 0;
  const scale = opts.scale ?? 1;
  const squash = opts.hidden ? 0.62 : 1;
  const blink = opts.invulnerable > 0 && Math.floor(opts.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face * scale, scale * squash);
  if (blink) ctx.globalAlpha = 0.35;
  const legSwing = Math.sin(cycle) * 10;
  // Tail feathers, fanned behind.
  const featherColors = ['#b45309', '#dc2626', '#ea580c', '#f59e0b', '#92400e'];
  for (let i = 0; i < 5; i += 1) {
    const angle = (-0.9 + i * 0.45) * 0.9;
    ctx.save();
    ctx.translate(-26, -38);
    ctx.rotate(angle);
    ctx.fillStyle = featherColors[i];
    ctx.beginPath();
    ctx.ellipse(0, -26, 13, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 233, 168, 0.85)';
    ctx.beginPath();
    ctx.ellipse(0, -44, 6, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs, stepping.
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(-8 + legSwing, 14);
  ctx.moveTo(8, 0);
  ctx.lineTo(8 - legSwing, 14);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#7c4a1e';
  ctx.beginPath();
  ctx.ellipse(0, -30, 34, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d5a2b';
  ctx.beginPath();
  ctx.ellipse(6, -34, 24, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#5d3a1a';
  ctx.beginPath();
  ctx.ellipse(-4, -28, 18, 12, -0.4 + Math.sin(cycle * 0.5) * 0.08, 0, Math.PI * 2);
  ctx.fill();
  // Head, beak, wattle, eye.
  ctx.fillStyle = '#7c4a1e';
  ctx.beginPath();
  ctx.arc(26, -62, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(38, -64);
  ctx.lineTo(52, -59);
  ctx.lineTo(38, -55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.ellipse(40, -50, 5, 8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(29, -66, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Farmer Otis: overalls, red shirt, straw hat, beard — and a knife when chasing. */
export function drawFarmer(ctx, farmer, time) {
  const x = farmer.x;
  const y = GROUND_Y;
  const swing = Math.sin(farmer.walkCycle) * 9;
  const chasing = farmer.state === 'chase';
  ctx.save();
  ctx.translate(x + farmer.width / 2, y);
  ctx.scale(farmer.face, 1);
  // Legs.
  ctx.strokeStyle = '#1e3a5f';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -52);
  ctx.lineTo(-8 + swing, 0);
  ctx.moveTo(8, -52);
  ctx.lineTo(8 - swing, 0);
  ctx.stroke();
  // Body: red shirt, blue overalls.
  ctx.fillStyle = '#b91c1c';
  roundRect(ctx, -24, -104, 48, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#1e3a5f';
  roundRect(ctx, -20, -84, 40, 36, 8);
  ctx.fill();
  // Arm, holding a carving knife while chasing.
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(20, -96);
  ctx.lineTo(34 + (chasing ? 6 : 0), -72);
  ctx.stroke();
  if (chasing) {
    ctx.save();
    ctx.translate(38, -70);
    ctx.rotate(-0.7 + Math.sin(time * 6) * 0.12);
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(30, -6);
    ctx.lineTo(34, 0);
    ctx.lineTo(0, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-10, -3, 11, 6);
    ctx.restore();
  }
  // Head and beard.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -118, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(0, -106, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(6, -121, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat.
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.ellipse(0, -132, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.ellipse(0, -138, 15, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Alert mark.
  const mark = farmerAlertMark(farmer);
  if (mark) {
    const color = mark === '!' ? '#ef4444' : '#facc15';
    ctx.font = '900 44px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.strokeText(mark, 0, -172);
    ctx.fillStyle = color;
    ctx.fillText(mark, 0, -172);
  }
  ctx.restore();
}

/** A lit oven: dark iron box, glowing door, chimney. */
export function drawOven(ctx, oven, time) {
  const flicker = 0.75 + Math.sin(time * 9 + oven.x) * 0.25;
  ctx.save();
  // Body.
  ctx.fillStyle = '#27272a';
  roundRect(ctx, oven.x, oven.y, oven.width, oven.height, 8);
  ctx.fill();
  ctx.fillStyle = '#3f3f46';
  roundRect(ctx, oven.x + 8, oven.y + 8, oven.width - 16, 34, 6);
  ctx.fill();
  // Glowing door window.
  const glow = ctx.createRadialGradient(
    oven.x + oven.width / 2, oven.y + 90, 6,
    oven.x + oven.width / 2, oven.y + 90, 60,
  );
  glow.addColorStop(0, `rgba(255, 183, 3, ${0.95 * flicker})`);
  glow.addColorStop(1, 'rgba(255, 107, 53, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(oven.x - 26, oven.y + 30, oven.width + 52, 120);
  ctx.fillStyle = `rgba(255, ${Math.floor(120 + 80 * flicker)}, 40, 1)`;
  roundRect(ctx, oven.x + 22, oven.y + 62, oven.width - 44, 56, 6);
  ctx.fill();
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(oven.x + 22, oven.y + 90);
  ctx.lineTo(oven.x + oven.width - 22, oven.y + 90);
  ctx.stroke();
  // Chimney.
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(oven.x + oven.width - 34, oven.y - 34, 22, 36);
  ctx.restore();
}

/** A thrown carving knife, spinning through the air. */
export function drawKnife(ctx, knife) {
  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.rotate(knife.spin);
  ctx.fillStyle = '#e5e7eb';
  ctx.beginPath();
  ctx.moveTo(-17, -4);
  ctx.lineTo(12, -6);
  ctx.lineTo(17, 0);
  ctx.lineTo(12, 6);
  ctx.lineTo(-17, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-24, -4, 9, 8);
  ctx.restore();
}

/** A corn cob, bobbing gently. */
export function drawCorn(ctx, corn, time) {
  const bob = Math.sin(time * 3 + corn.bob) * 4;
  ctx.save();
  ctx.translate(corn.x, corn.y + bob);
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.moveTo(-8, -12);
  ctx.quadraticCurveTo(-20, 4, -10, 16);
  ctx.lineTo(-6, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#facc15';
  roundRect(ctx, -7, -14, 14, 26, 7);
  ctx.fill();
  ctx.fillStyle = '#eab308';
  for (let r = 0; r < 3; r += 1) ctx.fillRect(-5, -10 + r * 8, 10, 2);
  ctx.restore();
}

/** A haystack to hide in. */
export function drawHaystack(ctx, hay) {
  ctx.save();
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.moveTo(hay.x, hay.y + hay.height);
  ctx.quadraticCurveTo(hay.x + hay.width / 2, hay.y - 26, hay.x + hay.width, hay.y + hay.height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 4; i += 1) {
    const t = i / 5;
    ctx.beginPath();
    ctx.moveTo(hay.x + hay.width * t, hay.y + hay.height - 6);
    ctx.quadraticCurveTo(
      hay.x + hay.width * t + 8, hay.y + hay.height * 0.45,
      hay.x + hay.width * (t + 0.08), hay.y + 8,
    );
    ctx.stroke();
  }
  ctx.restore();
}

/** The freedom gate at the end of a stage: a wooden arch with bunting. */
export function drawGate(ctx, gateX, time) {
  ctx.save();
  ctx.fillStyle = '#78350f';
  ctx.fillRect(gateX, GROUND_Y - 210, 16, 210);
  ctx.fillRect(gateX + 150, GROUND_Y - 210, 16, 210);
  ctx.fillRect(gateX - 10, GROUND_Y - 222, 186, 20);
  const colors = ['#ef4444', '#facc15', '#22c55e', '#3b82f6'];
  for (let i = 0; i < 8; i += 1) {
    const bx = gateX + 8 + i * 20;
    const wave = Math.sin(time * 4 + i) * 4;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(bx, GROUND_Y - 202);
    ctx.lineTo(bx + 18, GROUND_Y - 202);
    ctx.lineTo(bx + 9, GROUND_Y - 182 + wave);
    ctx.closePath();
    ctx.fill();
  }
  ctx.font = '900 30px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText('FREEDOM', gateX + 83, GROUND_Y - 248);
  ctx.fillStyle = '#fff7ed';
  ctx.fillText('FREEDOM', gateX + 83, GROUND_Y - 248);
  ctx.restore();
}

function drawBackground(ctx, stageIndex, cameraX, time) {
  const pal = STAGE_PALETTES[stageIndex];
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(0.65, pal.skyBottom);
  sky.addColorStop(0.66, pal.far);
  sky.addColorStop(1, pal.ground);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun and clouds, outdoors only: the kitchen has a window instead.
  if (stageIndex !== 2) {
    ctx.fillStyle = pal.sun;
    ctx.beginPath();
    ctx.arc(1080 - cameraX * 0.02, 110, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 233, 168, 0.35)';
    ctx.beginPath();
    ctx.arc(1080 - cameraX * 0.02, 110, 66, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 247, 237, 0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 420 - cameraX * 0.12 + time * 6) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + i * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 6, 46, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The kitchen is indoors: a wall with a window and a picture, no trees.
  if (stageIndex === 2) {
    ctx.fillStyle = '#2d1a0e';
    ctx.fillRect(0, 430, VIEW.width, GROUND_Y - 430);
    // Window with evening light and red gingham curtains.
    const winX = 880 - cameraX * 0.08;
    const winY = 120;
    ctx.fillStyle = '#b91c1c';
    roundRect(ctx, winX - 16, winY - 16, 252, 212, 10);
    ctx.fill();
    const glow = ctx.createLinearGradient(winX, winY, winX, winY + 180);
    glow.addColorStop(0, '#fde68a');
    glow.addColorStop(1, '#f4845f');
    ctx.fillStyle = glow;
    ctx.fillRect(winX, winY, 220, 180);
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(winX + 106, winY, 8, 180);
    ctx.fillRect(winX, winY + 86, 220, 8);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(winX - 16, winY - 16, 34, 212);
    ctx.fillRect(winX + 202, winY - 16, 34, 212);
    // Framed picture of a prize turkey (ironic, says Otis).
    ctx.fillStyle = '#78350f';
    ctx.fillRect(150 - cameraX * 0.05, 150, 150, 110);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(160 - cameraX * 0.05, 160, 130, 90);
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(225 - cameraX * 0.05, 205, 22, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'No. 1', 225 - cameraX * 0.05, 240, '900 16px ' + HUD_FONT, '#78350f', 'center');
  }
  // Far tree line and the barn silhouette.
  if (stageIndex !== 2) {
    ctx.fillStyle = pal.far;
  const baseX = -((cameraX * 0.3) % 260);
  for (let x = baseX; x < VIEW.width + 260; x += 260) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x + 70, GROUND_Y - 110);
    ctx.lineTo(x + 140, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + 60, GROUND_Y - 60, 18, 60);
  }
  // Barn, fixed near the start of the farmyard.
  const barnX = 700 - cameraX * 0.55;
  if (barnX > -320 && barnX < VIEW.width + 80) {
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(barnX, GROUND_Y - 190, 220, 190);
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.moveTo(barnX - 16, GROUND_Y - 190);
    ctx.lineTo(barnX + 110, GROUND_Y - 260);
    ctx.lineTo(barnX + 236, GROUND_Y - 190);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 5;
    ctx.strokeRect(barnX + 78, GROUND_Y - 120, 64, 120);
    ctx.beginPath();
    ctx.moveTo(barnX + 78, GROUND_Y - 120);
    ctx.lineTo(barnX + 142, GROUND_Y);
    ctx.moveTo(barnX + 142, GROUND_Y - 120);
    ctx.lineTo(barnX + 78, GROUND_Y);
    ctx.stroke();
  }
  }
  // Ground and grass tufts.
  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = pal.grass;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
  ctx.strokeStyle = pal.grass;
  ctx.lineWidth = 3;
  const tuftBase = -((cameraX) % 90);
  for (let x = tuftBase; x < VIEW.width + 90; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 2);
    ctx.lineTo(x + 6, GROUND_Y - 12);
    ctx.lineTo(x + 12, GROUND_Y + 2);
    ctx.stroke();
  }
  // Pumpkins scattered on the ground (outdoors only, not in the kitchen).
  if (stageIndex !== 2) {
    ctx.fillStyle = '#ea580c';
    for (let i = 0; i < 5; i += 1) {
      const px = ((i * 331 - cameraX * 0.85) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.ellipse(px, GROUND_Y + 46, 26, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9a3412';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, GROUND_Y + 28);
      ctx.lineTo(px, GROUND_Y + 62);
      ctx.stroke();
    }
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    if (pt.kind === 'leaf') {
      ctx.save();
      ctx.translate(pt.x - world.cameraX, pt.y);
      ctx.rotate(pt.life * 2);
      ctx.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(pt.x - world.cameraX, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** The HUD: score, corn, stage progress and distance, hearts, alerts. */
export function drawHUD(ctx, world) {
  const stage = world.stage;
  ctx.fillStyle = 'rgba(20, 12, 6, 0.55)';
  roundRect(ctx, 12, 10, VIEW.width - 24, 64, 12);
  ctx.fill();
  // Score and corn.
  text(ctx, `SCORE  ${displayScore(world)}`, 30, 42, '900 30px ' + HUD_FONT, '#fff7ed');
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(268, 42, 9, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `× ${world.corn}`, 284, 42, '900 26px ' + HUD_FONT, '#fde68a');
  // Stage + progress to the freedom gate.
  const progress = Math.min(1, world.player.x / stage.length);
  text(ctx, STAGE_NAMES[world.stageIndex], 640, 28, '900 22px ' + HUD_FONT, '#fff7ed', 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 440, 44, 400, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#22c55e';
  roundRect(ctx, 440, 44, 400 * progress, 14, 7);
  ctx.fill();
  text(
    ctx,
    `${distanceMetres(world)} m  ·  ${Math.max(0, Math.ceil((stage.gateX - world.player.x) / 40))} m to freedom`,
    640, 66, '20px ' + HUD_FONT, '#fde68a', 'center',
  );
  // Hearts.
  for (let i = 0; i < 3; i += 1) {
    const hx = 1180 - i * 42;
    const filled = i < world.lives;
    ctx.fillStyle = filled ? '#ef4444' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, 52);
    ctx.bezierCurveTo(hx - 14, 36, hx - 26, 48, hx, 62);
    ctx.bezierCurveTo(hx + 26, 48, hx + 14, 36, hx, 52);
    ctx.fill();
  }
  // Alert banners.
  const farmer = world.farmer;
  if (farmer.state === 'chase') {
    const flash = Math.floor(world.time * 6) % 2 === 0;
    if (flash) {
      ctx.fillStyle = 'rgba(220, 38, 38, 0.85)';
      roundRect(ctx, 440, 84, 400, 40, 10);
      ctx.fill();
      text(ctx, 'SPOTTED!  RUN!', 640, 105, '900 26px ' + HUD_FONT, '#fff7ed', 'center');
    }
  } else if (world.player.hidden) {
    ctx.fillStyle = 'rgba(22, 163, 74, 0.85)';
    roundRect(ctx, 440, 84, 400, 40, 10);
    ctx.fill();
    text(ctx, 'HIDDEN IN THE HAY…', 640, 105, '900 24px ' + HUD_FONT, '#fff7ed', 'center');
  }
  // Controls hint, small at the bottom.
  text(
    ctx, '← → run   ·   SPACE jump (×2 = double jump)   ·   SHIFT dash   ·   ↓ hide in hay   ·   P pause   ·   M mute',
    640, 700, '18px ' + HUD_FONT, 'rgba(255,247,237,0.85)', 'center',
  );
}

function drawStageCard(ctx, world) {
  if (world.stageCardTime <= 0) return;
  const alpha = Math.min(1, world.stageCardTime);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(20, 12, 6, 0.45)';
  ctx.fillRect(0, 240, VIEW.width, 190);
  text(ctx, STAGE_NAMES[world.stageIndex], 640, 300, '900 54px ' + TITLE_FONT, '#fff7ed', 'center');
  text(ctx, STAGE_SUBS[world.stageIndex], 640, 360, '28px ' + TITLE_FONT, '#fde68a', 'center');
  ctx.globalAlpha = 1;
}

/** The title screen: big turkey, looming farmer, the name, the controls. */
function drawTitle(ctx, world, best) {
  drawBackground(ctx, 0, 0, world.time);
  // The farmer looms at the left edge, knife in hand, watching Pepper.
  const peek = { ...world.farmer, x: 6, face: 1, state: 'patrol', walkCycle: 0 };
  drawFarmer(ctx, peek, world.time);
  drawTurkey(ctx, 960, GROUND_Y - 14, { face: -1, scale: 1.7, time: world.time });
  // Title panel.
  ctx.fillStyle = 'rgba(20, 12, 6, 0.88)';
  roundRect(ctx, 90, 90, 760, 420, 18);
  ctx.fill();
  text(ctx, "PEPPER'S", 470, 190, '900 92px ' + TITLE_FONT, '#fde68a', 'center');
  text(ctx, 'GREAT ESCAPE', 470, 280, '900 76px ' + TITLE_FONT, '#fff7ed', 'center');
  text(ctx, 'A Thanksgiving Breakout', 470, 340, 'italic 32px ' + TITLE_FONT, '#f4a261', 'center');
  text(ctx, 'Farmer Otis wants Pepper for dinner. Pepper disagrees.', 470, 392, '24px ' + HUD_FONT, '#fff7ed', 'center');
  text(ctx, 'Run the farmyard, hide in the barn, dodge the oven.', 470, 424, '24px ' + HUD_FONT, '#fff7ed', 'center');
  text(ctx, 'Reach FREEDOM.', 470, 452, '24px ' + HUD_FONT, '#fff7ed', 'center');
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) text(ctx, 'Press SPACE or click to start', 470, 478, '900 28px ' + HUD_FONT, '#facc15', 'center');
  if (best > 0) text(ctx, `Best score: ${best}`, 470, 540, '24px ' + HUD_FONT, '#fde68a', 'center');
  text(ctx, '← → run · SPACE jump (×2 = double jump) · SHIFT dash · ↓ hide in hay · P pause · M mute', 640, 660, '20px ' + HUD_FONT, '#fff7ed', 'center');
}

/** The end screen, for both outcomes: caught, or escaped. */
function drawEnd(ctx, world, outcome, best) {
  // A flat backdrop, not the scene: nothing may poke out from behind the panel.
  ctx.fillStyle = '#241408';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const escaped = outcome === 'escaped';
  ctx.fillStyle = escaped ? '#143c14' : '#3c0c06';
  roundRect(ctx, 240, 120, 800, 470, 20);
  ctx.fill();
  if (escaped) {
    drawTurkey(ctx, 640, 250, { face: 1, scale: 1.4, runCycle: 1.2, time: world.time });
    text(ctx, 'ESCAPED!', 640, 330, '900 88px ' + TITLE_FONT, '#86efac', 'center');
    text(ctx, 'Pepper is free — Thanksgiving is cancelled (for her).', 640, 392, '26px ' + HUD_FONT, '#fff7ed', 'center');
  } else {
    drawTurkey(ctx, 560, 250, { face: 1, scale: 1.2, hidden: true, time: world.time });
    drawFarmer(ctx, { ...world.farmer, x: 660, face: -1, state: 'patrol', walkCycle: 0 }, world.time);
    text(ctx, 'CAUGHT!', 640, 330, '900 88px ' + TITLE_FONT, '#fca5a5', 'center');
    text(ctx, 'Otis got his dinner… this time. Run again, Pepper!', 640, 392, '26px ' + HUD_FONT, '#fff7ed', 'center');
  }
  text(ctx, `Score ${displayScore(world)}   ·   Distance ${distanceMetres(world)} m   ·   Corn ${world.corn}   ·   Time ${world.time.toFixed(1)} s`, 640, 448, '24px ' + HUD_FONT, '#fde68a', 'center');
  if (displayScore(world) >= best && displayScore(world) > 0) {
    text(ctx, 'NEW BEST SCORE!', 640, 488, '900 28px ' + HUD_FONT, '#facc15', 'center');
  } else if (best > 0) {
    text(ctx, `Best score: ${best}`, 640, 488, '24px ' + HUD_FONT, '#fff7ed', 'center');
  }
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) text(ctx, 'Press R to run again   ·   Q for the menu', 640, 540, '900 26px ' + HUD_FONT, '#fff7ed', 'center');
}

/** The renderer: one canvas, one draw call per frame. */
export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');

  function drawPlay(world) {
    const cam = world.cameraX;
    drawBackground(ctx, world.stageIndex, cam, world.time);
    ctx.save();
    ctx.translate(-cam, 0);
    drawGate(ctx, world.stage.gateX, world.time);
    for (const corn of world.stage.corns) {
      if (!corn.taken) drawCorn(ctx, corn, world.time);
    }
    for (const hay of world.stage.haystacks) drawHaystack(ctx, hay);
    for (const o of world.stage.obstacles) {
      ctx.fillStyle = o.kind === 'fence' ? '#92400e' : o.kind === 'bale' ? '#d97706' : '#78350f';
      ctx.fillRect(o.x, o.y, o.width, o.height);
      if (o.kind === 'fence') {
        ctx.fillStyle = '#b45309';
        ctx.fillRect(o.x, o.y, o.width, 10);
        ctx.fillRect(o.x, o.y + o.height / 2, o.width, 8);
      } else if (o.kind === 'bale') {
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(o.x + o.width / 2, o.y + o.height / 2, o.width / 2 - 8, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (const oven of world.stage.ovens) drawOven(ctx, oven, world.time);
    const p = world.player;
    if (!p.hidden) {
      drawTurkey(ctx, p.x + p.width / 2, p.y + p.height - 14, {
        face: p.face,
        runCycle: p.runCycle,
        hidden: false,
        invulnerable: p.invulnerable,
        time: world.time,
      });
    } else {
      // Hidden: only a tuft of tail feathers pokes out of the haystack.
      const hay = world.stage.haystacks.find(
        (h) => p.x + p.width / 2 > h.x && p.x + p.width / 2 < h.x + h.width,
      );
      if (hay) {
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.ellipse(hay.x + hay.width / 2 - 12, hay.y + 6, 12, 18, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.ellipse(hay.x + hay.width / 2 + 10, hay.y + 4, 10, 16, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawFarmer(ctx, { ...world.farmer, y: 0 }, world.time);
    for (const knife of world.knives) drawKnife(ctx, knife);
    drawParticles(ctx, world);
    ctx.restore();
    drawHUD(ctx, world);
    drawStageCard(ctx, world);
  }

  return {
    /** Paint one frame. `screen` is title / play / paused / over. */
    draw(world, screen, ui) {
      ctx.clearRect(0, 0, VIEW.width, VIEW.height);
      if (screen === SCREEN_TITLE) {
        drawTitle(ctx, world, ui.best);
      } else if (screen === SCREEN_OVER) {
        drawPlay(world);
        drawEnd(ctx, world, ui.outcome, ui.best);
      } else if (screen === SCREEN_PAUSED) {
        drawPlay(world);
        ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        text(ctx, 'PAUSED', 640, 320, '900 80px ' + TITLE_FONT, '#fff7ed', 'center');
        text(ctx, 'Press P or click to keep running', 640, 400, '26px ' + HUD_FONT, '#fde68a', 'center');
      } else {
        drawPlay(world);
      }
    },
  };
}
