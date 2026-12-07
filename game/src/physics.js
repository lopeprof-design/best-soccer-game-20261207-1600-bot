// Stadion Senja — the ball and the players: movement, friction, dribbling,
// kicks, bounces off the boards and the posts, and goal detection.

import { PITCH, TUNING } from './config.js';

export function makeBall() {
  return {
    x: PITCH.centerX,
    y: PITCH.centerY,
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    owner: null,
    lastTouch: null,
    trail: [],
  };
}

export function makePlayer(team, slot) {
  return {
    team,
    role: slot.role,
    number: slot.number,
    x: slot.x,
    y: slot.y,
    vx: 0,
    vy: 0,
    face: team.attack,
    faceY: 0,
    stamina: 100,
    stealCooldown: 0,
    controlled: false,
    homeX: slot.x,
    homeY: slot.y,
  };
}

// Move a player toward a direction vector with acceleration and friction.
export function movePlayer(p, dir, dt, sprint) {
  const speed = sprint ? TUNING.sprintSpeed : TUNING.walkSpeed;
  if (dir.x !== 0 || dir.y !== 0) {
    p.vx += dir.x * TUNING.accel * dt;
    p.vy += dir.y * TUNING.accel * dt;
    const v = Math.hypot(p.vx, p.vy);
    if (v > speed) {
      p.vx = (p.vx / v) * speed;
      p.vy = (p.vy / v) * speed;
    }
    p.face = dir.x !== 0 ? Math.sign(dir.x) : p.face;
    p.faceY = dir.y;
  } else {
    const v = Math.hypot(p.vx, p.vy);
    const drop = TUNING.friction * dt;
    if (v <= drop) {
      p.vx = 0;
      p.vy = 0;
    } else {
      p.vx -= (p.vx / v) * drop;
      p.vy -= (p.vy / v) * drop;
    }
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(PITCH.left + 14, Math.min(PITCH.right - 14, p.x));
  p.y = Math.max(PITCH.top + 14, Math.min(PITCH.bottom - 14, p.y));
  if (p.stealCooldown > 0) p.stealCooldown -= dt;
}

// A player sprinting drains stamina; standing still recovers it.
export function updateStamina(p, sprinting, moving, dt) {
  if (sprinting && moving) {
    p.stamina = Math.max(0, p.stamina - TUNING.staminaDrain * dt);
  } else {
    p.stamina = Math.min(100, p.stamina + TUNING.staminaRegen * dt);
  }
}

// Launch the ball from a player's boot. lift > 0 makes a shot rise.
export function kickBall(ball, from, angle, power, lift = 0) {
  ball.owner = null;
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  ball.vz = lift;
  ball.x = from.x + Math.cos(angle) * (TUNING.dribbleOffset + 4);
  ball.y = from.y + Math.sin(angle) * (TUNING.dribbleOffset + 4);
  ball.lastTouch = from;
}

// Keep a dribbled ball glued to its owner's boot, a step ahead of them.
export function dribble(ball, owner) {
  const fx = owner.face;
  const fy = owner.faceY || 0;
  const len = Math.hypot(fx, fy) || 1;
  ball.x = owner.x + (fx / len) * TUNING.dribbleOffset;
  ball.y = owner.y + (fy / len) * TUNING.dribbleOffset;
  ball.vx = owner.vx;
  ball.vy = owner.vy;
  ball.z = 0;
  ball.vz = 0;
}

// Advance the free ball one step. Returns 'home' | 'away' when a goal is
// scored, 'post' when it clangs off a post, or null.
export function stepBall(ball, dt, onBounce) {
  const speed = Math.hypot(ball.vx, ball.vy);
  const drop = TUNING.ballFriction * dt;
  if (speed > 0) {
    if (speed <= drop) {
      ball.vx = 0;
      ball.vy = 0;
    } else {
      ball.vx -= (ball.vx / speed) * drop;
      ball.vy -= (ball.vy / speed) * drop;
    }
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 900 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 10) ball.trail.shift();

  const inMouth = Math.abs(ball.y - PITCH.centerY) < PITCH.goalHalf - 4;
  const postTop = { x: 0, y: PITCH.centerY - PITCH.goalHalf };
  const postBottom = { x: 0, y: PITCH.centerY + PITCH.goalHalf };
  for (const post of [postTop, postBottom]) {
    for (const gx of [PITCH.left, PITCH.right]) {
      post.x = gx;
      const d = Math.hypot(ball.x - post.x, ball.y - post.y);
      if (d < TUNING.ballRadius + 6 && d > 0.01) {
        const nx = (ball.x - post.x) / d;
        const ny = (ball.y - post.y) / d;
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 2 * dot * nx;
          ball.vy -= 2 * dot * ny;
          ball.vx *= 0.7;
          ball.vy *= 0.7;
          if (onBounce) onBounce();
          return 'post';
        }
      }
    }
  }

  // A ball crossing the goal line inside the mouth is a goal.
  if (ball.x < PITCH.left - 6 && inMouth) return 'away';
  if (ball.x > PITCH.right + 6 && inMouth) return 'home';
  // Anywhere else the boards bounce it back into play.
  if (ball.x < PITCH.left + TUNING.ballRadius) {
    ball.x = PITCH.left + TUNING.ballRadius;
    ball.vx = Math.abs(ball.vx) * TUNING.ballBounce;
    if (onBounce) onBounce();
  }
  if (ball.x > PITCH.right - TUNING.ballRadius) {
    ball.x = PITCH.right - TUNING.ballRadius;
    ball.vx = -Math.abs(ball.vx) * TUNING.ballBounce;
    if (onBounce) onBounce();
  }
  if (ball.y < PITCH.top + TUNING.ballRadius) {
    ball.y = PITCH.top + TUNING.ballRadius;
    ball.vy = Math.abs(ball.vy) * TUNING.ballBounce;
  }
  if (ball.y > PITCH.bottom - TUNING.ballRadius) {
    ball.y = PITCH.bottom - TUNING.ballRadius;
    ball.vy = -Math.abs(ball.vy) * TUNING.ballBounce;
  }
  return null;
}
