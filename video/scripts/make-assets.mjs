#!/usr/bin/env node
/**
 * Builds everything the video reads from public/:
 *   stickers/<id>.svg   straight from the site's sticker catalog (same art as the site)
 *   brands/*.svg        the platform logos the site already ships
 *   claudie.svg         the Claudie mascot mark
 *   sfx/*.wav           every sound effect + the music bed, synthesized here so the
 *                       video has no third-party audio to license
 * (public/claude.svg — the Claude symbol — is fetched once from Wikimedia Commons.)
 */
import { mkdirSync, writeFileSync, copyFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STICKERS } from '../../src/stickers/catalog.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const site = join(root, '..');
for (const d of ['stickers', 'brands', 'sfx']) mkdirSync(join(pub, d), { recursive: true });

/* ---------------------------------------------------------------- images */
for (const s of STICKERS) writeFileSync(join(pub, 'stickers', `${s.id}.svg`), s.svg);
for (const f of readdirSync(join(site, 'src/assets/logos')).filter((f) => f.endsWith('.svg'))) {
  copyFileSync(join(site, 'src/assets/logos', f), join(pub, 'brands', f));
}
writeFileSync(
  join(pub, 'stickers.json'),
  JSON.stringify(STICKERS.map((s) => ({ id: s.id, title: s.title, category: s.category })))
);

/* ----------------------------------------------------------------- audio */
const SR = 44100;
const TAU = Math.PI * 2;

function wav(name, samples) {
  // peak-normalize to -1 dBFS so every effect sits at a known level
  let peak = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  const gain = peak > 0 ? 0.89 / peak : 1;
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(samples[i] * gain * 32767))), 44 + i * 2);
  }
  writeFileSync(join(pub, 'sfx', `${name}.wav`), buf);
}

const len = (sec) => Math.round(sec * SR);
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d)); // attack, then exponential decay
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

/** one-pole low-pass, in place */
function lowpass(x, cutoff) {
  const a = 1 - Math.exp((-TAU * cutoff) / SR);
  let y = 0;
  for (let i = 0; i < x.length; i++) x[i] = y += a * (x[i] - y);
  return x;
}
function highpass(x, cutoff) {
  const lp = lowpass(Float64Array.from(x), cutoff);
  for (let i = 0; i < x.length; i++) x[i] -= lp[i];
  return x;
}

/** a bell-ish tone: fundamental + inharmonic partials, each decaying at its own rate */
function bell(out, start, freq, amp, decay = 0.35) {
  const parts = [
    [1, 1, 1],
    [2.0, 0.35, 0.6],
    [2.76, 0.18, 0.4],
    [5.4, 0.06, 0.2],
  ];
  const s0 = len(start);
  for (let i = 0; i < len(decay * 4) && s0 + i < out.length; i++) {
    const t = i / SR;
    let v = 0;
    for (const [m, a, dm] of parts) v += a * Math.sin(TAU * freq * m * t) * Math.exp(-t / (decay * dm));
    out[s0 + i] += amp * v * Math.min(1, t / 0.002);
  }
}

// incoming message: the bright two-note "ti-ding"
{
  const x = new Float64Array(len(0.9));
  bell(x, 0, 1318.5, 0.55, 0.16); // E6
  bell(x, 0.085, 1975.5, 0.8, 0.3); // B6
  wav('ting', x);
}
// a second, lower variant so a run of messages doesn't sound like a loop
{
  const x = new Float64Array(len(0.9));
  bell(x, 0, 1174.7, 0.55, 0.16); // D6
  bell(x, 0.085, 1760, 0.8, 0.3); // A6
  wav('ting2', x);
}
// sending: a soft upward "whup"
{
  const x = new Float64Array(len(0.22));
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const f = 380 + 900 * (t / 0.22) ** 1.6;
    ph += (TAU * f) / SR;
    x[i] = Math.sin(ph) * env(t, 0.01, 0.06) * 0.8;
  }
  wav('send', lowpass(x, 3000));
}
// pop: pitch-dropping blip with a click on top (logo / sticker landing)
{
  const x = new Float64Array(len(0.25));
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const f = 300 + 700 * Math.exp(-t / 0.025);
    ph += (TAU * f) / SR;
    x[i] = Math.sin(ph) * env(t, 0.002, 0.05) + rand() * 0.25 * Math.exp(-t / 0.004);
  }
  wav('pop', x);
}
// whoosh: band-limited noise that swells and sweeps up
{
  const x = new Float64Array(len(0.75));
  for (let i = 0; i < x.length; i++) x[i] = rand();
  const y = new Float64Array(x.length);
  let lp = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const p = t / 0.75;
    const cutoff = 400 + 5200 * p * p;
    const a = 1 - Math.exp((-TAU * cutoff) / SR);
    lp += a * (x[i] - lp);
    y[i] = lp * Math.sin(Math.PI * Math.min(1, p * 1.25)) ** 2;
  }
  wav('whoosh', highpass(y, 180));
}
// keyboard ticks (three variants)
for (const [k, f] of [[1, 4200], [2, 3600], [3, 4800]]) {
  const x = new Float64Array(len(0.05));
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    x[i] = (rand() * 0.7 + Math.sin(TAU * f * 0.5 * t) * 0.3) * Math.exp(-t / 0.006);
  }
  wav(`key${k}`, highpass(x, 1200));
}
// copy click: two quick ticks
{
  const x = new Float64Array(len(0.12));
  for (const [at, f] of [[0, 2600], [0.045, 3400]]) {
    for (let i = 0; i < len(0.04); i++) {
      const t = i / SR;
      x[len(at) + i] += Math.sin(TAU * f * t) * Math.exp(-t / 0.008);
    }
  }
  wav('click', x);
}
// boing: the mascot's hop (rising pitch, then a soft landing thud)
{
  const x = new Float64Array(len(0.7));
  let ph = 0;
  for (let i = 0; i < len(0.32); i++) {
    const t = i / SR;
    const f = 220 + 520 * (t / 0.32) + 18 * Math.sin(TAU * 22 * t);
    ph += (TAU * f) / SR;
    x[i] += Math.sin(ph) * Math.sin(Math.PI * (t / 0.32)) * 0.7;
  }
  for (let i = 0; i < len(0.25); i++) {
    const t = i / SR;
    x[len(0.36) + i] += Math.sin(TAU * (90 + 60 * Math.exp(-t / 0.03)) * t) * Math.exp(-t / 0.06) * 0.9;
  }
  wav('boing', x);
}
// end chime: a rising major arpeggio of bells
{
  const x = new Float64Array(len(2.6));
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(x, i * 0.11, f, 0.6 - i * 0.05, 0.55));
  wav('chime', x);
}
// riser into the phone wall
{
  const x = new Float64Array(len(1.2));
  for (let i = 0; i < x.length; i++) x[i] = rand();
  lowpass(x, 2500);
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const p = t / 1.2;
    ph += (TAU * (200 + 600 * p * p)) / SR;
    x[i] = (x[i] * 0.6 + Math.sin(ph) * 0.4) * p ** 2.2;
  }
  wav('riser', highpass(x, 120));
}

/* ------------------------------------------------------------- music bed
 * 40 s, 104 bpm, warm and unobtrusive: a soft pad on a four-chord loop, a
 * round kick on every beat, a shaker on the off-beats, and a plucked arpeggio.
 */
{
  const BPM = 104;
  const beat = 60 / BPM;
  const total = 40;
  const x = new Float64Array(len(total));
  const midi = (n) => 440 * 2 ** ((n - 69) / 12);
  // Fmaj7 – Am7 – Dm9 – Cmaj7 (two bars each)
  const chords = [
    [53, 57, 60, 64],
    [57, 60, 64, 67],
    [50, 57, 60, 64],
    [48, 55, 59, 64],
  ];
  const bar = beat * 4;
  // pad
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const ci = Math.floor(t / (bar * 2)) % chords.length;
    const tc = t % (bar * 2);
    const e = Math.min(1, tc / 0.6) * Math.min(1, (bar * 2 - tc) / 0.4);
    let v = 0;
    for (const n of chords[ci]) {
      const f = midi(n);
      v += Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 2.003 * t) + 0.15 * Math.sin(TAU * f * 0.5 * t);
    }
    x[i] += v * 0.05 * e;
  }
  lowpass(x, 1800);
  // kick on every beat, from bar 2
  for (let b = 4; b * beat < total - 1; b++) {
    const s0 = len(b * beat);
    for (let i = 0; i < len(0.35) && s0 + i < x.length; i++) {
      const t = i / SR;
      x[s0 + i] += Math.sin(TAU * (48 + 90 * Math.exp(-t / 0.035)) * t) * Math.exp(-t / 0.12) * 0.42;
    }
  }
  // shaker on the off-beats
  const shaker = new Float64Array(len(0.08));
  for (let i = 0; i < shaker.length; i++) shaker[i] = rand() * Math.exp(-(i / SR) / 0.018);
  highpass(shaker, 5000);
  for (let b = 4; b * beat < total - 1; b++) {
    const s0 = len((b + 0.5) * beat);
    for (let i = 0; i < shaker.length && s0 + i < x.length; i++) x[s0 + i] += shaker[i] * 0.22;
  }
  // plucked arpeggio (eighth notes) through the chord tones
  for (let k = 0; k * beat * 0.5 < total - 1; k++) {
    const t0 = k * beat * 0.5;
    if (t0 < bar * 2) continue; // enters after the intro
    const ci = Math.floor(t0 / (bar * 2)) % chords.length;
    const n = chords[ci][[0, 2, 1, 3, 2, 1, 3, 2][k % 8]] + 12;
    const f = midi(n);
    const s0 = len(t0);
    for (let i = 0; i < len(0.5) && s0 + i < x.length; i++) {
      const t = i / SR;
      x[s0 + i] += (Math.sin(TAU * f * t) + 0.25 * Math.sin(TAU * f * 3 * t) * Math.exp(-t / 0.05)) * Math.exp(-t / 0.18) * 0.07;
    }
  }
  // fade in / out
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    x[i] *= Math.min(1, t / 1.5) * Math.min(1, (total - t) / 2.5);
  }
  wav('music', x);
}

console.log(`assets: ${STICKERS.length} stickers, brands, ${readdirSync(join(pub, 'sfx')).length} sounds → ${pub}`);
