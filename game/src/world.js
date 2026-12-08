// SENJA STRIKERS — the match itself: state, physics, AI and the rules.
// Top-down 5-a-side soccer on a fixed pitch. The ball is either owned by a
// player (it rides just ahead of them) or loose (it rolls, bounces and can
// rise on a shot). One match lasts MATCH_SECONDS; the clock shown is 90
// match minutes. Screens: title, kickoff, play, goal, fulltime, paused.
import {
  AI,
  AWAY,
  BALL,
  GOAL,
  GOAL_CELEBRATE,
  HOME,
  KICKOFF_COUNT,
  MATCH_SECONDS,
  PITCH,
  PLAYER,
  STEP,
} from './config.js';
import { makeRng, pick } from './rng.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_KICKOFF = 'kickoff';
export const SCREEN_PLAY = 'play';
export const SCREEN_GOAL = 'goal';
export const SCREEN_FULLTIME = 'fulltime';
export const SCREEN_PAUSED = 'paused';

export const EVENT_GOAL = 1;
export const EVENT_OVER = 2;

/** Formation spots as fractions along the attack (fx) and across (fy). */
const FORMATION = [
  { role: 'GK', fx: 0.05, fy: 0.5 },
  { role: 'DF', fx: 0.3, fy: 0.26 },
  { role: 'DF', fx: 0.3, fy: 0.74 },
  { role: 'FW', fx: 0.62, fy: 0.3 },
  { role: 'FW', fx: 0.62, fy: 0.7 },
];

const CROWD_COLORS = ['#ffd166', '#f4f1ea', '#ff8c2f', '#7ec8ff', '#ff6b6b', '#9dff8a'];

function formationSpot(team, index, ballX) {
  const spot = FORMATION[index];
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  // The shape shifts toward the ball so the team stays compact.
  const shift = (ballX - cx) * AI.supportShift;
  const x = team.attack === 1
    ? PITCH.x + spot.fx * PITCH.w + shift * 0.5
    : PITCH.x + (1 - spot.fx) * PITCH.w + shift * 0.5;
  const y = PITCH.y + spot.fy * PITCH.h;
  return { x, y };
}

function makePlayer(team, def, index) {
  return {
    team: team.id,
    role: def.role,
    num: def.num,
    name: def.name,
    color: team.color,
    dark: team.dark,
    light: team.light,
    attack: team.attack,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    face: team.attack,
    stamina: PLAYER.staminaMax,
    sprinting: false,
    tackleTime: 0,
    pickupCooldown: 0,
    shootCooldown: 0,
    passCooldown: 0,
    index,
  };
}

export function createWorld(seed = 1337) {
  const rng = makeRng(seed);
  const crowd = [];
  for (let i = 0; i < 420; i += 1) {
    const side = Math.floor(rng() * 4); // 0 top, 1 bottom, 2 left, 3 right
    let x;
    let y;
    if (side === 0) { x = 30 + rng() * 1220; y = 18 + rng() * 78; }
    else if (side === 1) { x = 30 + rng() * 1220; y = 626 + rng() * 76; }
    else if (side === 2) { x = 16 + rng() * 72; y = 120 + rng() * 480; }
    else { x = 1192 + rng() * 72; y = 120 + rng() * 480; }
    crowd.push({ x, y, color: pick(rng, CROWD_COLORS), phase: rng() * Math.PI * 2, jump: 0 });
  }
  const world = {
    rng,
    seed,
    screen: SCREEN_TITLE,
    screenBeforePause: SCREEN_PLAY,
    clock: 0, // real seconds of play elapsed
    score: { home: 0, away: 0 },
    players: [...HOME.players.map((d, i) => makePlayer(HOME, d, i)),
      ...AWAY.players.map((d, i) => makePlayer(AWAY, d, i))],
    ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, owner: null, looseTimer: 0 },
    controlled: null, // the home outfield player the human drives
    kickoffTeam: HOME.id,
    kickoffTimer: 0,
    goalTimer: 0,
    goalScorer: null,
    goalTeam: null,
    events: [],
    crowd,
    excitement: 0, // 0..1, the crowd jumps while this is high
    confetti: [],
    saves: 0,
    shots: { home: 0, away: 0 },
    lastTouch: null,
  };
  resetPositions(world, HOME.id);
  return world;
}

export function matchMinute(world) {
  return Math.min(90, Math.floor(world.clock / 2) + 1);
}

function logEvent(world, text) {
  world.events.unshift({ minute: matchMinute(world), text });
  if (world.events.length > 6) world.events.length = 6;
}

function teamOf(world, teamId) {
  return world.players.filter((p) => p.team === teamId);
}

function opponentGoalX(team) {
  return team.attack === 1 ? PITCH.x + PITCH.w : PITCH.x;
}

function ownGoalX(team) {
  return team.attack === 1 ? PITCH.x : PITCH.x + PITCH.w;
}

function goalCenterY() {
  return PITCH.y + PITCH.h / 2;
}

/** Put every player on their formation spot and the ball at the centre. */
export function resetPositions(world, kickoffTeamId) {
  world.kickoffTeam = kickoffTeamId;
  for (const player of world.players) {
    const team = player.team === HOME.id ? HOME : AWAY;
    const spot = formationSpot(team, player.index, PITCH.x + PITCH.w / 2);
    player.x = spot.x;
    player.y = spot.y;
    player.vx = 0;
    player.vy = 0;
    player.face = team.attack;
    player.stamina = PLAYER.staminaMax;
    player.tackleTime = 0;
    player.pickupCooldown = 0;
  }
  world.ball.x = PITCH.x + PITCH.w / 2;
  world.ball.y = PITCH.y + PITCH.h / 2;
  world.ball.z = 0;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.vz = 0;
  world.ball.owner = null;
  world.ball.looseTimer = 0;
  // The kick-off forward takes the ball.
  const kickoffTeam = teamOf(world, kickoffTeamId);
  const forward = kickoffTeam.find((p) => p.role === 'FW') ?? kickoffTeam[0];
  forward.x = world.ball.x - forward.attack * 24;
  forward.y = world.ball.y;
  world.ball.owner = forward;
  world.lastTouch = forward;
  world.controlled = null;
  pickControlled(world);
}

/** The home outfield player nearest the ball is the one the human drives. */
export function pickControlled(world) {
  const ball = world.ball;
  let best = null;
  let bestDist = Infinity;
  for (const player of teamOf(world, HOME.id)) {
    if (player.role === 'GK') continue;
    const d = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  world.controlled = best;
}

function movePlayer(world, player, tx, ty, dt, sprint) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) {
    player.vx *= Math.max(0, 1 - PLAYER.drag * dt);
    player.vy *= Math.max(0, 1 - PLAYER.drag * dt);
  } else {
    const wantSprint = sprint && player.stamina > PLAYER.tiredBelow;
    const speed = wantSprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
    player.sprinting = wantSprint && dist > 4;
    if (player.sprinting) player.stamina = Math.max(0, player.stamina - PLAYER.sprintDrain * dt);
    player.vx += (dx / dist) * PLAYER.accel * dt;
    player.vy += (dy / dist) * PLAYER.accel * dt;
    const sp = Math.hypot(player.vx, player.vy);
    if (sp > speed) {
      player.vx = (player.vx / sp) * speed;
      player.vy = (player.vy / sp) * speed;
    }
    player.face = Math.abs(player.vx) > 20 ? Math.sign(player.vx) : player.face;
  }
  if (!player.sprinting) player.stamina = Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRegen * dt);
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = Math.max(PITCH.x - 8, Math.min(PITCH.x + PITCH.w + 8, player.x));
  player.y = Math.max(PITCH.y - 8, Math.min(PITCH.y + PITCH.h + 8, player.y));
  player.pickupCooldown = Math.max(0, player.pickupCooldown - dt);
}

function separatePlayers(world) {
  const players = world.players;
  for (let i = 0; i < players.length; i += 1) {
    for (let j = i + 1; j < players.length; j += 1) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER.radius * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

/** Kick the ball from `from` toward (tx, ty) with speed and optional lift. */
export function kickBall(world, from, tx, ty, speed, lift = 0) {
  const ball = world.ball;
  const dx = tx - from.x;
  const dy = ty - from.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = lift;
  ball.looseTimer = 0;
  from.pickupCooldown = 0.3;
  world.lastTouch = from;
  return ball;
}

function bestPassTarget(world, passer) {
  const mates = teamOf(world, passer.team).filter((p) => p !== passer);
  const foes = teamOf(world, passer.team === HOME.id ? AWAY.id : HOME.id);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const forward = (mate.x - passer.x) * passer.attack; // progress up the pitch
    let nearestFoe = Infinity;
    for (const foe of foes) nearestFoe = Math.min(nearestFoe, Math.hypot(foe.x - mate.x, foe.y - mate.y));
    const dist = Math.hypot(mate.x - passer.x, mate.y - passer.y);
    const score = forward * 0.9 + Math.min(nearestFoe, 220) * 0.7 - dist * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

/** The controlled player passes; the receiver becomes controlled. */
export function doPass(world) {
  const ball = world.ball;
  const passer = ball.owner;
  if (!passer || world.screen !== SCREEN_PLAY) return false;
  const target = bestPassTarget(world, passer);
  if (!target) return false;
  const lead = 0.35;
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  kickBall(world, passer, tx, ty, BALL.passSpeed);
  world.controlled = target;
  return true;
}

/** The controlled player shoots at the opponents' goal. */
export function doShoot(world, aimX = null, aimY = null) {
  const ball = world.ball;
  const shooter = ball.owner;
  if (!shooter || world.screen !== SCREEN_PLAY) return false;
  const team = shooter.team === HOME.id ? HOME : AWAY;
  const gx = opponentGoalX(team);
  const gy = goalCenterY() + (world.rng() * 2 - 1) * GOAL.half * 0.55;
  const tx = aimX ?? gx;
  const ty = aimY ?? gy;
  const dist = Math.hypot(gx - shooter.x, goalCenterY() - shooter.y);
  const teamShots = shooter.team === HOME.id ? 'home' : 'away';
  world.shots[teamShots] += 1;
  kickBall(world, shooter, tx, ty, BALL.shootSpeed, 240 + dist * 0.35);
  return true;
}

function keeperSave(world, keeper, ball) {
  // A keeper inside the goalmouth reach parries a low ball travelling at his goal.
  const gx = ownGoalX({ attack: keeper.attack });
  const towardGoal = keeper.attack === 1 ? ball.vx < -50 : ball.vx > 50;
  const inMouth = Math.abs(ball.y - goalCenterY()) < GOAL.half + 30;
  const nearLine = Math.abs(ball.x - gx) < 46;
  if (!towardGoal || !inMouth || !nearLine || ball.z > 46) return false;
  const d = Math.hypot(keeper.x - ball.x, keeper.y - ball.y);
  if (d > 40) return false;
  const up = keeper.attack === 1 ? 1 : -1;
  ball.vx = up * BALL.clearSpeed * (0.7 + world.rng() * 0.5);
  ball.vy = (world.rng() * 2 - 1) * 320;
  ball.vz = 200;
  ball.looseTimer = 0;
  keeper.pickupCooldown = 0.4;
  world.saves += 1;
  logEvent(world, `${keeper.name} saves! A fine stop.`);
  return true;
}

function checkGoal(world) {
  const ball = world.ball;
  const cy = goalCenterY();
  if (Math.abs(ball.y - cy) > GOAL.half) return null;
  if (ball.x < PITCH.x - 4) return AWAY.id; // into the left goal: away attacks left? No: left goal belongs to home.
  if (ball.x > PITCH.x + PITCH.w + 4) return HOME.id;
  return null;
}

function onGoal(world, scoringTeamId) {
  const scoring = scoringTeamId === HOME.id ? HOME : AWAY;
  const conceding = scoringTeamId === HOME.id ? AWAY : HOME;
  if (scoringTeamId === HOME.id) world.score.home += 1;
  else world.score.away += 1;
  const scorer = world.lastTouch && world.lastTouch.team === scoringTeamId
    ? world.lastTouch
    : teamOf(world, scoringTeamId).find((p) => p.role === 'FW');
  world.goalScorer = scorer;
  world.goalTeam = scoring;
  logEvent(world, `GOAL! ${scorer.name} scores for ${scoring.name} (${world.score.home}-${world.score.away})`);
  world.screen = SCREEN_GOAL;
  world.goalTimer = GOAL_CELEBRATE;
  world.excitement = 1;
  // Confetti over the scoring end.
  const gx = scoring.attack === 1 ? PITCH.x + PITCH.w - 60 : PITCH.x + 60;
  for (let i = 0; i < 130; i += 1) {
    world.confetti.push({
      x: gx + (world.rng() * 2 - 1) * 130,
      y: PITCH.y + world.rng() * PITCH.h * 0.4,
      vx: (world.rng() * 2 - 1) * 120,
      vy: 40 + world.rng() * 120,
      color: pick(world.rng, [scoring.color, '#ffd166', '#ffffff', scoring.light]),
      life: 1.6 + world.rng(),
      size: 3 + world.rng() * 4,
    });
  }
}

function updateBall(world, dt) {
  const ball = world.ball;
  if (ball.owner) {
    const owner = ball.owner;
    ball.x = owner.x + owner.face * PLAYER.dribbleOffset;
    ball.y = owner.y + 6;
    ball.z = Math.max(0, ball.z - 300 * dt);
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.looseTimer = 0;
    return;
  }
  ball.looseTimer += dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) ball.vz -= BALL.gravity * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    ball.vz = 0;
  }
  const damp = Math.max(0, 1 - BALL.friction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  const sp = Math.hypot(ball.vx, ball.vy);
  if (sp > BALL.maxSpeed) {
    ball.vx = (ball.vx / sp) * BALL.maxSpeed;
    ball.vy = (ball.vy / sp) * BALL.maxSpeed;
  }
  // Goal? Only while the match is live — during a celebration the ball
  // is already past the line and must not score again.
  if (world.screen === SCREEN_PLAY) {
    const scorer = checkGoal(world);
    if (scorer) {
      onGoal(world, scorer);
      return;
    }
  }
  // Keeper saves.
  for (const keeper of world.players.filter((p) => p.role === 'GK')) {
    if (keeperSave(world, keeper, ball)) break;
  }
  // Boards: everything but the goal mouths bounces.
  const cy = goalCenterY();
  const inMouth = Math.abs(ball.y - cy) < GOAL.half;
  if (ball.y < PITCH.y) { ball.y = PITCH.y; ball.vy = Math.abs(ball.vy) * BALL.bounce; }
  if (ball.y > PITCH.y + PITCH.h) { ball.y = PITCH.y + PITCH.h; ball.vy = -Math.abs(ball.vy) * BALL.bounce; }
  if (ball.x < PITCH.x && !inMouth) { ball.x = PITCH.x; ball.vx = Math.abs(ball.vx) * BALL.bounce; }
  if (ball.x > PITCH.x + PITCH.w && !inMouth) { ball.x = PITCH.x + PITCH.w; ball.vx = -Math.abs(ball.vx) * BALL.bounce; }
  // A ball that rolls into the net without scoring (wide of the mouth) stops.
  if (ball.x < PITCH.x - GOAL.depth || ball.x > PITCH.x + PITCH.w + GOAL.depth) {
    ball.vx *= 0.4;
    ball.vy *= 0.4;
  }
  // Pickups: a player close to a low, slow-enough loose ball takes it.
  if (ball.z < 14 && Math.hypot(ball.vx, ball.vy) < 700) {
    let best = null;
    let bestDist = Infinity;
    for (const player of world.players) {
      if (player.pickupCooldown > 0) continue;
      const d = Math.hypot(player.x - ball.x, player.y - ball.y);
      if (d < PLAYER.controlRadius && d < bestDist) {
        bestDist = d;
        best = player;
      }
    }
    if (best) {
      ball.owner = best;
      world.lastTouch = best;
      if (best.team === HOME.id) pickControlled(world);
    }
  }
}

/** AI for one player when the match is live. */
function aiMove(world, player, dt) {
  const ball = world.ball;
  const team = player.team === HOME.id ? HOME : AWAY;
  const mates = teamOf(world, player.team);
  const foes = teamOf(world, player.team === HOME.id ? AWAY.id : HOME.id);
  const hasBall = ball.owner && ball.owner.team === player.team;
  const foeHasBall = ball.owner && ball.owner.team !== player.team;
  const gx = opponentGoalX(team);

  if (player.role === 'GK') {
    // Hold the line, track the ball; rush a loose ball nearby.
    const lineX = ownGoalX(team) + (team.attack === 1 ? AI.keeperLine : -AI.keeperLine);
    if (!ball.owner && Math.hypot(ball.x - player.x, ball.y - player.y) < AI.keeperRush && ball.z < 20) {
      movePlayer(world, player, ball.x, ball.y, dt, true);
      return;
    }
    const ty = Math.max(goalCenterY() - GOAL.half - 20, Math.min(goalCenterY() + GOAL.half + 20, ball.y));
    movePlayer(world, player, lineX, ty, dt, false);
    return;
  }

  if (hasBall && ball.owner === player) {
    // Carry it up the pitch, pass when pressed, shoot in range.
    player.shootCooldown = Math.max(0, player.shootCooldown - dt);
    player.passCooldown = Math.max(0, player.passCooldown - dt);
    const distGoal = Math.hypot(gx - player.x, goalCenterY() - player.y);
    let nearestFoe = Infinity;
    for (const foe of foes) nearestFoe = Math.min(nearestFoe, Math.hypot(foe.x - player.x, foe.y - player.y));
    if (distGoal < AI.shootRange && Math.abs(player.y - goalCenterY()) < PITCH.h * 0.42 && player.shootCooldown <= 0) {
      const shooter = player;
      const teamShots = shooter.team === HOME.id ? 'home' : 'away';
      world.shots[teamShots] += 1;
      kickBall(world, shooter, gx, goalCenterY() + (world.rng() * 2 - 1) * GOAL.half * 0.6, BALL.shootSpeed, 240 + distGoal * 0.35);
      shooter.shootCooldown = 2;
      return;
    }
    if (nearestFoe < AI.passWhenPressed && player.passCooldown <= 0 && world.rng() < 0.7) {
      const target = bestPassTarget(world, player);
      if (target) {
        kickBall(world, player, target.x + target.vx * 0.35, target.y + target.vy * 0.35, BALL.passSpeed);
        player.passCooldown = 1.2;
        return;
      }
    }
    // Dribble: toward the goal, steering around the nearest foe.
    let tx = gx;
    let ty = goalCenterY() + (player.y - goalCenterY()) * 0.4;
    for (const foe of foes) {
      const d = Math.hypot(foe.x - player.x, foe.y - player.y);
      if (d < 90) {
        ty += (player.y > foe.y ? 1 : -1) * 70;
        break;
      }
    }
    movePlayer(world, player, tx, ty, dt, true);
    return;
  }

  if (foeHasBall) {
    // Nearest outfield presses the carrier; the rest hold a goal-side shape.
    let nearest = null;
    let nearestD = Infinity;
    for (const mate of mates) {
      if (mate.role === 'GK') continue;
      const d = Math.hypot(mate.x - ball.x, mate.y - ball.y);
      if (d < nearestD) {
        nearestD = d;
        nearest = mate;
      }
    }
    if (nearest === player) {
      movePlayer(world, player, ball.x, ball.y, dt, true);
      // Tackle: stay on the carrier and the ball comes loose.
      if (nearestD < PLAYER.tackleRadius) {
        player.tackleTime += dt;
        if (player.tackleTime > PLAYER.tackleSeconds && ball.owner) {
          const carrier = ball.owner;
          kickBall(world, carrier, player.x + (player.x - carrier.x), player.y + (player.y - carrier.y), 260);
          player.tackleTime = 0;
          player.pickupCooldown = 0;
        }
      } else {
        player.tackleTime = 0;
      }
      return;
    }
    const spot = formationSpot(team, player.index, ball.x);
    movePlayer(world, player, spot.x, spot.y, dt, false);
    return;
  }

  // Loose ball: the nearest player of each side chases it.
  let nearest = null;
  let nearestD = Infinity;
  for (const mate of mates) {
    if (mate.role === 'GK') continue;
    const d = Math.hypot(mate.x - ball.x, mate.y - ball.y);
    if (d < nearestD) {
      nearestD = d;
      nearest = mate;
    }
  }
  if (nearest === player) {
    movePlayer(world, player, ball.x, ball.y, dt, true);
    return;
  }
  const spot = formationSpot(team, player.index, ball.x);
  movePlayer(world, player, spot.x, spot.y, dt, false);
}

/** Advance the world one fixed step. `human` is {mx, my, sprint, pass, shoot, aimX, aimY}. */
export function stepWorld(world, dt, human) {
  // Confetti and crowd always animate.
  world.excitement = Math.max(0, world.excitement - dt * 0.25);
  for (const c of world.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 160 * dt;
    c.life -= dt;
  }
  world.confetti = world.confetti.filter((c) => c.life > 0 && c.y < 720);
  for (const fan of world.crowd) fan.jump = world.excitement * (0.5 + 0.5 * Math.sin(world.clock * 9 + fan.phase));

  if (world.screen === SCREEN_TITLE || world.screen === SCREEN_FULLTIME || world.screen === SCREEN_PAUSED) return 0;

  if (world.screen === SCREEN_KICKOFF) {
    world.kickoffTimer -= dt;
    if (world.kickoffTimer <= 0) world.screen = SCREEN_PLAY;
    return 0;
  }

  if (world.screen === SCREEN_GOAL) {
    world.goalTimer -= dt;
    updateBall(world, dt);
    if (world.goalTimer <= 0) {
      const conceding = world.goalTeam.id === HOME.id ? AWAY.id : HOME.id;
      resetPositions(world, conceding);
      world.screen = SCREEN_KICKOFF;
      world.kickoffTimer = KICKOFF_COUNT;
    }
    return 0;
  }

  // SCREEN_PLAY
  world.clock += dt;
  let events = 0;

  // Human-controlled player.
  const controlled = world.controlled;
  if (controlled) {
    const sprint = human.sprint && controlled.stamina > PLAYER.tiredBelow;
    if (human.mx !== 0 || human.my !== 0) {
      movePlayer(world, controlled, controlled.x + human.mx * 60, controlled.y + human.my * 60, dt, sprint);
    } else {
      movePlayer(world, controlled, controlled.x, controlled.y, dt, false);
    }
    if (human.pass) {
      if (doPass(world)) events |= 0; // pass has no event bit; sound is played by the caller
    }
    if (human.shoot) {
      doShoot(world, human.aimX, human.aimY);
    }
  }

  // Everyone else plays their AI (the controlled player's teammates too).
  for (const player of world.players) {
    if (player === controlled) continue;
    aiMove(world, player, dt);
  }

  separatePlayers(world);
  updateBall(world, dt);

  if (world.screen === SCREEN_GOAL) return EVENT_GOAL;
  if (world.clock >= MATCH_SECONDS) {
    world.screen = SCREEN_FULLTIME;
    return EVENT_OVER;
  }
  return events;
}

/** Start a fresh match from the title screen. */
export function startMatch(world) {
  world.score = { home: 0, away: 0 };
  world.clock = 0;
  world.events = [];
  world.shots = { home: 0, away: 0 };
  world.saves = 0;
  world.goalScorer = null;
  world.goalTeam = null;
  world.excitement = 0;
  world.confetti = [];
  resetPositions(world, HOME.id);
  world.screen = SCREEN_KICKOFF;
  world.kickoffTimer = KICKOFF_COUNT;
}

export function bestResultLabel(score) {
  if (score.home > score.away) return 'SENJA WIN';
  if (score.home < score.away) return 'BIRU WIN';
  return 'DRAW';
}
