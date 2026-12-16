# AI Setup Pros — AI Solutions for Small Business

A modern, 3D-enabled website for **AI Setup Pros** — helping small businesses automate with AI.

## 🌟 Features

- **3D Hero Scene** — Floating neural network visualization (Three.js)
- **Responsive Design** — Mobile-first, works on all devices
- **Performance Optimized** — Single-file HTML option, lazy-loaded 3D
- **Accessible** — Semantic HTML, proper contrast, keyboard navigation

## 🚀 Quick Start

### View Locally (No Build Required)
`ash
# Just open in browser
open index.html
# or double-click index.html in File Explorer
`

### Development (with Vite)
`ash
pnpm install
pnpm run dev
`

### Build for Production
`ash
pnpm run build
`

## 📁 Project Structure

`
├── index.html          # Single-file production version (recommended)
├── src/
│   ├── main.js         # Three.js 3D scene
│   └── style.css       # All styles
├── package.json
└── pnpm-lock.yaml
`

## 🎨 Customization

Edit CSS custom properties in src/style.css or the <style> block in index.html:

`css
:root {
  --color-primary: #22d3ee;    /* Cyan */
  --color-secondary: #a78bfa;  /* Violet */
  --color-bg: #060a12;         /* Dark navy */
  --color-surface: #0b1220;    /* Slightly lighter */
  --color-text: #f5f7fa;       /* Near white */
  --color-muted: #94a3b8;      /* Muted gray */
}
`

## 🌐 Deploy

### GitHub Pages
1. Settings → Pages → Source: "Deploy from a branch" → main / / (root)
2. Your site: https://larrybuckalew.github.io/AiSetupPros.com/

### Netlify / Vercel / Azure Static Web Apps
- Connect this repo
- Build command: pnpm run build (or skip for single-file)
- Output directory: . (root) or dist

## 📄 License

MIT License — see [LICENSE](LICENSE)

---

Built with ❤️ for small businesses everywhere.