// The match itself: state machine, kickoffs, scoring, the clock, and the
// human player's actions. Physics and AI live in their own modules; this one
// decides what a goal means and when the match is over.

import {
  BALL, FOXES, FORMATION, HERONS, MATCH_SECONDS, PITCH, PLAYER,
  TEAM_SIZE, dist, makeRng,
} from './config.js';
import { driveAi, formationSpot } from './ai.js';
import { crossedGoalLine, kickBall, makeBall, makePlayer, movePlayer, separatePlayers, stepBall, trapBall } from './physics.js';
import { playGoalCheer, playKick, playPass, playWhistle } from './audio.js';

export function createMatch(seed = 20261207) {
  const rng = makeRng(seed);
  const match = {
    phase: 'title', // title | play | goal | fulltime
    paused: false,
    score: { foxes: 0, herons: 0 },
    clock: MATCH_SECONDS,
    goalTimer: 0,
    goalScorer: null,
    excitement: 0,
    time: 0,
    ball: makeBall(PITCH.width / 2, PITCH.height / 2),
    foxes: [],
    herons: [],
    controlled: null,
    rng,
  };
  resetTeams(match, false);
  return match;
}

function buildTeam(teamDef, attackingRight) {
  const players = [];
  for (let i = 0; i < TEAM_SIZE; i++) {
    const f = FORMATION[i];
    const spot = formationSpot(teamDef, i, PITCH.width / 2);
    players.push(makePlayer(teamDef, f.role, spot.x, spot.y, [1, 4, 5, 8, 10][i], i));
  }
  return players;
}

function resetTeams(match, kickoffForFoxes) {
  match.foxes = buildTeam(FOXES, true);
  match.herons = buildTeam(HERONS, false);
  for (const p of [...match.foxes, ...match.herons]) {
    p.vx = 0; p.vy = 0;
    p.stamina = PLAYER.staminaMax;
    p.kickCooldown = 0;
  }
  // Kickoff: the ball at the centre spot, two forwards flanking it.
  match.ball = makeBall(PITCH.width / 2, PITCH.height / 2);
  const kickoffTeam = kickoffForFoxes ? match.foxes : match.herons;
  const fwd = kickoffTeam.find((p) => p.role === 'forward');
  const mid = kickoffTeam.find((p) => p.role === 'midfield');
  if (fwd) { fwd.x = PITCH.width / 2 - 40; fwd.y = PITCH.height / 2 - 24; }
  if (mid) { mid.x = PITCH.width / 2 - 40; mid.y = PITCH.height / 2 + 24; }
  match.controlled = match.foxes.find((p) => p.role === 'midfield') || match.foxes[0];
  match.ball.lastTouch = null;
}

export function startMatch(match) {
  match.score = { foxes: 0, herons: 0 };
  match.clock = MATCH_SECONDS;
  match.phase = 'play';
  match.paused = false;
  match.excitement = 0;
  resetTeams(match, true);
  playWhistle();
}

function celebrateGoal(match, scoringTeam) {
  match.phase = 'goal';
  match.goalTimer = 2.6;
  match.goalScorer = scoringTeam.name;
  match.excitement = 1;
  playGoalCheer();
  playWhistle();
}

function resumeAfterGoal(match) {
  // The conceding team kicks off.
  const concededFoxes = match.goalScorer === HERONS.name;
  resetTeams(match, concededFoxes);
  match.phase = 'play';
  playWhistle();
}

function endMatch(match) {
  match.phase = 'fulltime';
  match.excitement = match.score.foxes > match.score.herons ? 0.9 : 0.25;
  playWhistle(true);
}

// The human's controlled player is whoever on the Foxes is nearest the ball
// among outfield players (the keeper is never handed to the human).
function pickControlled(match) {
  const outfield = match.foxes.filter((p) => p.role !== 'keeper');
  let best = outfield[0], bestD = Infinity;
  for (const p of outfield) {
    const d = dist(p.x, p.y, match.ball.x, match.ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  match.controlled = best;
}

// Human actions: Space shoots at the Herons' goal, F or a mouse click passes
// toward the click (or shoots when the click is close to the goal).
function humanActions(match, input, dt) {
  const c = match.controlled;
  const ball = match.ball;
  if (!c) return;
  const nearBall = dist(c.x, c.y, ball.x, ball.y) < PLAYER.radius + BALL.radius + 14
    && ball.z < 26 && Math.hypot(ball.vx, ball.vy) < 430;
  const goalX = PITCH.width - PITCH.margin;
  const goalY = PITCH.height / 2;

  if (input.shootPressed() && nearBall && c.kickCooldown <= 0) {
    const aimY = goalY + (match.rng() - 0.5) * 70;
    kickBall(c, ball, goalX, aimY, PLAYER.shootPower, 120);
    playKick(1);
  } else if (input.passPressed() && nearBall && c.kickCooldown <= 0) {
    passToBestMate(match, c);
  } else if (input.mouse.clicked && nearBall && c.kickCooldown <= 0) {
    const mx = input.mouse.clickX, my = input.mouse.clickY;
    const clickNearGoal = dist(mx, my, goalX, goalY) < 190;
    if (clickNearGoal) {
      kickBall(c, ball, goalX, my, PLAYER.shootPower, 110);
      playKick(1);
    } else {
      // Pass toward the click: lead the nearest mate in that direction.
      const mates = match.foxes.filter((m) => m !== c && m.role !== 'keeper');
      let best = null, bestScore = Infinity;
      for (const m of mates) {
        const s = dist(m.x, m.y, mx, my) - dist(m.x, m.y, c.x, c.y) * 0.15;
        if (s < bestScore) { bestScore = s; best = m; }
      }
      if (best) {
        kickBall(c, ball, best.x + best.vx * 0.25, best.y + best.vy * 0.25, PLAYER.passPower, 0);
        playPass();
      }
    }
  }
  void dt;
}

function passToBestMate(match, c) {
  const mates = match.foxes.filter((m) => m !== c && m.role !== 'keeper');
  // Prefer a mate ahead of the ball, with space around them.
  let best = null, bestScore = -Infinity;
  for (const m of mates) {
    const ahead = (m.x - match.ball.x) * FOXES.attackDir;
    let nearestFoe = Infinity;
    for (const f of match.herons) nearestFoe = Math.min(nearestFoe, dist(m.x, m.y, f.x, f.y));
    const score = ahead * 0.8 + nearestFoe * 0.6 - dist(m.x, m.y, c.x, c.y) * 0.2;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  if (best) {
    kickBall(c, match.ball, best.x + best.vx * 0.25, best.y + best.vy * 0.25, PLAYER.passPower, 0);
    playPass();
  }
}

export function updateMatch(match, input, dt) {
  match.time += dt;
  match.excitement = Math.max(0, match.excitement - dt * 0.35);

  if (match.phase === 'title') {
    if (input.restartPressed() || input.mouse.clicked || input.anyKeyPressed()) startMatch(match);
    idleDrift(match, dt);
    return;
  }
  if (match.phase === 'fulltime') {
    if (input.restartPressed()) startMatch(match);
    idleDrift(match, dt);
    return;
  }
  if (input.pausePressed() && match.phase === 'play') {
    match.paused = !match.paused;
  }
  if (match.paused) return;

  if (match.phase === 'goal') {
    match.goalTimer -= dt;
    stepBall(match.ball, dt);
    idleDrift(match, dt);
    if (match.goalTimer <= 0) resumeAfterGoal(match);
    return;
  }

  // Playing: the clock runs, the human drives, the AI drives everyone else.
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    endMatch(match);
    return;
  }

  const mv = input.moveVector();
  const c = match.controlled;
  if (c) movePlayer(c, mv.x, mv.y, input.sprinting(), dt);
  humanActions(match, input, dt);

  for (const p of match.herons) driveAi(p, match.herons, match.controlled, match.ball, dt, match.rng);
  for (const p of match.foxes) {
    if (p !== match.controlled) driveAi(p, match.foxes, match.controlled, match.ball, dt, match.rng);
  }

  // The ball: trap checks for every player, then roll.
  const all = [...match.foxes, ...match.herons];
  for (const p of all) trapBall(p, match.ball);
  stepBall(match.ball, dt);
  separatePlayers(all);
  pickControlled(match);

  // Goal?
  const crossed = crossedGoalLine(match.ball);
  if (crossed === 'right') {
    match.score.foxes += 1;
    celebrateGoal(match, FOXES);
  } else if (crossed === 'left') {
    match.score.herons += 1;
    celebrateGoal(match, HERONS);
  }

  // Ball spin for the renderer's rotation.
  match.ball.spin += Math.hypot(match.ball.vx, match.ball.vy) * dt * 0.002;
}

// While no match is running, players hold their shape and the ball rests.
function idleDrift(match, dt) {
  const all = [...match.foxes, ...match.herons];
  for (const p of all) {
    const spot = formationSpot(p.team, p.formationIndex, PITCH.width / 2);
    const dx = spot.x - p.x, dy = spot.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 2) movePlayer(p, dx / d, dy / d, false, dt);
    else { p.vx *= 0.9; p.vy *= 0.9; }
  }
  stepBall(match.ball, dt);
}
