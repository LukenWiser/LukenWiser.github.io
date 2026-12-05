# Driftwire Games site (lukenwiser.github.io)

Luken's studio site. The home page (`index.html`) is the showcase list of ALL his games.

## Rule: keep the games list current
Every time a game is made or changed (in any chat), update this site in the same task:

1. **New game**: put it in its own folder (`/<slug>/index.html`, a full HTML document) so it is live at
   `https://lukenwiser.github.io/<slug>/`. Aetheria is the exception: it lives in the `LukenWiser/Aetheria` repo.
2. **Card**: add an `<article class="game" style="--c:<accent>">` to the `.games` grid in `index.html`,
   newest first. Each card has: a picture in `img/` (1280x720 WebP screenshot; add class `px` on `.pic`
   for pixel art), a genre label, the name with a `<small>` subtitle, a 2-3 sentence description,
   3-4 chips (players, input, key features), and a Play button. Move the `NEW` badge to the newest game.
   Update the game count in the hero text and the "All games" header, the hero `.mosaic`, and the footer links.
3. **Changed game**: refresh its description/chips/screenshot if they no longer match, and add an entry
   at the top of "Latest updates" (`<article class="upd">`, label `GAMENAME Vn`). Keep about 4 entries.
4. Also add the play link to `README.md`.

Screenshots: open the game with Playwright, capture 1280x720, save as WebP in `img/`.
Commit messages say what game changed.
