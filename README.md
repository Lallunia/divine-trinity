# Divine Trinity (beta)

Live at https://lallunia.github.io/divine-trinity/ (deployed from `main` by `.github/workflows/static.yml`).

- The site lives at the repository root. The admin portal is in `admin/`.
- The original holographic tarot card app is kept in `tarot-app/` (https://lallunia.github.io/divine-trinity/tarot-app/).
- `legal.html` shows the privacy policy, terms of use and cookie information (`#privacy`, `#terms`, `#cookies`) in English, Swedish, Thai and Chinese. The texts live in `legal-text.js` and `legal-text-asia.js`; fill in `config.owner` and `config.email` at the top of `legal-text.js` before the full launch. Beta draft: to be reviewed by a lawyer.
- `preview/` only holds redirects: old `/preview/...` links forward to the same page at the root, and `404.html` catches any other old `/preview/` link.

# The Divine Trinity — standalone iPhone web app

An interactive holographic tarot collection: **XIV Temperance** (Who I am), **I The Magician** (What I create) and **III The Empress** (What I attract).

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The whole app (HTML, CSS, JS) |
| `deck/cards/*.png` | Celestial Genesis, 78 fronts and Celestial Eclipse, all 1024 × 1536 |
| `art/*.png` | The three legacy illustrations used by the original collection and Wallpaper Studio, on the same size canvas |
| `manifest.webmanifest` | Name, colours and icons for "Add to Home Screen" |
| `sw.js` | Service worker: caches the app and artwork for offline use |
| `icons/` | App icons (180 px Apple touch icon, 192 px, 512 px) |

To use your own artwork on this device, import it under **Settings → Original artwork**. Imported images stay on the device (IndexedDB).

## Hosting over HTTPS

Service workers and iPhone motion permission both require HTTPS. Any static host works; nothing runs on a server.

- **GitHub Pages**: in the repository's Settings → Pages, publish from the branch that contains this folder. The app is then at `https://<user>.github.io/<repo>/divine-trinity/`.
- **Netlify / Cloudflare Pages / Vercel**: drag this `divine-trinity` folder into a new static site.

Local test: `python3 -m http.server` inside this folder, then open `http://localhost:8000` (service workers are allowed on localhost).

## Add to the iPhone Home Screen

1. Open the HTTPS address in **Safari**.
2. Tap **Share** → **Add to Home Screen** → **Add**.
3. Launch it from the new icon. It opens full-screen without Safari's toolbars and works offline after the first visit.
4. Tap the motion button (phone icon, top right) and allow **Motion & Orientation Access** to tilt the cards by tilting the phone.

After you update the files, bump `VERSION` in `sw.js` so phones fetch the new version.

## Three different things

- **Static wallpaper (PNG)**: Wallpaper Studio → Export PNG. Set it in Photos → Share → Use as Wallpaper. Works on every iPhone.
- **Animated Live Photo wallpaper**: Wallpaper Studio → Animated clip records a 4-second loop (MP4 in Safari). iOS does not accept a video as wallpaper directly: convert it to a Live Photo with a video-to-Live-Photo app, then choose it as a wallpaper. Whether it animates on the Lock Screen depends on the iPhone model and iOS version.
- **The interactive app**: this web app. It runs from the Home Screen icon like an app. A website cannot run as an iOS Lock Screen or Home Screen wallpaper.

Affirmations and the daily card are for personal reflection. They are not predictions or financial advice.
