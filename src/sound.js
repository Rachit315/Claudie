// Tiny synthesized UI sounds (Web Audio) — no audio files to load.
// The context is created lazily on the first user gesture, as browsers require.

let ctx;
let master;
let bornAt = 0;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC({ latencyHint: 'interactive' });
    // one bus for every sound, with a gentle limiter so stacked pops never clip
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 6;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    master = ctx.createGain();
    master.gain.value = 1;
    master.connect(limiter).connect(ctx.destination);
    bornAt = performance.now();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Earliest safe start time. A brand-new context (and the OS audio device
 *  behind it) needs a moment before its first samples are actually heard —
 *  without this, a short sound played on the very first click is swallowed. */
function startTime(ac) {
  const age = (performance.now() - bornAt) / 1000;
  return ac.currentTime + Math.max(0.005, 0.12 - age);
}

/**
 * Call on the first user interaction anywhere: creates and wakes the audio
 * context silently, so the first real sound plays instantly and in full.
 */
export function unlockAudio() {
  const ac = audio();
  if (!ac) return;
  const buffer = ac.createBuffer(1, 1, ac.sampleRate); // one silent sample
  const src = ac.createBufferSource();
  src.buffer = buffer;
  src.connect(master);
  src.start();
}

function blip(ac, { at, type = 'sine', from, to, peak, attack = 0.012, length, glide = 'exp' }) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  if (glide === 'exp') osc.frequency.exponentialRampToValueAtTime(to, at + length * 0.6);
  else osc.frequency.linearRampToValueAtTime(to, at + length * 0.6);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(master);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

/**
 * The mascot's hop: a rising "boing" on take-off and a soft thud on landing.
 * `landAt` (seconds) lines the thud up with the animation's touchdown.
 * Pitch drifts a little each time so repeated clicks never sound copy-pasted.
 */
export function playHop({ landAt = 0.3 } = {}) {
  const ac = audio();
  if (!ac) return;
  const t = startTime(ac);
  const p = 0.94 + Math.random() * 0.14;
  // take-off: a springy upward sweep with a quieter octave on top
  blip(ac, { at: t, type: 'triangle', from: 300 * p, to: 820 * p, peak: 0.16, length: 0.2 });
  blip(ac, { at: t + 0.01, type: 'sine', from: 600 * p, to: 1640 * p, peak: 0.04, length: 0.16 });
  // landing: a short, low, rounded thud
  blip(ac, { at: t + landAt, type: 'sine', from: 190 * p, to: 90, peak: 0.14, attack: 0.004, length: 0.11 });
}

/**
 * Copy confirmation: a bubble "pop" — a fast downward pitch drop with a
 * crisp click on the front. Short (~0.13s) so rapid copies don't pile up,
 * loud enough to be heard on laptop speakers.
 */
export function playCopy() {
  const ac = audio();
  if (!ac) return;
  const t = startTime(ac);
  const p = 0.95 + Math.random() * 0.1; // slight variation per copy

  // body: the pop itself
  const osc = ac.createOscillator();
  const body = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1150 * p, t);
  osc.frequency.exponentialRampToValueAtTime(330 * p, t + 0.07);
  body.gain.setValueAtTime(0.0001, t);
  body.gain.exponentialRampToValueAtTime(0.5, t + 0.003);
  body.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
  osc.connect(body).connect(master);
  osc.start(t);
  osc.stop(t + 0.15);

  // transient: a few ms of band-passed noise gives the pop its "snap"
  const len = Math.floor(ac.sampleRate * 0.012);
  const noise = ac.createBuffer(1, len, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = noise;
  const band = ac.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 2600 * p;
  band.Q.value = 0.9;
  const click = ac.createGain();
  click.gain.value = 0.35;
  src.connect(band).connect(click).connect(master);
  src.start(t);
}

/**
 * Hover: a soft, very short tick — present but never in the way.
 * Rate-limited so sweeping the mouse across the grid doesn't turn into a buzz,
 * and silent until the page has had a click (browsers block audio before that).
 */
let lastHover = 0;
export function playHover() {
  if (!ctx || ctx.state !== 'running') return; // never create audio from a hover
  const now = performance.now();
  if (now - lastHover < 55) return;
  lastHover = now;
  const t = ctx.currentTime + 0.002;
  const p = 0.97 + Math.random() * 0.06;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1500 * p, t);
  osc.frequency.exponentialRampToValueAtTime(1150 * p, t + 0.03);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.09, t + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + 0.06);
}
