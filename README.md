# iPhone Color Roulette

An interactive, Apple-inspired website that randomly picks an iPhone finish with an animated roulette wheel, then previews it on a detailed CSS iPhone Pro Max mockup (front and back).

Built with plain HTML, CSS and JavaScript (ES modules). No framework, build step or backend.

## Features
- Four-segment SVG wheel for Black, Silver, Glacier and Burgundy with a ~4.7 s eased spin, pointer flick and peg ticks
- Unbiased random draw using `crypto.getRandomValues`; consecutive spins avoid repeating the same finish
- The winner is read back from the wheel's final angle
- Spin history saved in browser storage across reloads; Reset does not erase saved results
- Finish Finder asks six style questions, compares match scores and explains its recommendation
- English and Arabic interface with right-to-left layout; language preference is saved on this device
- Manual color picker, result card with reveal animation, confetti
- Optional synthesized sound effects with a mute toggle
- Keyboard accessible, visible focus states, reduced-motion support

## Project structure
```
index.html
css/styles.css
js/app.js       UI controller
js/colors.js    color options (edit here to change finishes)
js/history.js   persistent local spin-history storage
js/wheel.js     wheel rendering & geometry
js/random.js    unbiased random helpers
js/audio.js     sound effects
js/confetti.js  celebration effect
assets/favicon.svg
```

## Run locally
ES modules need an HTTP server (not `file://`):
```
npx serve .
# or
python3 -m http.server 8000
```

## Deploy
- **Netlify:** connect the repo; `netlify.toml` publishes the root with no build command.
- **GitHub Pages:** Settings → Pages → deploy from branch `main`, folder `/ (root)`.

## Disclaimer
Finish names and colors are illustrative concepts, not official Apple specifications. iPhone is a trademark of Apple Inc.; this project is not affiliated with Apple.
