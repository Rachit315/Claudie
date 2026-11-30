import { rasterize } from './export/raster.js';

// What a copied sticker looks like: a 512 x 512 transparent PNG (the same
// canvas WhatsApp, Telegram and Signal use for stickers), plus the original
// SVG for apps that accept vectors (Figma, Illustrator, Keynote…).
export const COPY_SIZE = 512;
export const COPY_MARGIN = 16;

export function slug(title) {
  return title.toLowerCase().replace(/[“”"']/g, '').replace(/\+/g, 'plus').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function stickerPng(sticker) {
  return rasterize(sticker, { size: COPY_SIZE, margin: COPY_MARGIN });
}

function svgSupported() {
  try {
    return typeof ClipboardItem !== 'undefined' && typeof ClipboardItem.supports === 'function' && ClipboardItem.supports('image/svg+xml');
  } catch {
    return false;
  }
}

/**
 * Puts the sticker on the clipboard.
 * Returns 'copied-svg' (PNG + SVG), 'copied' (PNG only) or 'downloaded'
 * (clipboard blocked, so the PNG was saved instead).
 */
export async function copySticker(sticker) {
  // Hand ClipboardItem the *promise* so Safari keeps the user gesture alive
  // while the PNG is being encoded.
  const png = stickerPng(sticker);
  const canWrite = !!navigator.clipboard?.write && typeof ClipboardItem !== 'undefined';

  if (canWrite && svgSupported()) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'image/png': png,
          'image/svg+xml': new Blob([sticker.svg], { type: 'image/svg+xml' }),
        }),
      ]);
      return 'copied-svg';
    } catch {
      /* some platforms refuse the SVG flavour — retry with PNG alone */
    }
  }
  if (canWrite) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
      return 'copied';
    } catch {
      /* fall through to download */
    }
  }
  downloadBlob(await png, `claude-${slug(sticker.title)}.png`);
  return 'downloaded';
}

export async function downloadSticker(sticker) {
  downloadBlob(await stickerPng(sticker), `claude-${slug(sticker.title)}.png`);
}
