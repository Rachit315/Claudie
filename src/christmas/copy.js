import { gifBlob, absoluteGifUrl } from '../gifs/share.js';
import { downloadBlob } from '../clipboard.js';

export const stickerUrl = (id) => `/christmas/stickers/${id}.png`;
const stills = new Map();
const fetchStill = (id) => {
  if (!stills.has(id)) {
    const p = fetch(stickerUrl(id), { priority: 'high' }).then((r) => {
      if (!r.ok) throw new Error(`sticker ${id}: ${r.status}`);
      return r.blob();
    });
    p.catch(() => stills.delete(id));
    stills.set(id, p);
  }
  return stills.get(id);
};
/** Fetch the still ahead of the click (on hover or press), so copying is instant. */
export const warmSticker = (id) => { fetchStill(id).catch(() => {}); };

/**
 * Copy for pasting. No browser lets a page put an animated GIF on the clipboard,
 * so chats and design tools get the transparent still, and rich editors that read
 * HTML (Gmail, Notion, Docs) get the <img> of the GIF, which keeps moving.
 * @returns {'xmas-copied'|'gif-saved'}
 */
export async function copyChristmasSticker(gif) {
  try {
    const html = `<img src="${absoluteGifUrl(gif.id)}" alt="${gif.title.replace(/"/g, '&quot;')}" width="176" height="208">`;
    // the promise goes straight in, so Safari keeps the click's permission while it loads
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': fetchStill(gif.id), 'text/html': new Blob([html], { type: 'text/html' }) })]);
    return 'xmas-copied';
  } catch {
    downloadBlob(await gifBlob(gif.id), `claudie-${gif.id}.gif`); // clipboard blocked: the file is still useful
    return 'gif-saved';
  }
}
