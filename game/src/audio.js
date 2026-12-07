// All sound is synthesized live with WebAudio — no audio files, no network.
// Whistle, kick thump, crowd cheer and a goal horn, each built from oscillators
// and filtered noise. Safe to call before any user gesture: the context is
// created lazily and every call is guarded.

let ctx = null;
let crowdGain = null;
let muted = false;

function ensureCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    // A low bed of crowd murmur that swells on goals.
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.0;
    crowdGain.connect(ctx.destination);
    const noise = ctx.createBufferSource();
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buf;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 500;
    filter.Q.value = 0.6;
    noise.connect(filter);
    filter.connect(crowdGain);
    noise.start();
  } catch {
    ctx = null;
  }
  return ctx;
}

export function unlockAudio() {
  const c = ensureCtx();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
  if (crowdGain && ctx) crowdGain.gain.linearRampToValueAtTime(0.015, ctx.currentTime + 0.5);
}

export function toggleMute() {
  muted = !muted;
  if (crowdGain && ctx) crowdGain.gain.value = muted ? 0 : 0.015;
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  try {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  } catch { /* audio is decoration, never fatal */ }
}

function noiseBurst(dur, vol, freq) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  try {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    src.start();
  } catch { /* audio is decoration, never fatal */ }
}

// A short thump when a foot meets the ball; pitch rises with shot power.
export function playKick(power = 0.5) {
  tone(150 + power * 90, 0.09, 'sine', 0.5);
  noiseBurst(0.05, 0.25, 900);
}

// Two-tone referee whistle.
export function playWhistle(long = false) {
  tone(2350, long ? 0.7 : 0.22, 'square', 0.12);
  setTimeout(() => tone(2350, long ? 0.7 : 0.22, 'square', 0.12), long ? 750 : 260);
}

// The crowd erupts: a swell of noise plus a rising horn.
export function playGoalCheer() {
  if (muted) return;
  const c = ensureCtx();
  if (!c || !crowdGain) return;
  try {
    crowdGain.gain.cancelScheduledValues(c.currentTime);
    crowdGain.gain.setValueAtTime(crowdGain.gain.value, c.currentTime);
    crowdGain.gain.linearRampToValueAtTime(0.22, c.currentTime + 0.25);
    crowdGain.gain.linearRampToValueAtTime(0.015, c.currentTime + 3.2);
  } catch { /* ignore */ }
  noiseBurst(1.4, 0.5, 700);
  tone(392, 0.9, 'sawtooth', 0.07, 523);
  tone(523, 0.9, 'sawtooth', 0.06, 659);
}

// A soft tick when the ball is passed between teammates.
export function playPass() {
  tone(520, 0.06, 'triangle', 0.22, 760);
}
