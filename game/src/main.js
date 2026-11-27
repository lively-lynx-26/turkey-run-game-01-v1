// Pepper's Great Escape — boot and the one loop. One job: read the input every
// frame, advance the world in fixed 1/60 s steps, and paint what is there. The
// game moves between four screens: title, play, paused and over (caught or
// escaped). Sounds are played here, from the events the world reports.
//
// ?seed=N fixes the run's random stream. ?shot=title|farm|kitchen|escaped|caught
// (with &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createSoundEngine } from './audio.js';
import { ACTION_CONFIRM, ACTION_MENU, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createWorld, stepWorld, WORLD_CAUGHT, WORLD_ESCAPED } from './world.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSoundEngine();
/** The screen a headless playtest reads (title / play / paused / over). */
let currentScreen = SCREEN_TITLE;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

/** Play the sounds for one step's events, then forget them. */
function soundEvents(events) {
  for (const event of events) {
    if (event === 'jump') sound.jump();
    else if (event === 'corn') sound.corn();
    else if (event === 'dash') sound.dash();
    else if (event === 'spotted') sound.spotted();
    else if (event === 'hit') sound.hit();
    else if (event === 'caught') sound.caught();
    else if (event === 'escaped') sound.escaped();
    else if (event === 'stage') sound.stageClear();
  }
  events.length = 0;
}

function runShot(name) {
  const scene = stageShot(name, world);
  currentScreen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, {
      best: readBest(),
      outcome: scene.outcome,
    });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let outcome = null;
  let accumulator = 0;
  let last = performance.now();

  /** Start a fresh run from the title or the end screen. */
  function startRun() {
    const fresh = createWorld(createRandom(Math.floor(Math.random() * 4294967296)));
    world.stage = fresh.stage;
    world.stageIndex = fresh.stageIndex;
    world.player = fresh.player;
    world.farmer = fresh.farmer;
    world.knives = fresh.knives;
    world.particles = fresh.particles;
    world.cameraX = fresh.cameraX;
    world.score = fresh.score;
    world.corn = fresh.corn;
    world.lives = fresh.lives;
    world.time = fresh.time;
    world.status = fresh.status;
    world.events = fresh.events;
    world.stageCardTime = fresh.stageCardTime;
    world.leafTimer = fresh.leafTimer;
    world.stats = fresh.stats;
    world.rng = fresh.rng;
    outcome = null;
    screen = SCREEN_PLAY;
    currentScreen = SCREEN_PLAY;
    sound.unlock();
    sound.gobble();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;

    if (input.pressed(ACTION_MUTE)) {
      sound.toggleMuted();
      sound.unlock();
    }

    if (screen === SCREEN_TITLE) {
      // Space is the jump key, so it starts the run too; Enter or a click also works.
      if (input.pressed(ACTION_CONFIRM) || input.pressed('jump') || input.clicked) {
        sound.click();
        startRun();
      }
    } else if (screen === SCREEN_PLAY) {
      if (input.pressed(ACTION_PAUSE)) {
        screen = SCREEN_PAUSED;
        currentScreen = SCREEN_PAUSED;
        sound.click();
      } else {
        accumulator += elapsed;
        let steps = 0;
        while (accumulator >= STEP && steps < 5) {
          stepWorld(world, {
            left: input.held('left'),
            right: input.held('right'),
            jumpHeld: input.held('jump'),
            jumpPressed: input.pressed('jump'),
            hideHeld: input.held('hide'),
            dashPressed: input.pressed('dash'),
          }, STEP);
          accumulator -= STEP;
          steps += 1;
        }
        if (steps === 5) accumulator = 0;
        soundEvents(world.events);
        if (world.status === WORLD_CAUGHT || world.status === WORLD_ESCAPED) {
          outcome = world.status === WORLD_ESCAPED ? 'escaped' : 'caught';
          screen = SCREEN_OVER;
          currentScreen = SCREEN_OVER;
          const score = Math.floor(world.score);
          if (score > best) {
            best = score;
            saveBest(best);
          }
        }
      }
    } else if (screen === SCREEN_PAUSED) {
      if (input.pressed(ACTION_PAUSE) || input.clicked) {
        screen = SCREEN_PLAY;
        currentScreen = SCREEN_PLAY;
      } else if (input.pressed(ACTION_RESTART)) {
        startRun();
      } else if (input.pressed(ACTION_MENU)) {
        screen = SCREEN_TITLE;
        currentScreen = SCREEN_TITLE;
      }
    } else if (screen === SCREEN_OVER) {
      if (input.pressed(ACTION_RESTART)) {
        startRun();
      } else if (input.pressed(ACTION_MENU)) {
        screen = SCREEN_TITLE;
        currentScreen = SCREEN_TITLE;
      }
    }

    renderer.draw(world, screen, { best, outcome });
    input.endFrame();
  }

  requestAnimationFrame(frame);
}

// A hook for headless playtests: the harness reads the live state.
window.__pepper = {
  world,
  screen: () => currentScreen,
};

if (shot) runShot(shot);
else runGame();
