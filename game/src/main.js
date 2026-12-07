// Bootstrap and the game loop. Also the scripted states used for the entry's
// screenshots: ?shot=start shows the title screen, ?shot=play a mid-match
// moment, ?shot=goal the moment a goal goes in, ?shot=end the full-time
// screen. Each is a fixed setup of the same live match — the game itself
// keeps running behind them.

import { FOXES, PITCH } from './config.js';
import { createInput } from './input.js';
import { createMatch, startMatch, updateMatch } from './match.js';
import { drawBall, drawCrowd, drawFullTime, drawGoalBanner, drawPaused, drawPitch, drawPlayers, drawScoreboard, drawTitleScreen } from './render.js';
import { toggleMute, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '20261207');

const match = createMatch(seed);

function applyShotState() {
  if (!shot) return;
  const m = PITCH.margin;
  if (shot === 'start') {
    match.phase = 'title';
  } else if (shot === 'play') {
    startMatch(match);
    match.score = { foxes: 1, herons: 0 };
    match.clock = 72; // 01:12 left
    match.ball.x = PITCH.width / 2 + 60;
    match.ball.y = PITCH.height / 2 - 40;
    match.ball.vx = 260;
    match.ball.vy = 90;
    match.ball.lastTouch = match.controlled;
    match.controlled.x = match.ball.x - 30;
    match.controlled.y = match.ball.y + 18;
    const fwd = match.foxes.find((p) => p.role === 'forward');
    if (fwd) { fwd.x = PITCH.width - m - 190; fwd.y = PITCH.height / 2 + 60; }
    const foe = match.herons.find((p) => p.role === 'defender');
    if (foe) { foe.x = PITCH.width / 2 + 130; foe.y = PITCH.height / 2 + 30; }
  } else if (shot === 'goal') {
    startMatch(match);
    match.score = { foxes: 2, herons: 1 };
    match.clock = 41;
    match.ball.x = PITCH.width - m + 6;
    match.ball.y = PITCH.height / 2 - 12;
    match.ball.vx = 60;
    match.ball.vy = 0;
    match.phase = 'goal';
    match.goalTimer = 2.2;
    match.goalScorer = FOXES.name;
    match.excitement = 1;
  } else if (shot === 'end') {
    startMatch(match);
    match.score = { foxes: 3, herons: 2 };
    match.clock = 0;
    match.phase = 'fulltime';
    match.excitement = 0.9;
  }
}

applyShotState();

function render() {
  ctx.clearRect(0, 0, PITCH.width, PITCH.height);
  drawPitch(ctx, match.time);
  drawCrowd(ctx, match.excitement, match.time);
  drawPlayers(ctx, [...match.foxes, ...match.herons], match.controlled, match.time);
  drawBall(ctx, match.ball);
  drawScoreboard(ctx, match.score.foxes, match.score.herons, match.clock, match.phase);
  if (match.phase === 'title') drawTitleScreen(ctx, match.time);
  else if (match.phase === 'goal') drawGoalBanner(ctx, match.goalScorer, match.score.foxes, match.score.herons);
  else if (match.phase === 'fulltime') drawFullTime(ctx, match.score.foxes, match.score.herons);
  else if (match.paused) drawPaused(ctx);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // Scripted screenshot states stay put: the shot modes are stills of the
  // game, so the loop renders them without advancing the match.
  if (!shot) {
    updateMatch(match, input, dt);
    if (input.mutePressed()) toggleMute();
    input.endFrame();
  } else {
    match.time += dt;
    match.excitement = shot === 'goal' || shot === 'end' ? 0.9 : match.excitement;
  }
  render();
  requestAnimationFrame(frame);
}

window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });
document.getElementById('start-btn').addEventListener('click', () => {
  unlockAudio();
  if (match.phase === 'title' || match.phase === 'fulltime') startMatch(match);
});
requestAnimationFrame(frame);

// Expose the match for debugging in the console; the game never needs it.
window.__harbourCup = match;
