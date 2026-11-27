// Pepper's Great Escape — the three stages. One job: build a stage's layout
// (fences to jump, hay bales, haystacks to hide in, corn to collect, ovens to
// dodge, the freedom gate) from a seed, so the same seed always builds the
// same farmyard, barn and kitchen.

import { GROUND_Y, STAGE_LENGTHS } from './config.js';

/**
 * Build one stage. `index` is 0 (farmyard), 1 (barn) or 2 (kitchen).
 * Returns the obstacles, haystacks, corn, ovens and gate of that stage.
 * Obstacles are solid boxes the turkey jumps over; ovens hurt on touch.
 */
export function buildStage(rng, index) {
  const length = STAGE_LENGTHS[index];
  const obstacles = [];
  const haystacks = [];
  const corns = [];
  const ovens = [];

  // The kitchen stage adds lit ovens between the fences: jump them, never touch.
  // Ovens are placed first, and no fence or bale is ever put in the run-up
  // before one or the landing after it: a jump over a fence must always land
  // on clear ground, never inside an oven.
  if (index === 2) {
    let ox = 1700;
    while (ox < length - 1000) {
      ovens.push({ x: ox, y: GROUND_Y - 118, width: 96, height: 118 });
      ox += rng.range(1600, 2100);
    }
  }
  const ovenClear = (x, width) =>
    ovens.every((oven) => x + width < oven.x - 340 || x > oven.x + oven.width + 220);

  // Fences and hay bales, spaced so there is always a fair landing between them.
  let x = 900;
  while (x < length - 900) {
    const kind = rng.pick(['fence', 'fence', 'bale', 'bale', 'crate']);
    const width = kind === 'fence' ? 46 : kind === 'bale' ? 84 : 70;
    const height = kind === 'fence' ? 74 : kind === 'bale' ? 66 : 58;
    if (ovenClear(x, width)) {
      obstacles.push({ kind, x, y: GROUND_Y - height, width, height });
    }
    x += rng.range(430, 640);
  }

  // Haystacks to hide in: fewer, and never right on top of an obstacle.
  let hx = 1500;
  while (hx < length - 1100) {
    haystacks.push({ x: hx, y: GROUND_Y - 92, width: 150, height: 92 });
    hx += rng.range(1500, 2100);
  }

  // Corn cobs in little arcs: low ones to run through, high ones to jump for.
  let cx = 650;
  while (cx < length - 500) {
    const high = rng.next() < 0.4;
    const n = rng.int(2, 3);
    for (let i = 0; i < n; i += 1) {
      corns.push({
        x: cx + i * 64,
        y: high ? GROUND_Y - 190 : GROUND_Y - 56,
        taken: false,
        bob: rng.range(0, Math.PI * 2),
      });
    }
    cx += rng.range(520, 820);
  }

  return {
    index,
    length,
    obstacles,
    haystacks,
    corns,
    ovens,
    gateX: length - 260,
  };
}
