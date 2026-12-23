import React, { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { STICKERS, CATEGORIES } from './stickers/catalog.js';
import { copySticker } from './clipboard.js';
import { playCopy } from './sound.js';
import { useCopyCounter } from './counter.js';
import StickerCard from './components/StickerCard.jsx';
import Hero from './components/Hero.jsx';
import Intro from './components/Intro.jsx';
import Toast from './components/Toast.jsx';
import PackDialog from './components/PackDialog.jsx';
import StickerDialog from './components/StickerDialog.jsx';
import GifSection from './components/GifSection.jsx';
import Footer from './components/Footer.jsx';
import { CHRISTMAS } from './christmas/config.js';
import HeroScene from './christmas/HeroScene.jsx';
import ChristmasDrop from './christmas/ChristmasDrop.jsx';
import { copyChristmasSticker } from './christmas/copy.js';
import { gifUrl } from './gifs/share.js';

const byId = Object.fromEntries(STICKERS.map((s) => [s.id, s]));
const HERO = byId['coding-coffee'];
// striking, varied stickers that can end up pinned to the hero's corners (4 picked per visit)
const CORNER_POOL = ['coding-coffee', 'rocket', 'thumbs-up', 'magic', 'vibing', 'cooking', 'party', 'debugging', 'sleeping', 'parachute', 'dj', 'in-love', 'gaming', 'fireworks', 'trophy', 'boba', 'pizza', 'idea']
  .map((id) => byId[id])
  .filter(Boolean);

function pickCorners() {
  const a = CORNER_POOL.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, 4);
}

const prefersReducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// no intro without a real viewport to play it in (prerender, hidden iframes, 0x0 windows)
const canPlayIntro = () => !prefersReducedMotion() && window.innerWidth > 0 && window.innerHeight > 0;
const SUGGESTIONS = ['coffee', 'lgtm', 'party hat', 'sleeping', 'pizza', 'deploy', 'cat'];

function tokenize(q) {
  return q.toLowerCase().replace(/[“”"']/g, '').split(/\s+/).filter(Boolean);
}

function matches(s, tokens) {
  return tokens.every((t) => s.search.includes(t) || (t.length > 3 && t.endsWith('s') && s.search.includes(t.slice(0, -1))));
}

export default function App() {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');
  const [toast, setToast] = useState(null);
  const [intro, setIntro] = useState(true);
  const [packOpen, setPackOpen] = useState(false);
  const [detail, setDetail] = useState(null); // sticker shown in the details dialog
  // intro → revealing (hero copy entering, corners in flight) → done
  const [stage, setStage] = useState(() => (canPlayIntro() ? 'intro' : 'done'));
  const [corners] = useState(pickCorners);
  const { count: copies, record: recordCopy } = useCopyCounter();
  const gridRef = useRef(null);
  const [cols, setCols] = useState(1);
  const cornerRefs = useRef([]);

  // the intro owns the screen: start at the top, no scrolling until it hands off
  useLayoutEffect(() => {
    if (stage === 'done') {
      document.documentElement.classList.remove('is-intro');
      return;
    }
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    document.documentElement.classList.add('is-intro');
  }, [stage]);
  const searchRef = useRef(null);
  const isPhone = useMediaQuery('(max-width: 640px)');
  const toastTimer = useRef();
  const deferredQuery = useDeferredValue(query);

  // entrance stagger plays once, when the grid first mounts — never on filtering
  useEffect(() => {
    if (stage !== 'done') return undefined;
    const t = setTimeout(() => setIntro(false), 1400);
    return () => clearTimeout(t);
  }, [stage]);

  // "/" focuses search, Escape clears it
  useEffect(() => {
    const onKey = (e) => {
      const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName);
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const tokens = useMemo(() => tokenize(deferredQuery), [deferredQuery]);

  const counts = useMemo(() => {
    const c = { All: 0 };
    for (const s of STICKERS) {
      if (!matches(s, tokens)) continue;
      c.All++;
      c[s.category] = (c[s.category] || 0) + 1;
    }
    return c;
  }, [tokens]);

  const results = useMemo(
    () => STICKERS.filter((s) => (cat === 'All' || s.category === cat) && matches(s, tokens)),
    [tokens, cat]
  );

  const showToast = useCallback((sticker, status, detail) => {
    clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), sticker, status, detail, visible: true });
    toastTimer.current = setTimeout(() => setToast((t) => (t ? { ...t, visible: false } : t)), status === 'pack' ? 4200 : 2400);
  }, []);

  const handleCopy = useCallback(
    async (sticker) => {
      playCopy(); // inside the click, so the browser allows audio
      try {
        const status = await copySticker(sticker);
        showToast(sticker, status);
        if (status.startsWith('copied')) recordCopy();
      } catch (err) {
        console.error(err);
      }
    },
    [showToast, recordCopy]
  );

  const handleGifDone = useCallback(
    (item, status) => {
      showToast(item, status);
      if (['gif-link', 'gif-shared', 'xmas-copied'].includes(status)) recordCopy();
    },
    [showToast, recordCopy]
  );
  const handleRoamer = useCallback(
    async (gif) => {
      playCopy();
      handleGifDone({ url: gifUrl(gif.id), title: gif.title }, await copyChristmasSticker(gif));
    },
    [handleGifDone]
  );

  // how many columns the grid has right now, so the last row can be padded
  // with blank cells and the hairlines always close into a full rectangle
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return undefined;
    const measure = () => setCols(getComputedStyle(el).gridTemplateColumns.split(' ').length || 1);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [stage, results.length > 0]);
  const fillers = (cols - (results.length % cols)) % cols;

  const clear = () => {
    setQuery('');
    searchRef.current?.focus();
  };

  return (
    <>
      {stage === 'intro' || stage === 'revealing' ? (
        <Intro
          stickers={STICKERS}
          corners={corners}
          cornerRefs={cornerRefs}
          // stages only move forward, so a late timer can never rewind the handoff
          onReveal={() => setStage((s) => (s === 'intro' ? 'revealing' : s))}
          onDone={() => setStage('done')}
        />
      ) : null}

      <main id="top">
        <Hero
          count={STICKERS.length}
          corners={corners}
          cornerRefs={cornerRefs}
          revealed={stage !== 'intro'}
          handedOff={stage === 'done'}
          copies={copies}
          onPack={() => setPackOpen(true)}
          onCopy={handleCopy}
          christmas={CHRISTMAS.on}
        >
          {CHRISTMAS.on && <HeroScene active={stage === 'done'} onCopy={handleRoamer} />}
        </Hero>

        {CHRISTMAS.on && stage === 'done' && <ChristmasDrop onDone={handleGifDone} />}

        {stage !== 'done' ? null : (
          // after the intro, like the shelf: 50 animating GIFs shouldn't compete with it
          <GifSection onDone={handleGifDone} />
        )}

        <section id="shelf" className="shelf" aria-labelledby="shelf-title">
          <h2 id="shelf-title" className="sr-only">All stickers</h2>
          <div className="controls">
            <div className="search">
              <SearchIcon />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    if (query) setQuery('');
                    else e.currentTarget.blur();
                  }
                }}
                placeholder={isPhone ? 'Search 300 stickers…' : 'What is Claude doing? Try “coffee”, “lgtm”, “party hat”…'}
                aria-label="Search stickers"
                autoComplete="off"
                spellCheck={false}
              />
              {query ? (
                <button type="button" className="search-clear" onClick={clear} aria-label="Clear search">
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5l7 7m0-7l-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                </button>
              ) : (
                <kbd className="search-kbd" aria-hidden="true">/</kbd>
              )}
            </div>
            <div className="chips" role="toolbar" aria-label="Filter by category">
              {['All', ...CATEGORIES].map((c) => (
                <button
                  key={c}
                  type="button"
                  className="chip"
                  aria-pressed={cat === c}
                  onClick={() => setCat(c)}
                  disabled={!counts[c] && cat !== c}
                >
                  {c}
                  <span className="chip-count">{counts[c] || 0}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="result-line" aria-live="polite">
            {results.length === STICKERS.length
              ? `All ${STICKERS.length} stickers`
              : `${results.length} sticker${results.length === 1 ? '' : 's'}${deferredQuery ? ` for “${deferredQuery.trim()}”` : ''}${cat !== 'All' ? ` in ${cat}` : ''}`}
            <span className="result-actions">
              <span className="result-tip">Click to copy · <span aria-hidden="true">&lt;/&gt;</span> for code</span>
              <button type="button" className="pack-btn" onClick={() => setPackOpen(true)}>
                <PackIcon /> Sticker pack
              </button>
            </span>
          </p>

          {stage !== 'done' ? (
            // the shelf is below the fold: mount it after the intro so its 600
            // images never compete with the falling stickers for the main thread
            <div className="grid-pending" aria-hidden="true" />
          ) : results.length ? (
            <ul ref={gridRef} className="grid" data-intro={intro}>
              {results.map((s, i) => (
                <StickerCard key={s.id} sticker={s} index={i} onCopy={handleCopy} onOpen={setDetail} />
              ))}
              {Array.from({ length: fillers }, (_, i) => (
                <li key={`fill-${i}`} className="card-filler" aria-hidden="true" />
              ))}
            </ul>
          ) : (
            <div className="empty">
              <img src={byId['crying']?.url} alt="" width="120" height="120" />
              <p>
                No stickers for <strong>“{deferredQuery.trim()}”</strong>
                {cat !== 'All' && <> in {cat}</>}.
              </p>
              <div className="empty-suggest">
                <span>Try</span>
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" className="chip" onClick={() => { setQuery(s); setCat('All'); }}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      <Footer count={copies} stickers={STICKERS} onCopy={handleCopy} />

      <Toast toast={toast} />

      <PackDialog
        open={packOpen}
        onClose={() => setPackOpen(false)}
        all={STICKERS}
        results={results}
        onDone={(name) => showToast(HERO, 'pack', name)}
      />

      <StickerDialog sticker={detail} onClose={() => setDetail(null)} onCopy={handleCopy} />
    </>
  );
}

function PackIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2v8m0 0L5 7m3 3l3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2.5 10.5v1.5a1.5 1.5 0 001.5 1.5h8a1.5 1.5 0 001.5-1.5v-1.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function useMediaQuery(query) {
  const [match, setMatch] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

function SearchIcon() {
  return (
    <svg className="search-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="4.75" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
