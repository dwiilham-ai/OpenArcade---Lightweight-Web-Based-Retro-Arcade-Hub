const COLS = 10, ROWS = 20, BS = 28;

const SHAPES = {
  I: [[1,1,1,1]],
  O: [[1,1],[1,1]],
  T: [[0,1,0],[1,1,1]],
  S: [[0,1,1],[1,1,0]],
  Z: [[1,1,0],[0,1,1]],
  J: [[1,0,0],[1,1,1]],
  L: [[0,0,1],[1,1,1]],
};
const COLORS = {
  I: '#00ffe1', O: '#ffe100', T: '#c100ff',
  S: '#00ff66', Z: '#ff2e88', J: '#0066ff', L: '#ff8800',
};

export default {
  id: 'tetris',
  name: 'Tetris',
  description: "Stack blocks, clear lines, don't top out.",
  controls: 'Arrows to move, Up to rotate, Space to hard drop',
  onGameOver: null,

  init() {
    this.offsetX = (800 - COLS * BS) / 2;
    this.offsetY = (600 - ROWS * BS) / 2;
    this.reset();
  },

  reset() {
    this.state = {
      grid: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
      piece: null,
      dropAccum: 0,
      dropInterval: 500,
      score: 0,
      lines: 0,
      level: 1,
      done: false,
    };
    this._spawn();
  },

  _spawn() {
    const keys = Object.keys(SHAPES);
    const k = keys[Math.floor(Math.random() * keys.length)];
    const shape = SHAPES[k].map(r => r.slice());
    this.state.piece = {
      type: k, shape,
      x: Math.floor((COLS - shape[0].length) / 2),
      y: 0,
    };
    if (this._collides(this.state.piece, 0, 0)) {
      this.state.done = true;
      if (this.onGameOver) this.onGameOver();
    }
  },

  _collides(piece, dx, dy) {
    for (let y = 0; y < piece.shape.length; y++) {
      for (let x = 0; x < piece.shape[y].length; x++) {
        if (!piece.shape[y][x]) continue;
        const nx = piece.x + x + dx, ny = piece.y + y + dy;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && this.state.grid[ny][nx]) return true;
      }
    }
    return false;
  },

  _rotate() {
    const p = this.state.piece;
    if (!p || this.state.done) return;
    const rotated = p.shape[0].map((_, i) => p.shape.map(r => r[i]).reverse());
    const test = { ...p, shape: rotated };
    for (const dx of [0, -1, 1, -2, 2]) {
      if (!this._collides(test, dx, 0)) {
        p.shape = rotated;
        p.x += dx;
        return;
      }
    }
  },

  _move(dx) {
    const p = this.state.piece;
    if (!p || this.state.done) return;
    if (!this._collides(p, dx, 0)) p.x += dx;
  },

  _softDrop() {
    const p = this.state.piece;
    if (!p || this.state.done) return false;
    if (!this._collides(p, 0, 1)) { p.y++; return true; }
    return false;
  },

  _hardDrop() {
    while (this._softDrop()) {}
    this._lock();
  },

  _lock() {
    const s = this.state;
    const p = s.piece;
    p.shape.forEach((row, y) => row.forEach((v, x) => {
      if (!v) return;
      const py = p.y + y, px = p.x + x;
      if (py >= 0 && py < ROWS && px >= 0 && px < COLS) s.grid[py][px] = p.type;
    }));
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (s.grid[y].every(c => c)) {
        s.grid.splice(y, 1);
        s.grid.unshift(Array(COLS).fill(null));
        cleared++;
        y++;
      }
    }
    if (cleared > 0) {
      s.lines += cleared;
      s.score += [0, 100, 300, 500, 800][cleared] * s.level;
      s.level = 1 + Math.floor(s.lines / 10);
      s.dropInterval = Math.max(90, 500 - (s.level - 1) * 40);
    }
    this._spawn();
  },

  handleInput(key, pressed) {
    if (!pressed || this.state.done) return;
    switch (key) {
      case 'ArrowLeft': case 'a': case 'A': this._move(-1); break;
      case 'ArrowRight': case 'd': case 'D': this._move(1); break;
      case 'ArrowDown': case 's': case 'S': if (this._softDrop()) this.state.score += 1; break;
      case 'ArrowUp': case 'w': case 'W': this._rotate(); break;
      case ' ': this._hardDrop(); break;
    }
  },

  update(dt) {
    const s = this.state;
    if (s.done) return;
    s.dropAccum += dt;
    while (s.dropAccum >= s.dropInterval && !s.done) {
      s.dropAccum -= s.dropInterval;
      if (!this._softDrop()) this._lock();
    }
  },

  render(ctx) {
    const s = this.state;
    const ox = this.offsetX, oy = this.offsetY;

    ctx.fillStyle = '#0d0d1a';
    ctx.fillRect(0, 0, 800, 600);

    ctx.strokeStyle = 'rgba(0,255,225,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox - 2, oy - 2, COLS * BS + 4, ROWS * BS + 4);

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const c = s.grid[y][x];
        if (!c) continue;
        ctx.fillStyle = COLORS[c];
        ctx.fillRect(ox + x * BS + 1, oy + y * BS + 1, BS - 2, BS - 2);
      }
    }

    const p = s.piece;
    if (p) {
      ctx.fillStyle = COLORS[p.type];
      ctx.shadowColor = COLORS[p.type];
      ctx.shadowBlur = 12;
      p.shape.forEach((row, y) => row.forEach((v, x) => {
        if (!v) return;
        ctx.fillRect(ox + (p.x + x) * BS + 1, oy + (p.y + y) * BS + 1, BS - 2, BS - 2);
      }));
      ctx.shadowBlur = 0;
    }

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillText(`Score: ${s.score}`, 20, 40);
    ctx.fillText(`Level: ${s.level}`, 20, 70);
    ctx.fillText(`Lines: ${s.lines}`, 20, 100);
  },

  getScore() { return this.state.score; },
};