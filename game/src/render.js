// SENJA STRIKERS — everything drawn: the sunset stands and crowd, the
// striped pitch, the goals, the players and the ball (with its shadow, so a
// rising shot reads as rising), the scoreboard, and the title, goal and
// full-time screens. All drawing is plain Canvas 2D, no images.
import { AWAY, GOAL, HOME, MATCH_SECONDS, PALETTE, PITCH, PLAYER, VIEW } from './config.js';
import { SCREEN_FULLTIME, SCREEN_GOAL, SCREEN_KICKOFF, SCREEN_TITLE, matchMinute } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrowd(ctx, world) {
  for (const fan of world.crowd) {
    const jump = fan.jump * 7;
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - jump, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  // Mowing stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.pitchA : PALETTE.pitchB;
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and arcs.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x : x + w - 150;
    ctx.strokeRect(bx, y + h / 2 - 130, 150, 260);
    const sx = side === 0 ? x + 150 : x + w - 150;
    ctx.strokeRect(sx === x + 150 ? x : x + w - 56, y + h / 2 - 62, 56, 124);
    ctx.beginPath();
    ctx.arc(side === 0 ? x + 150 : x + w - 150, y + h / 2, 62, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(side === 0 ? x + 104 : x + w - 104, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [[x, y, 0], [x + w, y, Math.PI / 2], [x + w, y + h, Math.PI], [x, y + h, -Math.PI / 2]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const cy = PITCH.y + PITCH.h / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? -1 : 1;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL.depth), cy - GOAL.half, GOAL.depth, GOAL.half * 2);
    ctx.strokeStyle = PALETTE.goalNet;
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(gx + dir * (GOAL.depth * i) / 5, cy - GOAL.half);
      ctx.lineTo(gx + dir * (GOAL.depth * i) / 5, cy + GOAL.half);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(gx, cy - GOAL.half + (GOAL.half * 2 * i) / 6);
      ctx.lineTo(gx + dir * GOAL.depth, cy - GOAL.half + (GOAL.half * 2 * i) / 6);
      ctx.stroke();
    }
    // Frame.
    ctx.strokeStyle = PALETTE.goalFrame;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, cy - GOAL.half);
    ctx.lineTo(gx + dir * GOAL.depth, cy - GOAL.half);
    ctx.lineTo(gx + dir * GOAL.depth, cy + GOAL.half);
    ctx.lineTo(gx, cy + GOAL.half);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx, cy - GOAL.half);
    ctx.lineTo(gx, cy + GOAL.half);
    ctx.stroke();
  }
}

function drawPlayer(ctx, world, player) {
  const r = PLAYER.radius;
  // Sprint puff.
  if (player.sprinting) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(player.x - player.face * r * 0.9, player.y + r * 0.5, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + r * 0.75, r * 0.95, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Shirt.
  ctx.fillStyle = player.color;
  ctx.strokeStyle = player.dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(player.x, player.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Direction tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(player.x + player.face * r * 0.7, player.y);
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.num), player.x, player.y + 0.5);
  // Controlled ring.
  if (world.controlled === player) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(player.x, player.y, r + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - r - 14);
    ctx.lineTo(player.x - 6, player.y - r - 24);
    ctx.lineTo(player.x + 6, player.y - r - 24);
    ctx.closePath();
    ctx.fill();
  }
  // Stamina arc under a tired player.
  if (player.stamina < 35 && player === world.controlled) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, r + 11, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * player.stamina) / 100);
    ctx.stroke();
  }
}

function drawBall(ctx, ball) {
  const lift = ball.z * 0.55; // a rising shot draws higher than its shadow
  const scale = 1 + ball.z / 900;
  // Shadow stays on the grass.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 8, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const bx = ball.x;
  const by = ball.y - lift;
  ctx.fillStyle = PALETTE.ball;
  ctx.strokeStyle = PALETTE.ballSeam;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(bx, by, 9 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ballSeam;
  ctx.beginPath();
  ctx.arc(bx - 2.5, by - 2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx + 3, by + 2.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawConfetti(ctx, world) {
  for (const c of world.confetti) {
    ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x - c.size / 2, c.y - c.size / 2, c.size, c.size * 0.6);
  }
  ctx.globalAlpha = 1;
}

function clockLabel(world) {
  const minute = matchMinute(world);
  const second = Math.floor((world.clock % 2) * 30);
  return `${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
}

function drawScoreboard(ctx, world) {
  const cx = VIEW.w / 2;
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  roundRect(ctx, cx - 190, 14, 380, 56, 12);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = HOME.color;
  ctx.fillText(HOME.name, cx - 128, 34);
  ctx.fillStyle = AWAY.color;
  ctx.fillText(AWAY.name, cx + 128, 34);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${world.score.home} — ${world.score.away}`, cx, 36);
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`⏱ ${clockLabel(world)}`, cx, 58);
  // Shots tally, small, under the board.
  ctx.font = '500 12px system-ui, sans-serif';
  ctx.fillText(`Shots ${world.shots.home} : ${world.shots.away}   •   Saves ${world.saves}`, cx, 84);
}

function drawHud(ctx, world) {
  const controlled = world.controlled;
  // Stamina bar, bottom left.
  if (controlled) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 16, VIEW.h - 44, 210, 28, 8);
    ctx.fill();
    ctx.fillStyle = controlled.stamina > 25 ? '#7ed957' : '#ffd166';
    const w = 130 * (controlled.stamina / 100);
    roundRect(ctx, 24, VIEW.h - 36, Math.max(4, w), 12, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('SPRINT', 162, VIEW.h - 30);
  }
  // Controls hint, bottom right.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, VIEW.w - 316, VIEW.h - 44, 300, 28, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD move · X pass · Z shoot · Shift sprint · P pause', VIEW.w - 166, VIEW.h - 30);
  // Match events, top left.
  ctx.textAlign = 'left';
  ctx.font = '500 13px system-ui, sans-serif';
  world.events.forEach((event, i) => {
    ctx.fillStyle = 'rgba(16,12,28,0.66)';
    roundRect(ctx, 16, 86 + i * 24, 300, 21, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`${event.minute}'  ${event.text}`, 26, 97 + i * 24);
  });
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,12,28,0.88)';
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20,10,40,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, VIEW.w / 2 - 330, 150, 660, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('S U N S E T   D E R B Y', VIEW.w / 2, 196);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('SENJA STRIKERS', VIEW.w / 2, 262);
  ctx.fillStyle = HOME.color;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('SENJA', VIEW.w / 2 - 120, 316);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('vs', VIEW.w / 2, 316);
  ctx.fillStyle = AWAY.color;
  ctx.fillText('BIRU', VIEW.w / 2 + 120, 316);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillText('Five-a-side under the floodlights. First to the final whistle wins.', VIEW.w / 2, 356);
  ctx.fillText('Pass, press, shoot — and mind your sprint stamina.', VIEW.w / 2, 382);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('Press any key or click to kick off', VIEW.w / 2, 440);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 14px system-ui, sans-serif';
  ctx.fillText('WASD / arrows move · X pass · Z shoot · Shift sprint · P pause · M mute', VIEW.w / 2, 478);
  const best = bestStored();
  if (best) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(`Best result: ${best}`, VIEW.w / 2, 508);
  }
}

function drawKickoff(ctx, world) {
  ctx.fillStyle = 'rgba(20,10,40,0.35)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(world.clock === 0 ? 'KICK-OFF!' : 'KICK-OFF', VIEW.w / 2, VIEW.h / 2 - 120);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillText(`${world.kickoffTeam === HOME.id ? HOME.full : AWAY.full} to start`, VIEW.w / 2, VIEW.h / 2 - 88);
}

function drawGoal(ctx, world) {
  ctx.fillStyle = 'rgba(20,10,40,0.25)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('GOOOL!', VIEW.w / 2, VIEW.h / 2 - 60);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 26px system-ui, sans-serif';
  const scorer = world.goalScorer;
  ctx.fillText(scorer ? `${scorer.name} scores for ${world.goalTeam.name}` : `${world.goalTeam.name} scores!`, VIEW.w / 2, VIEW.h / 2 - 8);
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`${world.score.home} — ${world.score.away}`, VIEW.w / 2, VIEW.h / 2 + 44);
}

function drawFulltime(ctx, world) {
  ctx.fillStyle = 'rgba(20,10,40,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, VIEW.w / 2 - 300, 170, 600, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('F U L L   T I M E', VIEW.w / 2, 214);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText(`${world.score.home} — ${world.score.away}`, VIEW.w / 2, 286);
  const label = world.score.home > world.score.away
    ? 'SENJA STRIKERS WIN THE DERBY!'
    : world.score.home < world.score.away
      ? 'BIRU LAUT TAKE THE DERBY'
      : 'A DERBY DRAW UNDER THE LIGHTS';
  ctx.fillStyle = world.score.home >= world.score.away ? HOME.color : AWAY.color;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(label, VIEW.w / 2, 336);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillText(`Shots ${world.shots.home} : ${world.shots.away}   •   Saves ${world.saves}`, VIEW.w / 2, 376);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('Press R to play again', VIEW.w / 2, 440);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,10,40,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.w / 2, VIEW.h / 2);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillText('Press P to resume', VIEW.w / 2, VIEW.h / 2 + 36);
}

function bestStored() {
  try {
    return window.localStorage.getItem('senja-strikers-best');
  } catch {
    return null;
  }
}

export function storeBest(label) {
  try {
    window.localStorage.setItem('senja-strikers-best', label);
  } catch {
    // Private mode: the best result simply is not kept.
  }
}

/** Draw the whole frame for the world's current screen. */
export function render(ctx, world) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Sun low over the stands.
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(VIEW.w - 190, 96, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,209,102,0.25)';
  ctx.beginPath();
  ctx.arc(VIEW.w - 190, 96, 70, 0, Math.PI * 2);
  ctx.fill();
  // Stands.
  ctx.fillStyle = PALETTE.stand;
  roundRect(ctx, 8, 8, VIEW.w - 16, 104, 10);
  ctx.fill();
  roundRect(ctx, 8, 616, VIEW.w - 16, 96, 10);
  ctx.fill();
  roundRect(ctx, 8, 112, 92, 496, 10);
  ctx.fill();
  roundRect(ctx, VIEW.w - 100, 112, 92, 496, 10);
  ctx.fill();
  drawCrowd(ctx, world);
  drawPitch(ctx);
  drawGoals(ctx);
  // Players, far side first so near-side players overlap.
  const sorted = [...world.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) drawPlayer(ctx, world, player);
  drawBall(ctx, world.ball);
  drawConfetti(ctx, world);
  drawScoreboard(ctx, world);
  drawHud(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  else if (world.screen === SCREEN_KICKOFF) drawKickoff(ctx, world);
  else if (world.screen === SCREEN_GOAL) drawGoal(ctx, world);
  else if (world.screen === SCREEN_FULLTIME) drawFulltime(ctx, world);
  else if (world.screen === 'paused') drawPaused(ctx);
}
