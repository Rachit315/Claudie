import React, { useEffect, useRef, useState } from 'react';
import { PLATFORMS, buildPack } from '../export/pack.js';
import { downloadBlob } from '../clipboard.js';
import { BrandMark } from './BrandLogos.jsx';
import { WHATSAPP_PACK_URL } from '../config.js';

const PLATFORM_MARKS = {
  whatsapp: ['whatsapp'], telegram: ['telegram'], discord: ['discord'], slack: ['slack'],
  png: ['imessage', 'instagram'], svg: ['figma'],
};

const ALL_IDS = PLATFORMS.map((p) => p.id);

export default function PackDialog({ open, onClose, all, results, onDone }) {
  const ref = useRef(null);
  const abortRef = useRef(null);
  const [closing, setClosing] = useState(false);
  const [scope, setScope] = useState('all');
  const [busy, setBusy] = useState(null); // platform id or 'everything'
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const hasSubset = results.length > 0 && results.length < all.length;
  const list = scope === 'results' && hasSubset ? results : all;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setClosing(false);
      setError('');
      setScope(hasSubset ? scope : 'all');
      d.showModal();
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const requestClose = () => {
    abortRef.current?.abort();
    setClosing(true);
    // let the exit transition play, then actually close
    setTimeout(() => {
      ref.current?.close();
      setClosing(false);
      onClose();
    }, 160);
  };

  const start = async (ids, key) => {
    if (busy) return;
    const ac = new AbortController();
    abortRef.current = ac;
    setBusy(key);
    setProgress(0);
    setError('');
    try {
      const data = await buildPack(list, ids, { onProgress: (d, t) => setProgress(d / t), signal: ac.signal });
      const suffix = key === 'everything' ? 'all-platforms' : key;
      const name = `claude-stickers-${suffix}-${list.length}.zip`;
      downloadBlob(new Blob([data], { type: 'application/zip' }), name);
      onDone?.(name, list.length);
    } catch (e) {
      if (e?.name !== 'AbortError') {
        console.error(e);
        setError('Something went wrong while building the pack. Please try again.');
      }
    } finally {
      setBusy(null);
      abortRef.current = null;
    }
  };

  const pct = Math.round(progress * 100);

  return (
    <dialog
      ref={ref}
      className="pack"
      data-closing={closing}
      aria-labelledby="pack-title"
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) requestClose(); // backdrop click
      }}
    >
      <div className="pack-inner">
        <header className="pack-head">
          <div>
            <h2 id="pack-title">Get the sticker pack</h2>
            <p>Transparent stickers, exported to each app's exact spec — with setup steps inside the zip.</p>
          </div>
          <button type="button" className="icon-btn" onClick={requestClose} aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5l7 7m0-7l-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </header>

        <div className="segmented" role="radiogroup" aria-label="Which stickers">
          <button type="button" role="radio" aria-checked={scope === 'all' || !hasSubset} onClick={() => setScope('all')} disabled={!!busy}>
            All {all.length}
          </button>
          <button type="button" role="radio" aria-checked={scope === 'results' && hasSubset} onClick={() => setScope('results')} disabled={!hasSubset || !!busy} title={hasSubset ? '' : 'Search or filter first to pick a subset'}>
            Current results {hasSubset ? `(${results.length})` : ''}
          </button>
        </div>

        <ul className="platforms">
          {PLATFORMS.map((p) => {
            const mine = busy === p.id;
            const oneTap = p.id === 'whatsapp' && WHATSAPP_PACK_URL;
            return (
              <li key={p.id} className="platform" data-busy={mine}>
                <span className="platform-marks">
                  {PLATFORM_MARKS[p.id].map((id) => (
                    <BrandMark key={id} id={id} size={PLATFORM_MARKS[p.id].length > 1 ? 22 : 30} />
                  ))}
                </span>
                <div className="platform-text">
                  <strong>{p.name}</strong>
                  <span className="platform-spec">{p.spec}</span>
                  <span className="platform-steps">
                    {oneTap ? 'On your phone: tap Add to WhatsApp — it opens in Sticker.ly, no unzipping. Or download the files.' : p.steps}
                  </span>
                  {oneTap && (
                    <a className="wa-add" href={WHATSAPP_PACK_URL} target="_blank" rel="noopener noreferrer">
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                      Add to WhatsApp
                    </a>
                  )}
                </div>
                <button type="button" className="dl-btn" onClick={() => start([p.id], p.id)} disabled={!!busy && !mine} aria-label={`Download ${p.name} pack`}>
                  {mine ? (
                    <Progress pct={pct} />
                  ) : (
                    <>
                      <span className="dl-label">Download</span>
                      <svg className="dl-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="M8 2.5v7.5m0 0L5 7m3 3l3-3M3 12.5h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        {error && <p className="pack-error" role="alert">{error}</p>}

        <footer className="pack-foot">
          <span className="pack-count" aria-live="polite">
            {busy ? `Building ${list.length} stickers… ${pct}%` : `${list.length} stickers · every platform in one zip`}
          </span>
          {busy ? (
            <button type="button" className="ghost-btn" onClick={() => abortRef.current?.abort()}>Cancel</button>
          ) : null}
          <button type="button" className="primary-btn" onClick={() => start(ALL_IDS, 'everything')} disabled={!!busy && busy !== 'everything'}>
            {busy === 'everything' ? <Progress pct={pct} light /> : 'Download everything'}
          </button>
        </footer>
      </div>
    </dialog>
  );
}

function Progress({ pct, light }) {
  return (
    <span className={`progress ${light ? 'progress-light' : ''}`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <span className="progress-bar" style={{ transform: `scaleX(${pct / 100})` }} />
      <span className="progress-label">{pct}%</span>
    </span>
  );
}
