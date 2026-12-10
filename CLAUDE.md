# Driftwire Games site (lukenwiser.github.io)

Luken's studio site. The home page (`index.html`) is the showcase list of ALL his games.

## Brand
Driftwire = quick, simple, fun games that run on low-end devices (school Chromebooks, phones, old laptops),
for free periods and spare minutes. No downloads, no accounts. Look: highlighter yellow `#ffd83d`, ink `#16131f`,
thick outlines and hard offset "sticker" shadows, Lilita One for headings + system font for text.
Keep the page light (one web font, lazy images, no heavy scripts). Be honest about devices:
only list "Phone" for games that actually have touch controls.

## Rule: keep the games list current
Every time a game is made or changed (in any chat), update this site in the same task:

1. **New game**: put it in its own folder (`/<slug>/index.html`, a full HTML document) so it is live at
   `https://lukenwiser.github.io/<slug>/`. Aetheria is the exception: it lives in the `LukenWiser/Aetheria` repo.
2. **Card**: add an `<article class="game" style="--c:<accent>">` to the `.games` grid in `index.html`,
   newest first. Each card has: a picture in `img/` (1280x720 WebP screenshot; add class `px` on `.pic`
   for pixel art), a genre label, the name with a `<small>` subtitle, a 2-3 sentence description,
   chips: device chips first (`<span class="dev">Phone</span>` / Chromebook / Computer), then 2-3 feature chips,
   a `data-tags` attribute for the filters (`phone`, `multi`, `pad`), and a Play button. Move the `NEW` badge to the newest game.
   Update the game count in the hero text and the "All games" header, and the footer links.
3. **Changed game**: refresh its description/chips/screenshot if they no longer match, and add an entry
   at the top of "Latest updates" (`<article class="upd">`, label `GAMENAME Vn`). Keep about 4 entries.
4. Also add the play link to `README.md`.

Screenshots: open the game with Playwright, capture 1280x720, save as WebP in `img/`.
Commit messages say what game changed.

## Rule: test pages are built for Drift City
Every new HTML test page (a feature tried out on its own before it goes in a game) assumes it will be
added to Drift City later, so moving it in is a copy, not a rewrite:

- **Same stack**: three.js r160 from the same importmap, Y-up, 1 unit = 1 metre, ACES tone mapping, sRGB output,
  and the same low-memory (`LOWMEM`) path for Chromebooks and phones.
- **Feature as a module**: write the feature as one self-contained IIFE file (like `PEOPLE`, `GUNSYS`, `MAPUI`)
  that exposes `update(dt, env)` (`env` = the day/night `DN.env()`), and `render()` only if it needs its own pass.
  It also sets one `window.__name` handle. The test page is only a thin harness around that file
  (ground, sky, a stand-in for `DN.env()`, a few walls), so the same file is injected by `build_city.py` unchanged.
- **Plug into city systems by name**: ground height via `groundAt`, buildings via the `BLD` grid, pedestrians via
  `PEOPLE`, player via the walker and `setMode`. Stub these in the harness with the same names and shapes.
- **Same UI**: city HUD font and dark translucent panels, icons from `ICON(name)` (no emoji anywhere),
  touch buttons for phones, and keys that do not clash with the city's
  (W A S D, Shift, Space, O F G, R S T I H J M K B, Tab, Esc, 1 2 3, Q V X).
- **Same budgets**: instancing and LOD from the start; it must run on a school Chromebook alongside the city,
  not just on its own. Anything gory stays off by default.
