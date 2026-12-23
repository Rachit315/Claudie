<p align="center">
  <img src="public/favicon.svg" width="80" height="80" alt="Claudie logo" />
</p>

<h1 align="center">Claudie</h1>

<p align="center">
  <strong>300 pixel stickers of the Claude mascot.<br>Click one, it's on your clipboard — paste it anywhere.</strong>
</p>

<p align="center">
  <img src="OG.png" width="720" alt="Claudie — 300 claude stickers. Click, copy, and share anywhere." />
</p>

<p align="center">
  <a href="https://claudie.vercel.app"><img src="https://img.shields.io/badge/Live_Demo-claudie.vercel.app-ee8758?style=for-the-badge" alt="Live Demo" /></a>&nbsp;
  <a href="https://x.com/RachitThakur146"><img src="https://img.shields.io/badge/Follow-@RachitThakur146-1DA1F2?style=for-the-badge&logo=x&logoColor=white" alt="Follow on X" /></a>
</p>

---

## ✨ Features

| | |
|---|---|
| 🎨 **300 unique stickers** | Procedurally generated from 50+ activities × expressions × hats × effects |
| 📋 **One-click copy** | Click any sticker → transparent PNG + SVG lands on your clipboard instantly |
| 📦 **Sticker pack export** | Download platform-ready zips for **WhatsApp**, **Telegram**, **Discord**, **Slack**, **iMessage**, **Instagram**, **Figma** and more |
| 🔊 **Sound & animation** | Satisfying peel animations, copy sound, hover effects, and an epic intro |
| 🔎 **Fuzzy search** | Instantly filter by keyword — try "coffee", "lgtm", "party hat" |
| 🏷️ **Category filters** | Work · Food & Drink · Music · Play · Creative · Seasons · Feelings · Signs |
| 🌧️ **Sticker rain** | Move your cursor over the footer and watch stickers cascade and pile up |
| 🌐 **Global copy counter** | Powered by Supabase — see how many stickers have been copied worldwide |
| 📱 **Fully responsive** | From phones to ultrawide monitors |
| ⚡ **Zero framework bloat** | React + Vite, no component library, no CSS framework — just clean code |

## 🖼️ How It Works

Every sticker is generated **entirely in the browser** from a tiny pixel-art engine:

```
Activity (coding, pizza, guitar…)
  × Expression (happy, wink, cool, love…)
    × Hat (crown, wizard, party, chef…)
      × Effect (sparkles, hearts, confetti…)
        = 300 unique stickers
```

Each sticker is a **36 × 25 pixel grid** rendered as an SVG with shading, outlines, and optional props — then rasterized to PNG on copy. No sprite sheets, no image files for the stickers themselves.

## 🚀 Quick Start

```bash
# Clone the repo
git clone https://github.com/Rachit315/Claudie.git
cd Claudie

# Install dependencies
npm install

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and start clicking stickers.

## 📦 Build for Production

```bash
npm run build      # outputs to dist/
npm run preview    # preview the production build locally
```

Or use the included zero-dependency static server:

```bash
node server.cjs    # serves the site/ folder on port 3000
```

## 🔧 Configuration

### Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase credentials for the global copy counter:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
```

> Without these, the counter falls back to a per-browser count stored in `localStorage`.

### Social Links

Edit `src/config.js` to set your X handle and optional GitHub repo URL (for the "Star on GitHub" button):

```js
export const SITE = {
  author: 'Rachit Thakur',
  x: { handle: 'RachitThakur146', url: 'https://x.com/RachitThakur146' },
  github: 'https://github.com/Rachit315/Claudie',
};
```

## 🎄 Christmas Edition

Everything lives in `src/christmas/`: the snow physics (`snow.js`), the roaming cast (`roamers.js`), the 50 GIF scenes (`scenes.mjs`) and the Christmas Drop section.

```bash
npm run build:christmas   # re-render the GIFs, stickers and share pages into public/christmas/
```

After the holidays, set `on: false` in `src/christmas/config.js` to get the regular site back.

## 📂 Project Structure

```
├── public/              # Static assets (favicon)
├── src/
│   ├── assets/logos/    # Platform brand logos (WhatsApp, Discord, etc.)
│   ├── components/      # React components
│   │   ├── Hero.jsx     # Landing hero with corner stickers
│   │   ├── Intro.jsx    # Falling sticker intro animation
│   │   ├── StickerCard  # Individual sticker cell with peel effect
│   │   ├── PackDialog   # Multi-platform download dialog
│   │   ├── Footer.jsx   # Sticker rain playground
│   │   └── ...
│   ├── stickers/
│   │   ├── catalog.js   # 50+ activities & variant generation → 300 stickers
│   │   └── engine.js    # Pixel-art renderer (grid, body, face, hats, effects)
│   ├── export/
│   │   ├── pack.js      # Platform-specific zip builder
│   │   ├── raster.js    # SVG → Canvas → PNG/WebP rasterizer
│   │   └── png.js       # Raw PNG encoder
│   ├── clipboard.js     # Copy to clipboard (PNG + SVG)
│   ├── sound.js         # Copy & hover sound effects
│   ├── counter.js       # Global copy counter (Supabase)
│   ├── stickerRain.js   # Footer sticker physics
│   ├── App.jsx          # Main app shell
│   ├── styles.css       # All styles (dark theme, responsive)
│   └── main.jsx         # React entry point
├── site/                # Pre-built static site (served by server.cjs)
├── scripts/             # Build utilities
├── supabase/            # Database migrations for the copy counter
├── index.html           # Vite entry
├── vite.config.js       # Vite configuration
├── server.cjs           # Zero-dependency Node.js static server
└── package.json
```

## 📋 Sticker Pack Export

The download dialog exports stickers to each platform's exact spec:

| Platform | Format | Size |
|---|---|---|
| **WhatsApp** | WebP (falls back to PNG) | 512 × 512, < 100 KB, in packs of 30 |
| **Telegram** | PNG | 512 × 512 |
| **Discord** | PNG (stickers + emoji) | 320 × 320 stickers, 128 × 128 emoji |
| **Slack** | PNG | 128 × 128 with valid `:emoji_names:` |
| **iMessage / Instagram** | PNG | 1024 × 1024, transparent |
| **Figma / Designers** | SVG | Original vectors, infinite scale |

Each zip includes platform-specific **HOW-TO** instructions.

## 🛠️ Tech Stack

- **React 18** — UI with hooks, deferred values, and memos
- **Vite 5** — Lightning-fast dev server and build
- **Custom pixel engine** — Procedural SVG generation with shading & outlines
- **Canvas API** — Client-side PNG/WebP rasterization
- **fflate** — In-browser zip creation for sticker packs
- **Web Clipboard API** — Copy PNG + SVG with a single click
- **Web Animations API** — Intro, peel, and rain physics
- **Supabase** — Global copy counter (optional)

## ⚖️ Disclaimer

> **Fan-made.** Claude is a trademark of Anthropic. This project is not affiliated with or endorsed by Anthropic.

## 👤 Author

**Rachit Thakur** — [@RachitThakur146](https://x.com/RachitThakur146)

---

<p align="center">
  <sub>If you liked Claudie, give it a ⭐ on GitHub!</sub>
</p>
