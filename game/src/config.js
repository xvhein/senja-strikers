// SENJA STRIKERS — tuning and content for the sunset derby.
// Every name, colour and number below is original to this game.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.
export const VIEW = { w: 1280, h: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A full match lasts 3 real minutes, shown as 90 match minutes. */
export const MATCH_SECONDS = 180;

/** The pitch: x runs left goal to right goal, y runs top to bottom. */
export const PITCH = { x: 110, y: 120, w: 1060, h: 480 };
export const GOAL = { half: 78, depth: 30 };

/** Five a side: one keeper, two defenders, two forwards. */
export const TEAM_SIZE = 5;

export const HOME = {
  id: 'home',
  name: 'SENJA',
  full: 'Senja Strikers',
  color: '#ff8c2f',
  dark: '#b85c10',
  light: '#ffc27a',
  attack: 1, // attacks the right-hand goal
  players: [
    { role: 'GK', num: 1, name: 'AGUS' },
    { role: 'DF', num: 4, name: 'BIMO' },
    { role: 'DF', num: 3, name: 'DIMAS' },
    { role: 'FW', num: 9, name: 'RAKA' },
    { role: 'FW', num: 11, name: 'FAJAR' },
  ],
};

export const AWAY = {
  id: 'away',
  name: 'BIRU',
  full: 'Biru Laut FC',
  color: '#2f7de1',
  dark: '#174d9c',
  light: '#8ab8f5',
  attack: -1, // attacks the left-hand goal
  players: [
    { role: 'GK', num: 1, name: 'SENO' },
    { role: 'DF', num: 2, name: 'YOGA' },
    { role: 'DF', num: 5, name: 'EKO' },
    { role: 'FW', num: 10, name: 'RIAN' },
    { role: 'FW', num: 7, name: 'BUDI' },
  ],
};

export const PLAYER = {
  radius: 15,
  walkSpeed: 235,
  sprintSpeed: 335,
  accel: 1500,
  drag: 6.5,
  staminaMax: 100,
  sprintDrain: 34, // per second
  staminaRegen: 22, // per second while not sprinting
  tiredBelow: 25, // below this, sprint does nothing
  tackleRadius: 24,
  tackleSeconds: 0.35, // pressed this long to win the ball
  controlRadius: 26, // loose ball inside this is picked up
  dribbleOffset: 19, // ball sits this far ahead of its owner
};

export const BALL = {
  radius: 9,
  friction: 1.35, // velocity damping per second on the ground
  bounce: 0.62, // off the boards (everything but the goal mouths)
  passSpeed: 560,
  shootSpeed: 820,
  clearSpeed: 640,
  maxSpeed: 950,
  gravity: 1500, // pulls a rising shot back down (z axis)
};

export const AI = {
  pressRadius: 70, // defender closes in inside this
  passWhenPressed: 64, // carrier passes when a foe is this close
  shootRange: 330, // carrier shoots inside this from the goal
  shootAngle: 0.62, // radians off the goal line's centre
  supportShift: 0.38, // off-ball shape follows the ball by this much
  keeperRush: 150, // keeper charges a loose ball inside this
  keeperLine: 26, // keeper stands this far off his own line
};

/** Seconds a goal celebration lasts before the next kick-off. */
export const GOAL_CELEBRATE = 2.6;
/** Seconds the kick-off countdown shows. */
export const KICKOFF_COUNT = 1.2;

export const PALETTE = {
  skyTop: '#2b1a4e',
  skyBottom: '#ff7e3d',
  stand: '#241735',
  standEdge: '#3a2a55',
  pitchA: '#3f9e4d',
  pitchB: '#379245',
  line: 'rgba(255,255,255,0.92)',
  goalFrame: '#f4f6f8',
  goalNet: 'rgba(255,255,255,0.35)',
  ball: '#f8fafc',
  ballSeam: '#1f2937',
  panel: 'rgba(16,12,28,0.82)',
  panelEdge: 'rgba(255,255,255,0.16)',
  text: '#f5f1e8',
  muted: '#c9c2d4',
  gold: '#ffd166',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'senja-strikers-best';
