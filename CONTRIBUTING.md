# Contributing to OpenArcade

OpenArcade is a dependency-free, build-free arcade hub: plain HTML, CSS and ES
modules, served as static files. Every game is one self-contained module that
plugs into a shared fixed-timestep loop.

By contributing you agree that your contributions are licensed under the same
terms as the project — see `OpenArcade/License.txt` (MIT).

---

## What we are looking for

- Classic mini-games that fit the 800x600 canvas and the neon palette.
- Bug fixes and polish for the existing games (Pong, Snake, Tetris).
- Documentation and CI improvements.
- Accessibility and UX fixes that do not depend on a build step.

New games should follow the plugin contract in
[`docs/PLUGIN.md`](docs/PLUGIN.md). Read it before writing code — it covers the
`lifecycle`, the 800x600 canvas rules, the millisecond `dt` and the
offline/zero-dependency constraints.

---

## Running locally

You need Python 3 (any modern version) and a browser. No `npm install`, no
build, no dependencies.

```bash
cd OpenArcade
python3 -m http.server 8080
```

Then open <http://localhost:8080/>.

Use a local server, not `file://` — ES modules are blocked by CORS when a page
is loaded from the filesystem. If you prefer to serve from the repository root:

```bash
python3 -m http.server 8080
# open http://localhost:8080/OpenArcade/
```

To stop the server, press `Ctrl+C` in that terminal.

---

## Project layout

```
OpenArcade/
  index.html          hub shell, canvas, game-over overlay
  style.css           layout and neon theme
  js/engine.js        fixed-timestep loop (do not game-specific logic here)
  js/main.js          registry, dashboard, input wiring, leaderboard
  js/games/
    pong.js
    snake.js
    tetris.js
    breakout.js
    _template.js      starter template for new games
OpenArcade/assets/    favicon and logo (SVG)
docs/PLUGIN.md        plugin contract and authoring guide
.github/workflows/    CI + GitHub Pages deploy
```

---

## Adding a game

1. Copy `OpenArcade/js/games/_template.js` to `my-game.js` and implement the
   lifecycle: `init`, `handleInput`, `update`, `render`, `getScore`, plus
   `id`/`name`/`description`/`controls`.
2. Call `this.onGameOver()` when the player loses, and guard it.
3. Register it in `OpenArcade/js/main.js`:

   ```js
   import myGame from './games/my-game.js';
   const GAMES = [pong, snake, tetris, breakout, myGame];
   ```

4. Run the checks below and play the game in the browser at 800x600.
5. Open a pull request using the checklist.

Keep games independent: no shared mutable globals, no edits to `engine.js` or
`main.js` just to support one game, and no changes to `index.html` unless the
change genuinely affects the shell.

---

## Code style

- 2-space indentation, semicolons, single quotes, `const` by default (`let`
  only when rebinding).
- Plain ES modules; no transpilation, no packages, no build step.
- Express motion in pixels per second and multiply by `dt / 1000` (`dt` is
  milliseconds, not seconds).
- Match the surrounding game's structure and naming; the four existing games
  are the reference style.
- Keep the palette (`#0d0d1a`, `#00ffe1`, `#ff2e88`, `"Courier New",
  monospace`) unless a change deliberately improves clarity.
- Reset canvas context state (`shadowBlur`, `globalAlpha`) when you are done
  with it.

---

## Checks before pushing

```bash
# Node 22+ recommended: ESM syntax detection is on by default from v22.7,
# so `node --check` accepts these ES modules without a package.json "type".
# Syntax: every JS module under OpenArcade/js
find OpenArcade/js -name "*.js" -exec node --check {} +

# No external URLs in runtime assets (CI enforces this)
grep -nE 'https?://' OpenArcade/index.html OpenArcade/style.css OpenArcade/js/*.js
```

The second command should print nothing. The `xmlns` attribute in `assets/*.svg`
is a namespace identifier, not a network request, and is expected.

Then serve the site and confirm: the card appears, the game runs, the
game-over screen shows the score and leaderboard, Play Again resets cleanly,
and Back returns to the dashboard with the other games unaffected.

---

## Pull request checklist

- [ ] The change is scoped to one feature/fix; unrelated edits are separated.
- [ ] `find OpenArcade/js -name "*.js" -exec node --check {} +` passes.
- [ ] No new runtime dependencies, build step or external `http(s)` URLs.
- [ ] New games are registered in `OpenArcade/js/main.js` and follow
      `docs/PLUGIN.md` (800x600, millisecond `dt`, `handleInput(key, pressed)`,
      `getScore()`, `this.onGameOver()`).
- [ ] Tested locally with `python3 -m http.server 8080` and played to a game
      over, including Play Again and Back.
- [ ] No console errors; no stale state after switching games.
- [ ] Docs updated if the change affects the plugin contract or setup steps.
- [ ] Commit messages are short and imperative (e.g. "add breakout minigame").

---

## CI

`.github/workflows/ci.yml` runs on every push to `main` and on pull requests:

1. `node --check` on every `.js` file under `OpenArcade/js`.
2. Verifies all required files exist (hub, engine, games, assets, docs).
3. Fails if any runtime asset contains an external `http(s)` URL.
4. Deploys `OpenArcade/` to GitHub Pages on pushes to `main`.

If a check fails, fix the branch and push again; do not bypass the workflow.

---

## Reporting bugs

Include: what you did, what happened, what you expected, the browser/OS, and
whether you reproduced it via `python3 -m http.server`. A short screen recording
or the console output helps a lot. For game-specific bugs, mention which game
and which inputs were involved.

## Questions

Open an issue for bugs, feature proposals or plugin contract changes. Small
typo and documentation fixes are welcome as pull requests directly.