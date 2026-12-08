// The screenshot scenes behind ?shot=start|play|goal|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (chase the ball, pass when pressed, shoot in range),
// so the frame is what a short game really looks like and the same seed
// always gives the same frame.
import { STEP } from './config.js';
import { GOAL, HOME, PITCH } from './config.js';
import {
  SCREEN_FULLTIME,
  SCREEN_GOAL,
  SCREEN_KICKOFF,
  SCREEN_PLAY,
  SCREEN_TITLE,
  kickBall,
  startMatch,
  stepWorld,
} from './world.js';

const START_SECONDS = 2;
const PLAY_SECONDS = 45;
const END_LIMIT_SECONDS = 200;
const SAMPLE = STEP;

/** The autopilot's human input for one step: chase, pass, shoot. */
function autopilot(world) {
  const controlled = world.controlled;
  const ball = world.ball;
  if (!controlled) return { mx: 0, my: 0, sprint: false, pass: false, shoot: false };
  const hasBall = ball.owner === controlled;
  let tx = ball.x;
  let ty = ball.y;
  let sprint = false;
  let pass = false;
  let shoot = false;
  if (hasBall) {
    const gx = controlled.attack === 1 ? 1170 : 110;
    const distGoal = Math.hypot(gx - controlled.x, 360 - controlled.y);
    // Steer around the nearest foe.
    let nearestFoe = null;
    let nearestD = Infinity;
    for (const p of world.players) {
      if (p.team === controlled.team) continue;
      const d = Math.hypot(p.x - controlled.x, p.y - controlled.y);
      if (d < nearestD) {
        nearestD = d;
        nearestFoe = p;
      }
    }
    if (distGoal < 300 && Math.abs(controlled.y - 360) < 200) shoot = true;
    else if (nearestFoe && nearestD < 60) pass = true;
    else {
      tx = gx;
      ty = 360 + (controlled.y - 360) * 0.4;
      if (nearestFoe && nearestD < 90) ty += (controlled.y > nearestFoe.y ? 1 : -1) * 70;
      sprint = true;
    }
  }
  const dx = tx - controlled.x;
  const dy = ty - controlled.y;
  const d = Math.hypot(dx, dy) || 1;
  const mx = d > 6 ? dx / d : 0;
  const my = d > 6 ? dy / d : 0;
  return { mx, my, sprint, pass, shoot };
}

/**
 * Set `world` to the named scene (start, play, goal or end; any other name
 * is start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  startMatch(world);
  if (name !== 'play' && name !== 'goal' && name !== 'end') {
    world.screen = SCREEN_TITLE;
    world.clock = 0;
    for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) stepWorld(world, SAMPLE, autopilot(world));
    world.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }
  if (name === 'goal') {
    // Script a goal: put the home forward on the ball at the edge of the box
    // and chip it, rising, into the far top corner — over the keeper's reach —
    // then hold the celebration frame.
    world.screen = SCREEN_PLAY;
    const forward = world.players.find((p) => p.team === HOME.id && p.role === 'FW' && p.num === 9);
    forward.x = 950;
    forward.y = 340;
    forward.vx = 0;
    forward.vy = 0;
    world.ball.owner = forward;
    world.ball.x = forward.x + 19;
    world.ball.y = forward.y + 6;
    world.shots.home += 1;
    kickBall(world, forward, PITCH.x + PITCH.w, PITCH.y + PITCH.h / 2 - GOAL.half * 0.7, 820, 430);
    for (let i = 0; i < 6 / SAMPLE; i += 1) {
      stepWorld(world, SAMPLE, autopilot(world));
      if (world.screen === SCREEN_GOAL) break;
    }
    return { screen: world.screen === SCREEN_GOAL ? SCREEN_GOAL : SCREEN_PLAY };
  }
  // play: a real passage of play. end: the whole match, fast-forwarded.
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  world.screen = SCREEN_KICKOFF;
  world.kickoffTimer = 0.01;
  for (let i = 0; i < limit / SAMPLE; i += 1) {
    stepWorld(world, SAMPLE, autopilot(world));
    if (world.screen === SCREEN_FULLTIME) break;
    if (world.screen === SCREEN_GOAL) {
      // Let the celebration finish and the next kick-off begin.
      for (let j = 0; j < 4 / SAMPLE; j += 1) stepWorld(world, SAMPLE, autopilot(world));
    }
  }
  if (name === 'end' && world.screen !== SCREEN_FULLTIME) {
    world.clock = 180;
    world.screen = SCREEN_FULLTIME;
  }
  if (name === 'play' && world.screen !== SCREEN_PLAY) world.screen = SCREEN_PLAY;
  return { screen: world.screen };
}
