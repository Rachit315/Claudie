import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import GIFS from './manifest.json';
import { copyChristmasSticker, warmSticker } from './copy.js';
import { daysToChristmas } from './config.js';
import { gifUrl, gifBlob, canShareGifFiles, shareGif, copyGifLink, downloadGif, downloadAllGifs } from '../gifs/share.js';
import { ShareGlyph, ZipIcon } from '../components/GifSection.jsx';
import { CopyGlyph, CheckGlyph } from '../components/CopyCount.jsx';
import { playCopy, playHover } from '../sound.js';

const ROWS = 3; // shown before "Show all"

/** The Christmas Drop: 50 animated stickers, each with copy, send and download in plain sight. */
export default function ChristmasDrop({ onDone }) {
  const gridRef = useRef(null);
  const [cols, setCols] = useState(6);
  const [open, setOpen] = useState(false);
  const [zip, setZip] = useState(null);
  const [share] = useState(canShareGifFiles);
  // on a phone the share sheet delivers the moving GIF, so that is what a tap does
  const [tapSends] = useState(() => share && matchMedia('(pointer: coarse)').matches);

  useEffect(() => {
    const el = gridRef.current;
    const measure = () => setCols(getComputedStyle(el).gridTemplateColumns.split(' ').length || 1);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const act = useCallback(async (gif, mode) => {
    playCopy();
    let status;
    if (mode === 'copy') status = await copyChristmasSticker(gif);
    else if (mode === 'download') { await downloadGif(gif); status = 'gif-saved'; }
    else if (mode === 'link') status = (await copyGifLink(gif)) === 'copied' ? 'gif-link' : null;
    else { const r = await shareGif(gif); status = { shared: 'gif-shared', downloaded: 'gif-saved' }[r] || null; }
    if (status) doneRef.current?.({ url: gifUrl(gif.id), title: gif.title }, status);
    return status;
  }, []);

  const zipAll = async () => {
    setZip({ done: 0, total: GIFS.length });
    try {
      await downloadAllGifs(GIFS, (done, total) => setZip({ done, total }), 'claudie-christmas-drop');
      onDone?.({ url: gifUrl('xmas-merry-christmas'), title: 'The Christmas drop' }, 'gifs-zip');
    } catch (e) {
      console.error(e);
    } finally {
      setZip(null);
    }
  };

  const shown = open ? GIFS : GIFS.slice(0, cols * ROWS);
  const fillers = (cols - (shown.length % cols)) % cols;
  const days = daysToChristmas();

  return (
    <section id="christmas" className="shelf gifs xmas-drop" aria-labelledby="xmas-title">
      <header className="gifs-head">
        <div className="gifs-title-row">
          <h2 id="xmas-title">
            Christmas Drop <span className="chip-count">{GIFS.length}</span>
            {days !== null && <span className="xmas-days">{days === 0 ? 'Merry Christmas!' : `${days} ${days === 1 ? 'sleep' : 'sleeps'} to go`}</span>}
          </h2>
          <p className="gifs-sub">
            {tapSends
              ? '50 new animated stickers. Tap one to send it moving, or copy it as a still.'
              : `50 new animated stickers. Click to copy a still you can paste anywhere, or ${share ? 'send' : 'drag'} or download the GIF to keep it moving.`}
          </p>
        </div>
        <button type="button" className="pack-btn" onClick={zipAll} disabled={!!zip} aria-live="polite">
          <ZipIcon />
          {zip ? `Zipping ${zip.done}/${zip.total}` : `Download all ${GIFS.length}`}
        </button>
      </header>

      <ul ref={gridRef} id="xmas-grid" className="grid gif-grid">
        {shown.map((g) => <Card key={g.id} gif={g} share={share} tapSends={tapSends} onAct={act} />)}
        {Array.from({ length: fillers }, (_, i) => <li key={`fill-${i}`} className="card-filler" aria-hidden="true" />)}
      </ul>

      {GIFS.length > cols * ROWS && (
        <div className="gifs-more">
          <button type="button" className="pack-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="xmas-grid">
            {open ? 'Show fewer' : `Unwrap all ${GIFS.length}`}
          </button>
        </div>
      )}
    </section>
  );
}

const Card = memo(function Card({ gif, share, tapSends, onAct }) {
  const [done, setDone] = useState(null); // the action that just succeeded
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const run = async (mode) => {
    if (!(await onAct(gif, mode))) return;
    setDone(mode);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(null), 1300);
  };
  const primary = tapSends ? 'send' : 'copy';
  const button = (mode, label, glyph) => (
    <button type="button" className="xmas-act" data-done={done === mode} onClick={() => run(mode)} aria-label={`${label}: ${gif.title}`} title={label}>
      {done === mode ? <CheckGlyph size={14} /> : glyph}
    </button>
  );
  return (
    <li className="card gif-card xmas-card" data-state={done ? 'copied' : 'idle'}>
      <button
        type="button"
        className="card-hit"
        onClick={() => run(primary)}
        onPointerDown={() => gifBlob(gif.id).catch(() => {})} // warm the bytes so the share sheet opens inside the tap
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') { playHover(); warmSticker(gif.id); } }}
        aria-label={`${tapSends ? 'Send GIF' : 'Copy sticker'}: ${gif.title}`}
      >
        <img className="gif-img" src={gifUrl(gif.id)} alt="" width="352" height="416" loading="lazy" decoding="async" />
      </button>
      <div className="xmas-acts">
        {button('copy', 'Copy sticker', <CopyGlyph />)}
        {share ? button('send', 'Send GIF', <ShareGlyph />) : button('link', 'Copy GIF link', <LinkGlyph />)}
        {button('download', 'Download GIF', <DownloadGlyph />)}
      </div>
    </li>
  );
});

const LinkGlyph = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M6.8 9.2a2.6 2.6 0 003.7 0l2.2-2.2a2.6 2.6 0 00-3.7-3.7l-.9.9M9.2 6.8a2.6 2.6 0 00-3.7 0L3.3 9a2.6 2.6 0 003.7 3.7l.9-.9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);
const DownloadGlyph = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M8 2.5v7.5m0 0L5 7m3 3l3-3M3 12.5h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
