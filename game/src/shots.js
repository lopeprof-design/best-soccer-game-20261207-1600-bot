// Stadion Senja — deterministic staged scenes for the screenshots, reached
// with ?shot=kickoff|play|goal|fulltime (and &seed= for the crowd). Each one
// poses the match so the screenshot shows the game at its best.

import { PITCH } from './config.js';
import { createWorld, resetKickoff, startMatch } from './world.js';
import { dribble } from './physics.js';

// Put the players in a believable mid-match spread around a point of action.
function poseAttack(world, ballX, ballY, ownerNumber, ownerTeam) {
  resetKickoff(world, 'home');
  world.state = 'play';
  const ball = world.ball;
  ball.owner = null;
  ball.x = ballX;
  ball.y = ballY;
  ball.vx = 0;
  ball.vy = 0;
  const spots = {
    home: [
      { n: 1, x: 120, y: 360 },
      { n: 4, x: 700, y: 200 },
      { n: 5, x: 660, y: 520 },
      { n: 9, x: 950, y: 300 },
      { n: 10, x: 900, y: 430 },
    ],
    away: [
      { n: 1, x: 1130, y: 360 },
      { n: 4, x: 1020, y: 250 },
      { n: 5, x: 1000, y: 480 },
      { n: 9, x: 760, y: 330 },
      { n: 10, x: 700, y: 430 },
    ],
  };
  for (const p of world.players) {
    const spot = spots[p.team.key].find((s) => s.n === p.number);
    p.x = spot.x;
    p.y = spot.y;
    p.vx = 0;
    p.vy = 0;
    p.face = p.team.attack;
    p.faceY = 0;
    p.stamina = 60 + p.number * 4;
  }
  const owner = world.players.find((p) => p.team.key === ownerTeam && p.number === ownerNumber);
  ball.owner = owner;
  ball.lastTouch = owner;
  dribble(ball, owner);
  const controlled = world.players.find((p) => p.team.key === 'home' && p.number === 10);
  world.controlled = controlled;
  for (const p of world.players) p.controlled = p === controlled;
  world.elapsed = 34;
}

// Build the world for one named shot. Returns the world to render.
export function worldForShot(name, seed) {
  const world = createWorld(seed);
  if (name === 'kickoff') {
    world.state = 'title';
    resetKickoff(world, 'home');
    return world;
  }
  if (name === 'play') {
    // Mid-match, Garuda pressing the Samudra box, 1–0 up at 34 minutes.
    poseAttack(world, 940, 330, 9, 'home');
    world.score = { home: 1, away: 0 };
    world.elapsed = 34;
    return world;
  }
  if (name === 'goal') {
    // The moment after Garuda's second goal: confetti, the GOOOL! banner,
    // the crowd on its feet, 2–1 at 58 minutes.
    poseAttack(world, PITCH.right - 40, PITCH.centerY + 10, 10, 'home');
    world.score = { home: 2, away: 1 };
    world.elapsed = 58;
    world.state = 'celebrate';
    world.celebrateTimer = 2.2;
    world.celebrateTeam = world.players.find((p) => p.team.key === 'home').team;
    world.celebrateScorer = world.players.find((p) => p.team.key === 'home' && p.number === 10);
    world.crowdExcite = 1;
    for (let i = 0; i < 70; i++) {
      world.confetti.push({
        x: PITCH.right - 120 + Math.random() * 260,
        y: 180 + Math.random() * 220,
        vx: (Math.random() - 0.5) * 200,
        vy: Math.random() * 120,
        size: 4 + Math.random() * 6,
        color: ['#ffd23f', '#ffffff', '#e8402f', '#ff7a1a'][i % 4],
        spin: Math.random() * 10 - 5,
        angle: Math.random() * Math.PI,
        life: 1.4 + Math.random(),
      });
    }
    return world;
  }
  if (name === 'fulltime') {
    // Full time: Garuda win 3–2, the final panel over a settled pitch.
    poseAttack(world, PITCH.centerX, PITCH.centerY, 10, 'home');
    world.score = { home: 3, away: 2 };
    world.elapsed = 90;
    world.state = 'over';
    world.ball.owner = null;
    world.ball.x = PITCH.centerX;
    world.ball.y = PITCH.centerY;
    return world;
  }
  // Unknown shot: the title screen.
  return world;
}

export { startMatch };
