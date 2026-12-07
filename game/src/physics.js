// Movement, ball physics and goal detection. No game rules live here —
// just bodies moving, colliding and crossing lines, driven by dt seconds.

import { BALL, PITCH, PLAYER, clamp } from './config.js';

export function makePlayer(team, role, x, y, number, formationIndex) {
  return {
    team, role, number, formationIndex,
    x, y, vx: 0, vy: 0,
    stamina: PLAYER.staminaMax,
    hasBall: false,
    kickCooldown: 0,
    homeX: x, homeY: y,
  };
}

export function makeBall(x, y) {
  return { x, y, vx: 0, vy: 0, z: 0, vz: 0, lastTouch: null, spin: 0 };
}

// Accelerate a player toward a desired velocity, with a sprint stamina cost.
// Returns true while sprinting.
export function movePlayer(p, dirX, dirY, wantSprint, dt) {
  const sprinting = wantSprint && p.stamina > 1 && (dirX !== 0 || dirY !== 0);
  const speed = sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  if (sprinting) p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
  else p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);
  const tx = dirX * speed;
  const ty = dirY * speed;
  const k = Math.min(1, (PLAYER.accel / speed) * dt);
  p.vx += (tx - p.vx) * k;
  p.vy += (ty - p.vy) * k;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.kickCooldown = Math.max(0, p.kickCooldown - dt);
  keepOnPitch(p);
  return sprinting;
}

function keepOnPitch(p) {
  const m = PITCH.margin;
  const left = m - 8, right = PITCH.width - m + 8;
  const top = m - 8, bottom = PITCH.height - m + 8;
  // Players may step a little past the touchline, but never into the stands.
  p.x = clamp(p.x, left - 14, right + 14);
  p.y = clamp(p.y, top - 14, bottom + 14);
}

// The ball rolls with friction, bounces off the touchlines and goal frames,
// and can be lofted (z) by a hard shot, falling back under gravity.
export function stepBall(ball, dt) {
  const m = PITCH.margin;
  const left = m, right = PITCH.width - m;
  const top = m, bottom = PITCH.height - m;
  const goalTop = PITCH.height / 2 - PITCH.goalWidth / 2;
  const goalBottom = PITCH.height / 2 + PITCH.goalWidth / 2;

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const fr = Math.pow(BALL.friction, dt * 60);
  ball.vx *= fr;
  ball.vy *= fr;
  ball.spin *= fr;

  // Loft: a shot rises, then gravity brings it down.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 520 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }

  const inGoalMouth = ball.y > goalTop && ball.y < goalBottom;
  // Behind the goal line: inside the goal mouth it may cross into the net;
  // anywhere else the touchline bounces it back.
  if (ball.x - BALL.radius < left && !inGoalMouth) {
    ball.x = left + BALL.radius;
    ball.vx = Math.abs(ball.vx) * 0.62;
  }
  if (ball.x + BALL.radius > right && !inGoalMouth) {
    ball.x = right - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * 0.62;
  }
  if (ball.y - BALL.radius < top) {
    ball.y = top + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.62;
  }
  if (ball.y + BALL.radius > bottom) {
    ball.y = bottom - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.62;
  }
  // Goal posts: small circles at the mouth corners bounce the ball.
  for (const py of [goalTop, goalBottom]) {
    for (const px of [left, right]) {
      const dx = ball.x - px, dy = ball.y - py;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < BALL.radius + 5) {
        const nx = dx / d, ny = dy / d;
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 2 * dot * nx;
          ball.vy -= 2 * dot * ny;
          ball.vx *= 0.8; ball.vy *= 0.8;
        }
        ball.x = px + nx * (BALL.radius + 5);
        ball.y = py + ny * (BALL.radius + 5);
      }
    }
  }
}

// A player traps a slow ball at their feet; returns true when a touch happened.
export function trapBall(player, ball) {
  if (ball.z > 26) return false; // a lofted ball sails over a foot
  const d = Math.hypot(ball.x - player.x, ball.y - player.y);
  if (d > PLAYER.radius + BALL.radius + 2) return false;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 430 && player.kickCooldown <= 0) {
    // A hard ball is blocked, not trapped: it deflects away.
    const nx = (ball.x - player.x) / (d || 1);
    const ny = (ball.y - player.y) / (d || 1);
    ball.vx = nx * speed * 0.35;
    ball.vy = ny * speed * 0.35;
    player.kickCooldown = 0.35;
    return true;
  }
  if (speed < BALL.dribbleSpeed) {
    ball.vx = player.vx * 0.92;
    ball.vy = player.vy * 0.92;
    ball.lastTouch = player;
    return true;
  }
  return false;
}

// Kick the ball from a player toward a target point. `loft` lifts a shot.
export function kickBall(player, ball, tx, ty, power, loft = 0) {
  const dx = tx - player.x, dy = ty - player.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = Math.min(BALL.maxSpeed, power);
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = loft;
  ball.z = Math.max(ball.z, 0);
  ball.lastTouch = player;
  player.kickCooldown = 0.28;
}

// Which goal, if any, has the ball fully crossed? 'left' | 'right' | null.
export function crossedGoalLine(ball) {
  const m = PITCH.margin;
  const goalTop = PITCH.height / 2 - PITCH.goalWidth / 2;
  const goalBottom = PITCH.height / 2 + PITCH.goalWidth / 2;
  if (ball.y < goalTop || ball.y > goalBottom) return null;
  if (ball.x < m - PITCH.goalDepth + 4) return 'left';
  if (ball.x > PITCH.width - m + PITCH.goalDepth - 4) return 'right';
  return null;
}

// Push overlapping players apart so the pack never stacks into one dot.
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER.radius * 2 - 4;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d, ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }
}
