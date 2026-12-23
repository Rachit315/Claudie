import React, { useRef } from 'react';
import { RotatingLogo } from './BrandLogos.jsx';
import ClaudieLogo from './ClaudieLogo.jsx';
import CopyCount from './CopyCount.jsx';
import NavBadges from './NavBadges.jsx';
import { InstallLine } from './StickerDialog.jsx';

/**
 * The landing hero: a thin frame of lines with a sticker pinned on each
 * intersection, the wordmark, the headline and the pack CTA.
 *
 * `revealed`  – plays the content entrance (driven by the intro handoff)
 * `handedOff` – shows the four corner stickers (the intro's flying copies
 *               land exactly on these, then get removed)
 */
export default function Hero({ count, corners, cornerRefs, revealed, handedOff, copies, onPack, onCopy, christmas = false, children }) {
  const logoRef = useRef(null);

  // a quick tilt-and-pop on the sticker that was clicked: it was just copied
  const copyCorner = (sticker, q, e) => {
    onCopy(sticker);
    const img = e.currentTarget.querySelector('img');
    img.getAnimations().forEach((a) => a.cancel());
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tilt = q % 2 ? 9 : -9; // tilt away from the nearest edge
    img.animate(
      [
        { transform: 'scale(1) rotate(0deg)' },
        { transform: 'scale(0.86) rotate(0deg)', offset: 0.18 },
        { transform: 'scale(1.18) rotate(' + tilt + 'deg)', offset: 0.5 },
        { transform: 'scale(1) rotate(0deg)' },
      ],
      { duration: 460, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
    );
  };
  return (
    <section className={christmas ? 'hero is-christmas' : 'hero'} data-revealed={revealed} aria-labelledby="hero-title">
      <div className="hero-frame" aria-hidden="true">
        <span className="frame-line frame-v frame-left" />
        <span className="frame-line frame-v frame-right" />
        <span className="frame-line frame-h frame-top" />
        <span className="frame-line frame-h frame-bottom" />
      </div>

      {corners.map((s, q) => (
        <button
          key={s.id}
          type="button"
          className={`hero-corner corner-${q}`}
          data-ready={handedOff}
          tabIndex={handedOff ? 0 : -1}
          onClick={(e) => copyCorner(s, q, e)}
          aria-label={`Copy sticker: ${s.title}`}
        >
          <img ref={(el) => (cornerRefs.current[q] = el)} src={s.url} alt="" draggable={false} />
        </button>
      ))}

      <a className="hero-logo" href="#top" aria-label="Claudie home" onClick={() => logoRef.current?.hop()}>
        <ClaudieLogo ref={logoRef} santa={christmas} />
        <span>Claudie</span>
      </a>

      <NavBadges>{christmas && <span id="snow-toggle-slot" />}</NavBadges>

      <div className="hero-center">
        <CopyCount count={copies} />
        <h1 id="hero-title" className="hero-title">
          <span className="hero-line-a">
            Flex Your <em>Claude</em>
          </span>
          <span className="hero-line-b">Everywhere</span>
        </h1>
        <p className="hero-sub">
          {count} claude stickers. click, copy, and share anywhere. transparent png &amp; svg, ready to use.
        </p>
        <div className="cta-wrap">
          <button type="button" className="cta" onClick={onPack} aria-label="Download the sticker pack for WhatsApp, Telegram, Discord, Slack, iMessage, Instagram and Figma">
            <RotatingLogo running={revealed} />
            <span>Download the sticker pack</span>
          </button>
          <InstallLine className="hero-install" />
        </div>
      </div>

      {children}

      <a className="hero-scroll" href={christmas ? '#christmas' : '#shelf'}>
        {christmas ? 'Open the Christmas drop' : `Browse all ${count}`}
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M6 2v8m0 0L3 7m3 3l3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
    </section>
  );
}

