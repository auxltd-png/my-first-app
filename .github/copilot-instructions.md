# Copilot instructions

## Response language

- ユーザーへの説明は日本語で表示してください。

## Project overview

This is a dependency-free browser game built with three static files:

- `index.html` defines the canvas, HUD, start/result overlay, and mobile controls.
- `style.css` provides the responsive game shell and the touch-control layout.
- `script.js` owns game state, physics, collision handling, rendering, and input.

There is no package manifest, build system, test runner, or lint configuration.

## Run and validate

Serve the repository over HTTP because the game is loaded through browser APIs:

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173/`.

Check JavaScript syntax with:

```bash

```

There is currently no automated test suite or per-test command. Use the browser for manual smoke tests of start, movement, jumping, coin collection, enemy damage, falling, reaching the goal, and replay.

## Architecture and game loop

The page uses an in-page `<canvas>` with a logical size of `960 x 540`; CSS resizes the canvas without changing this logical coordinate system.

The world is `3200` pixels wide. `script.js` keeps world-space positions for the player, platforms, coins, enemies, and goal, while `cameraX` translates them into canvas-space positions during rendering. Keep gameplay coordinates in world space and apply `cameraX` only when drawing or calculating rendered positions.

The animation loop is centered on `requestAnimationFrame(gameLoop)`. `gameLoop()` advances the game only in the `"playing"` state, then calls `draw()`. `"ready"`, `"won"`, and `"lost"` stop simulation and keep the overlay visible.

`resetGame()` restores HUD values, player position, coin state, enemy start positions, and the camera before starting another animation loop.

## Key implementation patterns

- World entities are plain objects/arrays in `script.js`: `platforms`, `coins`, `enemies`, `player`, and `goal`.
- Collision detection uses `rectsOverlap(a, b)` for axis-aligned rectangles. Coins use temporary rectangular bounds.
- Platform landings rely on the player's previous bottom position and upward/downward crossing of the platform top.
- Keep keyboard and pointer inputs synchronized through the shared `keys` object:
  - keyboard: `ArrowLeft`/`KeyA`, `ArrowRight`/`KeyD`, and `ArrowUp`/`KeyW`/`Space`
  - touch: `pointerdown`, `pointerup`, `pointercancel`, and `pointerleave`
- HUD updates go through `updateHud()`; game completion goes through `finishGame(won)`.
- Rendering is split into focused `draw...()` functions and composed by `draw()`. Preserve the draw order: background, platforms, coins, enemies, goal, then player.
- DOM element references are cached at the top of `script.js`; reuse those references instead of querying the same elements again.
- CSS must keep the HUD, canvas, overlay, and touch controls aligned to the `.game-shell` frame. Mobile controls are enabled in coarse-pointer/hover-none environments.
