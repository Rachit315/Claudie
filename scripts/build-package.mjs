#!/usr/bin/env node
/**
 * Builds the `claudie-stickers` npm package from the site's own sticker catalog,
 * so the package and the site can never drift apart.
 *
 *   npm run build:package          → packages/claudie-stickers/dist
 *
 * Output (ESM, tree-shakable, no dependencies besides React):
 *   dist/core.js              the shared <Sticker> renderer + peel effect
 *   dist/stickers/<name>.js   one module per sticker (default export = component)
 *   dist/meta.js              names, titles, categories (no artwork)
 *   dist/dynamic.js           <ClaudieSticker name="…"> — lazy-loads one sticker
 *   dist/index.js             named exports for all 300 + the dynamic component
 *   dist/index.d.ts           types, including a StickerName union
 */
import { mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STICKERS } from '../src/stickers/catalog.js';
import { NPM_PACKAGE, componentName } from '../src/stickers/names.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkgDir = join(root, 'packages', 'claudie-stickers');
const dist = join(pkgDir, 'dist');
const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));
if (pkg.name !== NPM_PACKAGE) throw new Error(`package.json name "${pkg.name}" ≠ NPM_PACKAGE "${NPM_PACKAGE}" in src/stickers/names.js`);

/* ------------------------------------------------------------- svg compaction
 * The engine emits one <rect> per pixel run (~17 KB per sticker). Consecutive
 * rects with the same fill become one <path> of `M x y h w v h h -w z`
 * subpaths. Paint order is preserved exactly; nothing is reordered across
 * colours, so the result renders pixel-identical (checked by verify step).
 */
const RECT = /<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" fill="(#[0-9A-Fa-f]{6})"(?: fill-opacity="([\d.]+)")?\/>/g;

export function compactSvg(svg) {
  const [vx, vy, vw, vh] = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  if (vx || vy) throw new Error('expected a viewBox starting at 0 0');
  const rects = [...svg.matchAll(RECT)];
  if ((svg.match(/<rect/g) || []).length !== rects.length) throw new Error('unexpected <rect> shape — compaction would drop pixels');

  // 1. paint every rect, in order, onto a pixel grid ("source-over" compositing),
  //    so overlapping translucent shadows end up exactly as a renderer draws them
  const px = new Float64Array(vw * vh * 4); // straight-alpha r, g, b, a in 0..1
  for (const m of rects) {
    const [, X, Y, W, H, hex, op] = m;
    const sr = parseInt(hex.slice(1, 3), 16) / 255;
    const sg = parseInt(hex.slice(3, 5), 16) / 255;
    const sb = parseInt(hex.slice(5, 7), 16) / 255;
    const sa = op === undefined ? 1 : +op;
    for (let y = +Y; y < +Y + +H; y++) {
      for (let x = +X; x < +X + +W; x++) {
        if (x < 0 || y < 0 || x >= vw || y >= vh) continue;
        const i = (y * vw + x) * 4;
        const da = px[i + 3];
        const oa = sa + da * (1 - sa);
        if (oa === 0) continue;
        px[i] = (sr * sa + px[i] * da * (1 - sa)) / oa;
        px[i + 1] = (sg * sa + px[i + 1] * da * (1 - sa)) / oa;
        px[i + 2] = (sb * sa + px[i + 2] * da * (1 - sa)) / oa;
        px[i + 3] = oa;
      }
    }
  }

  // 2. every pixel now has one final colour: draw each colour once, as
  //    horizontal runs. No two shapes overlap, so order no longer matters.
  const byColor = new Map();
  const hex2 = (v) => Math.round(v * 255).toString(16).padStart(2, '0').toUpperCase();
  for (let y = 0; y < vh; y++) {
    let x = 0;
    while (x < vw) {
      const i = (y * vw + x) * 4;
      if (px[i + 3] < 0.0005) {
        x++;
        continue;
      }
      const key = `#${hex2(px[i])}${hex2(px[i + 1])}${hex2(px[i + 2])}|${+px[i + 3].toFixed(3)}`;
      let end = x + 1;
      while (end < vw) {
        const j = (y * vw + end) * 4;
        if (px[j + 3] < 0.0005 || `#${hex2(px[j])}${hex2(px[j + 1])}${hex2(px[j + 2])}|${+px[j + 3].toFixed(3)}` !== key) break;
        end++;
      }
      byColor.set(key, (byColor.get(key) || '') + `M${x} ${y}h${end - x}v1h-${end - x}z`);
      x = end;
    }
  }
  // One <g> per colour, its runs split into small paths: Chrome anti-aliases a
  // path with many sub-shapes when scaled up (ignoring crispEdges), which blurs
  // the pixel edges. Up to ~16 runs per path stays crisp; 12 leaves headroom.
  const CHUNK = 12;
  const paths = [...byColor]
    .map(([key, d]) => {
      const [fill, a] = key.split('|');
      const segs = d.match(/M[^M]+/g);
      let inner = '';
      for (let i = 0; i < segs.length; i += CHUNK) inner += `<path d="${segs.slice(i, i + CHUNK).join('')}"/>`;
      return `<g fill="${fill}"${+a < 1 ? ` fill-opacity="${a}"` : ''}>${inner}</g>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="512" height="512" shape-rendering="crispEdges">${paths}</svg>`;
}


const js = (v) => JSON.stringify(v);

/* ------------------------------------------------------------------ files */
const CORE = `import { createElement, forwardRef, useInsertionEffect } from 'react';

/*
 * The peel: the sticker folds back from its bottom-right corner on hover.
 * Everything that affects layout is inline, so a sticker renders correctly on
 * the server and before this tiny stylesheet arrives; the stylesheet only adds
 * the hover state and the smooth transition.
 */
const CSS = \`@property --claudie-peel{syntax:'<number>';inherits:true;initial-value:0}
.claudie-sticker[data-peel]{transition:--claudie-peel 260ms cubic-bezier(.23,1,.32,1),transform 320ms cubic-bezier(.23,1,.32,1)}
.claudie-sticker[data-peel]:hover{--claudie-peel:.13}
.claudie-sticker[data-peel]:active{--claudie-peel:.48;transform:translateY(-4px) rotate(-4deg)}
@media (prefers-reduced-motion:reduce){.claudie-sticker[data-peel]{transition:--claudie-peel 120ms ease}.claudie-sticker[data-peel]:active{transform:none}}\`;

let injected = false;
function injectStyles() {
  if (injected || typeof document === 'undefined') return;
  injected = true;
  if (document.getElementById('claudie-stickers-css')) return;
  const el = document.createElement('style');
  el.id = 'claudie-stickers-css';
  el.textContent = CSS;
  document.head.appendChild(el);
}

const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', maxWidth: 'none' };

export function createSticker(name, title, k, svg, displayName) {
  const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

  const Sticker = forwardRef(function Sticker({ size = 96, peel = false, title: label = title, className, style, ...rest }, ref) {
    useInsertionEffect(() => {
      if (peel) injectStyles();
    }, [peel]);
    const dim = typeof size === 'number' ? size + 'px' : size;
    const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
    const img = (extra) => createElement('img', { src, alt: '', draggable: false, decoding: 'async', ...extra });

    const box = {
      position: 'relative',
      display: 'inline-block',
      flex: 'none',
      width: dim,
      height: dim,
      verticalAlign: 'middle',
      ...style,
    };

    if (!peel) {
      return createElement(
        'span',
        { ref, className: cx('claudie-sticker', className), 'data-sticker': name, style: box, ...a11y, ...rest },
        img({ style: { ...fill, position: 'static' } })
      );
    }

    // front: clipped along the fold line u + v = c. flap: the cut-off piece,
    // mirrored across the fold and drawn as the sticker's paper back.
    return createElement(
      'span',
      {
        ref,
        className: cx('claudie-sticker', className),
        'data-sticker': name,
        'data-peel': '',
        style: {
          ...box,
          '--k': k,
          '--c': 'max(calc(var(--k) - var(--claudie-peel, 0)), 1.001)',
          '--cut': 'calc((var(--c) - 1) * 100%)',
          overflow: 'clip',
          overflowClipMargin: '8px',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          filter: 'drop-shadow(0 1px 1px rgba(60,35,15,.16)) drop-shadow(0 5px 8px rgba(60,35,15,.08))',
          ...style,
        },
        ...a11y,
        ...rest,
      },
      img({ style: { ...fill, clipPath: 'polygon(0 0, 100% 0, 100% var(--cut), var(--cut) 100%, 0 100%)' } }),
      createElement(
        'span',
        {
          'aria-hidden': true,
          style: {
            ...fill,
            transformOrigin: '0 0',
            transform: 'translate(calc(var(--c) * 100%), calc(var(--c) * 100%)) matrix(0, -1, -1, 0, 0, 0)',
            filter: 'drop-shadow(-1px -1px 1.5px rgba(40,25,10,.3))',
            pointerEvents: 'none',
          },
        },
        img({
          style: {
            ...fill,
            position: 'static',
            clipPath: 'polygon(100% var(--cut), 100% 100%, var(--cut) 100%)',
            filter: 'brightness(0) invert(.95) sepia(.12)',
          },
        })
      )
    );
  });

  Sticker.displayName = displayName;
  Sticker.stickerName = name;
  Sticker.title = title;
  Sticker.svg = svg;
  return Sticker;
}

function cx(a, b) {
  return b ? a + ' ' + b : a;
}
`;

const DYNAMIC = (names) => `import { createElement, forwardRef, useEffect, useState } from 'react';

const loaders = {
${names.map((n) => `  ${js(n)}: () => import('./stickers/${n}.js'),`).join('\n')}
};

const cache = new Map();

/** Load a sticker component by name (resolves to the component). */
export function loadSticker(name) {
  if (cache.has(name)) return Promise.resolve(cache.get(name));
  const load = loaders[name];
  if (!load) return Promise.reject(new Error('claudie-stickers: unknown sticker "' + name + '"'));
  return load().then((m) => {
    cache.set(name, m.default);
    return m.default;
  });
}

/**
 * <ClaudieSticker name="coding-coffee" size={130} peel />
 * Loads only the sticker it shows (a separate chunk per sticker), and holds
 * its exact size while loading, so nothing shifts.
 */
export const ClaudieSticker = forwardRef(function ClaudieSticker({ name, size = 96, ...rest }, ref) {
  const [Comp, setComp] = useState(() => cache.get(name) || null);

  useEffect(() => {
    let alive = true;
    if (cache.has(name)) {
      setComp(() => cache.get(name));
      return undefined;
    }
    setComp(null);
    loadSticker(name)
      .then((C) => alive && setComp(() => C))
      .catch((e) => console.warn(e.message));
    return () => {
      alive = false;
    };
  }, [name]);

  if (!Comp) {
    const dim = typeof size === 'number' ? size + 'px' : size;
    return createElement('span', {
      ref,
      className: 'claudie-sticker',
      'data-sticker': name,
      'aria-busy': true,
      style: { display: 'inline-block', width: dim, height: dim, verticalAlign: 'middle', ...rest.style },
    });
  }
  return createElement(Comp, { ref, size, ...rest });
});
`;

/* ------------------------------------------------------------------ build */
function build() {
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(join(dist, 'stickers'), { recursive: true });

  const names = STICKERS.map((s) => s.id);
  const seen = new Set();
  for (const s of STICKERS) {
    const c = componentName(s.id);
    if (seen.has(c)) throw new Error('duplicate component name ' + c);
    if (!/^[A-Z][A-Za-z0-9]*$/.test(c)) throw new Error('invalid component name ' + c);
    seen.add(c);
  }

  let before = 0;
  let after = 0;
  for (const s of STICKERS) {
    const svg = compactSvg(s.svg);
    before += s.svg.length;
    after += svg.length;
    writeFileSync(
      join(dist, 'stickers', `${s.id}.js`),
      `import { createSticker } from '../core.js';\n\nexport default createSticker(${js(s.id)}, ${js(s.title)}, ${+s.k.toFixed(4)}, ${js(svg)}, ${js(componentName(s.id))});\n`
    );
  }

  writeFileSync(join(dist, 'core.js'), CORE);
  writeFileSync(join(dist, 'dynamic.js'), DYNAMIC(names));
  writeFileSync(
    join(dist, 'meta.js'),
    `/** Every sticker: its name (for <ClaudieSticker name>), title, category and component export. */\nexport const stickers = ${js(
      STICKERS.map((s) => ({ name: s.id, title: s.title, category: s.category, component: componentName(s.id) }))
    )};\n\nexport const stickerNames = stickers.map((s) => s.name);\n`
  );
  writeFileSync(
    join(dist, 'index.js'),
    [
      `export { ClaudieSticker, loadSticker } from './dynamic.js';`,
      `export { stickers, stickerNames } from './meta.js';`,
      ...STICKERS.map((s) => `export { default as ${componentName(s.id)} } from './stickers/${s.id}.js';`),
      '',
    ].join('\n')
  );

  const union = names.map((n) => `  | ${js(n)}`).join('\n');
  const DTS_CORE = `import type { ForwardRefExoticComponent, HTMLAttributes, RefAttributes } from 'react';

export interface StickerProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'title'> {
  /** Width and height. A number is pixels; any CSS length works. Default 96. */
  size?: number | string;
  /** Peel the corner back on hover (and further while pressed). Default false. */
  peel?: boolean;
  /** Accessible name. Defaults to the sticker's title; pass "" for decorative use. */
  title?: string;
}

export interface StickerComponent extends ForwardRefExoticComponent<StickerProps & RefAttributes<HTMLSpanElement>> {
  /** The sticker's name, e.g. "coding-coffee". */
  readonly stickerName: StickerName;
  /** Human title, e.g. "Coding with coffee". */
  readonly title: string;
  /** The raw SVG markup (512 × 512, transparent). */
  readonly svg: string;
}

export type StickerName =
${union};
`;
  writeFileSync(
    join(dist, 'index.d.ts'),
    `${DTS_CORE}
export interface ClaudieStickerProps extends StickerProps {
  /** Which sticker to show. */
  name: StickerName;
}

/** Shows any sticker by name; loads only that one. */
export declare const ClaudieSticker: ForwardRefExoticComponent<ClaudieStickerProps & RefAttributes<HTMLSpanElement>>;
/** Preload a sticker by name. */
export declare function loadSticker(name: StickerName): Promise<StickerComponent>;

export interface StickerInfo {
  name: StickerName;
  title: string;
  category: ${[...new Set(STICKERS.map((s) => s.category))].map(js).join(' | ')};
  component: string;
}
export declare const stickers: readonly StickerInfo[];
export declare const stickerNames: readonly StickerName[];

${STICKERS.map((s) => `/** ${s.title.replace(/\*\//g, '')} */\nexport declare const ${componentName(s.id)}: StickerComponent;`).join('\n')}
`
  );

  console.log(`claudie-stickers@${pkg.version}: ${STICKERS.length} stickers → ${dist}`);
  console.log(`  svg ${(before / 1024).toFixed(0)} KB → ${(after / 1024).toFixed(0)} KB (${((1 - after / before) * 100).toFixed(0)}% smaller)`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) build();
