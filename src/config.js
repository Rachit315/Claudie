// Site links shown in the footer. Leave a value empty to hide its button.
export const SITE = {
  author: 'Rachit Thakur',
  x: { handle: 'RachitThakur146', url: 'https://x.com/RachitThakur146' },
  // e.g. 'https://github.com/<user>/<repo>' — the "Star on GitHub" button appears once this is set
  github: 'https://github.com/Rachit315/Claudie',
  // The share link of the published Sticker.ly pack, e.g. 'https://sticker.ly/s/ABC123'.
  // Once set, the WhatsApp row in "Get the sticker pack" gets an "Add to WhatsApp" button
  // that opens the pack in Sticker.ly (one tap → Add to WhatsApp, no unzipping).
  whatsappPack: '',
};

/** Only accept a real https link, so a typo can never become a broken or unsafe button. */
export const WHATSAPP_PACK_URL = (() => {
  try {
    const u = new URL(SITE.whatsappPack);
    return u.protocol === 'https:' ? u.href : '';
  } catch {
    return '';
  }
})();
