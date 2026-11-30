'use strict';

/* The castaway: movement, the 5-slot inventory, gathering, eating and
   building. A build answers a danger: the hut keeps food above the tide,
   the raft carries you through a surge, fire and torch keep the shark off. */

const RECIPES = {
  hut: { wood: 5, label: 'stilt hut' },
  raft: { wood: 4, shell: 2, label: 'raft' },
  fire: { wood: 2, label: 'campfire' },
  torch: { wood: 1, shell: 1, label: 'torch' },
};

const GATHER_RANGE = 52;
const GATHER_TIME = 0.45;

function createPlayer() {
  return {
    x: 560, y: 520, face: 1, moving: false,
    hp: 100, hunger: 100,
    inv: { shell: 0, fish: 0, wood: 0, torch: 0, cooked: 0 },
    torchLit: false,
    onRaft: false,
    inHut: false,
    gatherCd: 0,
    gatherTarget: null,
    hurtFlash: 0,
  };
}

function canAfford(inv, recipe) {
  for (const key of Object.keys(recipe)) {
    if (key === 'label') continue;
    if ((inv[key] || 0) < recipe[key]) return false;
  }
  return true;
}

function payRecipe(inv, recipe) {
  for (const key of Object.keys(recipe)) {
    if (key === 'label') continue;
    inv[key] -= recipe[key];
  }
}

function recipeText(kind) {
  const r = RECIPES[kind];
  const parts = [];
  for (const key of Object.keys(r)) {
    if (key !== 'label') parts.push(`${r[key]} ${key === 'wood' ? 'driftwood' : key + 's'}`);
  }
  return parts.join(' + ');
}

function nearestResource(state, type, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const r of state.world.resources) {
    if (r.type !== type || r.amount <= 0) continue;
    const d = distance(state.player.x, state.player.y, r.x, r.y);
    if (d < bestD) { best = r; bestD = d; }
  }
  return best;
}

function nearestAnyResource(state, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const r of state.world.resources) {
    if (r.amount <= 0) continue;
    const d = distance(state.player.x, state.player.y, r.x, r.y);
    if (d < bestD) { best = r; bestD = d; }
  }
  return best;
}

function tryGatherType(state, type) {
  const p = state.player;
  if (p.gatherCd > 0 || state.over) return false;
  const r = nearestResource(state, type, GATHER_RANGE);
  if (!r) return false;
  p.gatherCd = GATHER_TIME;
  p.gatherTarget = r;
  r.amount = 0;
  r.respawnIn = 14 + state.rng.range(0, 10);
  if (r.type === 'shell') { p.inv.shell++; addLog(state, 'Picked up a shell.'); }
  if (r.type === 'wood') { p.inv.wood++; addLog(state, 'Hauled in a piece of driftwood.'); }
  if (r.type === 'fish') { p.inv.fish++; addLog(state, 'Caught a lagoon fish.'); }
  state.score.gathered++;
  return true;
}

function tryGather(state) {
  const p = state.player;
  if (p.gatherCd > 0 || state.over) return false;
  const r = nearestAnyResource(state, GATHER_RANGE);
  if (!r) return false;
  p.gatherCd = GATHER_TIME;
  p.gatherTarget = r;
  r.amount = 0;
  r.respawnIn = 14 + state.rng.range(0, 10);
  if (r.type === 'shell') { p.inv.shell++; addLog(state, 'Picked up a shell.'); }
  if (r.type === 'wood') { p.inv.wood++; addLog(state, 'Hauled in a piece of driftwood.'); }
  if (r.type === 'fish') { p.inv.fish++; addLog(state, 'Caught a lagoon fish.'); }
  state.score.gathered++;
  return true;
}

function tryBuild(state, kind) {
  const p = state.player;
  const world = state.world;
  if (state.over) return false;
  const recipe = RECIPES[kind];
  if (!canAfford(p.inv, recipe)) {
    addLog(state, `Need ${recipeText(kind)} to build the ${recipe.label}.`);
    return false;
  }
  if (kind === 'hut') {
    if (world.hut) { addLog(state, 'The hut already stands.'); return false; }
    if (!onSand(p.x, p.y)) { addLog(state, 'Build the hut on dry sand.'); return false; }
    payRecipe(p.inv, recipe);
    world.hut = { x: p.x, y: p.y - 10 };
    addLog(state, 'Built a stilt hut — food stored here stays above the tide.');
  } else if (kind === 'raft') {
    if (world.raft) { addLog(state, 'The raft already floats.'); return false; }
    if (!inLagoonWater(p.x, p.y) && !onSand(p.x, p.y)) { addLog(state, 'Build the raft at the water’s edge.'); return false; }
    payRecipe(p.inv, recipe);
    const a = Math.atan2(p.y - LAGOON.cy, p.x - LAGOON.cx);
    world.raft = {
      x: clamp(p.x + Math.cos(a) * 46, 120, 1160),
      y: clamp(p.y + Math.sin(a) * 46, 120, 700),
    };
    addLog(state, 'Built a raft — ride out the storm surge on it.');
  } else if (kind === 'fire') {
    if (world.fire) { addLog(state, 'The campfire already burns.'); return false; }
    if (!onSand(p.x, p.y)) { addLog(state, 'Build the campfire on dry sand.'); return false; }
    payRecipe(p.inv, recipe);
    world.fire = { x: p.x, y: p.y - 26, lit: true };
    addLog(state, 'Lit a campfire — its light keeps the shark away at night.');
  } else if (kind === 'torch') {
    payRecipe(p.inv, recipe);
    p.inv.torch++;
    addLog(state, 'Crafted a torch — press L to light it after dark.');
  }
  state.score.built++;
  return true;
}

function tryCook(state) {
  const p = state.player;
  if (state.over) return false;
  if (p.inv.fish <= 0) { addLog(state, 'No fish to cook.'); return false; }
  const fire = state.world.fire;
  if (!fire || !fire.lit) { addLog(state, 'Cook at a lit campfire.'); return false; }
  if (distance(p.x, p.y, fire.x, fire.y) > 110) { addLog(state, 'Stand closer to the campfire to cook.'); return false; }
  p.inv.fish--;
  p.inv.cooked++;
  addLog(state, 'Cooked a fish over the fire. (+45 hunger when eaten)');
  return true;
}

function eatFood(state, kind) {
  const p = state.player;
  if (state.over) return false;
  if (kind === 'fish' && p.inv.fish > 0) {
    p.inv.fish--;
    p.hunger = clamp(p.hunger + 25, 0, 100);
    addLog(state, 'Ate a raw fish. (+25 hunger)');
    return true;
  }
  if (kind === 'cooked' && p.inv.cooked > 0) {
    p.inv.cooked--;
    p.hunger = clamp(p.hunger + 45, 0, 100);
    p.hp = clamp(p.hp + 5, 0, 100);
    addLog(state, 'Ate cooked fish. (+45 hunger, +5 health)');
    return true;
  }
  addLog(state, kind === 'fish' ? 'No fish to eat.' : 'No cooked fish to eat.');
  return false;
}

function lightTorch(state) {
  const p = state.player;
  if (p.inv.torch <= 0) { addLog(state, 'No torch yet — craft one first (1 wood + 1 shell).'); return; }
  p.torchLit = !p.torchLit;
  addLog(state, p.torchLit ? 'Torch lit — the shark keeps its distance.' : 'Torch put out.');
}

function updatePlayer(state, dt) {
  const p = state.player;
  const keys = state.keys;
  p.gatherCd = Math.max(0, p.gatherCd - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);

  let vx = 0;
  let vy = 0;
  if (keys.up) vy -= 1;
  if (keys.down) vy += 1;
  if (keys.left) vx -= 1;
  if (keys.right) vx += 1;
  if (state.moveTarget) {
    const dx = state.moveTarget.x - p.x;
    const dy = state.moveTarget.y - p.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 8) {
      state.moveTarget = null;
    } else {
      vx = dx / d;
      vy = dy / d;
    }
  }
  const len = Math.sqrt(vx * vx + vy * vy);
  p.moving = len > 0;
  if (len > 0) {
    vx /= len;
    vy /= len;
    if (Math.abs(vx) > 0.1) p.face = vx > 0 ? 1 : -1;
    const inWater = inLagoonWater(p.x, p.y);
    const speed = p.onRaft ? 200 : inWater ? 92 : 178;
    let nx = p.x + vx * speed * dt;
    let ny = p.y + vy * speed * dt;
    nx = clamp(nx, 60, WORLD_W - 60);
    ny = clamp(ny, 90, WORLD_H - 40);
    // The open sea is too deep to wade into.
    if (!inOpenSea(nx, ny)) { p.x = nx; p.y = ny; }
    else if (!inOpenSea(p.x, ny)) { p.y = ny; }
    else if (!inOpenSea(nx, p.y)) { p.x = nx; }
  }

  // Raft and hut shelter.
  const raft = state.world.raft;
  p.onRaft = !!raft && distance(p.x, p.y, raft.x, raft.y) < 34;
  const hut = state.world.hut;
  p.inHut = !!hut && distance(p.x, p.y, hut.x, hut.y) < 46;

  // Hunger drains; starvation eats health. Shelter and a full belly heal.
  p.hunger = clamp(p.hunger - dt * (100 / 260), 0, 100);
  if (p.hunger <= 0) {
    p.hp -= 2.2 * dt;
  } else if (p.hunger > 60 && (p.inHut || nearFire(state, 130))) {
    p.hp = clamp(p.hp + 1.2 * dt, 0, 100);
  }

  if (p.hp <= 0 && !state.over) {
    p.hp = 0;
    state.over = true;
    state.overReason = 'lost';
    addLog(state, 'The tide took you...');
  }
}

function nearFire(state, range) {
  const fire = state.world.fire;
  if (!fire || !fire.lit) return false;
  return distance(state.player.x, state.player.y, fire.x, fire.y) < range;
}

function playerHasLight(state) {
  const p = state.player;
  return p.torchLit || nearFire(state, 170);
}
