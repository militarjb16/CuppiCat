# CuppiCat — Coffee Brew Lab

The intelligent coffee ratio calculator. This is a ready-to-deploy mobile web app
built with Vite + React + Tailwind.

---

## Quickest way to get a public link for your friends

You have three options, from easiest to most robust.

### Option A — StackBlitz (no install, ~5 minutes)

1. Go to **https://stackblitz.com** and sign in (GitHub login works).
2. Click **Create** → choose a **Vite + React (JavaScript)** template.
3. In the file panel, delete the demo files and recreate the structure shown
   in "Project files" below. Easiest: drag this whole `cuppicat` folder onto the
   StackBlitz file explorer, or copy each file's contents in.
4. StackBlitz installs dependencies automatically and shows a **live preview URL**
   at the top — that link is public. Send it to your friends.

> Tip: StackBlitz preview URLs are great for quick testing. For a permanent link,
> use Option B or C.

### Option B — Netlify Drop (no GitHub, ~10 minutes)

1. On your computer, open a terminal in this `cuppicat` folder and run:
   ```bash
   npm install
   npm run build
   ```
   This creates a `dist/` folder.
2. Go to **https://app.netlify.com/drop**.
3. Drag the **`dist`** folder onto the page.
4. Netlify gives you a public `https://...netlify.app` URL instantly. Done.

### Option C — GitHub + Vercel (best for ongoing updates, ~15 minutes)

1. Put this folder in a GitHub repo (create a repo, then):
   ```bash
   git init
   git add .
   git commit -m "CuppiCat"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/cuppicat.git
   git push -u origin main
   ```
2. Go to **https://vercel.com**, sign in with GitHub, click **Add New → Project**,
   and import the repo.
3. Vercel auto-detects Vite. Just click **Deploy**.
4. You get a public `https://...vercel.app` URL. Every future `git push` redeploys
   automatically.

---

## Running it locally first (optional)

```bash
npm install
npm run dev
```
Then open the printed `http://localhost:5173` on your computer, or on your phone
using your computer's local IP (e.g. `http://192.168.1.20:5173`) if they're on the
same Wi-Fi.

---

## Project files

```
cuppicat/
├─ index.html              # entry HTML
├─ package.json            # dependencies + scripts
├─ vite.config.js          # Vite + React plugin
├─ tailwind.config.js      # Tailwind setup
├─ postcss.config.js       # PostCSS (Tailwind + autoprefixer)
├─ netlify.toml            # Netlify deploy config (Option B/C)
├─ vercel.json             # Vercel deploy config (Option C)
├─ .gitignore
└─ src/
   ├─ main.jsx             # React entry, mounts the app
   ├─ index.css            # Tailwind directives + base styles
   └─ BrewPrint.jsx        # the entire CuppiCat app
```

---

## Important notes for your testers

- **Use it on a phone.** The whole UI is designed mobile-first.
- **HTTPS is automatic** on Netlify/Vercel/StackBlitz, which the app needs for the
  camera permission, haptics, and the pour-guide alarm sound.
- **Haptics (vibration):** work on most **Android** browsers. **iOS Safari ignores**
  the web vibration API, so iPhone users feel no buzz — that's an Apple limitation,
  not a bug. The alarm **sound** still plays on iPhone.
- **The "Take a photo / scan label" AI feature uses a bring-your-own-key setup.**
  Open the scan card, expand **"AI label reading"**, and paste an Anthropic API key
  (from console.anthropic.com). The key is stored **only in that person's browser**
  (localStorage) — it is never in your code, never committed to Git, and never sent
  anywhere except Anthropic. Each of your two testers pastes their own key on their
  own device. Everything else (recipes, pour guide, timer, alarm, saving, sharing)
  works with no key at all. Note: a browser-stored key is fine for a couple of close
  friends but is not suitable for a public/shared computer; each label read costs a
  small amount on that person's Anthropic account.
- **Saved recipes** persist in the browser's local storage on each person's device.
- **Clever / immersion drippers:** the pour guide rings a ~9-second chime when the
  steep finishes and then **waits** — the timer pauses and the user taps
  "Drain now & continue" when they're ready, since they may be away while it steeps.

---

## Tech

- React 18, Vite 5, Tailwind CSS 3, lucide-react icons.
- No backend required for the core app.
