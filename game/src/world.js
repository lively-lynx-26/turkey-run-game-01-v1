// Pepper's Great Escape — the world. One job: hold the whole run (Pepper, Otis,
// the stage, the knives, the corn, the score) and advance it one fixed step:
// move, fall, collide, hide, get hit, clear a stage, get caught or escape.
//
// The world never draws and never plays a sound itself: it reports what happened
// in `state.events` (strings like 'corn', 'hit', 'spotted'), and main.js turns
// those into sounds. That keeps the simulation testable headlessly.

import {
  CORN_SCORE,
  GRAVITY,
  GROUND_Y,
  METRE_SCORE,
  PEPPER,
  PX_PER_METRE,
  START_LIVES,
  STEP,
  VIEW,
} from './config.js';
import { createFarmer, updateFarmer } from './farmer.js';
import { buildStage } from './stages.js';

export const WORLD_PLAYING = 'playing';
export const WORLD_CAUGHT = 'caught';
export const WORLD_ESCAPED = 'escaped';

/** A fresh run: stage 1, Pepper at the start, Otis behind her. */
export function createWorld(rng) {
  const stage = buildStage(rng, 0);
  return {
    rng,
    stage,
    stageIndex: 0,
    player: {
      x: 120,
      y: GROUND_Y - PEPPER.height,
      vx: 0,
      vy: 0,
      width: PEPPER.width,
      height: PEPPER.height,
      face: 1,
      onGround: true,
      hidden: false,
      dashTime: 0,
      dashCooldown: 0,
      invulnerable: 0,
      /** Jumps used since leaving the ground: 1 is the jump, 2 the double jump. */
      jumpsUsed: 0,
      runCycle: 0,
    },
    farmer: createFarmer(-40),
    knives: [],
    particles: [],
    cameraX: 0,
    score: 0,
    corn: 0,
    lives: START_LIVES,
    time: 0,
    status: WORLD_PLAYING,
    events: [],
    stageCardTime: 2.4,
    leafTimer: 0,
    stats: { jumps: 0, dashes: 0, hitsTaken: 0, knivesDodged: 0, stagesCleared: 0, hitsBy: { farmer: 0, knife: 0, oven: 0 } },
  };
}

/** Move the run to a later stage (used by the screenshot stager and stage clears). */
export function startStage(world, index) {
  world.stageIndex = index;
  world.stage = buildStage(world.rng, index);
  world.player.x = 120;
  world.player.y = GROUND_Y - world.player.height;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.hidden = false;
  world.player.invulnerable = 0;
  world.player.jumpsUsed = 0;
  world.farmer = createFarmer(-40);
  world.knives = [];
  world.cameraX = 0;
  world.stageCardTime = 2.4;
}

function overlap(a, b) {
  return (
    a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
  );
}

function burst(world, x, y, kind, count, color) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x,
      y,
      vx: world.rng.range(-160, 160),
      vy: world.rng.range(-260, -40),
      life: world.rng.range(0.4, 0.9),
      maxLife: 0.9,
      kind,
      color,
      size: world.rng.range(4, 9),
    });
  }
}

function hurtPlayer(world, fromX, source) {
  const p = world.player;
  if (p.invulnerable > 0 || world.status !== WORLD_PLAYING) return;
  world.lives -= 1;
  world.stats.hitsTaken += 1;
  if (source && world.stats.hitsBy[source] !== undefined) world.stats.hitsBy[source] += 1;
  p.invulnerable = PEPPER.invulnerableTime;
  p.vy = -420;
  p.vx = (p.x + p.width / 2 < fromX ? -1 : 1) * 320;
  p.onGround = false;
  p.hidden = false;
  burst(world, p.x + p.width / 2, p.y + 20, 'feather', 14, '#fff3e0');
  burst(world, p.x + p.width / 2, p.y + 20, 'feather', 8, '#e36414');
  // Otis grabs Pepper, she wriggles free — and he is left winded, so the
  // escape stays fair instead of a death spiral of instant re-grabs.
  world.farmer.stumble = 1.3;
  if (world.lives <= 0) {
    world.status = WORLD_CAUGHT;
    world.events.push('caught');
  } else {
    world.events.push('hit');
  }
}

/** Is Pepper standing inside a haystack right now? */
function insideHaystack(world) {
  const p = world.player;
  return world.stage.haystacks.some(
    (hay) => p.x + p.width / 2 > hay.x + 10 && p.x + p.width / 2 < hay.x + hay.width - 10,
  );
}

/**
 * Advance the world one fixed step. `controls` carries the frame's input:
 * left, right, jumpHeld, jumpPressed, hideHeld, dashPressed (booleans).
 * Pushed events land in world.events for the caller to sound.
 */
export function stepWorld(world, controls, dt = STEP) {
  if (world.status !== WORLD_PLAYING) return;
  const p = world.player;
  world.time += dt;
  if (world.stageCardTime > 0) world.stageCardTime -= dt;
  if (p.invulnerable > 0) p.invulnerable -= dt;
  if (p.dashCooldown > 0) p.dashCooldown -= dt;

  // --- hiding: hold down, still, inside a haystack, and Otis loses the trail.
  const wantHide = controls.hideHeld && p.onGround && insideHaystack(world);
  p.hidden = wantHide && !controls.left && !controls.right;
  if (p.hidden) {
    p.vx = 0;
  } else {
    const dir = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
    if (dir !== 0) p.face = dir;
    if (controls.dashPressed && p.dashCooldown <= 0 && dir !== 0) {
      p.dashTime = PEPPER.dashTime;
      p.dashCooldown = PEPPER.dashCooldown;
      world.stats.dashes += 1;
      world.events.push('dash');
    }
    const speed = p.dashTime > 0 ? PEPPER.dashSpeed : PEPPER.runSpeed;
    if (p.dashTime > 0) p.dashTime -= dt;
    p.vx = dir * speed;
    if (controls.jumpPressed && p.onGround) {
      p.vy = -PEPPER.jumpSpeed;
      p.onGround = false;
      p.jumpsUsed = 1;
      world.stats.jumps += 1;
      world.events.push('jump');
    } else if (controls.jumpPressed && !p.onGround && p.jumpsUsed === 1) {
      // The double jump: one more flap mid-air, for the oven that looked
      // further away than it was. A second press is all it costs.
      p.vy = -950;
      p.jumpsUsed = 2;
      world.stats.jumps += 1;
      world.events.push('jump');
    }
  }

  // --- horizontal move, stopped by solid obstacles.
  p.x += p.vx * dt;
  if (p.x < 0) p.x = 0;
  if (p.x > world.stage.length - p.width) p.x = world.stage.length - p.width;
  for (const o of world.stage.obstacles) {
    if (!overlap(p, o)) continue;
    if (p.vx > 0) p.x = o.x - p.width;
    else if (p.vx < 0) p.x = o.x + o.width;
    else if (p.y + p.height - o.y < 24) p.y = o.y - p.height;
    p.vx = 0;
  }

  // --- gravity and landing (ground, or the top of an obstacle).
  p.vy += GRAVITY * dt;
  p.y += p.vy * dt;
  p.onGround = false;
  if (p.y + p.height >= GROUND_Y) {
    p.y = GROUND_Y - p.height;
    p.vy = 0;
    p.onGround = true;
  }
  for (const o of world.stage.obstacles) {
    if (!overlap(p, o) || p.vy < 0) continue;
    if (p.y + p.height - o.y < 30) {
      p.y = o.y - p.height;
      p.vy = 0;
      p.onGround = true;
    }
  }
  if (p.onGround) p.jumpsUsed = 0;
  if (p.onGround) p.runCycle += Math.abs(p.vx) * dt * 0.05;

  // --- the score grows with every metre Pepper covers.
  world.score += Math.abs(p.vx) * dt * (METRE_SCORE / PX_PER_METRE);

  // --- corn: run through it to collect it.
  for (const corn of world.stage.corns) {
    if (corn.taken) continue;
    const cob = { x: corn.x - 16, y: corn.y - 16, width: 32, height: 32 };
    if (overlap(p, cob)) {
      corn.taken = true;
      world.corn += 1;
      world.score += CORN_SCORE;
      world.events.push('corn');
      burst(world, corn.x, corn.y, 'sparkle', 6, '#ffd166');
    }
  }

  // --- ovens (kitchen): touching the hot box hurts.
  for (const oven of world.stage.ovens) {
    if (overlap(p, oven)) hurtPlayer(world, oven.x + oven.width / 2, 'oven');
  }

  // --- Otis: his brain decides, and a 'throw' hurls a carving knife.
  const thrown = updateFarmer(world.farmer, world, dt);
  if (thrown === 'throw') {
    const f = world.farmer;
    const target = p.x + p.width / 2;
    const dx = target - (f.x + f.width / 2);
    world.knives.push({
      x: f.x + f.width / 2,
      y: f.y + 30,
      vx: dx * 1.1,
      vy: -380,
      spin: 0,
      width: 34,
      height: 12,
    });
    world.events.push('knife');
  }
  if (world.farmer.justSpotted) world.events.push('spotted');

  // --- Otis catches Pepper on touch.
  const f = world.farmer;
  const farmerBox = { x: f.x + 8, y: GROUND_Y - f.height, width: f.width - 16, height: f.height };
  if (overlap(p, farmerBox) && !p.hidden) hurtPlayer(world, f.x + f.width / 2, 'farmer');

  // --- knives fly, spin, fall, and hurt or miss.
  for (const knife of world.knives) {
    knife.vy += GRAVITY * 0.55 * dt;
    knife.x += knife.vx * dt;
    knife.y += knife.vy * dt;
    knife.spin += dt * 14;
    const blade = { x: knife.x - 17, y: knife.y - 6, width: 34, height: 12 };
    if (overlap(p, blade) && p.invulnerable <= 0) {
      hurtPlayer(world, knife.x, 'knife');
      knife.dead = true;
    } else if (knife.y > GROUND_Y - 4) {
      knife.dead = true;
      world.stats.knivesDodged += 1;
      burst(world, knife.x, GROUND_Y - 6, 'puff', 4, '#d9c7a7');
    }
  }
  world.knives = world.knives.filter((k) => !k.dead);

  // --- the freedom gate: clear the stage, or escape for good.
  if (p.x >= world.stage.gateX) {
    if (world.stageIndex < 2) {
      world.stats.stagesCleared += 1;
      world.score += 500;
      world.events.push('stage');
      startStage(world, world.stageIndex + 1);
    } else {
      world.status = WORLD_ESCAPED;
      world.events.push('escaped');
    }
  }

  // --- ambient life: drifting leaves, oven embers.
  world.leafTimer -= dt;
  if (world.leafTimer <= 0) {
    world.leafTimer = 0.5;
    world.particles.push({
      x: world.cameraX + 1280 + 20,
      y: world.rng.range(60, 300),
      vx: world.rng.range(-70, -30),
      vy: world.rng.range(20, 60),
      life: 6,
      maxLife: 6,
      kind: 'leaf',
      color: world.rng.pick(['#e36414', '#f4a261', '#e9c46a', '#bc6c25']),
      size: world.rng.range(6, 11),
    });
  }
  for (const oven of world.stage.ovens) {
    if (world.rng.next() < 0.3) {
      world.particles.push({
        x: oven.x + world.rng.range(20, oven.width - 20),
        y: oven.y + 20,
        vx: world.rng.range(-12, 12),
        vy: world.rng.range(-90, -50),
        life: world.rng.range(0.4, 0.8),
        maxLife: 0.8,
        kind: 'ember',
        color: world.rng.pick(['#ff6b35', '#ffb703', '#ffd166']),
        size: world.rng.range(3, 6),
      });
    }
  }
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.kind === 'leaf') pt.vy += 12 * dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);

  // --- the camera follows Pepper, clamped to the stage.
  const targetCam = Math.max(0, Math.min(world.stage.length - VIEW.width, p.x - 420));
  world.cameraX += (targetCam - world.cameraX) * Math.min(1, dt * 6);
}

/** Whole metres Pepper has run, for the HUD distance meter. */
export function distanceMetres(world) {
  return Math.floor(world.player.x / PX_PER_METRE);
}

/** Whole score, for the HUD. */
export function displayScore(world) {
  return Math.floor(world.score);
}
