'use strict';

/* Deterministic ?shot= scenes: the same autopilot plays the real rules from
   the fixed seed, gathers and builds for real, then the clock freezes so a
   screenshot catches one exact frame. Used only for the entry's screenshots. */

function autoPilotStep(state, dt) {
  const plan = state.shotPlan;
  if (!plan || plan.length === 0) return;
  const step = plan[0];
  const p = state.player;

  const walkTo = (x, y, arriveDist) => {
    const dx = x - p.x;
    const dy = y - p.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d <= arriveDist) return true;
    state.keys.up = dy < -6;
    state.keys.down = dy > 6;
    state.keys.left = dx < -6;
    state.keys.right = dx > 6;
    return false;
  };

  if (step.do === 'gather') {
    const have = p.inv[step.type] || 0;
    if (have >= step.count) { plan.shift(); return; }
    const target = nearestResource(state, step.type, 1e9);
    if (!target) {
      // Everything of this kind is gathered for now — stand by for respawns.
      state.keys.up = state.keys.down = state.keys.left = state.keys.right = false;
      return;
    }
    if (walkTo(target.x, target.y, GATHER_RANGE - 6)) {
      state.keys.up = state.keys.down = state.keys.left = state.keys.right = false;
      tryGatherType(state, step.type);
    }
    return;
  }

  if (step.do === 'build') {
    if (step.kind === 'hut' && state.world.hut) { plan.shift(); return; }
    if (step.kind === 'raft' && state.world.raft) { plan.shift(); return; }
    if (step.kind === 'fire' && state.world.fire) { plan.shift(); return; }
    if (step.kind === 'torch' && p.inv.torch > 0) { plan.shift(); return; }
    const recipe = RECIPES[step.kind];
    if (!canAfford(p.inv, recipe)) { plan.shift(); return; }
    let site = step.site;
    if (step.kind === 'raft') {
      // Stand at the water's edge, then launch the raft outward.
      site = { x: 640, y: 690 };
    }
    if (!site) {
      // Crafting (torch) happens wherever you stand.
      if (tryBuild(state, step.kind)) plan.shift();
      else plan.shift();
      return;
    }
    if (walkTo(site.x, site.y, 10)) {
      state.keys.up = state.keys.down = state.keys.left = state.keys.right = false;
      if (tryBuild(state, step.kind)) plan.shift();
      else plan.shift();
    }
    return;
  }

  if (step.do === 'cook') {
    if (p.inv.cooked >= step.count) { plan.shift(); return; }
    const fire = state.world.fire;
    if (!fire) { plan.shift(); return; }
    if (walkTo(fire.x, fire.y + 40, 60)) {
      state.keys.up = state.keys.down = state.keys.left = state.keys.right = false;
      tryCook(state);
      if (p.inv.cooked >= step.count) plan.shift();
    }
    return;
  }

  if (step.do === 'light') {
    if (!p.torchLit) lightTorch(state);
    plan.shift();
    return;
  }

  if (step.do === 'goto') {
    if (walkTo(step.x, step.y, 12)) {
      state.keys.up = state.keys.down = state.keys.left = state.keys.right = false;
      plan.shift();
    }
    return;
  }

  if (step.do === 'wait') {
    step.left = (step.left === undefined ? step.seconds : step.left) - dt;
    if (step.left <= 0) plan.shift();
    return;
  }

  plan.shift();
}

function runAutoPilot(state, seconds) {
  const dt = 1 / 60;
  const ticks = Math.round(seconds / dt);
  for (let i = 0; i < ticks; i++) {
    if (state.over) break;
    autoPilotStep(state, dt);
    updateWorld(state, dt);
    updatePlayer(state, dt);
    updateThreats(state, dt);
    state.time += dt;
    if ((!state.shotPlan || state.shotPlan.length === 0) && i > ticks / 3) break;
  }
  state.keys.up = state.keys.down = state.keys.left = state.keys.right = false;
  state.moveTarget = null;
}

/* Stage one named scene, then freeze the clock for the screenshot. */
function applyShot(state, name) {
  state.started = true;
  state.shotMode = true;
  const p = state.player;

  if (name === 'start') {
    state.time = 14;
    p.x = 560; p.y = 520;
    state.moveTarget = { x: 500, y: 480, gatherOnArrive: true };
  } else if (name === 'play') {
    state.shotPlan = [
      { do: 'gather', type: 'shell', count: 3 },
      { do: 'gather', type: 'wood', count: 3 },
      { do: 'gather', type: 'fish', count: 1 },
      { do: 'goto', x: 620, y: 480 },
    ];
    runAutoPilot(state, 55);
    state.time = 34; // midday sun, low tide
  } else if (name === 'night') {
    state.shotPlan = [
      { do: 'gather', type: 'wood', count: 5 },
      { do: 'gather', type: 'shell', count: 3 },
      { do: 'build', kind: 'fire', site: { x: 620, y: 470 } },
      { do: 'build', kind: 'torch' },
      { do: 'gather', type: 'fish', count: 2 },
      { do: 'cook', count: 1 },
      { do: 'light' },
      { do: 'goto', x: 640, y: 520 },
    ];
    runAutoPilot(state, 110);
    state.time = 126; // deep night: 126 / 150 = 0.84
    // Put the shark where the camera can see it, circling close by.
    state.threats.shark.active = true;
    state.threats.shark.x = 880;
    state.threats.shark.y = 240;
    state.threats.shark.mode = 'circle';
    state.threats.shark.angle = 0.6;
    if (state.world.fire) state.world.fire.lit = true;
    p.torchLit = p.inv.torch > 0;
    p.x = 640; p.y = 520;
  } else if (name === 'build') {
    state.shotPlan = [
      { do: 'gather', type: 'wood', count: 12 },
      { do: 'gather', type: 'shell', count: 5 },
      { do: 'build', kind: 'hut', site: { x: 700, y: 400 } },
      { do: 'build', kind: 'fire', site: { x: 640, y: 520 } },
      { do: 'build', kind: 'raft' },
      { do: 'gather', type: 'fish', count: 2 },
      { do: 'goto', x: 660, y: 470 },
    ];
    runAutoPilot(state, 150);
    state.time = 62; // bright afternoon
    p.x = 660; p.y = 470;
  } else {
    state.time = 14;
  }

  hideOverlay();
  updateHud(state);
  state.frozen = true; // the frame below is the screenshot
}
