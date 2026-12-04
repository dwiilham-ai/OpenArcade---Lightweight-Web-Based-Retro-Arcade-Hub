// OpenArcade hub — boots the shared engine, registers games and wires the UI.
//
// Architecture contract (see docs/PLUGIN.md):
//   - Canvas is 800x600 (fixed in index.html).
//   - The engine calls update(dt) with MILLISECONDS (fixed step 1000/60).
//   - handleInput(key, pressed) gets the raw KeyboardEvent.key and a boolean.
//   - Score is read through getScore(); game over calls this.onGameOver().
//
// To add a game: create js/games/<name>.js with a default export, import it
// below, and append it to GAMES. That is the whole registration step.

import { GameEngine } from './engine.js';
import pong from './games/pong.js';
import snake from './games/snake.js';
import tetris from './games/tetris.js';
import breakout from './games/breakout.js';

const GAMES = [pong, snake, tetris, breakout];

const STORAGE_KEY = 'openarcade.scores.v1';
const MAX_ENTRIES = 5;
const RELEASE_KEYS = [
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'a', 'A', 'w', 'W', 's', 'S', 'd', 'D', ' ',
];

const $ = (id) => document.getElementById(id);

const dashboard = $('dashboard');
const gameScreen = $('game-screen');
const gameTitle = $('game-title');
const gameControls = $('game-controls');
const gameOver = $('game-over');
const finalScore = $('final-score');
const leaderboard = $('leaderboard');
const backBtn = $('back-btn');
const playAgainBtn = $('play-again-btn');

const canvas = $('game-canvas');
const engine = new GameEngine(canvas);
const ctx = engine.ctx;

let current = null;
let entrySeq = 0;
const scores = loadScores();

// ---------------------------------------------------------------------------
// Persistent high scores: { [gameId]: [{ id, score, ts }, ...] (top 5) }
// ---------------------------------------------------------------------------

function loadScores() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {}; // storage blocked (private mode, file://, quota)
  }
}

function saveScores() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
  } catch {
    /* non-fatal: the game still works without persistence */
  }
}

function entriesFor(id) {
  const list = scores[id];
  if (!Array.isArray(list)) return [];
  return list
    .filter((entry) => entry && Number.isFinite(entry.score))
    .map((entry) => ({
      id: entry.id,
      score: Math.max(0, Math.floor(entry.score)),
      ts: Number(entry.ts) || 0,
    }))
    .sort((a, b) => b.score - a.score || a.ts - b.ts)
    .slice(0, MAX_ENTRIES);
}

function bestOf(id) {
  return entriesFor(id)[0]?.score ?? 0;
}

// ---------------------------------------------------------------------------
// Hub dashboard
// ---------------------------------------------------------------------------

function renderDashboard() {
  dashboard.replaceChildren();

  for (const game of GAMES) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'game-card';
    card.dataset.game = game.id;

    const title = document.createElement('div');
    title.className = 'card-title';
    title.textContent = game.name;

    const description = document.createElement('div');
    description.className = 'card-desc';
    description.textContent = game.description || '';

    const controls = document.createElement('div');
    controls.className = 'card-controls';
    controls.textContent = game.controls || '';

    const best = document.createElement('div');
    best.className = 'card-best';
    best.textContent = bestOf(game.id) > 0 ? `BEST ${bestOf(game.id)}` : 'NO SCORE YET';

    card.append(title, description, controls, best);
    card.addEventListener('click', () => startGame(game));
    dashboard.appendChild(card);
  }
}

// ---------------------------------------------------------------------------
// Game flow
// ---------------------------------------------------------------------------

function startGame(game) {
  if (!game) return;

  current = game;
  game.onGameOver = handleGameOver;

  engine.stop();

  gameOver.hidden = true;
  finalScore.textContent = '';
  leaderboard.replaceChildren();

  dashboard.hidden = true;
  gameScreen.hidden = false;
  gameTitle.textContent = game.name;
  gameControls.textContent = game.controls || '';

  engine.load(game);
  engine.start();
  releaseKeys();
}

function handleGameOver() {
  if (!current) return;

  engine.stop();

  const score = Math.max(0, Math.floor(Number(current.getScore()) || 0));
  const previousBest = bestOf(current.id);
  const isBest = score > previousBest;

  const entry = { id: ++entrySeq, score, ts: Date.now() };
  const next = entriesFor(current.id);
  next.push(entry);
  next.sort((a, b) => b.score - a.score || a.ts - b.ts);
  scores[current.id] = next.slice(0, MAX_ENTRIES);
  saveScores();

  const ranked = entriesFor(current.id);
  const rank = ranked.findIndex((item) => item.id === entry.id);

  finalScore.textContent = rank >= 0
    ? `SCORE ${score} — RANK ${rank + 1}${isBest ? ' — NEW BEST' : ''}`
    : `SCORE ${score}`;

  renderLeaderboard(entriesFor(current.id));
  gameOver.hidden = false;
}

function renderLeaderboard(list) {
  leaderboard.replaceChildren();

  const heading = document.createElement('h3');
  heading.textContent = `LEADERBOARD — ${current.name.toUpperCase()}`;
  leaderboard.appendChild(heading);

  if (list.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = 'No scores yet — be the first.';
    leaderboard.appendChild(empty);
    return;
  }

  list.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = 'score-row';

    const position = document.createElement('span');
    position.textContent = `${index + 1}. ${current.name}`;

    const value = document.createElement('span');
    value.textContent = String(item.score);

    row.append(position, value);
    leaderboard.appendChild(row);
  });
}

function returnToHub() {
  engine.stop();
  current = null;
  releaseKeys();

  gameScreen.hidden = true;
  gameOver.hidden = true;
  dashboard.hidden = false;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  renderDashboard();
}

function releaseKeys() {
  if (!current) return;
  for (const key of RELEASE_KEYS) current.handleInput(key, false);
}

// ---------------------------------------------------------------------------
// Input — the hub passes raw key values straight through to the game
// ---------------------------------------------------------------------------

window.addEventListener('keydown', (event) => {
  if (!current) return;

  if (!gameOver.hidden) {
    if (event.key === 'Enter') {
      event.preventDefault();
      startGame(current);
    }
    return;
  }

  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' ||
      event.key === 'ArrowUp' || event.key === 'ArrowDown' || event.key === ' ') {
    event.preventDefault();
  }
  current.handleInput(event.key, true);
});

window.addEventListener('keyup', (event) => {
  if (!current || !gameOver.hidden) return;
  current.handleInput(event.key, false);
});

window.addEventListener('blur', releaseKeys);

backBtn.addEventListener('click', returnToHub);
playAgainBtn.addEventListener('click', () => startGame(current));

renderDashboard();