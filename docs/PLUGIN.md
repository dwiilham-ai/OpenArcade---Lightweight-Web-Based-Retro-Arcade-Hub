# Plugin Guide — Adding a Game to OpenArcade

OpenArcade is a static site: one HTML shell, one shared engine, and one ES
module per game. A "plugin" is a single JavaScript file with a default export.
No build step, no npm, no runtime dependencies, no network access.

This guide is the contract. If your game follows it, the hub will display it,
run it, save its high score and show its game-over screen without further
changes.

---

## 1. Where the file goes

```
OpenArcade/js/games/my-game.js
```

Start from the shipped starter template:

```
OpenArcade/js/games/_template.js
```

Copy it, rename the file and the `id`, then replace the TODO sections. The
template is intentionally small but already implements the full lifecycle, so
it runs in the hub as-is.

Do not modify `engine.js` or `main.js` to accommodate a single game. If you
believe the contract is wrong, propose a change to the contract first.

---

## 2. The contract

| Member | Called by | Arguments | Notes |
| --- | --- | --- | --- |
| `init(width, height)` | engine, once per game start | canvas width/height (always `800`, `600`) | Reset all mutable state here. Do not rely on state surviving a restart. |
| `handleInput(key, pressed)` | hub, on `keydown` / `keyup` | raw `KeyboardEvent.key` (`'ArrowLeft'`, `'a'`, `' '`, `'Shift'`), boolean `pressed` | `pressed` is `true` on keydown and `false` on keyup. Keep a key map if you need held-key movement. |
| `update(dt)` | engine, fixed step | `dt` in **milliseconds** — the step is `1000 / 60` | **Not seconds.** Convert once: `const sec = dt / 1000;`. |
| `render(ctx)` | engine, after `update` | the canvas 2D context | Draw a complete frame. The engine clears the canvas first. |
| `getScore()` | hub, on game over and for the card badge | returns a number | Return `0` before the first point, never `null`/`undefined`. |
| `this.onGameOver()` | your game, when the player loses | none | Guard it (`if (this.onGameOver)`). The hub injects it; it is not part of the object literal. |

The hub also reads four optional fields from the exported object:

| Field | Purpose |
| --- | --- |
| `id` | Stable unique key, used for high scores (`'breakout'`) |
| `name` | Card title and game header |
| `description` | One-line card description |
| `controls` | Controls hint shown on the card and in the game header |

Example shape:

```js
export default {
  id: 'my-game',
  name: 'My Game',
  description: 'One line shown on the dashboard card.',
  controls: 'Arrow keys to move, Space to launch',
  onGameOver: null,

  init() { /* reset state */ },
  handleInput(key, pressed) { /* ... */ },
  update(dt) { /* ... */ },
  render(ctx) { /* ... */ },
  getScore() { return this.score; },
};
```

`id` must be unique across games: the hub stores scores under
`localStorage['openarcade.scores.v1'][id]`.

---

## 3. Canvas rules

- The canvas is fixed at **800x600** (`index.html`). Do not create, replace or
  resize a canvas; draw into the `ctx` you are given.
- Coordinates are CSS pixels: `(0, 0)` is the top-left, `(800, 600)` the
  bottom-right.
- The engine clears the canvas before each `render`, but paint an opaque
  background anyway (`#0d0d1a`) so the frame is correct if you ever draw
  conditionally.
- The hub ships one palette. Stay inside it for a coherent look:

  | Use | Colour |
  | --- | --- |
  | Background | `#0d0d1a` |
  | Primary / player | `#00ffe1` |
  | Secondary / danger | `#ff2e88` |
  | Accent | `#00bfa5`, `#ffe100`, `#ffffff` |
  | Font | `"Courier New", monospace` |

- Neon effects are fine (`shadowBlur`, `globalAlpha`), but reset
  `shadowBlur` and `globalAlpha` when you are done, or the next draw inherits
  them. The engine does not reset context state between games.

---

## 4. Timing

`update(dt)` receives milliseconds from a fixed-step accumulator
(`1000 / 60` per step), not a raw frame delta:

```js
update(dt) {
  const sec = dt / 1000;
  this.player.x += this.vx * sec; // vx in pixels per second
}
```

Guidelines:

- Express all motion in **pixels per second** and multiply by `sec`.
- Clamp `dt` if you integrate anything unstable (`Math.min(dt, 50) / 1000`).
- Do not use `Date.now()`, `performance.now()` or wall-clock timers inside a
  game; the engine owns timing. Games that need delays should accumulate
  `dt` themselves.
- Use `requestAnimationFrame`-free logic: the loop is the engine's job.
- Keep `update` deterministic given inputs. `Math.random()` is acceptable for
  spawns but not for simulation state that must be reproducible in tests.

---

## 5. Input

`handleInput` receives the **raw** `KeyboardEvent.key` value, not a key code and
not a normalized name:

| Key | `event.key` |
| --- | --- |
| Left arrow | `'ArrowLeft'` |
| A / D | `'a'` / `'d'` (also `'A'` / `'D'` with Shift) |
| Space | `' '` |
| Enter | `'Enter'` |

Recommended pattern — track a key map, consume it in `update`:

```js
handleInput(key, pressed) {
  this.keys[key] = pressed;
}

update(dt) {
  if (this.keys.ArrowLeft || this.keys.a) this.paddleX -= this.speed * (dt / 1000);
}
```

Notes:

- The hub calls `preventDefault()` for arrow keys and Space while a game is
  running, so the page will not scroll. Do not call `preventDefault` here —
  there is no event object in this contract.
- Release logic is the hub's job when the tab loses focus or the player goes
  back to the dashboard, but always handle `pressed === false` gracefully.
- Ignore input while the game is over, or your game may react to keys pressed
  during the overlay.

---

## 6. Score and game over

1. Keep the score in a plain number on `this` (or in `this.state`).
2. Expose it with `getScore()`.
3. When the game ends, set a `done`/`over` flag, stop updating simulation,
   draw a final frame, and call `this.onGameOver()` **once**:

```js
if (this.state.lives <= 0) {
  this.state.over = true;
  if (this.onGameOver) this.onGameOver();
}
```

The hub then: stops the loop, shows the overlay with the final score and the
top-5 leaderboard for that `id`, saves the score, and refreshes the "BEST"
badge on the dashboard card. Play Again restarts the same module (which calls
`init` again), and Back returns to the dashboard.

Do not implement your own modal, leaderboard or `localStorage` schema — the hub
owns all three.

---

## 7. Offline, zero-dependency rules

The project must work from a static file server with no network:

- No `fetch`, `XMLHttpRequest`, `WebSocket`, `import` of a URL, or dynamic
  loading of remote scripts.
- No CDN scripts, fonts, images or audio. Every asset must be drawn with the
  canvas API or embedded in the repository.
- No npm packages, no build step, no transpilation, no polyfills that require
  a toolchain. Plain ES modules (`export default`) only.
- No `http://` or `https://` URLs in `OpenArcade/index.html`,
  `OpenArcade/style.css` or `OpenArcade/js/*.js`. CI enforces this. (SVG
  `xmlns` declarations are namespace identifiers, not network requests, and
  are the one exception allowed in `assets/*.svg`.)
- Fonts: use the system stack, e.g. `"Courier New", monospace`.

---

## 8. Registering the game

Games are listed in `OpenArcade/js/main.js`:

```js
import breakout from './games/breakout.js';

const GAMES = [pong, snake, tetris, breakout];
```

The array order is the dashboard card order. Add your import and append (or
insert) your game — nothing else needs to change. Registration must not
require editing `index.html` or `style.css`.

---

## 9. Testing before opening a pull request

```bash
# Node 22+ recommended: ESM syntax detection is on by default from v22.7,
# so `node --check` accepts these ES modules without a package.json "type".
# 1. Syntax check every module (including the template)
find OpenArcade/js -name "*.js" -exec node --check {} +

# 2. Serve the hub and play it
cd OpenArcade && python3 -m http.server 8080
# open http://localhost:8080/
```

Manual checklist for a new game:

- [ ] Appears as a card with the right name, description and controls.
- [ ] Starts on click, renders every frame, and responds to input.
- [ ] `getScore()` changes as expected and is shown on the game-over card.
- [ ] Losing all lives/attempts calls `onGameOver` exactly once and shows the
      leaderboard; Play Again resets the game cleanly.
- [ ] Back to the dashboard and launching a different game leaves no stale
      state (no leftover keys, no overlapping loop).
- [ ] No console errors; works with the tab backgrounded and resumed.
- [ ] No external URLs or dependencies added.

A headless smoke test is easy because games only need a 2D context: pass a
stub object whose drawing methods are no-ops, call `init()`, `update()` in a
loop and `render()`, and assert on your own state (score, lives, wave). That is
how the Breakout work was verified.

---

## 10. Style

- 2-space indent, semicolons, single quotes, `const` by default.
- Keep games self-contained in their file; no shared mutable globals.
- Comment the non-obvious (collision resolution, wave scaling), not the obvious.
- Match the existing game files' density and naming rather than inventing a
  second style.