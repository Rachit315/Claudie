import React, { useLayoutEffect, useRef, useState } from 'react';

/*
 * Preloader choreography (first paint of every visit, skippable):
 *
 *  1. FALL     ~80 different stickers drop in under gravity, bottom rows first,
 *              so the pile builds like a real heap. Uneven gaps → a wave.
 *  2. LOAD     wait for every landing and for web fonts, so the hero never
 *              reflows when it appears.
 *  3. HANDOFF  everything falls out of the screen except four stickers, which
 *              lift, shrink and fly to the hero's corner slots (FLIP). Hero copy
 *              enters while they are in flight. The flying copies land exactly on
 *              the real corner images, then the overlay unmounts.
 *
 * Any click or key jumps straight to the handoff.
 */

const FALL_MS = 620;
const SPREAD_MS = 1100; // time over which the pile lands
const HOLD_MS = 220;
const FLY_MS = 820;
const DROP_MS = 540;

const GRAVITY = 'cubic-bezier(0.55, 0, 1, 0.45)'; // accelerating, like a fall
const SETTLE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const TRAVEL = 'cubic-bezier(0.77, 0, 0.175, 1)'; // on-screen movement

const rand = (a, b) => a + Math.random() * (b - a);

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A jittered grid that covers the viewport, ordered bottom → top for landing. */
function buildPile(stickers, corners, vw, vh) {
  // big and tightly packed: the heap should read as one continuous pile (the
  // sticker art fills ~85% of its square, so a 0.48 gap overlaps every neighbour)
  let size = Math.round(Math.min(310, Math.max(130, Math.min(vw, vh) * 0.36)));
  // on very large screens grow the stickers instead of the count (~100 max),
  // so decode time stays flat from a phone to a 4K display
  const gap = Math.max(size * 0.48, Math.sqrt((vw * vh) / 100));
  size = Math.round(gap / 0.48);
  // at least 3x3, so the four survivors always have distinct cells to start from
  const cols = Math.max(3, Math.ceil(vw / gap) + 1);
  const rows = Math.max(3, Math.ceil(vh / gap) + 1);
  const cells = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      cells.push({
        x: c * gap + (r % 2 ? gap / 2 : 0) + rand(-0.18, 0.18) * gap - gap / 3,
        y: r * gap + rand(-0.18, 0.18) * gap - gap / 4,
        size: Math.round(size * rand(0.86, 1.14)),
        rot: rand(-14, 14),
      });

  // the four that survive start near each quadrant's centre, so each travels
  // outward to its own corner instead of crossing the screen
  const anchors = [
    [vw * 0.3, vh * 0.32], [vw * 0.7, vh * 0.32],
    [vw * 0.3, vh * 0.68], [vw * 0.7, vh * 0.68],
  ];
  const keep = anchors.map(([ax, ay], q) => {
    let best = -1, bestD = Infinity;
    cells.forEach((cell, i) => {
      if (cell.corner !== undefined) return;
      const d = (cell.x - ax) ** 2 + (cell.y - ay) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    });
    cells[best].corner = q;
    return best;
  });

  const cornerIds = new Set(corners.map((s) => s.id));
  const pool = shuffle(stickers.filter((s) => !cornerIds.has(s.id)));
  let p = 0;
  for (const cell of cells) {
    cell.sticker = cell.corner !== undefined ? corners[cell.corner] : pool[p++ % pool.length];
    cell.size = cell.corner !== undefined ? size : cell.size; // survivors land at the base size
    cell.rot = cell.corner !== undefined ? rand(-6, 6) : cell.rot;
  }

  // land bottom rows first (with a little noise); survivors land last so they sit on top
  const rest = cells.filter((_, i) => !keep.includes(i)).sort((a, b) => b.y + rand(-gap, gap) * 0.5 - a.y);
  return [...rest, ...keep.map((i) => cells[i])];
}

export default function Intro({ stickers, corners, cornerRefs, onReveal, onDone }) {
  const rootRef = useRef(null);
  const [pile] = useState(() => buildPile(stickers, corners, window.innerWidth, window.innerHeight));
  const [phase, setPhase] = useState('loading'); // loading | leaving

  useLayoutEffect(() => {
    const root = rootRef.current;
    const els = [...root.querySelectorAll('.intro-item')];
    const vh = window.innerHeight;
    const n = els.length;
    let exited = false;
    let cancelled = false;
    const timers = [];

    // FALL — delays compress slightly as the heap grows (non-uniform wave)
    const falls = [];
    const drop = () => {
      root.dataset.dropping = 'true'; // stickers stay hidden until their fall begins
      els.forEach((el, i) => {
        const item = pile[i];
        const t = i / Math.max(1, n - 1);
        const delay = SPREAD_MS * Math.pow(t, 0.88) + rand(0, 40);
        const lift = item.y + item.size * 1.3;
        const r0 = item.rot + rand(-25, 25);
        const anim = el.animate(
          [
            { transform: `translateY(${-lift}px) rotate(${r0}deg)`, easing: GRAVITY },
            { transform: `translateY(0) rotate(${item.rot}deg)`, offset: 0.78, easing: SETTLE },
            { transform: `translateY(${-item.size * 0.05}px) rotate(${item.rot}deg)`, offset: 0.89, easing: GRAVITY },
            { transform: `translateY(0) rotate(${item.rot}deg)` },
          ],
          { duration: FALL_MS, delay, fill: 'backwards' }
        );
        falls.push(anim);
      });
    };

    // HANDOFF
    const handoff = () => {
      if (exited || cancelled) return;
      exited = true;
      root.dataset.dropping = 'true';
      falls.forEach((a) => a.finish());
      setPhase('leaving');

      const flights = [];
      els.forEach((el, i) => {
        const item = pile[i];
        if (item.corner === undefined) {
          // the rest of the heap drops out of the bottom of the screen
          el.animate(
            [
              { transform: `translateY(0) rotate(${item.rot}deg)` },
              { transform: `translateY(${vh - item.y + item.size * 1.2}px) rotate(${item.rot + rand(-30, 30)}deg)` },
            ],
            { duration: DROP_MS + rand(0, 120), delay: rand(0, 140), easing: GRAVITY, fill: 'forwards' }
          );
          return;
        }
        // survivors: a small lift (picked up), then shrink + travel to the corner
        const target = cornerRefs.current[item.corner]?.getBoundingClientRect();
        if (!target) return;
        const dx = target.left + target.width / 2 - item.x;
        const dy = target.top + target.height / 2 - item.y;
        const s = target.width / item.size;
        el.style.zIndex = 1000;
        const a = el.animate(
          [
            { transform: `translate(0, 0) rotate(${item.rot}deg) scale(1)` },
            { transform: `translate(0, ${-item.size * 0.06}px) rotate(${item.rot * 0.5}deg) scale(1.06)`, offset: 0.16 },
            { transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(${s})` },
          ],
          { duration: FLY_MS, delay: [0, 40, 70, 90][item.corner], easing: TRAVEL, fill: 'forwards' }
        );
        flights.push(a.finished);
      });

      // hero copy starts while the four are mid-flight
      timers.push(setTimeout(() => !cancelled && onReveal(), 280));
      Promise.all(flights)
        .catch(() => {})
        .then(() => {
          if (cancelled) return;
          onReveal(); // in case the flights beat the reveal timer (e.g. an instant skip)
          onDone();
        });
    };

    // LOAD — decode the pile first (SVG rasterising mid-fall would stutter),
    // capped so a slow device never waits long; then drop, wait for every
    // landing + web fonts, and hold a beat before the handoff
    const decoded = Promise.all(els.map((el) => el.decode().catch(() => {})));
    const cap = new Promise((r) => timers.push(setTimeout(r, 1200)));
    Promise.race([decoded, cap])
      .then(() => {
        if (cancelled || exited) return null;
        drop();
        return Promise.all([Promise.all(falls.map((a) => a.finished)), document.fonts?.ready]);
      })
      .then((ok) => ok && timers.push(setTimeout(handoff, HOLD_MS)))
      .catch(() => {});

    // skip on any click or key
    const skip = () => handoff();
    window.addEventListener('pointerdown', skip, { once: true });
    window.addEventListener('keydown', skip, { once: true });

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
      root.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={rootRef} className="intro" data-phase={phase} aria-hidden="true">
      {pile.map((item, i) => (
        <img
          key={i}
          className="intro-item"
          src={item.sticker.url}
          alt=""
          draggable={false}
          style={{
            left: item.x - item.size / 2,
            top: item.y - item.size / 2,
            width: item.size,
            height: item.size,
            transform: `rotate(${item.rot}deg)`,
          }}
        />
      ))}
    </div>
  );
}
