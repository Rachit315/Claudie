// Official brand marks, fetched from svgl.app (WhatsApp, Telegram, Discord,
// Slack, Instagram, Figma) and Wikimedia Commons (iMessage), cleaned of editor
// metadata and with IDs namespaced. Each brand's artwork belongs to its owner and
// is used here only to say "works with".
import whatsapp from './whatsapp.svg';
import telegram from './telegram.svg';
import discord from './discord.svg';
import slack from './slack.svg';
import imessage from './imessage.svg';
import instagram from './instagram.svg';
import figma from './figma.svg';

// `fit` evens out optical size: wide or very tall marks get a touch smaller
export const BRANDS = {
  whatsapp: { name: 'WhatsApp', src: whatsapp, fit: 1 },
  telegram: { name: 'Telegram', src: telegram, fit: 1 },
  discord: { name: 'Discord', src: discord, fit: 0.94 },
  slack: { name: 'Slack', src: slack, fit: 0.9 },
  imessage: { name: 'iMessage', src: imessage, fit: 1 },
  instagram: { name: 'Instagram', src: instagram, fit: 0.96 },
  figma: { name: 'Figma', src: figma, fit: 0.88 },
};

export const ROTATION = ['whatsapp', 'telegram', 'discord', 'slack', 'imessage', 'instagram', 'figma'];

/** Decode every mark up front so a logo flip never shows an empty frame. */
export function preloadBrands() {
  return Promise.all(
    Object.values(BRANDS).map((b) => {
      const img = new Image();
      img.src = b.src;
      return img.decode().catch(() => {});
    })
  );
}
