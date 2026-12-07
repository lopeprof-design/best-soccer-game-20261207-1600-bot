// Stadion Senja — the match itself: kickoff, the clock, goals, celebrations,
// full time, stamina, switching the controlled player, and the steal rule.

import { FORMATION, MATCH_SECONDS, CELEBRATION_SECONDS, PITCH, TEAMS, TUNING } from './config.js';
import { makeBall, makePlayer, movePlayer, updateStamina, kickBall, dribble, stepBall } from './physics.js';
import { decideAI } from './ai.js';

export function mirrorFormation(team) {
  // Away players mirror the home formation across the halfway line.
  return FORMATION.map((slot) => {
    if (team.key === 'home') return slot;
    return { ...slot, x: PITCH.left + PITCH.right - slot.x };
  });
}

export function createWorld(seed = 1) {
  const players = [];
  for (const team of [TEAMS.home, TEAMS.away]) {
    for (const slot of mirrorFormation(team)) {
      players.push(makePlayer(team, slot));
    }
  }
  const world = {
    seed,
    players,
    ball: makeBall(),
    state: 'title', // title | play | celebrate | over
    score: { home: 0, away: 0 },
    elapsed: 0,
    celebrateTimer: 0,
    celebrateScorer: null,
    celebrateTeam: null,
    crowdExcite: 0,
    confetti: [],
    controlled: null,
    paused: false,
    message: '',
    messageTimer: 0,
    kickoffTeam: 'home',
  };
  resetKickoff(world, 'home');
  world.controlled = players.find((p) => p.team.key === 'home' && p.role === 'fw' && p.number === 10);
  world.controlled.controlled = true;
  return world;
}

export function resetKickoff(world, teamKey) {
  world.kickoffTeam = teamKey;
  for (const p of world.players) {
    const slot = mirrorFormation(p.team).find((s) => s.number === p.number);
    p.x = slot.x;
    p.y = slot.y;
    p.vx = 0;
    p.vy = 0;
    p.face = p.team.attack;
    p.faceY = 0;
    p.stamina = 100;
    p.stealCooldown = 0;
  }
  world.ball = makeBall();
  // The kickoff taker is the number 10 of the team kicking off.
  const taker = world.players.find((p) => p.team.key === teamKey && p.number === 10);
  world.ball.owner = taker;
  world.ball.lastTouch = taker;
  dribble(world.ball, taker);
  if (world.controlled && world.controlled.team.key === teamKey) {
    setControlled(world, taker);
  }
}

export function setControlled(world, player) {
  if (world.controlled) world.controlled.controlled = false;
  world.controlled = player;
  player.controlled = true;
}

// The match minute shown on the clock: 90 real seconds read as 90 minutes.
export function matchMinute(world) {
  return Math.min(90, Math.floor((world.elapsed / MATCH_SECONDS) * 90) + 1);
}

export function startMatch(world, sounds) {
  world.state = 'play';
  world.elapsed = 0;
  world.score = { home: 0, away: 0 };
  resetKickoff(world, 'home');
  if (sounds) sounds.whistle(1);
}

function spawnConfetti(world, x, y, color) {
  for (let i = 0; i < 90; i++) {
    world.confetti.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 520,
      vy: -Math.random() * 420 - 60,
      size: 4 + Math.random() * 6,
      color: ['#ffd23f', '#ffffff', color, '#ff7a1a'][i % 4],
      spin: Math.random() * 10 - 5,
      angle: Math.random() * Math.PI,
      life: 1.6 + Math.random() * 0.8,
    });
  }
}

function onGoal(world, teamKey, sounds) {
  const team = teamKey === 'home' ? TEAMS.home : TEAMS.away;
  world.score[teamKey] += 1;
  world.state = 'celebrate';
  world.celebrateTimer = CELEBRATION_SECONDS;
  world.celebrateTeam = team;
  const scorer = world.ball.lastTouch;
  world.celebrateScorer = scorer && scorer.team.key === teamKey ? scorer : null;
  world.crowdExcite = 1;
  const gx = teamKey === 'home' ? PITCH.right : PITCH.left;
  spawnConfetti(world, gx, PITCH.centerY, team.color);
  if (sounds) {
    if (teamKey === 'home') sounds.cheer();
    else sounds.groan();
    sounds.whistle(1);
  }
  // Hand the next kickoff to the team that conceded.
  world.kickoffTeam = teamKey === 'home' ? 'away' : 'home';
}

function fullTime(world, sounds) {
  world.state = 'over';
  world.ball.owner = null;
  if (sounds) sounds.whistle(3);
}

function switchToNearest(world) {
  // When our team wins the ball far from the controlled player, take the
  // teammate closest to the ball so the user is always in the action.
  const mine = world.players.filter((p) => p.team.key === 'home' && p.role !== 'gk');
  let best = null;
  let bestD = Infinity;
  for (const p of mine) {
    const d = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best && best !== world.controlled) setControlled(world, best);
}

// A loose ball is picked up by the first player close enough to control it.
function tryPickup(world) {
  const ball = world.ball;
  if (ball.owner) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > TUNING.controlMaxBallSpeed) return;
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < TUNING.controlRadius && d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) {
    ball.owner = best;
    ball.lastTouch = best;
    dribble(ball, best);
    if (best.team.key === 'home' && best !== world.controlled && best.role !== 'gk') {
      const controlledD = Math.hypot(
        world.controlled.x - ball.x,
        world.controlled.y - ball.y,
      );
      if (bestD < controlledD - 40) setControlled(world, best);
    }
  }
}

// An opponent brushing the ball carrier knocks it loose — the tackle.
function trySteals(world, sounds) {
  const ball = world.ball;
  if (!ball.owner) return;
  const carrier = ball.owner;
  for (const p of world.players) {
    if (p.team === carrier.team || p.stealCooldown > 0) continue;
    const d = Math.hypot(p.x - carrier.x, p.y - carrier.y);
    if (d < TUNING.stealRadius) {
      ball.owner = null;
      const angle = Math.atan2(carrier.y - p.y, carrier.x - p.x) + (Math.random() - 0.5) * 1.2;
      ball.vx = Math.cos(angle) * 160;
      ball.vy = Math.sin(angle) * 160;
      ball.lastTouch = p;
      p.stealCooldown = 0.7;
      carrier.stealCooldown = 0.4;
      if (sounds) sounds.kick(0.2);
      if (carrier.team.key === 'home') switchToNearest(world);
      break;
    }
  }
}

export function shootAtGoal(world, shooter, sounds) {
  const team = shooter.team;
  const goalX = team.attack === 1 ? PITCH.right : PITCH.left;
  const farPost = PITCH.centerY + (shooter.y > PITCH.centerY ? -52 : 52);
  const nearPost = PITCH.centerY + (shooter.y > PITCH.centerY ? 52 : -52);
  const aimY = Math.random() < 0.7 ? farPost : nearPost;
  const angle = Math.atan2(aimY - shooter.y, goalX - shooter.x);
  const dist = Math.hypot(goalX - shooter.x, aimY - shooter.y);
  const power = Math.min(TUNING.shotPower, 520 + dist * 0.55);
  kickBall(world.ball, shooter, angle, power, TUNING.shotLift * (0.6 + Math.random() * 0.5));
  if (sounds) sounds.kick(0.9);
}

export function passTo(world, passer, target, sounds) {
  const lead = 0.35;
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  const angle = Math.atan2(ty - passer.y, tx - passer.x);
  const dist = Math.hypot(tx - passer.x, ty - passer.y);
  const power = Math.min(TUNING.passPower + dist * 0.35, 720);
  kickBall(world.ball, passer, angle, power, 0);
  if (sounds) sounds.kick(0.45);
}

// The nearest teammate roughly in the direction of a point (for click passes).
export function passTargetToward(world, passer, x, y) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of world.players) {
    if (mate.team !== passer.team || mate === passer) continue;
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) continue;
    const ax = x - passer.x;
    const ay = y - passer.y;
    const ad = Math.hypot(ax, ay) || 1;
    const align = (dx * ax + dy * ay) / (d * ad);
    const score = align * 2 - d / 400;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

export function updateWorld(world, input, sounds, dt) {
  if (world.paused) return;
  if (world.crowdExcite > 0) world.crowdExcite = Math.max(0, world.crowdExcite - dt * 0.35);
  for (const c of world.confetti) {
    c.life -= dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 900 * dt;
    c.angle += c.spin * dt;
  }
  world.confetti = world.confetti.filter((c) => c.life > 0 && c.y < 760);
  if (world.messageTimer > 0) world.messageTimer -= dt;

  if (world.state === 'celebrate') {
    world.celebrateTimer -= dt;
    for (const p of world.players) {
      // The scoring team jumps; everyone else walks back to their spots.
      if (p.team === world.celebrateTeam) {
        p.y += Math.sin(world.celebrateTimer * 14 + p.number) * 12 * dt;
      }
    }
    if (world.celebrateTimer <= 0) {
      resetKickoff(world, world.kickoffTeam);
      world.state = 'play';
      if (sounds) sounds.whistle(1);
    }
    return;
  }
  if (world.state !== 'play') return;

  world.elapsed += dt;
  if (world.elapsed >= MATCH_SECONDS) {
    fullTime(world, sounds);
    return;
  }

  // The controlled player answers the keyboard and the mouse.
  const me = world.controlled;
  const move = input.moveVector();
  const wantSprint = input.sprinting() && me.stamina > TUNING.staminaMinSprint;
  const sprinting = wantSprint && (move.x !== 0 || move.y !== 0);
  movePlayer(me, move, dt, sprinting);
  updateStamina(me, sprinting, move.x !== 0 || move.y !== 0, dt);

  if (input.wasPressed('tab')) {
    const mine = world.players.filter((p) => p.team.key === 'home' && p.role !== 'gk');
    mine.sort((a, b) => {
      const da = Math.hypot(a.x - world.ball.x, a.y - world.ball.y);
      const db = Math.hypot(b.x - world.ball.x, b.y - world.ball.y);
      return da - db;
    });
    const idx = mine.indexOf(me);
    setControlled(world, mine[(idx + 1) % mine.length]);
    if (sounds) sounds.click();
  }

  if (world.ball.owner === me) {
    if (input.wasPressed(' ')) shootAtGoal(world, me, sounds);
    if (input.wasClicked()) {
      const target = passTargetToward(world, me, input.mouse.x, input.mouse.y);
      if (target) passTo(world, me, target, sounds);
    }
  } else if (input.wasPressed(' ')) {
    // Space without the ball: call the nearest teammate to press.
    switchToNearest(world);
  }

  // Everyone else plays their own game.
  for (const p of world.players) {
    if (p === me) continue;
    const decision = decideAI(p, world);
    const sprint = p.role !== 'gk' && Math.hypot(decision.dir.x, decision.dir.y) > 0 &&
      Math.hypot(world.ball.x - p.x, world.ball.y - p.y) < 320;
    movePlayer(p, decision.dir, dt, sprint && p.stamina > 20);
    updateStamina(p, sprint, decision.dir.x !== 0 || decision.dir.y !== 0, dt);
    if (world.ball.owner === p) {
      if (decision.shoot) shootAtGoal(world, p, sounds);
      else if (decision.passTo) passTo(world, p, decision.passTo, sounds);
    }
  }

  if (world.ball.owner) {
    dribble(world.ball, world.ball.owner);
  } else {
    const result = stepBall(world.ball, dt, () => {
      if (sounds) sounds.bounce();
    });
    if (result === 'home' || result === 'away') {
      onGoal(world, result, sounds);
      return;
    }
  }
  tryPickup(world);
  trySteals(world, sounds);
}
