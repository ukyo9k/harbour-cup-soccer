// Team AI: where each player runs when the human is not driving them.
// Teammates hold a formation that slides toward the ball; the nearest
// outfield player presses the ball carrier, the rest mark space; keepers
// guard their line and clear danger. All decisions are local and cheap.

import { FORMATION, PITCH, PLAYER, clamp, dist } from './config.js';
import { kickBall, movePlayer } from './physics.js';

// Where a formation spot sits on the pitch for a team attacking `dir`.
// `index` is the player's slot in FORMATION (two defenders share a role but
// never a spot).
export function formationSpot(team, index, ballX) {
  const f = FORMATION[index] || FORMATION[0];
  const m = PITCH.margin;
  const w = PITCH.width - m * 2;
  const h = PITCH.height - m * 2;
  // Attacking direction flips the x axis; the whole shape leans toward the ball.
  const lean = (ballX - PITCH.width / 2) * 0.22;
  const x = team.attackDir === 1
    ? m + f.x * w + lean
    : PITCH.width - m - f.x * w + lean;
  const y = m + f.y * h;
  return { x: clamp(x, m + 10, PITCH.width - m - 10), y };
}

function nearestTo(players, x, y) {
  let best = null, bestD = Infinity;
  for (const p of players) {
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function steerToward(p, tx, ty, dt, sprint) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { movePlayer(p, 0, 0, false, dt); return; }
  movePlayer(p, dx / d, dy / d, sprint, dt);
}

// The goal a team defends: the one behind its own keeper.
function ownGoalX(team) {
  return team.attackDir === 1 ? PITCH.margin : PITCH.width - PITCH.margin;
}
function attackGoalX(team) {
  return team.attackDir === 1 ? PITCH.width - PITCH.margin : PITCH.margin;
}

// With the ball: shoot when close to goal, else sometimes pass to a mate.
function maybeShootOrPass(p, ball, mates, rng) {
  if (p.kickCooldown > 0) return;
  const team = p.team;
  const goalX = attackGoalX(team);
  const goalY = PITCH.height / 2;
  const goalDist = dist(p.x, p.y, goalX, goalY);
  if (goalDist < 250 && Math.abs(p.y - goalY) < 160) {
    const aimY = goalY + (rng() - 0.5) * 90;
    kickBall(p, ball, goalX, aimY, 720, 110);
    return;
  }
  if (rng() < 0.35) {
    const open = mates.filter((m) => m !== p && m.role !== 'keeper');
    const mate = open[Math.floor(rng() * open.length)];
    if (mate) kickBall(p, ball, mate.x, mate.y, 430, 0);
  }
}

// Drive one AI player for a frame.
// `mates` is the player's own team, `controlled` the human's Foxes player,
// `ball` the shared ball, `rng` a seeded random source.
export function driveAi(p, mates, controlled, ball, dt, rng) {
  const team = p.team;
  const myGoalX = ownGoalX(team);
  const theirGoalX = attackGoalX(team);
  const ballDist = dist(p.x, p.y, ball.x, ball.y);
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const iHaveIt = ball.lastTouch === p && ballSpeed < 260;

  if (p.role === 'keeper') {
    // Guard the mouth: shuffle along the line tracking the ball, rush out
    // only when it is close and slow.
    const goalY = PITCH.height / 2;
    const targetY = goalY + (ball.y - goalY) * 0.42;
    const targetX = myGoalX + (team.attackDir === 1 ? 26 : -26);
    if (ballDist < 150 && ballSpeed < 500 && Math.abs(ball.x - myGoalX) < 260) {
      steerToward(p, ball.x, ball.y, dt, true);
      if (ballDist < PLAYER.radius + 14 && p.kickCooldown <= 0) {
        kickBall(p, ball, theirGoalX, PITCH.height / 2 + (rng() - 0.5) * 220, 640, 60);
      }
    } else {
      steerToward(p, targetX, targetY, dt, false);
    }
    return;
  }

  if (iHaveIt) {
    // Dribble upfield, looking for a shot or a pass.
    const upX = p.x + team.attackDir * 60;
    steerToward(p, upX, PITCH.height / 2 + (p.homeY - PITCH.height / 2) * 0.4, dt, false);
    maybeShootOrPass(p, ball, mates, rng);
    return;
  }

  // Nobody on my team has it: press or hold shape.
  const outfield = mates.filter((m) => m.role !== 'keeper');
  const presser = nearestTo(outfield, ball.x, ball.y);
  if (presser === p) {
    // Closest outfield player presses the ball carrier.
    steerToward(p, ball.x, ball.y, dt, ballDist > 120);
    if (ballDist < PLAYER.radius + 12 && p.kickCooldown <= 0
      && ball.lastTouch && ball.lastTouch.team !== p.team) {
      // Tackle: poke the ball loose upfield.
      kickBall(p, ball, theirGoalX, PITCH.height / 2 + (rng() - 0.5) * 160, 380, 0);
    }
  } else {
    // Everyone else: hold the formation, shifted toward the ball, pushing
    // up when their team has possession.
    const spot = formationSpot(team, p.formationIndex, ball.x);
    const hasIt = ball.lastTouch && ball.lastTouch.team === p.team;
    const push = hasIt ? team.attackDir * 46 : 0;
    steerToward(p, spot.x + push, spot.y, dt, false);
  }
}
