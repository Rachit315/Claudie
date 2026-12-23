import { zipSync } from 'fflate';
import { downloadBlob } from '../clipboard.js';

/*
 * Getting an animated GIF into someone else's chat, the way each platform
 * actually allows it:
 *
 *  - Send (phones and most desktops): the real GIF file goes to the system share
 *    menu → WhatsApp, Telegram, iMessage, Mail, Teams… receive an animated GIF.
 *  - Copy link: no browser can put an animated GIF on the clipboard (it becomes
 *    a still PNG), and no chat app animates a link preview. So this copies the
 *    GIF's share page: a pasted link shows a big preview, and opening it plays
 *    the GIF with a one-tap Send. Rich editors (Gmail, Notion) get the <img>.
 *  - Download / drag: the .gif file itself.
 */

// the Christmas drop keeps its files together under /christmas
const root = (id) => (id.startsWith('xmas-') ? '/christmas' : '');
export const gifUrl = (id) => `${root(id)}/gifs/${id}.gif`;
export const absoluteGifUrl = (id) => new URL(gifUrl(id), location.origin).href;
/** The GIF's share page: a pasted link shows a big preview in WhatsApp, X,
 *  LinkedIn, Discord and Telegram, and opens to the animated GIF + "Send". */
export const sharePageUrl = (id) => new URL(`${root(id)}/g/${id}/`, location.origin).href;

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

/**
 * True where the system share menu can take a GIF file: phones, and desktop
 * Chrome/Edge on Windows and Safari on macOS. This is the only way a website can
 * hand an *animated* GIF to another app — the clipboard can't hold one.
 */
export function canShareGifFiles() {
  try {
    if (!navigator.canShare) return false;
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

/**
 * Copies the share-page link (plain text: chat apps turn it into a big preview
 * card) plus the animated GIF itself as HTML, for rich editors like Gmail and
 * Notion that paste the <img> and keep it animated.
 */
export async function copyGifLink(gif) {
  const url = sharePageUrl(gif.id);
  const html = `<a href="${url}"><img src="${absoluteGifUrl(gif.id)}" alt="${gif.title.replace(/"/g, '&quot;')}" width="176" height="208"></a>`;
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
export async function downloadAllGifs(gifs, onProgress, name = 'claudie-gifs') {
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
  downloadBlob(new Blob([zip], { type: 'application/zip' }), `${name}-${gifs.length}.zip`);
}
