// Turns a sticker's SVG into crisp, transparent bitmaps at exact platform sizes.
//
// Every export is scaled by a whole number of pixels per art cell, so pixel
// art never blurs or gets uneven "fat" pixels, and centred in a square canvas
// with a transparent margin (WhatsApp asks for 16px on 512).

import { encodePNG } from './png.js';

const CELL = 8; // the SVG's natural size is 42 cells * 8px = 336px
const cache = new Map();

export function loadImage(sticker) {
  if (cache.has(sticker.id)) return cache.get(sticker.id);
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not decode sticker ${sticker.id}`));
    img.src = sticker.url;
  });
  cache.set(sticker.id, p);
  return p;
}

function makeCanvas(size) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(size, size);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

function toBlob(canvas, type, quality) {
  if (canvas.convertToBlob) return canvas.convertToBlob({ type, quality });
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Image encode failed'))), type, quality)
  );
}

/** Draws the sticker into a size x size transparent canvas. */
export async function drawSticker(sticker, size, margin) {
  const img = await loadImage(sticker);
  const { x, y, w, h } = sticker.bbox;
  const scale = Math.max(1, Math.floor((size - margin * 2) / Math.max(w, h)));
  const dw = w * scale;
  const dh = h * scale;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(img, x * CELL, y * CELL, w * CELL, h * CELL, Math.round((size - dw) / 2), Math.round((size - dh) / 2), dw, dh);
  return canvas;
}

/**
 * @param {object} sticker
 * @param {{size:number, margin?:number, type?:string, quality?:number}} opts
 * @returns {Promise<Blob>}
 */
export async function rasterize(sticker, { size, margin = 0, type = 'image/png', quality } = {}) {
  const canvas = await drawSticker(sticker, size, margin);
  if (type === 'image/png') {
    const pixels = canvas.getContext('2d').getImageData(0, 0, size, size);
    return new Blob([encodePNG(pixels)], { type: 'image/png' });
  }
  return toBlob(canvas, type, quality);
}

let webpSupport;
/** Safari can decode WebP but cannot encode it from a canvas. */
export function canEncodeWebp() {
  if (webpSupport === undefined) {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 1;
      webpSupport = c.toDataURL('image/webp').startsWith('data:image/webp');
    } catch {
      webpSupport = false;
    }
  }
  return webpSupport;
}
