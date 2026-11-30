import React, { useEffect, useRef, useState } from 'react';
import { SITE } from '../config.js';
import { createStickerRain } from '../stickerRain.js';
import xLogo from '../assets/logos/x.svg';
import githubLogo from '../assets/logos/github.svg';

const isTouch = () => typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;

/**
 * The footer stage: move the cursor across it and stickers spill out, fall and
 * pile up on the line. Click a fallen sticker to copy it.
 */
export default function Footer({ count, stickers, onCopy }) {
  const stageRef = useRef(null);
  const rain = useRef(null);
  const [onStage, setOnStage] = useState(0); // stickers currently on the stage
  const [touch] = useState(isTouch);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    rain.current = createStickerRain(el, {
      stickers,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      onCount: setOnStage,
      onPick: (s) => onCopy?.(s),
    });
    return () => {
      rain.current?.dispose();
      rain.current = null;
    };
  }, [stickers]); // eslint-disable-line react-hooks/exhaustive-deps

  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="footer-ground">
        <div className="footer-stage" ref={stageRef} data-filled={onStage > 0}>
          <p className="rain-hint" aria-hidden="true">
            {touch ? 'Drag or tap here' : 'Move your cursor here'}
          </p>
          <button type="button" className="rain-clear" onClick={() => rain.current?.clear()} tabIndex={onStage > 0 ? 0 : -1}>
            Clear
          </button>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="footer-brand">
          <a className="footer-wordmark" href="#top" aria-label="Back to top">
            Claudie
          </a>
          <p>{count ? `${count.toLocaleString('en-US')} copies and counting.` : 'Free Claude stickers.'} Copy one, paste it anywhere.</p>
        </div>

        <nav className="footer-links" aria-label="Social">
          <a className="social-btn" href={SITE.x.url} target="_blank" rel="noopener noreferrer">
            <img src={xLogo} alt="" width="14" height="14" />
            Follow @{SITE.x.handle}
          </a>
          {SITE.github && (
            <a className="social-btn" href={SITE.github} target="_blank" rel="noopener noreferrer">
              <img src={githubLogo} alt="" width="15" height="15" />
              Star on GitHub
              <svg className="social-star" width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M8 1.5l1.9 4 4.3.5-3.2 3 .9 4.3L8 11.1l-3.9 2.2.9-4.3-3.2-3 4.3-.5z" fill="currentColor" />
              </svg>
            </a>
          )}
        </nav>
      </div>

      <div className="footer-legal">
        <span>© {year} {SITE.author}</span>
        <span>Fan-made. Claude is a trademark of Anthropic; this site isn&apos;t affiliated with Anthropic.</span>
      </div>
    </footer>
  );
}
