/**
 * _template.js — starter template for a new OpenArcade plugin.
 *
 * Copy this file to something like `my-game.js`, then fill in the TODO
 * sections. The hub picks the game up automatically once you import it and
 * add it to the `GAMES` array in `js/main.js`.
 *
 * Contract (identical for every game in this repo):
 *   - The game owns an 800x600 canvas. Draw with the 2D context you are given;
 *     do not resize or create your own canvas.
 *   - `init()` is called once when the game is selected, before the first
 *     frame. The engine passes the canvas width/height as arguments.
 *   - `handleInput(key, pressed)` receives the raw `KeyboardEvent.key`
 *     (`'ArrowLeft'`, `'a'`, `' '`, ...) and a boolean: `true` on keydown,
 *     `false` on keyup. Never call `preventDefault` here — the hub does it.
 *   - `update(dt)` receives `dt` in **milliseconds** (the fixed step is
 *     `1000 / 60`); it is NOT seconds. Multiply by `dt / 1000` for speeds.
 *   - `render(ctx)` draws the current frame and is called after `update`.
 *   - `getScore()` returns the current score as a number.
 *   - When the game ends, call `this.onGameOver()` (guard it: it is injected
 *     by the hub and may be `null`).
 *
 * Rules: zero runtime dependencies, no build step, and no `http://` or
 * `https://` URLs in runtime assets (fonts, sprites, data). Everything the
 * game needs must be drawn or bundled in the file itself.
 */

const W = 800;
const H = 600;

const PLAYER_SIZE = 40;
const PLAYER_SPEED = 320; // pixels per second

export default {
  id: 'my-game',
  name: 'My Game',
  description: 'Short one-line description shown on the hub card.',
  controls: 'Arrow keys / WASD to move, Space to ...',
  onGameOver: null,

  init() {
    this.keys = Object.create(null);
    this.reset();
  },

  reset() {
    this.state = 'ready'; // ready | playing | over
    this.score = 0;
    this.player = { x: (W - PLAYER_SIZE) / 2, y: (H - PLAYER_SIZE) / 2 };
    this.target = { x: 0, y: 0 };
    this.placeTarget();
  },

  placeTarget() {
    this.target = {
      x: 40 + Math.random() * (W - 80 - 30),
      y: 40 + Math.random() * (H - 120 - 30),
    };
  },

  handleInput(key, pressed) {
    // Keep a key map so held keys produce smooth motion in update().
    this.keys[key] = pressed;
  },

  update(dt) {
    // dt is milliseconds: convert to seconds once, then use px/second speeds.
    const sec = Math.min(dt, 50) / 1000; // clamp so a tab switch cannot teleport

    if (this.state !== 'playing') return;

    // TODO: read this.keys for movement (see snake.js for the pattern).
    if (this.keys.ArrowLeft || this.keys.a) this.player.x -= PLAYER_SPEED * sec;
    if (this.keys.ArrowRight || this.keys.d) this.player.x += PLAYER_SPEED * sec;
    if (this.keys.ArrowUp || this.keys.w) this.player.y -= PLAYER_SPEED * sec;
    if (this.keys.ArrowDown || this.keys.s) this.player.y += PLAYER_SPEED * sec;

    this.player.x = Math.max(0, Math.min(W - PLAYER_SIZE, this.player.x));
    this.player.y = Math.max(0, Math.min(H - PLAYER_SIZE, this.player.y));

    // TODO: collision, scoring and the win/lose condition live here.
    const hit = this.player.x < this.target.x + 30 &&
      this.player.x + PLAYER_SIZE > this.target.x &&
      this.player.y < this.target.y + 30 &&
      this.player.y + PLAYER_SIZE > this.target.y;
    if (hit) {
      this.score += 10;
      this.placeTarget();
    }
  },

  render(ctx) {
    ctx.fillStyle = '#0d0d1a';
    ctx.fillRect(0, 0, W, H);

    // TODO: draw the play field here.
    ctx.fillStyle = '#ff2e88';
    ctx.shadowColor = '#ff2e88';
    ctx.shadowBlur = 12;
    ctx.fillRect(this.target.x, this.target.y, 30, 30);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#00ffe1';
    ctx.shadowColor = '#00ffe1';
    ctx.shadowBlur = 12;
    ctx.fillRect(this.player.x, this.player.y, PLAYER_SIZE, PLAYER_SIZE);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Score: ${this.score}`, 20, 40);
  },

  getScore() { return this.score; },
};