// Stadion Senja — everything the eye sees: the stands and their crowd, the
// striped pitch with its markings, the goals, the players, the ball, the
// scoreboard, and the title, goal and full-time screens.

import { VIEW, PITCH, TEAMS } from './config.js';
import { seededRandom } from './config.js';
import { matchMinute } from './world.js';

const CROWD_COLORS = ['#f2e6c9', '#e8b4b8', '#a8c8e8', '#f5d76e', '#c9a0dc', '#9ed6a5', '#f0f0f0', '#e89a7a'];

// The crowd is placed once, from a fixed seed, so every load looks the same.
function makeCrowd(seed) {
  const rnd = seededRandom(seed);
  const dots = [];
  for (let i = 0; i < 900; i++) {
    const side = Math.floor(rnd() * 4);
    let x;
    let y;
    if (side === 0) { x = 28 + rnd() * 1224; y = 44 + rnd() * 34; }
    else if (side === 1) { x = 28 + rnd() * 1224; y = 646 + rnd() * 34; }
    else if (side === 2) { x = 28 + rnd() * 30; y = 90 + rnd() * 540; }
    else { x = 1222 + rnd() * 30; y = 90 + rnd() * 540; }
    dots.push({
      x,
      y,
      r: 2.4 + rnd() * 2.2,
      color: CROWD_COLORS[Math.floor(rnd() * CROWD_COLORS.length)],
      phase: rnd() * Math.PI * 2,
    });
  }
  return dots;
}

let crowdCache = null;
function crowd(seed) {
  if (!crowdCache || crowdCache.seed !== seed) {
    crowdCache = { seed, dots: makeCrowd(seed) };
  }
  return crowdCache.dots;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStands(ctx, world, time) {
  ctx.fillStyle = '#123524';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Floodlight glow in the corners.
  const glow = ctx.createRadialGradient(60, 40, 10, 60, 40, 260);
  glow.addColorStop(0, 'rgba(255,244,200,0.20)');
  glow.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 320, 300);
  const glow2 = ctx.createRadialGradient(1220, 40, 10, 1220, 40, 260);
  glow2.addColorStop(0, 'rgba(255,244,200,0.20)');
  glow2.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(960, 0, 320, 300);

  // The crowd, bouncing when a goal goes in.
  for (const d of crowd(world.seed)) {
    const jump = world.crowdExcite > 0 ? Math.abs(Math.sin(time * 9 + d.phase)) * 7 * world.crowdExcite : 0;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y - jump, d.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Advertising boards between the stands and the pitch.
  ctx.fillStyle = '#f4f1e6';
  ctx.fillRect(PITCH.left - 14, PITCH.top - 16, PITCH.right - PITCH.left + 28, 14);
  ctx.fillRect(PITCH.left - 14, PITCH.bottom + 2, PITCH.right - PITCH.left + 28, 14);
  ctx.fillStyle = '#123524';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STADION SENJA  •  KOPI SENJA  •  GARUDA FC  •  SEPAK BOLA ASLI  •  DANAU CERMIN', PITCH.centerX, PITCH.top - 9);
  ctx.fillText('GARUDA MERAH  •  BIRU SAMUDRA  •  LIGA SENJA  •  TIKET DI STADION  •  MAIN BOLA YUK', PITCH.centerX, PITCH.bottom + 9);
}

function drawPitch(ctx) {
  // Mowing stripes.
  const stripes = 12;
  const w = (PITCH.right - PITCH.left) / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(PITCH.left + i * w, PITCH.top, w + 1, PITCH.bottom - PITCH.top);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.centerX, PITCH.top);
  ctx.lineTo(PITCH.centerX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.centerX, PITCH.centerY, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.centerX, PITCH.centerY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [1, -1]) {
    const x0 = side === 1 ? PITCH.left : PITCH.right;
    const dir = side === 1 ? 1 : -1;
    ctx.strokeRect(x0, PITCH.centerY - 132, 148 * dir, 264);
    ctx.strokeRect(x0, PITCH.centerY - 66, 58 * dir, 132);
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(x0 + 108 * dir, PITCH.centerY, 62, side === 1 ? -0.9 : Math.PI - 0.9, side === 1 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(x0 + 108 * dir, PITCH.centerY, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    for (const cy of [PITCH.top, PITCH.bottom]) {
      ctx.beginPath();
      ctx.arc(x0, cy, 18, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  for (const side of [1, -1]) {
    const gx = side === 1 ? PITCH.left : PITCH.right;
    const outer = side === 1 ? gx - 26 : gx;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(outer, PITCH.centerY - PITCH.goalHalf, 26, PITCH.goalHalf * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(outer + i * 5, PITCH.centerY - PITCH.goalHalf);
      ctx.lineTo(outer + i * 5, PITCH.centerY + PITCH.goalHalf);
      ctx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      const y = PITCH.centerY - PITCH.goalHalf + i * (PITCH.goalHalf * 2 / 8);
      ctx.beginPath();
      ctx.moveTo(outer, y);
      ctx.lineTo(outer + 26, y);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(gx, PITCH.centerY - PITCH.goalHalf);
    ctx.lineTo(gx, PITCH.centerY + PITCH.goalHalf);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(gx, PITCH.centerY - PITCH.goalHalf, 6, 0, Math.PI * 2);
    ctx.arc(gx, PITCH.centerY + PITCH.goalHalf, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  // Motion trail when the ball flies.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 420) {
    for (let i = 0; i < ball.trail.length; i++) {
      const t = ball.trail[i];
      ctx.fillStyle = `rgba(255,255,255,${0.05 + (i / ball.trail.length) * 0.16})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y - t.z * 0.9, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const lift = ball.z * 0.9;
  const shadowScale = Math.max(0.4, 1 - ball.z / 260);
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 5, 9 * shadowScale, 3.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const bx = ball.x;
  const by = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9c9c9';
  ctx.lineWidth = 1;
  ctx.stroke();
  // The pentagon, turned by the ball's spin.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(bx, by, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#333333';
  for (const a of [0.6, 2.2, 3.8, 5.2]) {
    ctx.beginPath();
    ctx.arc(bx + Math.cos(a) * 6.4, by + Math.sin(a) * 6.4, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, p, time) {
  const isGk = p.role === 'gk';
  const team = p.team;
  const color = isGk ? team.gkColor : team.color;
  const dark = isGk ? team.gkDark : team.dark;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 9, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // The controlled player gets a gold ring and a marker.
  if (p.controlled) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 30);
    ctx.lineTo(p.x - 7, p.y - 40);
    ctx.lineTo(p.x + 7, p.y - 40);
    ctx.closePath();
    ctx.fill();
  }
  // Body: jersey circle with a darker base ring and trim.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 1, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 1, 13, 0, Math.PI * 2);
  ctx.stroke();
  // Facing tick: where this player is looking.
  const fx = p.face;
  const fy = p.faceY || 0;
  const fl = Math.hypot(fx, fy) || 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 1);
  ctx.lineTo(p.x + (fx / fl) * 11, p.y - 1 + (fy / fl) * 11);
  ctx.stroke();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y - 1);
  // Stamina ring under a sprinting player.
  if (p.controlled && p.stamina < 99) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, p.x - 18, p.y + 20, 36, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = p.stamina > 35 ? '#7be07b' : '#ffb020';
    roundRect(ctx, p.x - 17, p.y + 21, 34 * (p.stamina / 100), 3, 1.5);
    ctx.fill();
  }
}

function drawConfetti(ctx, world) {
  for (const c of world.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawScoreboard(ctx, world) {
  const cx = VIEW.width / 2;
  const minute = world.state === 'title' ? 0 : matchMinute(world);
  const label = world.state === 'over' ? 'FULL TIME' : `${minute}'`;
  ctx.fillStyle = 'rgba(8,20,12,0.88)';
  roundRect(ctx, cx - 215, 10, 430, 56, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, cx - 215, 10, 430, 56, 12);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAMS.home.color;
  ctx.fillText(TEAMS.home.name, cx - 78, 38);
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS.away.color;
  ctx.fillText(TEAMS.away.name, cx + 78, 38);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${world.score.home} – ${world.score.away}`, cx, 38);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(label, cx, 58);
  // Corner labels sit on dark pills so the crowd dots never show through.
  ctx.fillStyle = 'rgba(8,20,12,0.78)';
  roundRect(ctx, 18, 12, 168, 46, 9);
  ctx.fill();
  roundRect(ctx, VIEW.width - 228, 12, 210, 46, 9);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STADION SENJA', 30, 30);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Liga Senja • 5v5', 30, 48);
  ctx.textAlign = 'right';
  const remaining = Math.max(0, 90 - Math.floor(world.elapsed));
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(world.state === 'play' ? `Sisa ${remaining} dtk` : '90 detik • gol terbanyak menang', VIEW.width - 30, 30);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('M: suara • P: jeda', VIEW.width - 30, 48);
}

function drawHints(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('WASD / Panah: gerak   •   Shift: sprint   •   Spasi: tembak   •   Klik: umpan   •   Tab: ganti pemain', VIEW.width / 2, VIEW.height - 12);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(6,24,14,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('STADION SENJA', VIEW.width / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Garuda Merah  vs  Biru Samudra', VIEW.width / 2, 240);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Laga 5 lawan 5 • 90 detik • gol terbanyak menang • tanpa jaringan, langsung main', VIEW.width / 2, 276);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#7be07b';
  ctx.fillText('WASD / Panah bergerak  •  Spasi menembak  •  Klik mengumpan  •  Shift sprint', VIEW.width / 2, 330);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  const pulse = 0.65 + Math.sin(Date.now() / 350) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillText('Tekan SPASI atau KLIK untuk kickoff', VIEW.width / 2, 420);
  ctx.globalAlpha = 1;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText('Kiper bereaksi sendiri • rekan setim membuka ruang • lawan menekan bola', VIEW.width / 2, 460);
}

function drawGoalBanner(ctx, world) {
  const team = world.celebrateTeam;
  const scorer = world.celebrateScorer;
  ctx.fillStyle = 'rgba(6,24,14,0.55)';
  ctx.fillRect(0, 250, VIEW.width, 190);
  ctx.textAlign = 'center';
  ctx.fillStyle = team.color;
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('GOOOL!', VIEW.width / 2, 330);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  const who = scorer ? `No. ${scorer.number} • ${team.full}` : team.full;
  ctx.fillText(`${who}  —  ${world.score.home} : ${world.score.away}`, VIEW.width / 2, 382);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Penonton bersorak — tendangan berikutnya segera dimulai', VIEW.width / 2, 414);
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(6,24,14,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW.width / 2, 200);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.home.name}  ${world.score.home} – ${world.score.away}  ${TEAMS.away.name}`, VIEW.width / 2, 270);
  ctx.font = 'bold 24px system-ui, sans-serif';
  let verdict;
  let color = '#ffffff';
  if (world.score.home > world.score.away) {
    verdict = 'Garuda Merah MENANG! Terima kasih sudah main.';
    color = '#7be07b';
  } else if (world.score.home < world.score.away) {
    verdict = 'Biru Samudra menang — coba lagi, balas dendam menanti.';
    color = '#8fb8ff';
  } else {
    verdict = 'Seri! Laga yang ketat sampai peluit akhir.';
    color = '#ffd23f';
  }
  ctx.fillStyle = color;
  ctx.fillText(verdict, VIEW.width / 2, 322);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const pulse = 0.65 + Math.sin(Date.now() / 350) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillText('Tekan R untuk main lagi', VIEW.width / 2, 400);
  ctx.globalAlpha = 1;
}

export function render(ctx, world, time) {
  drawStands(ctx, world, time);
  drawPitch(ctx);
  drawGoals(ctx);
  // Players behind the ball are drawn first so the ball reads on top.
  const ordered = [...world.players].sort((a, b) => a.y - b.y);
  for (const p of ordered) drawPlayer(ctx, p, time);
  drawBall(ctx, world.ball);
  drawConfetti(ctx, world);
  drawScoreboard(ctx, world);
  if (world.state === 'play' || world.state === 'celebrate') drawHints(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'celebrate') drawGoalBanner(ctx, world);
  if (world.state === 'over') drawFullTime(ctx, world);
  if (world.paused && world.state === 'play') {
    ctx.fillStyle = 'rgba(6,24,14,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JEDA — tekan P untuk lanjut', VIEW.width / 2, VIEW.height / 2);
  }
}
