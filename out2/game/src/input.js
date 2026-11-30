'use strict';

/* Keyboard and mouse: WASD / arrows to walk, E to gather, H / R / F / T to
   build, C to cook, L to light the torch, 1 / 2 to eat. Clicking the sand
   walks there; clicking a resource walks to it and gathers it. */

function bindInput(state, canvas) {
  const keys = state.keys;

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const k = event.key.toLowerCase();
    if (k === 'arrowup' || k === 'w') keys.up = true;
    if (k === 'arrowdown' || k === 's') keys.down = true;
    if (k === 'arrowleft' || k === 'a') keys.left = true;
    if (k === 'arrowright' || k === 'd') keys.right = true;
    if (k === 'e' || k === ' ') { tryGather(state); event.preventDefault(); }
    if (k === 'h') tryBuild(state, 'hut');
    if (k === 'r' && !state.over) {
      if (state.over) return;
      tryBuild(state, 'raft');
    }
    if (k === 'f') tryBuild(state, 'fire');
    if (k === 't') tryBuild(state, 'torch');
    if (k === 'c') tryCook(state);
    if (k === 'l') lightTorch(state);
    if (k === '1') eatFood(state, 'fish');
    if (k === '2') eatFood(state, 'cooked');
    if (k === 'enter' && !state.started) startGame(state);
    if ((k === 'r' || k === 'enter') && state.over) restartGame(state);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', (event) => {
    const k = event.key.toLowerCase();
    if (k === 'arrowup' || k === 'w') keys.up = false;
    if (k === 'arrowdown' || k === 's') keys.down = false;
    if (k === 'arrowleft' || k === 'a') keys.left = false;
    if (k === 'arrowright' || k === 'd') keys.right = false;
  });

  canvas.addEventListener('click', (event) => {
    if (!state.started || state.over) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * WORLD_W;
    const y = ((event.clientY - rect.top) / rect.height) * WORLD_H;
    const r = nearestAnyResource(state, 60);
    if (r && distance(x, y, r.x, r.y) < 60) {
      state.moveTarget = { x: r.x, y: r.y, gatherOnArrive: true };
    } else {
      state.moveTarget = { x, y, gatherOnArrive: false };
    }
  });

  const bindButton = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => { if (state.started && !state.over) fn(); });
  };
  bindButton('btn-hut', () => tryBuild(state, 'hut'));
  bindButton('btn-raft', () => tryBuild(state, 'raft'));
  bindButton('btn-fire', () => tryBuild(state, 'fire'));
  bindButton('btn-torch', () => tryBuild(state, 'torch'));
  bindButton('btn-cook', () => tryCook(state));

  document.getElementById('overlay').addEventListener('click', () => {
    if (!state.started) startGame(state);
    else if (state.over) restartGame(state);
    else if (state.won) hideOverlay(); // win banner dismissed, keep playing
  });
}
