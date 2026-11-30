import { zip, strToU8 } from 'fflate';
import { rasterize, canEncodeWebp } from './raster.js';
import { slug } from '../clipboard.js';

/*
 * Platform specs (as published by each platform):
 *  WhatsApp  – static sticker: WebP, exactly 512x512, < 100 KB, transparent, 16px margin.
 *              Packs hold 3–30 stickers + a 96x96 PNG tray icon (< 50 KB).
 *  Telegram  – static sticker: PNG/WebP, one side exactly 512px, < 512 KB.
 *  Discord   – server sticker: PNG 320x320, < 512 KB. Custom emoji: 128x128, < 256 KB,
 *              name 2–32 chars of [a-z0-9_].
 *  Slack     – custom emoji: square image, 128x128 recommended, < 128 KB.
 *  Everywhere else (iMessage, Instagram, Signal, Teams, Notion, Figma…): transparent PNG.
 */
export const PLATFORMS = [
  { id: 'whatsapp', name: 'WhatsApp', spec: '512 × 512 WebP · packs of 30 + tray icons', steps: 'Drag a .webp into a WhatsApp Web or Desktop chat, or use Stickers → Create. On a phone, import a pack folder with any sticker-maker app.' },
  { id: 'telegram', name: 'Telegram', spec: '512 × 512 PNG', steps: 'Message @Stickers, send /newpack, then send each PNG and pick an emoji.' },
  { id: 'discord', name: 'Discord', spec: '320 px stickers + 128 px emoji', steps: 'Server Settings → Stickers / Emoji → Upload. Names are already Discord-safe.' },
  { id: 'slack', name: 'Slack', spec: '128 × 128 emoji', steps: 'Workspace menu → Customize → Add custom emoji. Filenames are ready-made :names:.' },
  { id: 'png', name: 'iMessage, Instagram & more', spec: '1024 × 1024 transparent PNG', steps: 'Save to Photos or Files, then paste or attach anywhere — the background stays transparent.' },
  { id: 'svg', name: 'Designers', spec: 'Original SVG vectors', steps: 'Drop into Figma, Illustrator, Keynote or code. Scales to any size.' },
];

const CATEGORY_EMOJI = {
  Work: ['💻', '☕'], 'Food & Drink': ['😋', '🍕'], Music: ['🎵', '🎶'], Play: ['🎮', '🎉'],
  Creative: ['🎨', '✨'], Seasons: ['🌸', '❄️'], Feelings: ['😊', '❤️'], Signs: ['👍', '💬'],
};

const WHATSAPP_PACK_SIZE = 30;
const WA_MAX_BYTES = 100 * 1024;

const pad = (n, w = 3) => String(n).padStart(w, '0');

// Yield to the browser so progress paints. MessageChannel isn't throttled in
// background tabs the way setTimeout is (≥1s), so switching tabs mid-build
// doesn't stall the download.
const channel = typeof MessageChannel !== 'undefined' ? new MessageChannel() : null;
const yieldToBrowser = () =>
  channel
    ? new Promise((r) => {
        channel.port1.onmessage = () => r();
        channel.port2.postMessage(0);
      })
    : new Promise((r) => setTimeout(r, 0));

/** Discord/Slack-safe emoji names: claude_<slug>, ≤ 32 chars, unique. */
export function emojiNames(stickers) {
  const used = new Set();
  return stickers.map((s) => {
    const base = ('claude_' + slug(s.title).replace(/-/g, '_')).slice(0, 32).replace(/_+$/, '');
    let name = base;
    for (let i = 2; used.has(name); i++) name = base.slice(0, 32 - String(i).length - 1) + '_' + i;
    used.add(name);
    return name;
  });
}

async function bytes(blob) {
  return new Uint8Array(await blob.arrayBuffer());
}

async function whatsappSticker(sticker, webp) {
  if (!webp) return { data: await bytes(await rasterize(sticker, { size: 512, margin: 16 })), ext: 'png' };
  // lossless first (crispest pixel art); fall back to high-quality lossy if it's ever over 100 KB
  for (const q of [1, 0.92, 0.8]) {
    const blob = await rasterize(sticker, { size: 512, margin: 16, type: 'image/webp', quality: q });
    if (blob.type !== 'image/webp') break;
    if (blob.size <= WA_MAX_BYTES) return { data: await bytes(blob), ext: 'webp' };
  }
  return { data: await bytes(await rasterize(sticker, { size: 512, margin: 16 })), ext: 'png' };
}

function readme(title, lines) {
  return strToU8([title, '='.repeat(title.length), '', ...lines, ''].join('\r\n'));
}

/**
 * Builds a .zip of the given stickers for the chosen platforms.
 * @param {object[]} stickers
 * @param {string[]} platformIds
 * @param {{onProgress?: (done:number,total:number)=>void, signal?: AbortSignal}} opts
 * @returns {Promise<Uint8Array>}
 */
export async function buildPack(stickers, platformIds, { onProgress, signal } = {}) {
  const want = new Set(platformIds);
  const files = {};
  const STORE = { level: 0 }; // images are already compressed
  const add = (path, data, opts = STORE) => (files[path] = [data, opts]);
  const names = emojiNames(stickers);
  const webp = canEncodeWebp();

  const perSticker = [...want].reduce((n, id) => n + (id === 'discord' ? 2 : 1), 0);
  const total = stickers.length * perSticker;
  let done = 0;
  const tick = async () => {
    done++;
    if (done % 6 === 0 || done === total) {
      onProgress?.(done, total);
      await yieldToBrowser(); // keep the UI responsive
    }
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
  };

  const fileBase = (s, i) => `${pad(i + 1)}-${slug(s.title)}`;

  if (want.has('whatsapp')) {
    // WhatsApp packs must hold 3–30 stickers. Split evenly so no pack ever
    // ends up with a 1–2 sticker remainder (e.g. 31 → 16 + 15, not 30 + 1).
    const packs = [];
    const count = Math.max(1, Math.ceil(stickers.length / WHATSAPP_PACK_SIZE));
    let start = 0;
    for (let p = 0; p < count; p++) {
      const size = Math.floor(stickers.length / count) + (p < stickers.length % count ? 1 : 0);
      packs.push({ id: `pack-${pad(p + 1, 2)}`, items: stickers.slice(start, start + size) });
      start += size;
    }
    // a selection of 1–2 stickers can't form a valid pack; ship them as loose stickers
    const loose = packs.length === 1 && packs[0].items.length < 3;
    const contents = { android_play_store_link: '', ios_app_store_link: '', sticker_packs: [] };
    for (const [pi, pack] of packs.entries()) {
      const dir = loose ? 'whatsapp' : `whatsapp/${pack.id}`;
      const entry = {
        identifier: pack.id,
        name: `Claude Stickers ${pi + 1}`,
        publisher: 'Sticker Shelf',
        tray_image_file: 'tray.png',
        image_data_version: '1',
        avoid_cache: false,
        publisher_email: '',
        publisher_website: '',
        privacy_policy_website: '',
        license_agreement_website: '',
        stickers: [],
      };
      if (!loose) add(`${dir}/tray.png`, await bytes(await rasterize(pack.items[0], { size: 96, margin: 4 })));
      for (const s of pack.items) {
        const i = stickers.indexOf(s);
        const { data, ext } = await whatsappSticker(s, webp);
        const file = `${fileBase(s, i)}.${ext}`;
        add(`${dir}/${file}`, data);
        entry.stickers.push({ image_file: file, emojis: CATEGORY_EMOJI[s.category] || ['😊'] });
        await tick();
      }
      contents.sticker_packs.push(entry);
    }
    if (!loose) add('whatsapp/contents.json', strToU8(JSON.stringify(contents, null, 2)), {});
    add('whatsapp/HOW-TO-ADD.txt', readme('WhatsApp stickers', [
      `Each sticker is 512x512, transparent, ${webp ? 'WebP under 100 KB' : 'PNG (your browser cannot encode WebP; re-download in Chrome, Edge or Firefox for .webp)'} — WhatsApp's own sticker format.`,
      loose ? '' : `They are split into ${packs.length} pack folder(s) of up to 30 (WhatsApp's per-pack limit), each with a 96x96 tray.png icon.`,
      '',
      'WhatsApp Web / Desktop',
      '  - Drag any .webp file into a chat: it is sent as a sticker.',
      '  - Or open the emoji panel > Stickers > Create, and pick a file to keep it in your sticker tray.',
      '',
      'iPhone / Android',
      '  - Send yourself a sticker from WhatsApp Web, then tap it > Add to Favourites.',
      '  - Or import a whole pack-XX folder with any sticker-maker app (they read these files and the',
      '    contents.json directly) and tap "Add to WhatsApp".',
    ]), {});
  }

  if (want.has('telegram')) {
    for (const [i, s] of stickers.entries()) {
      add(`telegram/${fileBase(s, i)}.png`, await bytes(await rasterize(s, { size: 512, margin: 16 })));
      await tick();
    }
    add('telegram/HOW-TO-ADD.txt', readme('Telegram stickers', [
      'Each file is a 512x512 transparent PNG — the size Telegram requires for static stickers.',
      '',
      '1. Open a chat with @Stickers (Telegram\'s official sticker bot).',
      '2. Send /newpack and give your pack a name.',
      '3. Send a PNG from this folder as a FILE (not as a photo), then send an emoji for it.',
      '4. Repeat for each sticker (up to 120 per pack), then /publish.',
    ]), {});
  }

  if (want.has('discord')) {
    for (const [i, s] of stickers.entries()) {
      add(`discord/stickers/${names[i]}.png`, await bytes(await rasterize(s, { size: 320, margin: 8 })));
      await tick();
      add(`discord/emoji/${names[i]}.png`, await bytes(await rasterize(s, { size: 128, margin: 2 })));
      await tick();
    }
    add('discord/HOW-TO-ADD.txt', readme('Discord stickers & emoji', [
      'stickers/ — 320x320 transparent PNG (Discord server sticker size).',
      'emoji/    — 128x128 transparent PNG; filenames are valid emoji names (a-z, 0-9, _ ; max 32).',
      '',
      'Stickers: Server Settings > Stickers > Upload Sticker.',
      'Emoji:    Server Settings > Emoji > Upload Emoji (you can select many files at once).',
      'Then use them as :' + (names[0] || 'claude_sticker') + ': in any channel.',
    ]), {});
  }

  if (want.has('slack')) {
    for (const [i, s] of stickers.entries()) {
      add(`slack/${names[i]}.png`, await bytes(await rasterize(s, { size: 128, margin: 2 })));
      await tick();
    }
    add('slack/HOW-TO-ADD.txt', readme('Slack emoji', [
      'Each file is a 128x128 transparent PNG; the filename is the emoji name.',
      '',
      'Click your workspace name > Tools & settings > Customize workspace > Add custom emoji,',
      'upload a file and keep the suggested name. Use it as :' + (names[0] || 'claude_sticker') + ':',
    ]), {});
  }

  if (want.has('png')) {
    for (const [i, s] of stickers.entries()) {
      add(`png/${fileBase(s, i)}.png`, await bytes(await rasterize(s, { size: 1024, margin: 32 })));
      await tick();
    }
    add('png/HOW-TO-USE.txt', readme('Transparent PNGs', [
      'Each file is a 1024x1024 PNG with a transparent background.',
      '',
      'iMessage: save to Photos, then send it — or long-press it in Photos > "Add Sticker" (iOS 17+).',
      'Instagram stories, Signal, Teams, Google Chat, Notion, Keynote, Canva: paste or upload as an image.',
    ]), {});
  }

  if (want.has('svg')) {
    for (const [i, s] of stickers.entries()) {
      add(`svg/${fileBase(s, i)}.svg`, strToU8(s.svg), {});
      await tick();
    }
  }

  add('README.txt', readme('Claude Sticker Shelf — sticker pack', [
    `${stickers.length} pixel stickers of the Claude mascot, exported for: ${PLATFORMS.filter((p) => want.has(p.id)).map((p) => p.name).join(', ')}.`,
    'Every image has a transparent background. Each folder has a HOW-TO file for that platform.',
    '',
    'Fan-made. Claude is a trademark of Anthropic; this pack is not affiliated with Anthropic.',
  ]), {});

  onProgress?.(total, total);
  return new Promise((resolve, reject) => zip(files, (err, data) => (err ? reject(err) : resolve(data))));
}
