// All drawing: the pitch, the stands and crowd, the teams, the ball and the
// scoreboard, plus the title, goal and full-time screens. Canvas 2D only,
// everything drawn from data — no images, no fonts fetched from anywhere.

import { BALL, FOXES, HERONS, PITCH, PLAYER } from './config.js';

const GRASS_A = '#3f9e4d';
const GRASS_B = '#379145';
const LINE = 'rgba(255,255,255,0.85)';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPitch(ctx, time) {
  const m = PITCH.margin;
  const w = PITCH.width - m * 2;
  const h = PITCH.height - m * 2;

  // Surround: dark apron, then the striped grass.
  ctx.fillStyle = '#1d5c2e';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? GRASS_A : GRASS_B;
    ctx.fillRect(m + (i * w) / stripes, m, w / stripes + 1, h);
  }

  // Marked areas: boundary, halfway line, centre circle and spot, boxes, arcs.
  ctx.strokeStyle = LINE;
  ctx.fillStyle = LINE;
  ctx.lineWidth = 3;
  ctx.strokeRect(m, m, w, h);
  ctx.beginPath();
  ctx.moveTo(PITCH.width / 2, m);
  ctx.lineTo(PITCH.width / 2, PITCH.height - m);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.width / 2, PITCH.height / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.width / 2, PITCH.height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    const gx = side === -1 ? m : PITCH.width - m;
    const dir = -side;
    // Penalty box and six-yard box.
    ctx.strokeRect(side === -1 ? m : PITCH.width - m - 108, PITCH.height / 2 - 132, 108, 264);
    ctx.strokeRect(side === -1 ? m : PITCH.width - m - 48, PITCH.height / 2 - 78, 48, 156);
    // Penalty spot and arc.
    ctx.beginPath();
    ctx.arc(gx + dir * 76, PITCH.height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * 76, PITCH.height / 2, 62, side === -1 ? -Math.PI / 3 : Math.PI * 2 / 3, side === -1 ? Math.PI / 3 : Math.PI * 4 / 3);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [m, PITCH.height - m]) {
      ctx.beginPath();
      ctx.arc(gx, cy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Goals: white frames with a net drawn as a loose grid, set into the apron.
  for (const side of [-1, 1]) {
    const gx = side === -1 ? m - PITCH.goalDepth : PITCH.width - m;
    const gy = PITCH.height / 2 - PITCH.goalWidth / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, gy, PITCH.goalDepth, PITCH.goalWidth);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (i * PITCH.goalDepth) / 5, gy);
      ctx.lineTo(gx + (i * PITCH.goalDepth) / 5, gy + PITCH.goalWidth);
      ctx.stroke();
    }
    for (let j = 1; j < 8; j++) {
      ctx.beginPath();
      ctx.moveTo(gx, gy + (j * PITCH.goalWidth) / 8);
      ctx.lineTo(gx + PITCH.goalDepth, gy + (j * PITCH.goalWidth) / 8);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(gx, gy, PITCH.goalDepth, PITCH.goalWidth);
  }
  void time;
}

// The crowd: rows of coloured dots around the pitch that bounce when excited.
export function drawCrowd(ctx, excitement, time) {
  const m = PITCH.margin;
  const palette = ['#f87171', '#fbbf24', '#60a5fa', '#f472b6', '#a3e635', '#e2e8f0', '#fb923c'];
  ctx.save();
  for (let row = 0; row < 2; row++) {
    for (let side = 0; side < 4; side++) {
      const vertical = side < 2;
      const count = vertical ? 26 : 16;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        let x, y;
        if (side === 0) { x = m + t * (PITCH.width - m * 2); y = 12 + row * 12; }
        else if (side === 1) { x = m + t * (PITCH.width - m * 2); y = PITCH.height - 12 - row * 12; }
        else if (side === 2) { x = 12 + row * 12; y = m + t * (PITCH.height - m * 2); }
        else { x = PITCH.width - 12 - row * 12; y = m + t * (PITCH.height - m * 2); }
        const bounce = excitement > 0.2
          ? Math.abs(Math.sin(time * 9 + i * 1.7 + row)) * 7 * excitement
          : Math.sin(time * 1.4 + i) * 0.8;
        ctx.fillStyle = palette[(i + row * 3 + side) % palette.length];
        ctx.beginPath();
        ctx.arc(x, y - bounce, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawPlayer(ctx, p, isControlled, time) {
  const team = p.team;
  const bob = Math.hypot(p.vx, p.vy) > 30 ? Math.sin(time * 14 + p.number) * 1.5 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER.radius * 0.75, PLAYER.radius * 0.9, PLAYER.radius * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring, pulsing gently.
  if (isControlled) {
    ctx.strokeStyle = `rgba(255,255,255,${0.65 + 0.3 * Math.sin(time * 5)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob * 0.4, PLAYER.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER.radius - 16);
    ctx.lineTo(p.x - 6, p.y - PLAYER.radius - 26);
    ctx.lineTo(p.x + 6, p.y - PLAYER.radius - 26);
    ctx.closePath();
    ctx.fill();
  }
  // Body: kit circle with trim ring, number, and a head dot.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob * 0.4, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob * 0.4, PLAYER.radius - 1.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + bob * 0.4 + 0.5);
  // Stamina bar under the controlled player.
  if (isControlled) {
    const bw = 44;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, p.x - bw / 2, p.y + PLAYER.radius + 8, bw, 6, 3);
    ctx.fill();
    ctx.fillStyle = p.stamina > 30 ? '#4ade80' : '#facc15';
    roundRect(ctx, p.x - bw / 2, p.y + PLAYER.radius + 8, bw * (p.stamina / 100), 6, 3);
    ctx.fill();
  }
}

export function drawBall(ctx, ball) {
  const lift = ball.z * 0.45;
  const scale = 1 + ball.z / 320;
  // Shadow stays on the grass; the ball rises above it.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL.radius * 0.8, BALL.radius * 0.9, BALL.radius * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(ball.x, ball.y - lift);
  ctx.rotate(ball.spin);
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(0, 0, BALL.radius * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, 0, 3.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 6.4 * scale, Math.sin(a) * 6.4 * scale, 1.8 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

// Scoreboard across the top: kits, score, clock, half label.
export function drawScoreboard(ctx, scoreFoxes, scoreHerons, secondsLeft, phase) {
  const cx = PITCH.width / 2;
  const w = 340, h = 44;
  const x = cx - w / 2, y = 8;
  ctx.fillStyle = 'rgba(10,20,14,0.82)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  // Foxes on the left, Herons on the right.
  ctx.fillStyle = FOXES.kit;
  roundRect(ctx, x + 12, y + 11, 34, 22, 5);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText(FOXES.short, x + 29, y + 23);
  ctx.fillStyle = HERONS.kit;
  roundRect(ctx, x + w - 46, y + 11, 34, 22, 5);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText(HERONS.short, x + w - 29, y + 23);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${scoreFoxes}  –  ${scoreHerons}`, cx, y + 22);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = secondsLeft <= 10 && phase === 'play' ? '#f87171' : '#fde68a';
  ctx.textAlign = 'left';
  ctx.fillText(fmtClock(secondsLeft), x + w + 14, y + 23);
}

function banner(ctx, title, sub) {
  const cx = PITCH.width / 2, cy = PITCH.height / 2 - 40;
  ctx.fillStyle = 'rgba(10,20,14,0.78)';
  roundRect(ctx, cx - 260, cy - 64, 520, 128, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  roundRect(ctx, cx - 260, cy - 64, 520, 128, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(title, cx, cy - 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(sub, cx, cy + 34);
}

export function drawTitleScreen(ctx, time) {
  ctx.fillStyle = 'rgba(6,24,12,0.62)';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('HARBOUR CUP', PITCH.width / 2, 168);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Ember Foxes  vs  Azure Herons', PITCH.width / 2, 224);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('You are the Foxes, in orange. Score more than the Herons in 2:00.', PITCH.width / 2, 268);
  ctx.fillText('Move: WASD / arrows      Shoot: Space      Pass: click or F', PITCH.width / 2, 298);
  ctx.fillText('Sprint: hold Shift (drains stamina)      Pause: P      Mute: M', PITCH.width / 2, 326);
  const pulse = 0.6 + 0.4 * Math.sin(time * 4);
  ctx.fillStyle = `rgba(253,230,138,${pulse})`;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to kick off', PITCH.width / 2, 392);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('An original game — no real clubs, no copied art, no network.', PITCH.width / 2, 452);
}

export function drawGoalBanner(ctx, scorerName, scoreFoxes, scoreHerons) {
  banner(ctx, 'GOAL!', `${scorerName}  —  ${FOXES.short} ${scoreFoxes} : ${scoreHerons} ${HERONS.short}`);
}

export function drawFullTime(ctx, scoreFoxes, scoreHerons) {
  ctx.fillStyle = 'rgba(6,24,12,0.66)';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  const result = scoreFoxes > scoreHerons
    ? 'FOXES WIN THE HARBOUR CUP!'
    : scoreFoxes < scoreHerons ? 'HERONS TAKE IT — REMATCH?' : 'A DRAW — HONOURS EVEN';
  banner(ctx, 'FULL TIME', result);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`${FOXES.short} ${scoreFoxes}  –  ${scoreHerons} ${HERONS.short}`, PITCH.width / 2, PITCH.height / 2 + 78);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('Press R or Enter to play again', PITCH.width / 2, PITCH.height / 2 + 128);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6,24,12,0.55)';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('PAUSED', PITCH.width / 2, PITCH.height / 2 - 10);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press P to resume', PITCH.width / 2, PITCH.height / 2 + 30);
}

export function drawPlayers(ctx, players, controlled, time) {
  const sorted = [...players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, p === controlled, time);
}
