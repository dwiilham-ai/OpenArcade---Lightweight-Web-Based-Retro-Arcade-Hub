// Shared fixed-timestep game loop. Games only implement init/update/render/handleInput.
export class GameEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.game = null;
    this.running = false;
    this.rafId = null;
    this.lastTime = 0;
    this.accumulator = 0;
    this.step = 1000 / 60; // 60 Hz update
  }

  load(game) {
    this.game = game;
    this.accumulator = 0;
    this.lastTime = performance.now();
    if (game.init) game.init(this.canvas.width, this.canvas.height);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this._loop();
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _loop = () => {
    if (!this.running) return;
    const now = performance.now();
    const delta = Math.min(now - this.lastTime, 250);
    this.lastTime = now;
    this.accumulator += delta;

    while (this.accumulator >= this.step) {
      if (this.game?.update) this.game.update(this.step);
      this.accumulator -= this.step;
    }

    if (this.game?.render) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.game.render(this.ctx);
    }

    this.rafId = requestAnimationFrame(this._loop);
  };
}