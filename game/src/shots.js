// Pepper's Great Escape — the screenshot scenes behind ?shot=title|farm|kitchen|
// escaped|caught. One job: stage a real frame of the game for a screenshot, by
// playing the real rules forward from a fresh world with a simple autopilot, so
// the frame is what a short game really looks like — and the same seed always
// gives the same frame.
//
// The autopilot runs right, jumps the fences and the ovens, ducks the knives,
// hides in the hay when Otis closes in, and dashes clear when he is on her tail.
// The 'caught' scene runs a careless pilot instead, so it is caught out the way
// a hurried player is.

import { GROUND_Y, STEP } from './config.js';
import { stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The frames each scene simulates, at 60 steps a second. */
const FARM_SECONDS = 9;
const KITCHEN_SECONDS = 3;
const END_LIMIT_SECONDS = 150;

/** The autopilot's eyes: the next obstacle, oven or knife ahead of Pepper. */
function threatAhead(world) {
  const p = world.player;
  const ahead = p.x + p.width;
  let nearest = Infinity;
  for (const o of world.stage.obstacles) {
    if (o.x >= ahead - 10 && o.x - ahead < nearest) nearest = o.x - ahead;
  }
  return nearest;
}

/** Distance to the next lit oven: ovens need an earlier jump than fences. */
function ovenAhead(world) {
  const p = world.player;
  const ahead = p.x + p.width;
  let nearest = Infinity;
  for (const oven of world.stage.ovens) {
    if (oven.x >= ahead - 10 && oven.x - ahead < nearest) nearest = oven.x - ahead;
  }
  return nearest;
}

function knifeClosingIn(world) {
  const p = world.player;
  return world.knives.some(
    (k) => k.vx > 0 && k.x > p.x - 40 && k.x < p.x + 260 && Math.abs(k.y - p.y) < 170,
  );
}

function haystackAhead(world) {
  const p = world.player;
  return world.stage.haystacks.find(
    (hay) => hay.x + hay.width > p.x && hay.x - p.x < 260,
  );
}

/**
 * The autopilot: a fresh one per scene, holding its own jump edge. Returns the
 * controls for one step. `careless` never jumps or hides: it gets caught.
 */
export function createAutopilot(careless = false) {
  let prevJump = false;
  return (world) => {
    const p = world.player;
    const farmer = world.farmer;
    const gap = p.x - farmer.x;
    const controls = {
      left: false,
      right: true,
      jumpHeld: false,
      jumpPressed: false,
      hideHeld: false,
      dashPressed: false,
    };
    if (careless || world.status !== 'playing') return controls;
    const hay = haystackAhead(world);
    const hidingSpot = hay && gap < 300 && p.x + p.width / 2 > hay.x + 10;
    if (hidingSpot && p.onGround) {
      controls.hideHeld = true;
      controls.right = false;
      return controls;
    }
    if (hay && gap < 300 && p.x < hay.x) controls.right = true;
    const wantJump =
      p.onGround && (threatAhead(world) < 150 || ovenAhead(world) < 100 || knifeClosingIn(world));
    controls.jumpPressed = wantJump && !prevJump;
    controls.jumpHeld = wantJump;
    prevJump = wantJump;
    controls.dashPressed = gap < 190 && p.dashCooldown <= 0 && p.onGround;
    return controls;
  };
}

/** Run the world forward `seconds` with the autopilot, draining its events. */
function simulate(world, seconds, careless = false) {
  const pilot = createAutopilot(careless);
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, pilot(world), STEP);
    world.events.length = 0;
    if (world.status !== 'playing') break;
  }
}

/**
 * Stage one named scene on a fresh world. Returns the screen to paint and the
 * end outcome (null unless the scene ends the run).
 */
export function stageShot(name, world) {
  if (name === 'title') {
    return { screen: SCREEN_TITLE, outcome: null };
  }
  if (name === 'farm') {
    simulate(world, FARM_SECONDS);
    return { screen: SCREEN_PLAY, outcome: null };
  }
  if (name === 'kitchen') {
    // Play for real from the farmyard until the kitchen, then a few more
    // seconds of it: the frame is a genuine mid-kitchen chase, oven and all.
    const pilot = createAutopilot(false);
    const steps = Math.floor(END_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      stepWorld(world, pilot(world), STEP);
      world.events.length = 0;
      if (world.status !== 'playing') break;
      if (world.stageIndex === 2 && world.player.x > 2000) {
        simulate(world, KITCHEN_SECONDS);
        break;
      }
    }
    return { screen: SCREEN_PLAY, outcome: null };
  }
  if (name === 'escaped') {
    // A real full run, farmyard to freedom: the end screen's score, distance,
    // corn and time are the run's own, not a teleport's.
    simulate(world, END_LIMIT_SECONDS);
    return { screen: SCREEN_OVER, outcome: world.status === 'escaped' ? 'escaped' : 'caught' };
  }
  if (name === 'caught') {
    simulate(world, END_LIMIT_SECONDS, true);
    return { screen: SCREEN_OVER, outcome: world.status === 'caught' ? 'caught' : 'escaped' };
  }
  return { screen: SCREEN_TITLE, outcome: null };
}
