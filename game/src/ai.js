// Stadion Senja — the brains of the nine players the user does not control:
// teammates holding a shape, opponents pressing the ball, and goalkeepers
// who guard their line and dive when a shot comes in.

import { PITCH, TUNING } from './config.js';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function toward(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) return { x: 0, y: 0, d };
  return { x: dx / d, y: dy / d, d };
}

function mirrorHome(p, team) {
  // A player's formation spot, shifted toward the ball so the shape breathes.
  return { x: p.homeX, y: p.homeY };
}

// Where a player should stand when their team does not have the ball.
function shapeSpot(p, ball, team) {
  const base = mirrorHome(p, ball, team);
  const shiftX = (ball.x - PITCH.centerX) * 0.32;
  const shiftY = (ball.y - PITCH.centerY) * 0.28;
  const pull = p.role === 'fw' ? 0.5 : p.role === 'df' ? 0.35 : 0.12;
  return {
    x: clamp(base.x + shiftX * pull, PITCH.left + 20, PITCH.right - 20),
    y: clamp(base.y + shiftY * pull, PITCH.top + 20, PITCH.bottom - 20),
  };
}

// The goalkeeper's line: a few steps off the goal, tracking the ball's height.
function keeperSpot(p, ball, team) {
  const goalX = team.attack === 1 ? PITCH.left + 26 : PITCH.right - 26;
  const y = clamp(ball.y, PITCH.centerY - PITCH.goalHalf + 8, PITCH.centerY + PITCH.goalHalf - 8);
  return { x: goalX, y };
}

// Decide one AI player's movement and whether they shoot or pass.
// Returns { dir, shoot, passTo } — the world applies the actions.
export function decideAI(p, world) {
  const ball = world.ball;
  const team = p.team;
  const myGoalX = team.attack === 1 ? PITCH.left : PITCH.right;
  const theirGoalX = team.attack === 1 ? PITCH.right : PITCH.left;
  const hasBall = ball.owner === p;
  const myTeamHasBall = ball.owner && ball.owner.team === team;
  const ballLoose = !ball.owner;

  // Goalkeepers never leave their box: guard the line, dive at close shots.
  if (p.role === 'gk') {
    const spot = keeperSpot(p, ball, team);
    const ballComing = ballLoose && Math.abs(ball.vx) > 300 &&
      ((team.attack === 1 && ball.vx < 0) || (team.attack === -1 && ball.vx > 0));
    if (ballComing && Math.abs(ball.x - myGoalX) < 260 && Math.abs(ball.y - p.y) < 170) {
      return { dir: toward(p, ball), shoot: false, passTo: null };
    }
    const t = toward(p, spot);
    return { dir: t.d < 6 ? { x: 0, y: 0 } : t, shoot: false, passTo: null };
  }

  // With the ball: dribble toward goal, shoot when close, pass when pressed.
  if (hasBall) {
    const goalY = PITCH.centerY + (p.y > PITCH.centerY ? -34 : 34);
    const distGoal = Math.abs(theirGoalX - p.x);
    const nearestFoe = nearestOpponent(p, world, team);
    const pressed = nearestFoe && nearestFoe.d < 70;
    if (distGoal < 300 && Math.abs(p.y - PITCH.centerY) < 190) {
      return { dir: { x: 0, y: 0 }, shoot: { x: theirGoalX, y: goalY }, passTo: null };
    }
    if (pressed) {
      const mate = bestPassTarget(p, world, team);
      if (mate) return { dir: { x: 0, y: 0 }, shoot: false, passTo: mate };
    }
    const dir = toward(p, { x: theirGoalX, y: goalY });
    return { dir, shoot: false, passTo: null };
  }

  // Chasing a loose ball: the closest outfield player on each side goes for it.
  if (ballLoose) {
    const closest = closestToBall(world, team);
    if (closest === p) {
      return { dir: toward(p, ball), shoot: false, passTo: null };
    }
    const spot = shapeSpot(p, ball, team);
    const t = toward(p, spot);
    return { dir: t.d < 8 ? { x: 0, y: 0 } : t, shoot: false, passTo: null };
  }

  // The other team has it: the nearest player presses, the rest hold shape.
  if (!myTeamHasBall) {
    const closest = closestToBall(world, team);
    if (closest === p) {
      const target = ball.owner ? ball.owner : ball;
      return { dir: toward(p, target), shoot: false, passTo: null };
    }
    const spot = shapeSpot(p, ball, team);
    const t = toward(p, spot);
    return { dir: t.d < 8 ? { x: 0, y: 0 } : t, shoot: false, passTo: null };
  }

  // Our team has it: make a run — push up, offer a lane, stay onside of the ball.
  const spot = shapeSpot(p, ball, team);
  const runX = team.attack === 1
    ? Math.min(spot.x + 130, PITCH.right - 60)
    : Math.max(spot.x - 130, PITCH.left + 60);
  const run = { x: runX, y: spot.y };
  const t = toward(p, run);
  return { dir: t.d < 8 ? { x: 0, y: 0 } : t, shoot: false, passTo: null };
}

function playersOf(world, teamKey) {
  return world.players.filter((p) => p.team.key === teamKey);
}

function closestToBall(world, team) {
  let best = null;
  let bestD = Infinity;
  for (const p of playersOf(world, team.key)) {
    if (p.role === 'gk') continue;
    const d = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function nearestOpponent(p, world, team) {
  let best = null;
  let bestD = Infinity;
  const foeKey = team.key === 'home' ? 'away' : 'home';
  for (const f of playersOf(world, foeKey)) {
    const d = Math.hypot(f.x - p.x, f.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = f;
    }
  }
  return best ? { ...best, d: bestD } : null;
}

// Pick the teammate furthest upfield who is not marked tightly.
function bestPassTarget(p, world, team) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of playersOf(world, team.key)) {
    if (mate === p) continue;
    const forward = (mate.x - p.x) * team.attack;
    const foe = nearestOpponent(mate, world, team);
    const space = foe ? foe.d : 300;
    const score = forward * 1.2 + Math.min(space, 200);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}
