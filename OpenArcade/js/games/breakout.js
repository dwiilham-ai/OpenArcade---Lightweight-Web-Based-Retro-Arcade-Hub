// Breakout — neon 5x10 brick breaker.
//
// Contract (see docs/PLUGIN.md):
//   - 800x600 canvas
//   - update(dt) receives MILLISECONDS (the engine steps at 1000/60), not seconds
//   - handleInput(key, pressed) receives the raw KeyboardEvent.key and a boolean
//   - score is exposed through getScore(); game over calls this.onGameOver()
//
// Zero dependencies, no build step, no network requests.

const W = 800;
const H = 600;

const COLS = 5;
const ROWS = 10;
const BRICK_W = 140;
const BRICK_H = 24;
const GAP_X = 8;
const GAP_Y = 8;
const FIELD_W = COLS * BRICK_W + (COLS - 1) * GAP_X; // 732
const FIELD_X = (W - FIELD_W) / 2; // 34
const FIELD_Y = 84;

const PADDLE_W = 110;
const PADDLE_H = 14;
const PADDLE_Y = H - 54;
const PADDLE_SPEED = 620;

const BALL_R = 7;
const BALL_SPEED = 380;
const MAX_BALL_SPEED = 850;
const MAX_BOUNCE_ANGLE = 1.05; // ~60 degrees from vertical

const BRICK_COLORS = ['#00ffe1', '#ff2e88', '#ffe100', '#00bfa5', '#ff8800'];

export default {
  id: 'breakout',
  name: 'Breakout',
  description: 'Clear the 5x10 neon wall. Three lives, faster waves.',
  controls: 'Arrow Left/Right or A/D to move, Space to launch',
  onGameOver: null,

  init() {
    this.keys = Object.create(null);
    this.score = 0;
    this.lives = 3;
    this.wave = 1;
    this.paddleX = (W - PADDLE_W) / 2;
    this.state = 'ready'; // ready | playing | over
    this.buildField();
    this.resetBall();
  },

  buildField() {
    this.bricks = [];
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        this.bricks.push({
          x: FIELD_X + col * (BRICK_W + GAP_X),
          y: FIELD_Y + row * (BRICK_H + GAP_Y),
          w: BRICK_W,
          h: BRICK_H,
          color: BRICK_COLORS[(row + col + this.wave) % BRICK_COLORS.length],
          alive: true,
          flash: 0,
        });
      }
    }
  },

  resetBall() {
    this.ball = {
      x: this.paddleX + PADDLE_W / 2,
      y: PADDLE_Y - BALL_R - 1,
      vx: 0,
      vy: 0,
      r: BALL_R,
      launched: false,
    };
    this.state = 'ready';
  },

  launch() {
    if (this.state !== 'ready' || this.ball.launched) return;
    const angle = (Math.random() * 2 - 1) * 0.6; // +/- ~34 degrees
    const speed = Math.min(BALL_SPEED + (this.wave - 1) * 35, MAX_BALL_SPEED);
    this.ball.vx = Math.sin(angle) * speed;
    this.ball.vy = -Math.cos(angle) * speed;
    this.ball.launched = true;
    this.state = 'playing';
  },

  handleInput(key, pressed) {
    this.keys[key] = pressed;
    if (pressed && key === ' ') this.launch();
  },

  update(dt) {
    const sec = Math.min(dt, 50) / 1000;

    for (const brick of this.bricks) {
      if (brick.flash > 0) brick.flash = Math.max(0, brick.flash - dt / 120);
    }

    if (this.keys.ArrowLeft || this.keys.a || this.keys.A) this.paddleX -= PADDLE_SPEED * sec;
    if (this.keys.ArrowRight || this.keys.d || this.keys.D) this.paddleX += PADDLE_SPEED * sec;
    this.paddleX = Math.max(0, Math.min(W - PADDLE_W, this.paddleX));

    if (this.state === 'ready') {
      this.ball.x = this.paddleX + PADDLE_W / 2;
      this.ball.y = PADDLE_Y - BALL_R - 1;
      return;
    }
    if (this.state !== 'playing') return;

    this.ball.x += this.ball.vx * sec;
    this.ball.y += this.ball.vy * sec;

    if (this.ball.y - this.ball.r < 0) {
      this.ball.y = this.ball.r;
      this.ball.vy = Math.abs(this.ball.vy);
    }
    if (this.ball.x - this.ball.r < 0) {
      this.ball.x = this.ball.r;
      this.ball.vx = Math.abs(this.ball.vx);
    } else if (this.ball.x + this.ball.r > W) {
      this.ball.x = W - this.ball.r;
      this.ball.vx = -Math.abs(this.ball.vx);
    }

    // Paddle bounce: the hit offset sets the outgoing angle.
    if (this.ball.vy > 0 &&
        this.ball.y + this.ball.r >= PADDLE_Y &&
        this.ball.y - this.ball.r <= PADDLE_Y + PADDLE_H &&
        this.ball.x + this.ball.r >= this.paddleX &&
        this.ball.x - this.ball.r <= this.paddleX + PADDLE_W) {
      const centre = this.paddleX + PADDLE_W / 2;
      const offset = (this.ball.x - centre) / (PADDLE_W / 2);
      const angle = Math.max(-MAX_BOUNCE_ANGLE, Math.min(MAX_BOUNCE_ANGLE, offset * MAX_BOUNCE_ANGLE));
      const speed = Math.min(Math.hypot(this.ball.vx, this.ball.vy) * 1.02, MAX_BALL_SPEED);
      this.ball.vx = Math.sin(angle) * speed;
      this.ball.vy = -Math.cos(angle) * speed;
      this.ball.y = PADDLE_Y - this.ball.r;
    }

    // Brick collision: reflect on the axis of least penetration.
    for (const brick of this.bricks) {
      if (!brick.alive) continue;
      if (this.ball.x + this.ball.r < brick.x || this.ball.x - this.ball.r > brick.x + brick.w ||
          this.ball.y + this.ball.r < brick.y || this.ball.y - this.ball.r > brick.y + brick.h) continue;

      const overlapX = Math.min(
        this.ball.x + this.ball.r - brick.x,
        brick.x + brick.w - (this.ball.x - this.ball.r),
      );
      const overlapY = Math.min(
        this.ball.y + this.ball.r - brick.y,
        brick.y + brick.h - (this.ball.y - this.ball.r),
      );
      if (overlapX < overlapY) this.ball.vx = -this.ball.vx;
      else this.ball.vy = -this.ball.vy;

      brick.alive = false;
      brick.flash = 1;
      this.score += (10 + brick.y * 2) * this.wave;
      break;
    }

    // Wave cleared: rebuild the wall and speed the ball up.
    if (this.bricks.every(brick => !brick.alive)) {
      this.score += 250 * this.wave;
      this.wave++;
      this.buildField();
      this.resetBall();
      return;
    }

    // Ball lost.
    if (this.ball.y - this.ball.r > H) {
      this.lives--;
      if (this.lives <= 0) {
        this.state = 'over';
        if (this.onGameOver) this.onGameOver();
      } else {
        this.resetBall();
      }
    }
  },

  render(ctx) {
    ctx.fillStyle = '#0d0d1a';
    ctx.fillRect(0, 0, W, H);

    for (const brick of this.bricks) {
      if (!brick.alive) continue;
      ctx.globalAlpha = 0.55 + 0.45 * (brick.flash || 0);
      ctx.fillStyle = brick.color;
      ctx.shadowColor = brick.color;
      ctx.shadowBlur = 10;
      ctx.fillRect(brick.x, brick.y, brick.w, brick.h);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#00ffe1';
    ctx.shadowColor = '#00ffe1';
    ctx.shadowBlur = 14;
    ctx.fillRect(this.paddleX, PADDLE_Y, PADDLE_W, PADDLE_H);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, this.ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#00ffe1';
    ctx.fillText(`SCORE ${this.score}`, 20, 34);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a0a0c0';
    ctx.fillText(`WAVE ${this.wave}`, W / 2, 34);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ff2e88';
    ctx.fillText(`LIVES ${'●'.repeat(Math.max(0, this.lives))}`, W - 20, 34);
    ctx.textAlign = 'left';

    if (this.state === 'ready') {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px "Courier New", monospace';
      ctx.fillText('PRESS SPACE TO LAUNCH', W / 2, H - 120);
    }

    if (this.state === 'over') {
      ctx.fillStyle = 'rgba(13,13,26,0.78)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff2e88';
      ctx.font = 'bold 44px "Courier New", monospace';
      ctx.fillText('GAME OVER', W / 2, H / 2 - 10);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px "Courier New", monospace';
      ctx.fillText(`FINAL SCORE ${this.score}`, W / 2, H / 2 + 40);
      ctx.fillStyle = '#7a7aa0';
      ctx.font = '18px "Courier New", monospace';
      ctx.fillText('PRESS BACK TO RETURN TO THE HUB', W / 2, H / 2 + 80);
    }
  },

  getScore() { return this.score; },
};