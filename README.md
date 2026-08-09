# My Days — Countdown to what matters

A radically simple, single-feature app: add a day, watch it count down.
No account, no backend, no clutter — just one thing, done well.

## What it does

- **Add Your Day** — type a name and pick a date.
- See a live, accurate countdown to that date, front and center.
- The countdown updates automatically — at midnight, when you return
  to the tab, and on a periodic safety-net timer.
- Everything is saved in your browser's `localStorage`. There's no
  server and no account, so your days are only ever visible in your
  own browser, on your own device — never shared with anyone else.

That's the whole app, by design.

---

## 1. How to run it locally

```bash
cd my-days
python3 -m http.server 8000
```

Open **http://localhost:8000**.

## 2. How to deploy it for free

Same as before — any static host works. Push this folder to a GitHub
repo, then either:

- **Cloudflare Pages**: Workers & Pages → Create → Pages → Connect to
  Git → pick the repo. Build command: none. Output directory: `/`.
- **GitHub Pages**: repo Settings → Pages → deploy from `main`, root.

No build step, no environment variables, no server.

## 3. Project structure

```
my-days/
  index.html      The whole app shell — empty state, hero countdown,
                    other-days list, add modal
  privacy.html      Simple, static privacy page
  manifest.json      PWA manifest
  sw.js              Service worker (offline caching)
  ads.txt            AdSense seller authorization — do not edit
  css/styles.css      All styling — colours, type, layout, animation
  js/app.js            Storage, date math, rendering, all events —
                       one file, since there's one feature
  assets/icons/         App icons (192, 512, maskable 512)
```

## 4. How to change colours

Open `css/styles.css` — every colour is a CSS variable at the top of
`:root`. Change `--violet`, `--teal`, `--coral`, or the background
tones there and the whole app updates.

## 5. How LocalStorage works

`js/app.js` stores one thing, under one key: `mydays:countdowns`, a
JSON array of `{ id, name, date, createdAt }` objects. There's no
export/import in this simplified version — if you want to add backup
functionality back later, that's the one place to start.

## 6. Google AdSense

The AdSense verification script sits inside `<head>` in `index.html`,
and `ads.txt` sits at the project root — both are load-bearing for ad
approval and should not be edited. There are currently no visible ad
placements in the page; this build intentionally ships without any
banner or ad slot markup.

## 7. PWA / install

Nothing to build — `manifest.json` + `sw.js` + the icons in
`assets/icons/` make this installable once deployed to `https://`.
Visit the site, then "Add to Home Screen" (iOS) or use the install
prompt (Android/Chrome/Edge).
