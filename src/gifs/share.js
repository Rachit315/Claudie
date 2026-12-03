import { zipSync } from 'fflate';
import { downloadBlob } from '../clipboard.js';

/*
 * Getting an animated GIF into someone else's chat, the way each platform
 * actually allows it:
 *
 *  - Phones (touch + Web Share with files): the real GIF file goes to the share
 *    sheet → WhatsApp, Telegram, iMessage, Instagram send it as a GIF.
 *  - Desktop: no browser can put an animated GIF on the clipboard (only a still
 *    PNG frame), so "copy" copies the GIF's link. Discord, Slack and X play a
 *    pasted .gif link inline; rich editors (Gmail, Notion) get an <img> as HTML.
 *  - Everywhere: drag the GIF into a chat, or download it.
 */

export const gifUrl = (id) => `/gifs/${id}.gif`;
export const absoluteGifUrl = (id) => new URL(gifUrl(id), location.origin).href;

const blobs = new Map();
/** Fetch (and keep) the GIF's bytes. The <img> already loaded it, so this is a cache hit. */
export function gifBlob(id) {
  if (!blobs.has(id)) {
    const p = fetch(gifUrl(id)).then((r) => {
      if (!r.ok) throw new Error(`GIF ${id}: ${r.status}`);
      return r.blob();
    });
    p.catch(() => blobs.delete(id));
    blobs.set(id, p);
  }
  return blobs.get(id);
}

/** True on phones/tablets that can hand a file to the native share sheet. */
export function canShareGifFiles() {
  try {
    if (!navigator.canShare || typeof matchMedia !== 'function' || !matchMedia('(pointer: coarse)').matches) return false;
    return navigator.canShare({ files: [new File([new Blob()], 'claudie.gif', { type: 'image/gif' })] });
  } catch {
    return false;
  }
}

/** @returns {'shared'|'cancelled'|'downloaded'} */
export async function shareGif(gif) {
  const blob = await gifBlob(gif.id);
  const file = new File([blob], `claudie-${gif.id}.gif`, { type: 'image/gif' });
  try {
    // files only: several apps (WhatsApp among them) drop the file when text rides along
    await navigator.share({ files: [file] });
    return 'shared';
  } catch (e) {
    if (e?.name === 'AbortError') return 'cancelled';
    downloadBlob(blob, file.name); // share refused (e.g. the tap's activation expired): save it instead
    return 'downloaded';
  }
}

/** Copies the GIF's link (plain text) plus an <img> (HTML) for rich editors. */
export async function copyGifLink(gif) {
  const url = absoluteGifUrl(gif.id);
  const html = `<img src="${url}" alt="${gif.title.replace(/"/g, '&quot;')}" width="176" height="208">`;
  try {
    if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
      await navigator.clipboard.write([
        new ClipboardItem({ 'text/plain': new Blob([url], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) }),
      ]);
      return 'copied';
    }
  } catch {
    /* fall through */
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    // last resort for locked-down browsers
    const t = document.createElement('textarea');
    t.value = url;
    t.setAttribute('readonly', '');
    t.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok ? 'copied' : 'failed';
  }
}

export async function downloadGif(gif) {
  downloadBlob(await gifBlob(gif.id), `claudie-${gif.id}.gif`);
}

/** All GIFs in one zip (stored, not re-compressed: GIF is already compressed). */
export async function downloadAllGifs(gifs, onProgress) {
  const files = {};
  let done = 0;
  const queue = gifs.slice();
  const worker = async () => {
    while (queue.length) {
      const g = queue.shift();
      files[`claudie-${g.id}.gif`] = new Uint8Array(await (await gifBlob(g.id)).arrayBuffer());
      onProgress?.(++done, gifs.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  const zip = zipSync(files, { level: 0 });
  downloadBlob(new Blob([zip], { type: 'application/zip' }), `claudie-gifs-${gifs.length}.zip`);
}
