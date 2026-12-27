# Long After Every Star

A small, static love letter. No build step, no dependencies: `index.html`, `style.css` and `main.js`.

Every word on the site is in the `content` object at the top of `main.js`.

## Preview it locally

```bash
python3 -m http.server
```

Then open <http://localhost:8000>. To try it on your phone, join the same Wi-Fi and open `http://YOUR-COMPUTER-IP:8000`.

## Put it on GitHub Pages

1. Push these files to the `main` branch of a repository.
2. On GitHub, go to **Settings → Pages → Deploy from branch → `main` / root**, and save.
3. After a minute or so it is live at `https://USERNAME.github.io/REPO/`.

If the address ever changes, update the full links in the `og:` and `twitter:` tags in `index.html`.

## Changing how it looks

Everything is in the `look` object, just below `content` in `main.js`.

| To change | Edit |
| --- | --- |
| How fine the print is | `cellPhone`, `cellDesktop` (character width in px; smaller is finer and more work) |
| Which characters are used | `ramp` (dark to bright, first one must be a space) |
| Brightness and texture | `exposure`, `dither`, `shimmer`, `glow` |
| Colours of the art | `white`, `crimson`, `night` (page colours are at the top of `style.css`) |
| Speed between stops | `travel` (higher is quicker) |
| Pace of the poem | `lineDelay`, `lineEvery`, `lineDecode` |
| Pace of the scenes | `starsOut`, `heartForms`, `heartbeat`, `galaxySpin`, `drift` |
