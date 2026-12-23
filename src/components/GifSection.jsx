import React, { memo, useEffect, useRef, useState } from 'react';
import GIFS from '../gifs/manifest.json';
import { gifUrl, gifBlob, canShareGifFiles, shareGif, copyGifLink, downloadGif, downloadAllGifs } from '../gifs/share.js';
import { CopyGlyph, CheckGlyph } from './CopyCount.jsx';
import { playCopy, playHover } from '../sound.js';

/**
 * 50 animated Claudie reaction GIFs. Phones: tap → share sheet with the real
 * GIF. Desktop: click → copies the GIF link (plays inline in Discord, Slack, X),
 * or drag it straight into a chat. Starts as two rows, expands to all 50.
 */
export default function GifSection({ onDone }) {
  const gridRef = useRef(null);
  const [cols, setCols] = useState(6);
  const [open, setOpen] = useState(false);
  const [zip, setZip] = useState(null); // null | { done, total }
  const [share] = useState(canShareGifFiles);
  const [touch] = useState(() => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return undefined;
    const measure = () => setCols(getComputedStyle(el).gridTemplateColumns.split(' ').length || 1);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const shown = open ? GIFS : GIFS.slice(0, cols * 2);
  const fillers = (cols - (shown.length % cols)) % cols;

  const act = async (gif, mode) => {
    playCopy();
    try {
      if (navigator.userActivation?.isActive !== false) navigator.vibrate?.(8);
    } catch { /* not supported */ }
    let status;
    if (mode === 'download') {
      await downloadGif(gif);
      status = 'gif-saved';
    } else if (mode === 'link') {
      status = (await copyGifLink(gif)) === 'copied' ? 'gif-link' : null;
    } else if (share) {
      const r = await shareGif(gif);
      if (r === 'cancelled') return null;
      status = r === 'shared' ? 'gif-shared' : 'gif-saved';
    } else {
      status = (await copyGifLink(gif)) === 'copied' ? 'gif-link' : null;
    }
    if (status) onDone?.({ url: gifUrl(gif.id), title: gif.title }, status);
    return status;
  };

  const zipAll = async () => {
    if (zip) return;
    setZip({ done: 0, total: GIFS.length });
    try {
      await downloadAllGifs(GIFS, (done, total) => setZip({ done, total }));
      onDone?.({ url: gifUrl('we-shipped'), title: 'All GIFs' }, 'gifs-zip');
    } catch (e) {
      console.error(e);
    } finally {
      setZip(null);
    }
  };

  return (
    <section id="gifs" className="shelf gifs" aria-labelledby="gifs-title">
      <header className="gifs-head">
        <div className="gifs-title-row">
          <h2 id="gifs-title">
            Animated GIFs <span className="chip-count">{GIFS.length}</span>
          </h2>
          <p className="gifs-sub">
            {share && touch
              ? 'Tap a GIF to send it to any chat. It arrives animated.'
              : share
                ? 'Click a GIF to send it animated to WhatsApp and more. A pasted link shows a preview but won’t move, so send or download to share the animation.'
                : touch
                  ? 'Tap to copy a GIF link, or press and hold a GIF to save it.'
                  : 'Click to copy a GIF link for Discord, Slack or X, or download it and drop it into any chat.'}
          </p>
        </div>
        <button type="button" className="pack-btn" onClick={zipAll} disabled={!!zip} aria-live="polite">
          <ZipIcon />
          {zip ? `Zipping ${zip.done}/${zip.total}` : 'Download all GIFs'}
        </button>
      </header>

      <ul ref={gridRef} className="grid gif-grid">
        {shown.map((g, i) => (
          <GifCard key={g.id} gif={g} index={i} share={share} onAct={act} />
        ))}
        {Array.from({ length: fillers }, (_, i) => (
          <li key={`fill-${i}`} className="card-filler" aria-hidden="true" />
        ))}
      </ul>

      {GIFS.length > cols * 2 && (
        <div className="gifs-more">
          <button type="button" className="pack-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="gifs">
            {open ? 'Show fewer' : `Show all ${GIFS.length} GIFs`}
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 200ms' }}>
              <path d="M2.5 4.5L6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      )}
    </section>
  );
}

const DONE_LABEL = { 'gif-link': 'Link copied', 'gif-shared': 'Sent', 'gif-saved': 'Saved' };

const GifCard = memo(function GifCard({ gif, index, share, onAct }) {
  const [done, setDone] = useState(null);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const run = async (mode) => {
    const status = await onAct(gif, mode);
    if (!status) return;
    setDone(status);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(null), 1300);
  };

  return (
    <li className="card gif-card" style={{ '--i': index }} data-state={done ? 'copied' : 'idle'}>
      <button
        type="button"
        className="card-hit"
        onClick={() => run('primary')}
        onPointerDown={() => gifBlob(gif.id).catch(() => {})} // warm the bytes so the share sheet opens inside the tap
        onPointerEnter={(e) => e.pointerType === 'mouse' && playHover()}
        aria-label={share ? `Send GIF: ${gif.title}` : `Copy GIF link: ${gif.title}`}
      >
        <span className="card-copy" aria-hidden="true">
          {share ? <ShareGlyph className="card-copy-icon" /> : <CopyGlyph className="card-copy-icon" />}
          <CheckGlyph className="card-check-icon" />
        </span>
        <img className="gif-img" src={gifUrl(gif.id)} alt={gif.title} width="352" height="416" loading="lazy" decoding="async" />
        <span className="card-label">
          <span className="card-title">{gif.title}</span>
          <span className="card-copied" aria-hidden="true">
            <CheckGlyph size={13} /> {DONE_LABEL[done] || 'Done'}
          </span>
        </span>
      </button>
      {share && (
        <button type="button" className="card-open gif-link" onClick={() => run('link')} aria-label={`Copy GIF link: ${gif.title}`} title="Copy link (shows a preview; opens the animated GIF)">
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M6.8 9.2a2.6 2.6 0 003.7 0l2.2-2.2a2.6 2.6 0 00-3.7-3.7l-.9.9M9.2 6.8a2.6 2.6 0 00-3.7 0L3.3 9a2.6 2.6 0 003.7 3.7l.9-.9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      )}
      <button type="button" className="card-open gif-dl" onClick={() => run('download')} aria-label={`Download GIF: ${gif.title}`} title="Download GIF">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 2.5v7.5m0 0L5 7m3 3l3-3M3 12.5h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </li>
  );
});

export function ShareGlyph({ className = '' }) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 10V2.5m0 0L5 5.5m3-3l3 3M3.5 8.5v4a1 1 0 001 1h7a1 1 0 001-1v-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ZipIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2v8m0 0L5 7m3 3l3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2.5 10.5v1.5a1.5 1.5 0 001.5 1.5h8a1.5 1.5 0 001.5-1.5v-1.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
