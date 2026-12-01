# claudie-stickers

300 pixel-art Claude mascot stickers as React components. Transparent, crisp at any size, and with an optional peel effect on hover.

```bash
npm i claudie-stickers
```

Browse them all and copy the code for any sticker at **[claudie stickers](https://github.com/Rachit315/Claudie)**.

## Direct import

Each sticker is its own component, and only the ones you import end up in your bundle.

```jsx
import { CodingCoffeeSticker } from 'claudie-stickers';

export default function Hello() {
  return <CodingCoffeeSticker size={130} peel />;
}
```

## Dynamic

Show any sticker by name. Only that sticker is loaded (as its own small chunk), and it holds its size while loading.

```jsx
import { ClaudieSticker } from 'claudie-stickers';

<ClaudieSticker name="coding-coffee" size={130} peel />
```

## Props

| Prop        | Type               | Default         | What it does                                                          |
| ----------- | ------------------ | --------------- | --------------------------------------------------------------------- |
| `size`      | `number \| string` | `96`            | Width and height. A number is pixels; any CSS length works.            |
| `peel`      | `boolean`          | `false`         | The corner peels back on hover, and further while pressed.            |
| `title`     | `string`           | sticker's title | Accessible name. Pass `""` when the sticker is only decorative.       |
| `name`      | `StickerName`      | —               | `ClaudieSticker` only: which sticker to show.                         |

Any other prop (`className`, `style`, `onClick`, …) goes to the outer `<span>`, and `ref` is forwarded to it.

## Extras

```js
import { stickers, stickerNames, loadSticker, CodingCoffeeSticker } from 'claudie-stickers';

stickers;                 // [{ name, title, category, component }, …] — no artwork, tiny
stickerNames;             // ['coding-coffee', 'coding', …]
await loadSticker('dj');  // preload one sticker; resolves to its component
CodingCoffeeSticker.svg;  // the raw 512 × 512 transparent SVG markup
```

TypeScript types are included, and `name` autocompletes every sticker.

## Notes

- Works with React 18 and 19, in Vite, Next.js (App and Pages Router), Remix and anything else that understands ES modules.
- Renders on the server. The peel's hover styles are a tiny stylesheet added on the client the first time a peeling sticker mounts.
- Respects `prefers-reduced-motion`.

---

MIT © Rachit Thakur. Claude is a trademark of Anthropic; this is a fan-made project and isn't affiliated with Anthropic.
