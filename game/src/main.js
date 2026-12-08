// SENJA STRIKERS — entry point: the loop, the screens and the wiring.
// Served with `node serve.ts`, then open http://localhost:8080.
// A screenshot scene is staged with ?shot=start|play|goal|end&seed=N.
import { STEP, VIEW } from './config.js';
import { consumeEdges, createInput, moveDirection, sprintHeld } from './input.js';
import { render, storeBest } from './render.js';
import { createAudio, sfx } from './audio.js';
import {
  SCREEN_FULLTIME,
  SCREEN_GOAL,
  SCREEN_KICKOFF,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  bestResultLabel,
  createWorld,
  doPass,
  doShoot,
  startMatch,
  stepWorld,
} from './world.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 1337) || 1337;
const shot = params.get('shot');

const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();
let staged = false;

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.w * dpr;
  canvas.height = VIEW.h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

function announce(text) {
  if (status) status.textContent = text;
}

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  if (shot && !staged) {
    staged = true;
    stageShot(shot, world);
    render(ctx, world);
    return; // a staged shot is one still frame, not a running game
  }

  // Global keys.
  if (input.keys.has('KeyM') && !frame.muted) {
    frame.muted = true;
    audio.muted = !audio.muted;
  }
  if (!input.keys.has('KeyM')) frame.muted = false;
  if (input.keys.has('KeyP') && !frame.paused) {
    frame.paused = true;
    if (world.screen === SCREEN_PLAY) {
      world.screenBeforePause = SCREEN_PLAY;
      world.screen = SCREEN_PAUSED;
    } else if (world.screen === SCREEN_PAUSED) {
      world.screen = world.screenBeforePause;
    }
  }
  if (!input.keys.has('KeyP')) frame.paused = false;
  if (input.keys.has('KeyR') && !frame.restarted) {
    frame.restarted = true;
    if (world.screen === SCREEN_FULLTIME || world.screen === SCREEN_PAUSED) startMatch(world);
  }
  if (!input.keys.has('KeyR')) frame.restarted = false;

  if (world.screen === SCREEN_TITLE && (input.anyPressed || input.mousePressed)) {
    sfx.whistle(audio);
    startMatch(world);
    announce('Kick-off! Senja versus Biru.');
  }

  if (world.screen === SCREEN_PLAY) {
    const move = moveDirection(input);
    const human = {
      mx: move.x,
      my: move.y,
      sprint: sprintHeld(input),
      pass: input.passPressed,
      shoot: input.shootPressed || input.mousePressed,
      aimX: input.mouse ? input.mouse.x : null,
      aimY: input.mouse ? input.mouse.y : null,
    };
    if (input.passPressed && world.ball.owner === world.controlled) sfx.pass(audio);
    if (input.shootPressed && world.ball.owner === world.controlled) sfx.kick(audio);
    if (input.mousePressed && world.ball.owner === world.controlled) sfx.kick(audio);
    acc += dt;
    let guard = 0;
    while (acc >= STEP && guard < 8) {
      acc -= STEP;
      guard += 1;
      const prevScreen = world.screen;
      const events = stepWorld(world, STEP, human);
      human.pass = false;
      human.shoot = false;
      if (world.screen === SCREEN_GOAL && prevScreen !== SCREEN_GOAL) {
        sfx.cheer(audio);
        sfx.whistle(audio);
        announce(`Goal! ${world.goalScorer ? world.goalScorer.name : ''} scores. ${world.score.home} - ${world.score.away}.`);
      }
      if (events === 2) {
        sfx.whistle(audio, true);
        storeBest(`${bestResultLabel(world.score)} ${world.score.home}-${world.score.away}`);
        announce(`Full time. Senja ${world.score.home}, Biru ${world.score.away}.`);
      }
      if (world.screen === SCREEN_KICKOFF && prevScreen === SCREEN_GOAL) sfx.whistle(audio);
    }
    consumeEdges(input);
  } else {
    consumeEdges(input);
    acc = 0;
  }

  render(ctx, world);
  requestAnimationFrame(frame);
}

render(ctx, world);
announce('Senja Strikers. Press any key to kick off.');
requestAnimationFrame(frame);
