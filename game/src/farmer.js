// Pepper's Great Escape — Farmer Otis's brain. One job: decide what Otis does
// (patrol, get suspicious, give chase, search the hay, corner a trapped turkey)
// and move him, so the chase feels like a person hunting, not a wall sliding.
//
// Otis never sees through a haystack: while Pepper hides inside one, Otis loses
// the trail and searches the spot where he last saw her. When Pepper is pinned
// against an obstacle with Otis closing in, Otis gets a cornering burst.

import { OTIS } from './config.js';

/** The four moods, in the order they escalate. */
export const FARMER_PATROL = 'patrol';
export const FARMER_SUSPICIOUS = 'suspicious';
export const FARMER_CHASE = 'chase';
export const FARMER_SEARCHING = 'searching';

/** A fresh farmer, standing at the left edge of the stage. */
export function createFarmer(x) {
  return {
    x,
    y: 0,
    width: OTIS.width,
    height: OTIS.height,
    vx: 0,
    face: 1,
    state: FARMER_PATROL,
    stateTime: 0,
    lastSeenX: x,
    throwTimer: 1.4,
    /** Seconds Otis stands winded after Pepper wriggles free of his grip. */
    stumble: 0,
    /** True on the frame Otis first spots Pepper (for the alarm). */
    justSpotted: false,
    /** True while Otis is sprinting at a cornered Pepper. */
    cornering: false,
    walkCycle: 0,
  };
}

/** Is Pepper standing still inside a haystack, out of sight? */
function pepperIsHidden(world) {
  const p = world.player;
  if (!p.hidden) return false;
  return world.stage.haystacks.some(
    (hay) => p.x + p.width > hay.x + 8 && p.x < hay.x + hay.width - 8,
  );
}

/** Is Pepper pinned against an obstacle with nowhere left to run? */
function pepperIsCornered(world) {
  const p = world.player;
  const ahead = p.x + p.width + 110;
  const blocked = world.stage.obstacles.some(
    (o) => o.x > p.x && o.x < ahead && o.height > 40,
  );
  return blocked && world.farmer.x > p.x - 330;
}

/**
 * Advance Otis one step. Reads the world (Pepper's position, whether she hides,
 * the obstacles) and writes Otis's position, mood and throw timer. Returns the
 * string 'throw' on the step Otis hurls a carving knife, else null.
 */
export function updateFarmer(farmer, world, dt) {
  const p = world.player;
  const distance = p.x - farmer.x;
  const hidden = pepperIsHidden(world);
  const gap = Math.abs(distance);
  farmer.stateTime += dt;
  farmer.justSpotted = false;

  // Winded: after Pepper wriggles out of his grip, Otis stands bent double.
  if (farmer.stumble > 0) {
    farmer.stumble -= dt;
    farmer.vx = 0;
    farmer.x += farmer.vx * dt;
    farmer.walkCycle += 0;
    return null;
  }

  if (!hidden) farmer.lastSeenX = p.x;

  if (farmer.state === FARMER_PATROL) {
    farmer.vx = OTIS.patrolSpeed * (distance >= 0 ? 1 : -1);
    if (!hidden && gap < OTIS.sightRange) {
      farmer.state = FARMER_SUSPICIOUS;
      farmer.stateTime = 0;
    }
  } else if (farmer.state === FARMER_SUSPICIOUS) {
    // Otis stops, squints, then commits: a beat for the "?" to read.
    farmer.vx = 0;
    if (hidden) {
      farmer.state = FARMER_PATROL;
      farmer.stateTime = 0;
    } else if (farmer.stateTime > 0.7) {
      farmer.state = FARMER_CHASE;
      farmer.stateTime = 0;
      farmer.justSpotted = true;
      farmer.throwTimer = 0.9;
    }
  } else if (farmer.state === FARMER_CHASE) {
    // Rubber-banding: the further behind Otis falls, the harder he runs, so
    // the chase stays on Pepper's tail (and on screen) instead of fading away.
    const closeIn = Math.min(55, gap * 0.09);
    farmer.cornering = pepperIsCornered(world);
    const speed = (OTIS.chaseSpeed + closeIn) * (farmer.cornering ? OTIS.cornerBoost : 1);
    farmer.vx = speed * (distance >= 0 ? 1 : -1);
    farmer.throwTimer -= dt;
    if (hidden) {
      farmer.state = FARMER_SEARCHING;
      farmer.stateTime = 0;
    } else if (gap > OTIS.sightRange * 1.5) {
      farmer.state = FARMER_PATROL;
      farmer.stateTime = 0;
    }
    if (farmer.throwTimer <= 0 && gap < 720 && gap > 120) {
      farmer.throwTimer = OTIS.throwEvery;
      return 'throw';
    }
  } else if (farmer.state === FARMER_SEARCHING) {
    // Walk to where Pepper was last seen, look around, give up.
    const toLastSeen = farmer.lastSeenX - farmer.x;
    if (Math.abs(toLastSeen) > 30) {
      farmer.vx = OTIS.searchSpeed * (toLastSeen >= 0 ? 1 : -1);
    } else {
      farmer.vx = 0;
      if (farmer.stateTime > 2.2) {
        farmer.state = FARMER_PATROL;
        farmer.stateTime = 0;
      }
    }
    if (!hidden && gap < OTIS.chaseRange) {
      farmer.state = FARMER_CHASE;
      farmer.stateTime = 0;
      farmer.justSpotted = true;
    }
  }

  farmer.x += farmer.vx * dt;
  if (farmer.vx !== 0) farmer.face = farmer.vx > 0 ? 1 : -1;
  farmer.walkCycle += Math.abs(farmer.vx) * dt * 0.045;
  if (farmer.x < 0) farmer.x = 0;
  if (farmer.x > world.stage.length - farmer.width) farmer.x = world.stage.length - farmer.width;
  return null;
}

/** The alert mark the HUD and the farmer draw: "!" chasing, "?" suspicious. */
export function farmerAlertMark(farmer) {
  if (farmer.state === FARMER_CHASE) return '!';
  if (farmer.state === FARMER_SUSPICIOUS || farmer.state === FARMER_SEARCHING) return '?';
  return '';
}
