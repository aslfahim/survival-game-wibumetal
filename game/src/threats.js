'use strict';

/* The threats: a reef shark that hunts the lagoon after dark, and storm
   surges that flood the low sand. Both are answered by what you build. */

function createThreats() {
  return {
    shark: { x: 1080, y: 130, angle: 0, active: false, mode: 'circle', biteCd: 0, chargeT: 0 },
    surge: { warn: 0, active: 0, next: 95, count: 0 },
  };
}

function sharkTargetPoint(state) {
  const rng = state.rng;
  const a = rng.range(0, Math.PI * 2);
  const x = LAGOON.cx + Math.cos(a) * LAGOON.rx * 0.72;
  const y = LAGOON.cy + Math.sin(a) * LAGOON.ry * 0.72;
  return { x, y };
}

function updateShark(state, dt) {
  const shark = state.threats.shark;
  const p = state.player;
  const night = isNight(state.time);
  shark.biteCd = Math.max(0, shark.biteCd - dt);

  if (!night) {
    shark.active = false;
    shark.mode = 'circle';
    return;
  }
  if (!shark.active) {
    shark.active = true;
    const spot = sharkTargetPoint(state);
    shark.x = spot.x;
    shark.y = spot.y;
    addLog(state, 'A fin cuts the lagoon — the reef shark is hunting.');
  }

  const distToPlayer = distance(shark.x, shark.y, p.x, p.y);
  const playerInWater = inLagoonWater(p.x, p.y);
  const hasLight = playerHasLight(state);

  if (shark.mode === 'charge') {
    shark.chargeT -= dt;
    const a = Math.atan2(p.y - shark.y, p.x - shark.x);
    shark.x += Math.cos(a) * 260 * dt;
    shark.y += Math.sin(a) * 260 * dt;
    if (distToPlayer < 30 && shark.biteCd <= 0) {
      shark.biteCd = 2.5;
      p.hp = clamp(p.hp - 15, 0, 100);
      p.hurtFlash = 0.6;
      addLog(state, 'The shark bit you! (-15 health) Get to light or dry sand.');
      if (p.hp <= 0 && !state.over) { state.over = true; state.overReason = 'shark'; }
    }
    if (shark.chargeT <= 0 || hasLight || !playerInWater) shark.mode = 'circle';
    return;
  }

  // Circle the lagoon, closing in when the castaway wades in the dark.
  if (playerInWater && !hasLight && distToPlayer < 260) {
    shark.mode = 'charge';
    shark.chargeT = 2.2;
    addLog(state, 'The shark turns toward you!');
    return;
  }
  shark.angle += dt * 0.55;
  const cx = LAGOON.cx + Math.cos(shark.angle) * LAGOON.rx * 0.62;
  const cy = LAGOON.cy + Math.sin(shark.angle) * LAGOON.ry * 0.62;
  const a = Math.atan2(cy - shark.y, cx - shark.x);
  shark.x += Math.cos(a) * 130 * dt;
  shark.y += Math.sin(a) * 130 * dt;
}

/* A surge is announced, then the sea swallows the low sand for a while.
   Standing on the raft or inside the stilt hut keeps you dry. */
function updateSurge(state, dt) {
  const surge = state.threats.surge;
  const p = state.player;
  if (surge.active > 0) {
    surge.active -= dt;
    if (surge.active <= 0) {
      addLog(state, 'The surge ebbs. The sand is yours again.');
    }
  } else if (surge.warn > 0) {
    surge.warn -= dt;
    if (surge.warn <= 0) {
      surge.active = 20;
      surge.count++;
      addLog(state, '🌊 STORM SURGE! Get on the raft or into the hut!');
    }
  } else {
    surge.next -= dt;
    if (surge.next <= 0) {
      surge.warn = 10;
      surge.next = 105 + state.rng.range(0, 30);
      addLog(state, 'The sea pulls back strangely... a surge is coming!');
    }
  }

  const flooding = surge.active > 0 || tideLevel(state.time) > 0.86;
  if (flooding && !state.over) {
    const onLowSand = onSand(p.x, p.y) && ellipseFactor(p.x, p.y, ISLAND) > 0.62;
    const inWater = inLagoonWater(p.x, p.y);
    if ((onLowSand || inWater) && !p.onRaft && !p.inHut) {
      p.hp -= SURGE_DAMAGE * dt;
      p.hurtFlash = Math.max(p.hurtFlash, 0.15);
      if (p.hp <= 0) {
        p.hp = 0;
        state.over = true;
        state.overReason = 'surge';
      }
    }
  }
}

function updateThreats(state, dt) {
  updateShark(state, dt);
  updateSurge(state, dt);
}
