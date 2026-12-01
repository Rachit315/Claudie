import React, { useEffect, useRef, useState } from 'react';
import Peel from './Peel.jsx';
import { CopyGlyph, CheckGlyph } from './CopyCount.jsx';
import { downloadBlob } from '../clipboard.js';
import { NPM_PACKAGE, componentName } from '../stickers/names.js';

const BACKGROUNDS = [
  { id: 'dark', label: 'Dark', color: '#1c1b1a' },
  { id: 'light', label: 'White', color: '#ffffff' },
  { id: 'cream', label: 'Cream', color: '#fbf0d0' },
  { id: 'sky', label: 'Sky', color: '#dcebff' },
  { id: 'none', label: 'Transparent' },
];
const SIZE_MIN = 48;
const SIZE_MAX = 200;

/**
 * A sticker up close: preview it at any size on different backgrounds, try the
 * peel, and copy the React code for it (from the claudie-stickers package).
 */
export default function StickerDialog({ sticker, onClose, onCopy }) {
  const ref = useRef(null);
  const [closing, setClosing] = useState(false);
  const [size, setSize] = useState(130);
  const [bg, setBg] = useState('dark');
  const [peel, setPeel] = useState(true);
  const [tab, setTab] = useState('direct');
  const [shown, setShown] = useState(sticker); // keeps content while the exit plays
  if (sticker && sticker !== shown) setShown(sticker);

  useEffect(() => {
    const d = ref.current;
    if (sticker && d && !d.open) {
      setClosing(false);
      d.showModal();
    }
  }, [sticker]);

  const requestClose = () => {
    setClosing(true);
    setTimeout(() => {
      ref.current?.close();
      setClosing(false);
      onClose();
    }, 160);
  };

  const s = shown;
  const name = s ? componentName(s.id) : '';
  const props = [tab === 'dynamic' && `name="${s?.id}"`, `size={${size}}`, peel && 'peel'].filter(Boolean);
  const comp = tab === 'direct' ? name : 'ClaudieSticker';
  const code = s
    ? `import { ${comp} } from "${NPM_PACKAGE}";\n\n<${comp}\n${props.map((p) => `  ${p}`).join('\n')}\n/>`
    : '';

  return (
    <dialog
      ref={ref}
      className="pack sd"
      data-closing={closing}
      aria-labelledby="sd-title"
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) requestClose();
      }}
    >
      {s && (
        <div className="pack-inner sd-inner">
          <header className="pack-head sd-head">
            <div>
              <h2 id="sd-title">{s.title}</h2>
              <p className="sd-meta">
                <code>{s.id}</code>
                <span aria-hidden="true">·</span>
                {s.category}
              </p>
            </div>
            <button type="button" className="icon-btn" onClick={requestClose} aria-label="Close">
              <svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5l7 7m0-7l-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
          </header>

          <div className="sd-stage" data-bg={bg} data-peel={peel} style={BACKGROUNDS.find((b) => b.id === bg)?.color ? { background: BACKGROUNDS.find((b) => b.id === bg).color } : undefined}>
            <div className="sd-art" style={{ width: size, height: size }}>
              <Peel sticker={s} />
            </div>
            {peel && (
              <span className="sd-stage-hint" aria-hidden="true">
                <span className="hint-hover">Hover to peel</span>
                <span className="hint-touch">Press to peel</span>
              </span>
            )}
          </div>

          <div className="sd-controls">
            <label className="sd-row sd-size">
              <span className="sd-label">Size</span>
              <input
                type="range"
                min={SIZE_MIN}
                max={SIZE_MAX}
                step={2}
                value={size}
                onChange={(e) => setSize(+e.target.value)}
                style={{ '--fill': `${((size - SIZE_MIN) / (SIZE_MAX - SIZE_MIN)) * 100}%` }}
              />
              <output className="sd-value">{size}px</output>
            </label>

            <div className="sd-row sd-row-split">
              <div className="sd-row" role="radiogroup" aria-label="Preview background">
                <span className="sd-label" aria-hidden="true">Background</span>
                <span className="sd-swatches">
                  {BACKGROUNDS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      role="radio"
                      aria-checked={bg === b.id}
                      aria-label={b.label}
                      title={b.label}
                      className={`sd-swatch sd-swatch-${b.id}`}
                      style={b.color ? { background: b.color } : undefined}
                      onClick={() => setBg(b.id)}
                    />
                  ))}
                </span>
              </div>

              <label className="sd-row sd-toggle-row">
                <span className="sd-label">Peel effect</span>
                <input type="checkbox" role="switch" className="sd-switch" checked={peel} onChange={(e) => setPeel(e.target.checked)} />
              </label>
            </div>
          </div>

          <section className="sd-usage" aria-labelledby="sd-usage-title">
            <div className="sd-usage-head">
              <h3 id="sd-usage-title">Usage</h3>
              <div className="sd-actions">
                <CopyStickerButton onCopy={() => onCopy(s)} />
                <button
                  type="button"
                  className="sd-btn"
                  onClick={() => downloadBlob(new Blob([s.svg], { type: 'image/svg+xml' }), `${s.id}.svg`)}
                >
                  <DownloadGlyph /> SVG
                </button>
              </div>
            </div>

            <InstallLine />

            <div className="sd-code">
              <div className="sd-code-bar">
                <div className="sd-tabs" role="tablist" aria-label="Import style">
                  <button type="button" role="tab" id="sd-tab-direct" aria-selected={tab === 'direct'} aria-controls="sd-code-panel" onClick={() => setTab('direct')}>
                    Direct import
                  </button>
                  <button type="button" role="tab" id="sd-tab-dynamic" aria-selected={tab === 'dynamic'} aria-controls="sd-code-panel" onClick={() => setTab('dynamic')}>
                    Dynamic
                  </button>
                </div>
                <CopyButton text={code} label="Copy code" />
              </div>
              <pre id="sd-code-panel" role="tabpanel" aria-labelledby={`sd-tab-${tab}`} className="sd-pre" tabIndex={0}>
                <code>
                  <Highlight comp={comp} props={props} />
                </code>
              </pre>
            </div>
          </section>
        </div>
      )}
    </dialog>
  );
}

/** `npm i claudie-stickers` with a copy button — also used in the hero */
export function InstallLine({ className = '' }) {
  const cmd = `npm i ${NPM_PACKAGE}`;
  return (
    <div className={`install ${className}`}>
      <code>
        <span className="install-prompt" aria-hidden="true">$</span>
        {cmd}
      </code>
      <CopyButton text={cmd} label="Copy install command" iconOnly />
    </div>
  );
}

function CopyButton({ text, label, iconOnly = false }) {
  const [done, setDone] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // older browsers / blocked clipboard: a hidden textarea still works
      const t = document.createElement('textarea');
      t.value = text;
      t.setAttribute('readonly', '');
      t.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(t);
      t.select();
      document.execCommand('copy');
      t.remove();
    }
    setDone(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1400);
  };
  return (
    <button type="button" className={`copy-btn ${iconOnly ? 'copy-btn-icon' : ''}`} data-done={done} onClick={copy} aria-label={iconOnly ? label : undefined}>
      <span className="copy-btn-glyphs" aria-hidden="true">
        <CopyGlyph className="copy-btn-copy" size={14} />
        <CheckGlyph className="copy-btn-check" size={14} />
      </span>
      {!iconOnly && <span>{done ? 'Copied' : label}</span>}
      <span className="sr-only" aria-live="polite">{done ? 'Copied' : ''}</span>
    </button>
  );
}

/** The page's toast sits under the modal, so this button confirms the copy itself. */
function CopyStickerButton({ onCopy }) {
  const [done, setDone] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className="sd-btn copy-btn-like"
      data-done={done}
      onClick={() => {
        onCopy();
        setDone(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setDone(false), 1400);
      }}
    >
      <span className="copy-btn-glyphs" aria-hidden="true">
        <CopyGlyph className="copy-btn-copy" size={14} />
        <CheckGlyph className="copy-btn-check" size={14} />
      </span>
      {done ? 'Copied' : 'Copy sticker'}
      <span className="sr-only" aria-live="polite">{done ? 'Sticker copied' : ''}</span>
    </button>
  );
}

function Highlight({ comp, props }) {
  return (
    <>
      <span className="tk-key">import</span> {'{ '}
      <span className="tk-comp">{comp}</span>
      {' }'} <span className="tk-key">from</span> <span className="tk-str">&quot;{NPM_PACKAGE}&quot;</span>;{'\n\n'}
      <span className="tk-punc">&lt;</span>
      <span className="tk-comp">{comp}</span>
      {'\n'}
      {props.map((p) => {
        const [k, v] = p.split('=');
        return (
          <React.Fragment key={k}>
            {'  '}
            <span className="tk-attr">{k}</span>
            {v !== undefined && (
              <>
                <span className="tk-punc">=</span>
                <span className={v.startsWith('"') ? 'tk-str' : 'tk-num'}>{v}</span>
              </>
            )}
            {'\n'}
          </React.Fragment>
        );
      })}
      <span className="tk-punc">/&gt;</span>
    </>
  );
}

function DownloadGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2.5v7.5m0 0L5 7m3 3l3-3M3 12.5h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
