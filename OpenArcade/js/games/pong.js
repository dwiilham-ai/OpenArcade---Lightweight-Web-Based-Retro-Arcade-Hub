const W = 800, H = 600;

export default {
  id: 'pong',
  name: 'Pong',
  description: 'Classic Pong vs CPU. First to 7 wins.',
  controls: 'W / S or Arrow Up / Down',
  onGameOver: null,

  init() {
    this.keys = { up: false, down: false };
    this.reset();
  },

  reset() {
    this.state = {
      playerY: (H - 100) / 2,
      cpuY: (H - 100) / 2,
      ballX: W / 2 - 8,
      ballY: H / 2 - 8,
      ballVX: -320,
      ballVY: 120,
      playerScore: 0,
      cpuScore: 0,
      done: false,
    };
  },

  handleInput(key, pressed) {
    if (key === 'w' || key === 'W' || key === 'ArrowUp') this.keys.up = pressed;
    if (key === 's' || key === 'S' || key === 'ArrowDown') this.keys.down = pressed;
  },

  update(dt) {
    const s = this.state;
    if (s.done) return;
    const sec = dt / 1000;

    const spd = 520;
    if (this.keys.up) s.playerY = Math.max(0, s.playerY - spd * sec);
    if (this.keys.down) s.playerY = Math.min(H - 100, s.playerY + spd * sec);

    const cpuC = s.cpuY + 50;
    const diff = s.ballY + 8 - cpuC;
    s.cpuY += Math.sign(diff) * Math.min(Math.abs(diff), 300 * sec);
    s.cpuY = Math.max(0, Math.min(H - 100, s.cpuY));

    s.ballX += s.ballVX * sec;
    s.ballY += s.ballVY * sec;

    if (s.ballY < 0) { s.ballY = 0; s.ballVY = Math.abs(s.ballVY); }
    if (s.ballY + 16 > H) { s.ballY = H - 16; s.ballVY = -Math.abs(s.ballVY); }

    const PX = 30, PW = 15, PH = 100;
    if (s.ballVX < 0 && s.ballX <= PX + PW && s.ballX >= PX &&
        s.ballY + 16 >= s.playerY && s.ballY <= s.playerY + PH) {
      s.ballX = PX + PW;
      s.ballVX = Math.abs(s.ballVX) * 1.05;
      s.ballVY += (s.ballY + 8 - (s.playerY + 50)) * 5;
      s.ballVY = Math.max(-420, Math.min(420, s.ballVY));
    }

    const CX = W - 30 - PW;
    if (s.ballVX > 0 && s.ballX + 16 >= CX && s.ballX <= CX + PW &&
        s.ballY + 16 >= s.cpuY && s.ballY <= s.cpuY + PH) {
      s.ballX = CX - 16;
      s.ballVX = -Math.abs(s.ballVX) * 1.05;
      s.ballVY += (s.ballY + 8 - (s.cpuY + 50)) * 5;
      s.ballVY = Math.max(-420, Math.min(420, s.ballVY));
    }

    if (s.ballX + 16 < 0) { s.cpuScore++; this._serve(1); }
    else if (s.ballX > W) { s.playerScore++; this._serve(-1); }

    if (s.playerScore >= 7 || s.cpuScore >= 7) {
      s.done = true;
      if (this.onGameOver) this.onGameOver();
    }
  },

  _serve(dir) {
    const s = this.state;
    if (s.done) return;
    s.ballX = W / 2 - 8;
    s.ballY = H / 2 - 8;
    s.ballVX = dir * 320;
    s.ballVY = Math.random() * 200 - 100;
  },

  render(ctx) {
    const s = this.state;
    ctx.fillStyle = '#0d0d1a';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.setLineDash([10, 15]);
    ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#00ffe1';
    ctx.shadowColor = '#00ffe1'; ctx.shadowBlur = 12;
    ctx.fillRect(30, s.playerY, 15, 100);

    ctx.fillStyle = '#ff2e88';
    ctx.shadowColor = '#ff2e88';
    ctx.fillRect(W - 45, s.cpuY, 15, 100);

    ctx.fillStyle = '#fff';
    ctx.shadowColor = '#fff'; ctx.shadowBlur = 15;
    ctx.fillRect(s.ballX, s.ballY, 16, 16);
    ctx.shadowBlur = 0;

    ctx.font = 'bold 56px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#00ffe1';
    ctx.fillText(s.playerScore, W / 2 - 100, 80);
    ctx.fillStyle = '#ff2e88';
    ctx.fillText(s.cpuScore, W / 2 + 100, 80);
    ctx.textAlign = 'left';
  },

  getScore() { return this.state.playerScore; },
};