import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createSnow } from './snow.js';
import { createRoamers } from './roamers.js';
import { warmSticker } from './copy.js';
import MANIFEST from './manifest.json';

const byId = Object.fromEntries(MANIFEST.map((g) => [g.id, g]));
// order matters: small screens show the first three
const CAST = [
  ['santa', 'xmas-ho-ho-ho'], ['reindeer', 'xmas-red-nose'], ['gingerbread', 'xmas-freshly-baked'],
  ['elf', 'xmas-elf-mode'], ['snowman', 'xmas-stay-frosty'], ['gifter', 'xmas-shipping-gifts'],
].map(([id, gif]) => ({ id, gif: byId[gif] }));

// Fetched once, while the intro is playing: afterwards the GIF grids fill the
// browser's request queue and these would arrive seconds late.
let sheets;
function loadCast() {
  if (!sheets) {
    sheets = CAST.map(({ id, gif }) => {
      warmSticker(gif.id);
      return Object.assign(new Image(), { fetchPriority: 'high', src: `/christmas/cast/${id}.png` });
    });
  }
  return sheets;
}

const PREF = 'claudie.snow';
const readPref = () => { try { return localStorage.getItem(PREF) !== 'off'; } catch { return true; } };

// Up to 1120px the corner stickers sit where the button would float, so the snow button
// joins the nav row instead. Keep in step with the media queries in christmas.css.
const COMPACT = '(max-width: 1120px), (max-height: 480px) and (pointer: coarse)';
function useCompactSlot() {
  const [slot, setSlot] = useState(null);
  useEffect(() => {
    const mq = matchMedia(COMPACT);
    const pick = () => setSlot(mq.matches ? document.getElementById('snow-toggle-slot') : null);
    pick();
    mq.addEventListener('change', pick);
    return () => mq.removeEventListener('change', pick);
  }, []);
  return slot;
}

/** Everything festive in the hero: string lights, the roaming cast, and the snow. */
export default function HeroScene({ active, onCopy }) {
  const root = useRef(null);
  const air = useRef(null);
  const ground = useRef(null);
  const sim = useRef(null);
  const walkers = useRef(null);
  const [on, setOn] = useState(readPref);
  const onRef = useRef(on);
  const slot = useCompactSlot();

  useEffect(() => { loadCast(); }, []);

  useEffect(() => {
    if (!active) return undefined;
    const hero = root.current.closest('.hero');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const roamers = createRoamers([...root.current.querySelectorAll('.roamer')], loadCast(), () => sim.current?.refresh());
    const snow = createSnow({
      hero, air: air.current, ground: ground.current, still,
      ledges: () => [...hero.querySelectorAll('.cta, .hero-install')],
      onLayout: roamers.layout,
      onStep: roamers.step,
      onDraw: roamers.draw,
    });
    walkers.current = roamers;
    sim.current = snow;
    if (!onRef.current) snow.setPaused(true);
    return () => snow.dispose();
  }, [active]);

  const toggle = () => {
    const next = !on;
    setOn(next);
    onRef.current = next;
    try { localStorage.setItem(PREF, next ? 'on' : 'off'); } catch { /* private mode */ }
    sim.current?.setPaused(!next);
  };

  return (
    <div ref={root} className="xmas-scene" data-active={active} data-still={!on}>
      <Lights />
      {CAST.map(({ id, gif }, i) => (
        <button
          key={id}
          type="button"
          className="roamer"
          tabIndex={active ? 0 : -1}
          aria-label={`Copy Christmas sticker: ${gif.title}`}
          onPointerEnter={(e) => { warmSticker(gif.id); if (e.pointerType === 'mouse') walkers.current?.hold(i, true); }}
          onPointerLeave={() => walkers.current?.hold(i, false)}
          onFocus={() => walkers.current?.hold(i, true)}
          onBlur={() => walkers.current?.hold(i, false)}
          onClick={() => { walkers.current?.hop(i); onCopy(gif); }}
        />
      ))}
      <canvas ref={ground} className="snow-ground" aria-hidden="true" />
      {createPortal(<canvas ref={air} className="snow-air" aria-hidden="true" />, document.body)}
      {active && createPortal(
        <button type="button" className="snow-toggle" onClick={toggle} aria-pressed={on} aria-label="Snow" title={on ? 'Pause the snow' : 'Let it snow'}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 1.5v15M2.5 5.25l13 7.5M15.5 5.25l-13 7.5M7 2.8l2 1.7 2-1.7M7 15.2l2-1.7 2 1.7M2.8 7.9l2.5-1-.4-2.6M15.2 10.1l-2.5 1 .4 2.6M15.2 7.9l-2.5-1 .4-2.6M2.8 10.1l2.5 1-.4 2.6" />
            {!on && <path d="M2 16L16 2" strokeWidth="2" />}
          </svg>
        </button>,
        slot || document.body
      )}
    </div>
  );
}

/* Bulbs on a sagging wire, hung along the hero's top line. Drawn per span, so the
   sag stays the same on any width: more screen means more spans, not longer ones. */
const SPAN = 180;
const SAG = 15;
const BULBS = ['#e5484d', '#f7c948', '#46a758', '#4d8ef7', '#ee8458'];
function Lights() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const spans = Math.max(1, Math.round(w / SPAN));
  const len = w / spans;
  const bulbs = [];
  for (let s = 0; s < spans; s++) for (let k = 0; k < 5; k++) { const t = (k + 0.5) / 5; bulbs.push([(s + t) * len, 4 * SAG * t * (1 - t)]); }
  return (
    <div ref={ref} className="xmas-lights" aria-hidden="true">
      {w > 0 && (
        <>
          <svg width={w} height="34">
            <path d={`M0 0${Array.from({ length: spans }, (_, s) => `Q${(s + 0.5) * len} ${SAG * 2} ${(s + 1) * len} 0`).join('')}`} fill="none" stroke="#3f5a45" strokeWidth="1.5" />
          </svg>
          {/* one layer per colour: fading a whole layer costs no repaint, fading shapes inside an SVG does */}
          {BULBS.map((color, c) => (
            <svg key={color} className="bulbs" width={w} height="34" style={{ '--d': `${c * -0.7}s` }}>
              {bulbs.map(([x, y], i) => i % 5 === c && (
                <g key={i} transform={`translate(${Math.round(x)} ${Math.round(y)})`}>
                  <circle cy="8" r="10" fill={color} opacity="0.16" />
                  <path d="M-3 3h6v2h1v5h-1v2h-1v1h-4v-1h-1v-2h-1v-5h1z" fill={color} />
                  <path d="M-2 0h4v3h-4z" fill="#3f5a45" />
                  <rect x="1" y="5" width="2" height="3" fill="#fff" opacity="0.7" />
                </g>
              ))}
            </svg>
          ))}
        </>
      )}
    </div>
  );
}
