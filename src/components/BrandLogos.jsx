import React, { useEffect, useState } from 'react';
import { BRANDS, ROTATION, preloadBrands } from '../assets/logos/index.js';

const INTERVAL = 2000;

/** One official brand mark, optically sized to sit in a square slot. */
export function BrandMark({ id, size = 24, className = '' }) {
  const b = BRANDS[id];
  return (
    <span className={`brand-mark ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <img src={b.src} alt="" draggable={false} style={{ transform: b.fit === 1 ? undefined : `scale(${b.fit})` }} />
    </span>
  );
}

/**
 * Flips through the platform logos like a coin. Starts only once every logo is
 * decoded, pauses while the tab is hidden; under reduced motion it crossfades.
 */
export function RotatingLogo({ size = 25, running = true }) {
  const [step, setStep] = useState(0); // total flips so far
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    preloadBrands().then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!running || !ready) return undefined;
    let timer;
    const tick = () => {
      timer = setTimeout(() => {
        if (document.visibilityState === 'visible') setStep((n) => n + 1);
        tick();
      }, INTERVAL);
    };
    tick();
    return () => clearTimeout(timer);
  }, [running, ready]);

  const cur = ROTATION[step % ROTATION.length];
  const prev = ROTATION[(step - 1 + ROTATION.length) % ROTATION.length];
  return (
    <span className="logo-flip" style={{ width: size, height: size }} aria-hidden="true">
      {/* the outgoing face exists only after a real flip, for the length of its exit */}
      {step > 0 && <BrandMark key={`out-${step}`} id={prev} size={size} className="logo-face logo-out" />}
      <BrandMark key={`in-${step}`} id={cur} size={size} className={`logo-face ${step > 0 ? 'logo-in' : ''}`} />
    </span>
  );
}
