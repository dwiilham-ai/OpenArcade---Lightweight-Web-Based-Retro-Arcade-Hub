# OpenArcade

> Lightweight retro web arcade hub — Snake, Tetris, Pong — built with pure
> HTML5 Canvas + vanilla JavaScript. Zero dependencies, no build step,
> plugin-based. A [Hack Week 26](https://hackweek.opensuse.org/) project.

![status](https://img.shields.io/badge/status-in%20development-yellow)
![license](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)
![deps](https://img.shields.io/badge/dependencies-0-brightgreen)
![build](https://img.shields.io/badge/build%20step-none-brightgreen)

## What is this?

OpenArcade is a single-page static site that runs classic retro mini-games
in any modern browser. No backend, no database, no tracking, no npm install
required to play — just open `index.html` (or serve the folder) and play.

Each game is a self-contained ES module that plugs into a shared
fixed-timestep game loop, so adding a new mini-game means writing one file
and registering it — nothing else.

## Features (target for Hack Week 26)

- 🕹️ Classic mini-games: **Snake**, **Tetris**, **Pong**
- ⚡ Zero runtime dependencies, no build step (pure ES modules)
- 🎮 Keyboard + on-screen mobile controls
- 🏆 Local high-score leaderboard (LocalStorage)
- 🔊 Sound effects with on/off toggle
- ♿ Accessibility toggle (high-contrast, reduced motion)
- 🔌 Documented plugin template — bring your own game
- 📦 Deployable as static files, openSUSE rpm, or OCI image

## Quick start

```bash
git clone https://github.com/dwiilham-ai/OpenArcade---Lightweight-Web-Based-Retro-Arcade-Hub.git
cd OpenArcade---Lightweight-Web-Based-Retro-Arcade-Hub
python3 -m http.server 8080
# open http://localhost:8080
