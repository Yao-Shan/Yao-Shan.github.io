# Shanyao Li — Personal academic website

Bilingual personal website, published with GitHub Pages.

## Editing

Edit `index.html` for English text and the corresponding `data-zh` translations. Layout and colors are in `styles.css`; language switching, mobile navigation, and scroll reveals are in `script.js`. Commit changes to `main` to update the website.

No CV PDFs or private source documents are included.

## Design

Warm ivory and ink-blue palette, with layout and motion inspired by [Brittany Chiang’s v4 portfolio](https://github.com/bchiang7/v4), implemented as standalone HTML, CSS, and JavaScript. No build dependencies or third-party font requests are required. The layout supports mobile navigation, keyboard use, and reduced-motion preferences.

## Local preview

Run `python3 -m http.server 8765 --bind 127.0.0.1` from this directory, then open `http://127.0.0.1:8765/`.

Decorative research visuals are inline SVGs. `enhancements.js` draws the interactive network and spectrum, handles the animation pause control, and updates reading progress. The visualizations are illustrative and do not represent study results. Canvas motion respects reduced-motion preferences and stops while offscreen.

The warm ivory palette uses `#F6F5F1` for the page, `#243348` for headings, and `#365F89` for accents. The canvas network and decorative SVGs use matching muted blues and blue-grays.
