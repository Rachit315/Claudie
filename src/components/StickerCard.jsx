import React, { memo, useRef, useState, useEffect } from 'react';
import Peel from './Peel.jsx';
import { CopyGlyph, CheckGlyph } from './CopyCount.jsx';
import { playHover } from '../sound.js';

function StickerCard({ sticker, index, onCopy, onOpen }) {
  const [state, setState] = useState('idle'); // idle | copied
  const timer = useRef();

  useEffect(() => () => clearTimeout(timer.current), []);

  const handleCopy = () => {
    setState('copied');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 1100);
    onCopy(sticker);
  };

  return (
    <li className="card" style={{ '--i': index }} data-state={state}>
      <button
        type="button"
        className="card-hit"
        onClick={handleCopy}
        onPointerEnter={(e) => e.pointerType === 'mouse' && playHover()}
        aria-label={`Copy sticker: ${sticker.title}`}
      >
        {/* the whole cell copies; the icon just says so, and confirms it */}
        <span className="card-copy" aria-hidden="true">
          <CopyGlyph className="card-copy-icon" />
          <CheckGlyph className="card-check-icon" />
        </span>
        <span className="card-art">
          <Peel sticker={sticker} />
        </span>
        <span className="card-label">
          <span className="card-title">{sticker.title}</span>
          <span className="card-copied" aria-hidden="true">
            <CheckGlyph size={13} /> Copied
          </span>
        </span>
      </button>
      {/* a sibling, not a child: buttons can't nest. Opens size / background / code. */}
      <button type="button" className="card-open" onClick={() => onOpen(sticker)} aria-label={`Details and code: ${sticker.title}`} title="Details & code">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </li>
  );
}

export default memo(StickerCard);
