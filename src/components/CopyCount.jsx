import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * "128 stickers copied" — the number rolls like an odometer when it changes,
 * and the copy icon flips to a check for a beat so the change reads as a copy.
 */
export default function CopyCount({ count }) {
  const [flash, setFlash] = useState(false);
  const prev = useRef(count);

  useEffect(() => {
    const before = prev.current;
    prev.current = count;
    // flash only when the number actually goes up — not on first load
    if (before === null || count === null || count <= before) return undefined;
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 1200);
    return () => clearTimeout(t);
  }, [count]);

  return (
    // until the real total arrives the pill holds its space invisibly (no layout jump)
    <p className="copy-tip" data-flash={flash} data-loading={count === null} aria-live="polite">
      <span className="copy-tip-icon" aria-hidden="true">
        <CopyGlyph className="copy-tip-copy" />
        <CheckGlyph className="copy-tip-check" />
      </span>
      {count === null ? (
        <span>stickers copied</span>
      ) : count > 0 ? (
        <>
          <Odometer value={count} />
          <span>{count === 1 ? 'sticker copied' : 'stickers copied'}</span>
        </>
      ) : (
        <span>Copy your first sticker</span>
      )}
    </p>
  );
}

/** Each digit is a column 0–9 that slides to its value; columns are keyed from
 *  the right, so units stay units when the number grows a digit. */
export function Odometer({ value }) {
  const chars = value.toLocaleString('en-US').split('');
  return (
    <span className="odo">
      <span className="sr-only">{value.toLocaleString('en-US')}</span>
      {chars.map((ch, i) => {
        const key = chars.length - i;
        return /\d/.test(ch) ? <Digit key={key} d={+ch} /> : <span key={`s${key}`} className="odo-sep">{ch}</span>;
      })}
    </span>
  );
}

function Digit({ d }) {
  // a new column starts at 0 and rolls up to its digit, like a real counter;
  // an existing column just retargets (the CSS transition rolls it)
  const [shown, setShown] = useState(0);
  const mounted = useRef(false);
  useLayoutEffect(() => {
    if (mounted.current) {
      setShown(d);
      return undefined;
    }
    mounted.current = true;
    // wait one paint so the 0 is on screen before rolling; the timer covers
    // background tabs, where animation frames don't run
    const roll = () => setShown(d);
    const raf = requestAnimationFrame(roll);
    const timer = setTimeout(roll, 50);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      mounted.current = false; // StrictMode re-runs effects: start the roll-in again
    };
  }, [d]);
  return (
    <span className="odo-col" aria-hidden="true">
      <span className="odo-strip" style={{ transform: `translateY(${-shown * 10}%)` }}>
        {'0123456789'.split('').map((n) => (
          <span key={n}>{n}</span>
        ))}
      </span>
    </span>
  );
}

export function CopyGlyph({ className = '', size = 14 }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="5.25" y="5.25" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10.75 5.25V4.5a2 2 0 00-2-2H4.5a2 2 0 00-2 2v4.25a2 2 0 002 2h.75" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function CheckGlyph({ className = '', size = 14 }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
