'use strict';

/* The atoll: one sand island ringed by a shallow lagoon and the open sea.
   Owns the clock (day / night), the tide, and where resources live. */

const WORLD_W = 1280;
const WORLD_H = 800;
const ISLAND = { cx: 640, cy: 430, rx: 390, ry: 250 };
const LAGOON = { cx: 640, cy: 430, rx: 545, ry: 355 };
const DAY_LENGTH = 150;          // seconds for one full day + night
const DAY_FRACTION = 0.62;       // share of the cycle that is daylight
const TIDE_PERIOD = 120;         // seconds for one full tide cycle
const SURGE_DAMAGE = 7;          // hp per second while caught in flood water

function ellipseFactor(x, y, e) {
  const dx = (x - e.cx) / e.rx;
  const dy = (y - e.cy) / e.ry;
  return dx * dx + dy * dy;
}

function onSand(x, y) { return ellipseFactor(x, y, ISLAND) <= 1; }
function inLagoonWater(x, y) {
  return !onSand(x, y) && ellipseFactor(x, y, LAGOON) <= 1;
}
function inOpenSea(x, y) { return ellipseFactor(x, y, LAGOON) > 1; }

function timeOfDay(t) { return (t % DAY_LENGTH) / DAY_LENGTH; }
function dayNumber(t) { return Math.floor(t / DAY_LENGTH) + 1; }
function isNight(t) { return timeOfDay(t) >= DAY_FRACTION + 0.06; }
function isDusk(t) {
  const f = timeOfDay(t);
  return f >= DAY_FRACTION - 0.06 && f < DAY_FRACTION + 0.06;
}

function phaseName(t) {
  const f = timeOfDay(t);
  if (f < 0.2) return 'Morning';
  if (f < 0.45) return 'Midday';
  if (f < DAY_FRACTION - 0.06) return 'Afternoon';
  if (f < DAY_FRACTION + 0.06) return 'Dusk';
  return 'Night';
}

/* 0 = low tide, 1 = high tide. */
function tideLevel(t) {
  return 0.5 + 0.5 * Math.sin((t / TIDE_PERIOD) * Math.PI * 2 - Math.PI / 2);
}

function tideName(level) {
  if (level < 0.3) return 'low';
  if (level < 0.7) return 'rising';
  return 'high';
}

function randomSandPoint(rng) {
  for (let i = 0; i < 40; i++) {
    const a = rng.range(0, Math.PI * 2);
    const r = Math.sqrt(rng.next()) * 0.92;
    const x = ISLAND.cx + Math.cos(a) * ISLAND.rx * r;
    const y = ISLAND.cy + Math.sin(a) * ISLAND.ry * r;
    if (onSand(x, y) && y > 210 && y < 660) return { x, y };
  }
  return { x: ISLAND.cx, y: ISLAND.cy };
}

function randomLagoonPoint(rng) {
  for (let i = 0; i < 40; i++) {
    const a = rng.range(0, Math.PI * 2);
    const r = 1.02 + Math.sqrt(rng.next()) * 0.28;
    const x = LAGOON.cx + Math.cos(a) * LAGOON.rx * r * 0.82;
    const y = LAGOON.cy + Math.sin(a) * LAGOON.ry * r * 0.82;
    if (inLagoonWater(x, y)) return { x, y };
  }
  return { x: 640, y: 120 };
}

function makeResource(rng, type) {
  const p = type === 'fish' ? randomLagoonPoint(rng) : randomSandPoint(rng);
  return {
    type, x: p.x, y: p.y,
    bob: rng.range(0, Math.PI * 2),
    amount: 1,
    respawnIn: 0,
    angle: rng.range(0, Math.PI * 2),
  };
}

function createWorld(rng) {
  const world = {
    resources: [],
    palms: [],
    rocks: [],
    hut: null,      // {x, y} once built
    raft: null,     // {x, y} once built
    fire: null,     // {x, y, lit} once built
  };
  for (let i = 0; i < 11; i++) world.resources.push(makeResource(rng, 'shell'));
  for (let i = 0; i < 9; i++) world.resources.push(makeResource(rng, 'wood'));
  for (let i = 0; i < 6; i++) world.resources.push(makeResource(rng, 'fish'));
  for (let i = 0; i < 7; i++) {
    const p = randomSandPoint(rng);
    world.palms.push({ x: p.x, y: p.y, lean: rng.range(-0.25, 0.25), size: rng.range(0.85, 1.25) });
  }
  for (let i = 0; i < 9; i++) {
    const a = rng.range(0, Math.PI * 2);
    const x = LAGOON.cx + Math.cos(a) * LAGOON.rx * 1.04;
    const y = LAGOON.cy + Math.sin(a) * LAGOON.ry * 1.04;
    world.rocks.push({ x, y, r: rng.range(10, 26) });
  }
  return world;
}

/* Fish drift and resources respawn so the atoll never runs dry. */
function updateWorld(state, dt) {
  const { world, rng } = state;
  for (const r of world.resources) {
    r.bob += dt;
    if (r.type === 'fish' && r.amount > 0) {
      r.angle += Math.sin(r.bob * 0.7) * dt * 0.4;
      r.x += Math.cos(r.angle) * 14 * dt;
      r.y += Math.sin(r.angle) * 10 * dt;
      if (!inLagoonWater(r.x, r.y)) {
        const p = randomLagoonPoint(rng);
        r.x = p.x; r.y = p.y;
      }
    }
    if (r.amount <= 0) {
      r.respawnIn -= dt;
      if (r.respawnIn <= 0) {
        const fresh = makeResource(rng, r.type);
        r.x = fresh.x; r.y = fresh.y; r.amount = 1; r.angle = fresh.angle;
      }
    }
  }
}
