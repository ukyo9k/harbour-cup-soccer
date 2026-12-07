// Ember Foxes vs Azure Herons — shared constants for the whole game.
// One file, one job: every number the other modules agree on lives here.

export const PITCH = {
  width: 960,
  height: 600,
  margin: 46, // grass border around the marked pitch
  goalDepth: 26,
  goalWidth: 150,
};

export const MATCH_SECONDS = 120; // a 2:00 match
export const TEAM_SIZE = 5; // 1 keeper + 4 outfield, per side

export const FOXES = {
  name: 'Ember Foxes',
  short: 'FOX',
  kit: '#e8632c', // ember orange shirts
  trim: '#ffd166', // amber trim
  socks: '#7c2d12',
  attackDir: 1, // attacks the right-hand goal
};

export const HERONS = {
  name: 'Azure Herons',
  short: 'HER',
  kit: '#2563eb', // heron blue shirts
  trim: '#7dd3fc', // sky trim
  socks: '#1e3a8a',
  attackDir: -1, // attacks the left-hand goal
};

export const BALL = {
  radius: 8,
  friction: 0.985, // per frame at 60fps, scaled by dt in physics
  maxSpeed: 780,
  dribbleSpeed: 250,
};

export const PLAYER = {
  radius: 15,
  walkSpeed: 205,
  sprintSpeed: 285,
  accel: 1500,
  staminaMax: 100,
  sprintDrain: 34, // per second while sprinting
  staminaRegen: 22, // per second while not sprinting
  kickPower: 620,
  passPower: 430,
  shootPower: 760,
};

// Formation spots, as fractions of the pitch (x along the attack, y across).
// Each side mirrors the other; the keeper stays home, the rest push with the ball.
export const FORMATION = [
  { x: 0.06, y: 0.5, role: 'keeper' },
  { x: 0.28, y: 0.22, role: 'defender' },
  { x: 0.28, y: 0.78, role: 'defender' },
  { x: 0.52, y: 0.38, role: 'midfield' },
  { x: 0.52, y: 0.62, role: 'forward' },
];

// A tiny deterministic RNG so scripted screenshot states render the same every time.
export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
