const COLS = 20;
const ROWS = 15;
const CELL = 40;

export default {
  id: 'snake',
  name: 'Snake',
  description: "Eat the food, grow longer, don't hit the walls or yourself.",
  controls: 'Arrow keys / WASD',
  onGameOver: null,

  init() {
    this.cols = COLS;
    this.rows = ROWS;
    this.cell = CELL;
    this.reset();
  },

  reset() {
    this.state = {
      snake: [{ x: 10, y: 7 }, { x: 9, y: 7 }, { x: 8, y: 7 }],
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      food: this._randomFood(),
      score: 0,
      dead: false,
      tickAccum: 0,
      tickInterval: 120,
    };
  },

  _randomFood() {
    return {
      x: Math.floor(Math.random() * this.cols),
      y: Math.floor(Math.random() * this.rows),
    };
  },

  handleInput(key, pressed) {
    if (!pressed || this.state.dead) return;
    const d = this.state.dir;
    const map = {
      ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 }, W: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 }, S: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, A: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 }, D: { x: 1, y: 0 },
    };
    const nd = map[key];
    if (nd && !(nd.x === -d.x && nd.y === -d.y)) {
      this.state.nextDir = nd;
    }
  },

  update(dt) {
    const s = this.state;
    if (s.dead) return;
    s.tickAccum += dt;
    while (s.tickAccum >= s.tickInterval && !s.dead) {
      s.tickAccum -= s.tickInterval;
      this._step();
    }
  },

  _step() {
    const s = this.state;
    s.dir = s.nextDir;
    const head = s.snake[0];
    const nh = { x: head.x + s.dir.x, y: head.y + s.dir.y };

    if (nh.x < 0 || nh.x >= this.cols || nh.y < 0 || nh.y >= this.rows) return this._die();
    if (s.snake.some(p => p.x === nh.x && p.y === nh.y)) return this._die();

    s.snake.unshift(nh);

    if (nh.x === s.food.x && nh.y === s.food.y) {
      s.score += 10;
      do { s.food = this._randomFood(); }
      while (s.snake.some(p => p.x === s.food.x && p.y === s.food.y));
      if (s.tickInterval > 55) s.tickInterval -= 2;
    } else {
      s.snake.pop();
    }
  },

  _die() {
    this.state.dead = true;
    if (this.onGameOver) this.onGameOver();
  },

  render(ctx) {
    const s = this.state;
    const cs = this.cell;

    ctx.fillStyle = '#0d0d1a';
    ctx.fillRect(0, 0, 800, 600);

    ctx.strokeStyle = 'rgba(0,255,225,0.06)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= this.cols; i++) {
      ctx.beginPath(); ctx.moveTo(i * cs, 0); ctx.lineTo(i * cs, 600); ctx.stroke();
    }
    for (let i = 0; i <= this.rows; i++) {
      ctx.beginPath(); ctx.moveTo(0, i * cs); ctx.lineTo(800, i * cs); ctx.stroke();
    }

    ctx.fillStyle = '#ff2e88';
    ctx.shadowColor = '#ff2e88';
    ctx.shadowBlur = 15;
    ctx.fillRect(s.food.x * cs + 2, s.food.y * cs + 2, cs - 4, cs - 4);
    ctx.shadowBlur = 0;

    s.snake.forEach((p, i) => {
      ctx.fillStyle = i === 0 ? '#00ffe1' : '#00bfa5';
      if (i === 0) { ctx.shadowColor = '#00ffe1'; ctx.shadowBlur = 12; }
      ctx.fillRect(p.x * cs + 1, p.y * cs + 1, cs - 2, cs - 2);
      ctx.shadowBlur = 0;
    });

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px "Courier New", monospace';
    ctx.fillText(`Score: ${s.score}`, 16, 32);
  },

  getScore() { return this.state.score; },
};