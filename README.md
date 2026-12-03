# Abhishek Kumar: a portfolio in six acts

A cinematic scroll portfolio. The page plays like a short film: six pinned,
full-screen scenes, each with a choreographed entrance (darkness, light,
atmosphere, elements, settle) and then quiet continuous motion.

| Act | Scene |
| --- | --- |
| I. Opening | A light finds him in the dark and the wordmark resolves behind him |
| II. The toolkit | Twelve tools materialise as one event and float around him; a ribbon of light travels the room; the full tool and skill inventory rolls underneath |
| III. The time machine | A clock whose hand follows the pointer through 2022 to 2026. On touch and narrow screens the years become a rail of tap targets. Arrow keys work either way |
| IV. The projects | An amphitheatre of project screens around him, a details dialog, and a compact list of university projects and further systems |
| V. About | The portrait holds the frame while the story, four principles and six shipping steps roll past |
| VI. Finale | The wordmark surfaces through fog, the credits roll education and certifications, and a contact row closes the film |

Built with Vite and vanilla JavaScript. Light, fog, embers and the ribbon are
WebGL on one low-resolution canvas behind the page; all type, cards and the
figure are DOM, so text stays crisp, selectable and accessible.

## Run it

```bash
npm ci
npm run dev      # develop at http://localhost:5173
npm run build    # production build in dist/
```

`npm test` builds the site and runs the Playwright checks against the built
output in the Chrome already installed on the machine (no browser download).
`npm run shots` writes review screenshots of every act to `artifacts/shots/`
(start `npx vite preview --port 4417 --strictPort` first).

## Where things live

- **Content:** every fact is in `src/content.js`. The page is rendered from it and
  the tests read expected values from it. Nothing is typed twice.
- `src/acts/*.js`: one module per act (markup, behaviour, what it asks the light to do).
- `src/lib/director.js`: decides which acts are on screen, triggers each entrance by
  time once its stage scrolls into view, runs pointer parallax and the scroll push.
- `src/lib/atmosphere.js`, `shaders.js`, `ribbon.js`: the WebGL canvas.
- `src/lib/years.js`: derives what happened in each year from the dates in the content.
- `src/styles/`: `base.css` (grade, type, frame), `acts.css` (the six stages), `roll.css` (rolling text).
- `scripts/make-images.py`: builds the graded figure and rim-light layers in
  `public/img/` from the supplied cut-out photos (Pillow and NumPy).
- `.github/workflows/deploy.yml`: builds and publishes `dist` to GitHub Pages.
  `vite.config.js` sets `base: './'`, so it works from any subfolder.

## Fallbacks

- `prefers-reduced-motion`: every act is shown as a composed still. No entrances,
  loops, parallax or scroll push; the canvas renders single frames on demand.
- No WebGL: each stage lights itself with CSS gradients and everything stays readable.
- Scenes stop animating when they are off screen and when the tab is hidden; the
  canvas caps device pixel ratio at 1.5 and lowers its resolution if frames run slow.

## Credits

The cinematic scroll concept was inspired by Gireesh Kumar Reddy's cinematic portfolio, while all code and artwork here are original, with the exceptions listed below.

Some code is adapted from his `cinematic-portofilo` repository
(https://github.com/gireeshkumarreddy/cinematic-portofilo). That repository has no
licence file; the code was reused on the understanding that its author shares it for
others to build from. No image, video, sprite, texture or copy from it is used.
The adapted parts, each marked with a comment in the source:

| This project | Adapted from | What was taken |
| --- | --- | --- |
| `src/lib/ease.js` | `src/lib/ease.js` | Easing and damping helpers |
| `src/lib/ribbon.js` (`Ribbon`) | `src/scene2/ribbon.js` | The light-painting ribbon: a parametric head on an orbit with incommensurate drifts, and a strip rebuilt each frame from its recent path. Ported from a 3D room to flat stage space and WebGL 1 |
| `src/lib/ribbon.js` (`Embers`) | `src/scene2/particles.js` | Seeded embers whose motion runs entirely in the vertex shader |
| `src/lib/shaders.js` (ribbon and ember shaders) | `V2_RIBBON`, `F2_RIBBON`, `V2_SPARK`, `F2_SPARK` in `src/gl/shaders2.js` | The core, glow and bloom falloff of the stroke and its cooling with age; the ember point sprites. Regraded from red to amber and teal |
| `src/acts/toolkit.js` (`T2`, `sample`) | `src/scene2/timeline2.js` | The beat sampler in which all cards read one shared `mat` value, plus the burst and damped settle. Compressed from about seven seconds to about three |
| `src/acts/clock.js` (`T3`, `sample`) | `src/scene3/timeline3.js` | The intro sweep of the hand and the `authority` ramp that hands the hand over to the pointer |

Everything else is this project's own: the opening, the clock dial and its
pointer-to-year mapping, the project amphitheatre, the about act, the finale, the
fullscreen light shader, the director, all layout and styling, and all artwork
(made from Abhishek's own photos plus procedural graphics).

Typefaces, self-hosted through `@fontsource`: League Gothic, Newsreader and IBM Plex Mono
(SIL Open Font License).
