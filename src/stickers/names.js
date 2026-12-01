// Shared by the site (usage snippets) and scripts/build-package.mjs (the npm
// package), so the code the site shows always matches what the package exports.
export const NPM_PACKAGE = 'claudie-stickers';

/** "coding-coffee" → "CodingCoffeeSticker" */
export const componentName = (id) => `${id.split('-').map((p) => p[0].toUpperCase() + p.slice(1)).join('')}Sticker`;
