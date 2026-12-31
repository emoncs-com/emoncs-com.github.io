# Emon Mahmud, portfolio

Live at **https://emoncs-com.github.io/**

- Plain HTML, CSS and a little JavaScript. No build step and no libraries.
- `main.js` runs the simulation of Rewrova's model fallback. It makes no network calls.
- `img/` holds real screenshots of the projects. `img/share.jpg` is the preview shown when the link is shared.
- Fonts are self-hosted: Anek Latin, Anek Bangla and Instrument Sans (SIL Open Font License). `anek-bangla-names.woff2` only contains the letters in "আজবপুর" and "অচিন".
- After changing `style.css` or `main.js`, raise the `?v=` number in `index.html` so browsers load the new file.

## Run locally

```
python -m http.server 8000
```
