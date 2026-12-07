// Stadion Senja — all the numbers that define the pitch, the teams and the match.
// Nothing here is read from the network; the game runs from its own files alone.

// The canvas is fixed at 1280x720 and the pitch is drawn inside it.
export const VIEW = { width: 1280, height: 720 };

// Pitch rectangle (the white lines) and the goal mouth half-height.
export const PITCH = {
  left: 76,
  top: 104,
  right: 1204,
  bottom: 616,
  goalHalf: 82,
  centerX: 640,
  centerY: 360,
};

// A full match lasts 90 real seconds, shown on the clock as 90 match minutes.
export const MATCH_SECONDS = 90;

// How long the goal celebration holds the game before the next kickoff.
export const CELEBRATION_SECONDS = 3.0;

// The two clubs. Garuda Merah (red) is the player's team and attacks right;
// Biru Samudra (blue) attacks left. Goalkeepers wear their own bright kits.
export const TEAMS = {
  home: {
    key: 'home',
    name: 'GARUDA',
    full: 'Garuda Merah',
    color: '#e8402f',
    dark: '#a8231a',
    trim: '#ffffff',
    gkColor: '#f5c518',
    gkDark: '#b98a00',
    attack: 1,
  },
  away: {
    key: 'away',
    name: 'SAMUDRA',
    full: 'Biru Samudra',
    color: '#2f6fe3',
    dark: '#1c4aa8',
    trim: '#ffffff',
    gkColor: '#ff7a1a',
    gkDark: '#b34d00',
    attack: -1,
  },
};

// Five-a-side formations, given for the home team (attacking right). The away
// team mirrors them across the halfway line. Roles: gk, df, fw.
export const FORMATION = [
  { role: 'gk', x: 118, y: 360, number: 1 },
  { role: 'df', x: 330, y: 208, number: 4 },
  { role: 'df', x: 330, y: 512, number: 5 },
  { role: 'fw', x: 560, y: 272, number: 9 },
  { role: 'fw', x: 560, y: 448, number: 10 },
];

// Movement and ball tuning.
export const TUNING = {
  playerRadius: 15,
  ballRadius: 9,
  walkSpeed: 265,
  sprintSpeed: 385,
  accel: 2100,
  friction: 1500,
  ballFriction: 260,
  ballBounce: 0.62,
  dribbleOffset: 24,
  stealRadius: 22,
  controlRadius: 24,
  controlMaxBallSpeed: 430,
  shotPower: 880,
  passPower: 520,
  shotLift: 260,
  staminaDrain: 34,
  staminaRegen: 16,
  staminaMinSprint: 12,
};

// Small deterministic RNG (mulberry32) so the staged screenshots are stable.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
