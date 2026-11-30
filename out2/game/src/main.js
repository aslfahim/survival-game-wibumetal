'use strict';

/* Tidebound: a castaway on a tidal atoll. Gather shells, fish and
   driftwood, build a stilt hut and a raft, and live through the tide,
   the night, the shark and the storm surge. */

const SEED = 20261130;
const WIN_DAY = 4; // survive three full days to become Tidebound

function createState() {
  const rng = makeRng(SEED);
  const state = {
    rng,
    world: createWorld(rng),
    player: createPlayer(),
    threats: createThreats(),
    keys: { up: false, down: false, left: false, right: false },
    moveTarget: null,
    time: 0,
    started: false,
    over: false,
    overReason: null,
    won: false,
    winShown: false,
    frozen: false,
    shotMode: false,
    shotPlan: null,
    log: [],
    score: { gathered: 0, built: 0 },
  };
  return state;
}

function addLog(state, text) {
  state.log.push(text);
  if (state.log.length > 4) state.log.shift();
  const el = document.getElementById('log');
  if (el) el.innerHTML = state.log.map((line) => `<div>› ${line}</div>`).join('');
}

function tideScore(state) {
  return (dayNumber(state.time) - 1) * 100 + state.score.gathered * 5 + state.score.built * 25;
}

function updateHud(state) {
  const p = state.player;
  const setWidth = (id, pct) => {
    const el = document.getElementById(id);
    if (el) el.style.width = `${clamp(pct, 0, 100)}%`;
  };
  setWidth('hpFill', p.hp);
  setWidth('hungerFill', p.hunger);
  const hpNum = document.getElementById('hpNum');
  if (hpNum) hpNum.textContent = Math.ceil(p.hp);
  const hungerNum = document.getElementById('hungerNum');
  if (hungerNum) hungerNum.textContent = Math.ceil(p.hunger);

  const dayLabel = document.getElementById('dayLabel');
  if (dayLabel) dayLabel.textContent = `Day ${dayNumber(state.time)} — ${phaseName(state.time)}`;
  const level = tideLevel(state.time);
  const tideFill = document.getElementById('tideFill');
  if (tideFill) tideFill.style.width = `${Math.round(level * 100)}%`;
  const tideLabel = document.getElementById('tideLabel');
  if (tideLabel) tideLabel.textContent = `Tide: ${tideName(level)}`;
  const surge = state.threats.surge;
  const surgeLabel = document.getElementById('surgeLabel');
  if (surgeLabel) {
    surgeLabel.textContent = surge.active > 0
      ? '🌊 SURGE!'
      : surge.warn > 0
        ? `⚠ surge in ${Math.ceil(surge.warn)}s`
        : '';
  }

  const scoreNum = document.getElementById('scoreNum');
  if (scoreNum) scoreNum.textContent = tideScore(state);
  const gatheredNum = document.getElementById('gatheredNum');
  if (gatheredNum) gatheredNum.textContent = state.score.gathered;
  const builtNum = document.getElementById('builtNum');
  if (builtNum) builtNum.textContent = state.score.built;

  const setCount = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };
  setCount('ct-shell', p.inv.shell);
  setCount('ct-fish', p.inv.fish);
  setCount('ct-wood', p.inv.wood);
  setCount('ct-torch', p.inv.torch);
  setCount('ct-cooked', p.inv.cooked);

  const statusLine = document.getElementById('statusLine');
  if (statusLine) {
    let status = 'On the sand';
    if (p.inHut) status = 'Sheltering in the stilt hut — safe from the tide';
    else if (p.onRaft) status = 'On the raft — riding the water';
    else if (inLagoonWater(p.x, p.y)) status = 'Wading the lagoon — the shark hunts at night';
    else if (inOpenSea(p.x, p.y)) status = 'Open sea — too deep!';
    else if (nearFire(state, 130)) status = 'By the campfire — warm and safe';
    statusLine.textContent = status;
  }

  const setDisabled = (id, disabled) => {
    const el = document.getElementById(id);
    if (el) el.disabled = disabled;
  };
  setDisabled('btn-hut', !canAfford(p.inv, RECIPES.hut) || !!state.world.hut);
  setDisabled('btn-raft', !canAfford(p.inv, RECIPES.raft) || !!state.world.raft);
  setDisabled('btn-fire', !canAfford(p.inv, RECIPES.fire) || !!state.world.fire);
  setDisabled('btn-torch', !canAfford(p.inv, RECIPES.torch));
  setDisabled('btn-cook', p.inv.fish <= 0 || !state.world.fire);
}

function showOverlay(html) {
  const overlay = document.getElementById('overlay');
  const card = document.getElementById('overlayCard');
  if (card) card.innerHTML = html;
  if (overlay) overlay.style.display = 'flex';
}

function hideOverlay() {
  const overlay = document.getElementById('overlay');
  if (overlay) overlay.style.display = 'none';
}

function titleCard() {
  return `
    <h1>TIDEBOUND</h1>
    <h2>A tidal atoll survival game</h2>
    <p>Shipwrecked on a lonely atoll. The tide comes and goes, the reef shark
    hunts after dark, and storm surges swallow the low sand.</p>
    <p>Gather <b>🐚 shells</b>, <b>🐟 fish</b> and <b>🪵 driftwood</b>.
    Build a <b>stilt hut</b> to keep your food above the tide, a <b>raft</b> to
    ride out the surge, and a <b>campfire</b> and <b>torch</b> to keep the shark away.
    Eat to stay alive — survive to <b>Day ${WIN_DAY}</b> to become Tidebound.</p>
    <p><b>WASD / arrows</b> walk &nbsp;·&nbsp; <b>click</b> to walk &nbsp;·&nbsp;
    <b>E</b> gather &nbsp;·&nbsp; <b>H / R / F / T</b> build &nbsp;·&nbsp;
    <b>C</b> cook &nbsp;·&nbsp; <b>L</b> torch &nbsp;·&nbsp; <b>1 / 2</b> eat</p>
    <div class="cta">— Click or press Enter to wash ashore —</div>`;
}

function gameOverCard(state) {
  const cause = state.overReason === 'shark'
    ? 'The reef shark got you in the dark water.'
    : state.overReason === 'surge'
      ? 'The storm surge swept you off the sand.'
      : 'Hunger and the tide wore you down.';
  return `
    <h1 style="font-size:42px">THE TIDE TOOK YOU</h1>
    <h2>${cause}</h2>
    <p>You survived to <b>Day ${dayNumber(state.time)}</b> with a tide score of
    <b>${tideScore(state)}</b> — ${state.score.gathered} things gathered,
    ${state.score.built} things built.</p>
    <div class="cta">— Click or press R to wash ashore again —</div>`;
}

function winCard(state) {
  return `
    <h1 style="font-size:42px">🌊 TIDEBOUND! 🌊</h1>
    <h2>You survived three days and nights on the atoll.</h2>
    <p>The hut stands, the raft floats, the fire burns — the atoll is yours now.
    Keep playing for a higher tide score: <b>${tideScore(state)}</b>.</p>
    <div class="cta">— Click to keep surviving —</div>`;
}

function startGame(state) {
  state.started = true;
  hideOverlay();
  addLog(state, 'You wash ashore on a tidal atoll. Gather, build, survive.');
}

function restartGame(state) {
  const fresh = createState();
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  state.started = true;
  hideOverlay();
  addLog(state, 'You wash ashore again. The atoll remembers nothing.');
}

function stepGame(state, dt) {
  updateWorld(state, dt);
  updatePlayer(state, dt);
  updateThreats(state, dt);
  state.time += dt;

  // Walk-to-gather: arriving at a resource gathers it.
  if (state.moveTarget && state.moveTarget.gatherOnArrive) {
    const target = nearestAnyResource(state, GATHER_RANGE);
    if (target) {
      tryGather(state);
      state.moveTarget = null;
    }
  }

  if (!state.won && dayNumber(state.time) >= WIN_DAY) {
    state.won = true;
    if (!state.winShown) {
      state.winShown = true;
      showOverlay(winCard(state));
    }
  }
  if (state.over) showOverlay(gameOverCard(state));
}

function main() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const state = createState();
  window.__tidebound = state;

  window.addEventListener('error', (event) => {
    const el = document.getElementById('err');
    if (el) el.textContent = `Error: ${event.message}`;
  });

  bindInput(state, canvas);
  showOverlay(titleCard());

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    applyShot(state, shot);
  }

  let last = performance.now();
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (state.started && !state.frozen && !state.over) {
      stepGame(state, dt);
    } else if (state.over) {
      updateHud(state);
    }
    drawGame(ctx, state);
    if (state.started) updateHud(state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

main();
