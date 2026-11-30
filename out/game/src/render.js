'use strict';

/* All drawing: the sea, the sand, the lagoon, the hut and raft you build,
   the shark, the firelight, and the day / night sky over the atoll. */

function drawSea(ctx, state) {
  const g = ctx.createRadialGradient(640, 430, 80, 640, 430, 720);
  const night = isNight(state.time);
  const dusk = isDusk(state.time);
  if (night) {
    g.addColorStop(0, '#0a3a56');
    g.addColorStop(0.55, '#072a44');
    g.addColorStop(1, '#041a2e');
  } else if (dusk) {
    g.addColorStop(0, '#3f8ea6');
    g.addColorStop(0.55, '#2a6d8f');
    g.addColorStop(1, '#1d4e6e');
  } else {
    g.addColorStop(0, '#4fd1c5');
    g.addColorStop(0.55, '#1b9ec4');
    g.addColorStop(1, '#0b5e8f');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Slow swell lines on the open sea.
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const y = 70 + i * 100 + Math.sin(state.time * 0.4 + i * 2.1) * 8;
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.bezierCurveTo(300, y - 14, 700, y + 14, 1240, y - 6);
    ctx.stroke();
  }
}

function drawLagoon(ctx, state) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(LAGOON.cx, LAGOON.cy, LAGOON.rx, LAGOON.ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = isNight(state.time) ? 'rgba(38, 120, 140, 0.55)' : 'rgba(120, 225, 215, 0.5)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function sandGradient(ctx, state) {
  const g = ctx.createRadialGradient(ISLAND.cx, ISLAND.cy - 60, 40, ISLAND.cx, ISLAND.cy, 420);
  if (isNight(state.time)) {
    g.addColorStop(0, '#8a7a5c');
    g.addColorStop(1, '#5d5138');
  } else {
    g.addColorStop(0, '#ffe9a8');
    g.addColorStop(1, '#e8c87e');
  }
  return g;
}

function drawSand(ctx, state) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(ISLAND.cx, ISLAND.cy, ISLAND.rx, ISLAND.ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = sandGradient(ctx, state);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Sand speckles, seeded so the beach never shimmers between frames.
  const speck = mulberry32(777);
  ctx.fillStyle = 'rgba(120, 90, 40, 0.25)';
  for (let i = 0; i < 130; i++) {
    const a = speck() * Math.PI * 2;
    const r = Math.sqrt(speck()) * 0.95;
    const x = ISLAND.cx + Math.cos(a) * ISLAND.rx * r;
    const y = ISLAND.cy + Math.sin(a) * ISLAND.ry * r;
    ctx.fillRect(x, y, 2.5, 2.5);
  }
}

function drawTideWater(ctx, state) {
  const level = tideLevel(state.time);
  const surging = state.threats.surge.active > 0;
  const cover = surging ? 1 : Math.max(0, (level - 0.72) / 0.28);
  if (cover <= 0) return;
  // Water creeps in as a ring around the island's edge, leaving the high
  // middle dry; a surge pushes the waterline much further in.
  const ring = surging ? 0.34 : 0.22 * cover;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(ISLAND.cx, ISLAND.cy, ISLAND.rx, ISLAND.ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = surging ? 'rgba(20, 110, 160, 0.55)' : 'rgba(60, 170, 200, 0.42)';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(ISLAND.cx, ISLAND.cy, ISLAND.rx * (1 - ring), ISLAND.ry * (1 - ring), 0, 0, Math.PI * 2);
  ctx.fillStyle = sandGradient(ctx, state);
  ctx.fill();
  ctx.restore();
  if (surging) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌊 STORM SURGE — GET ON THE RAFT OR INTO THE HUT 🌊', 640, 112);
  }
}

function drawPalms(ctx, state) {
  for (const palm of state.world.palms) {
    const s = palm.size;
    ctx.save();
    ctx.translate(palm.x, palm.y);
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(palm.lean * 40, -34 * s, palm.lean * 70, -58 * s);
    ctx.stroke();
    const topX = palm.lean * 70;
    const topY = -58 * s;
    ctx.strokeStyle = isNight(state.time) ? '#1d5c33' : '#2e8b47';
    ctx.lineWidth = 5 * s;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(
        topX + Math.cos(a) * 26 * s, topY + Math.sin(a) * 26 * s - 6,
        topX + Math.cos(a) * 44 * s, topY + Math.sin(a) * 44 * s + 12);
      ctx.stroke();
    }
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.arc(topX + 6, topY + 4, 5 * s, 0, Math.PI * 2);
    ctx.arc(topX - 6, topY + 6, 5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawResources(ctx, state) {
  for (const r of state.world.resources) {
    if (r.amount <= 0) continue;
    const bob = Math.sin(r.bob * 2) * 2;
    if (r.type === 'shell') {
      ctx.save();
      ctx.translate(r.x, r.y + bob * 0.4);
      ctx.fillStyle = '#fff3e0';
      ctx.strokeStyle = '#d98a7a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 10, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#d98a7a';
      ctx.beginPath();
      ctx.moveTo(-6, -2); ctx.lineTo(-2, -8);
      ctx.moveTo(0, -2); ctx.lineTo(0, -9);
      ctx.moveTo(6, -2); ctx.lineTo(2, -8);
      ctx.stroke();
      ctx.restore();
    } else if (r.type === 'wood') {
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(Math.sin(r.bob) * 0.12 + 0.5);
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(-16, -5, 32, 10);
      ctx.fillStyle = '#a9743f';
      ctx.fillRect(-16, -5, 32, 4);
      ctx.fillStyle = '#5d3a1a';
      ctx.beginPath();
      ctx.arc(16, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (r.type === 'fish') {
      ctx.save();
      ctx.translate(r.x, r.y + bob);
      ctx.rotate(Math.sin(r.angle) * 0.3);
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-11, 0); ctx.lineTo(-19, -6); ctx.lineTo(-19, 6); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(7, -2, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawRocks(ctx, state) {
  for (const rock of state.world.rocks) {
    ctx.fillStyle = '#5a6b7a';
    ctx.beginPath();
    ctx.ellipse(rock.x, rock.y, rock.r, rock.r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(rock.x - rock.r * 0.25, rock.y - rock.r * 0.25, rock.r * 0.5, rock.r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHut(ctx, state) {
  const hut = state.world.hut;
  if (!hut) return;
  ctx.save();
  ctx.translate(hut.x, hut.y);
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 5;
  for (const dx of [-26, 26]) {
    ctx.beginPath(); ctx.moveTo(dx, 0); ctx.lineTo(dx, 26); ctx.stroke();
  }
  ctx.fillStyle = '#c89b6a';
  ctx.fillRect(-34, -34, 68, 34);
  ctx.strokeStyle = '#8b5a2b';
  ctx.lineWidth = 2;
  ctx.strokeRect(-34, -34, 68, 34);
  ctx.fillStyle = '#a34d2d';
  ctx.beginPath();
  ctx.moveTo(-42, -32); ctx.lineTo(0, -62); ctx.lineTo(42, -32);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a3418';
  ctx.beginPath(); ctx.moveTo(-42, -32); ctx.lineTo(0, -62); ctx.lineTo(42, -32); ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(-9, -18, 18, 18);
  ctx.restore();
}

function drawRaft(ctx, state) {
  const raft = state.world.raft;
  if (!raft) return;
  ctx.save();
  ctx.translate(raft.x, raft.y + Math.sin(state.time * 1.4) * 2);
  ctx.fillStyle = '#8b5a2b';
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(-26, i * 9 - 4, 52, 8);
  }
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-22, -20); ctx.lineTo(-22, 20); ctx.moveTo(22, -20); ctx.lineTo(22, 20); ctx.stroke();
  ctx.strokeStyle = '#5d3a1a';
  ctx.lineWidth = 2;
  ctx.strokeRect(-27, -23, 54, 46);
  ctx.restore();
}

function drawFire(ctx, state) {
  const fire = state.world.fire;
  if (!fire) return;
  ctx.save();
  ctx.translate(fire.x, fire.y);
  ctx.strokeStyle = '#5d5d5d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#4a4a4a';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 11, Math.sin(a) * 11, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (fire.lit) {
    const flick = Math.sin(state.time * 9) * 3 + Math.sin(state.time * 23) * 2;
    const glow = ctx.createRadialGradient(0, -6, 4, 0, -6, 90);
    glow.addColorStop(0, 'rgba(255, 190, 60, 0.5)');
    glow.addColorStop(1, 'rgba(255, 190, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -6, 90, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.quadraticCurveTo(-16, -22 - flick, 0, -30 - flick);
    ctx.quadraticCurveTo(16, -22 - flick, 13, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.quadraticCurveTo(-8, -13, 0, -18 - flick * 0.5);
    ctx.quadraticCurveTo(8, -13, 7, 0);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawShark(ctx, state) {
  const shark = state.threats.shark;
  if (!shark.active) return;
  const p = state.player;
  const a = shark.mode === 'charge'
    ? Math.atan2(p.y - shark.y, p.x - shark.x)
    : shark.angle + Math.PI / 2;
  ctx.save();
  ctx.translate(shark.x, shark.y);
  ctx.rotate(a);
  ctx.fillStyle = '#7d8ea3';
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-26, 0); ctx.lineTo(-42, -12); ctx.lineTo(-42, 12); ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-2, -10); ctx.lineTo(8, -26); ctx.lineTo(16, -8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8eef4';
  ctx.beginPath();
  ctx.ellipse(2, 5, 28, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(24, -3, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // A fin breaking the surface reads as danger from anywhere.
  ctx.save();
  ctx.translate(shark.x, shark.y - 8);
  ctx.fillStyle = '#5d7086';
  ctx.beginPath();
  ctx.moveTo(-8, 0); ctx.lineTo(0, -16); ctx.lineTo(10, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, state) {
  const p = state.player;
  const bob = p.moving ? Math.sin(state.time * 12) * 2 : Math.sin(state.time * 2) * 1;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.3);

  // Torch glow at night.
  if (p.torchLit) {
    const glow = ctx.createRadialGradient(0, -10, 6, 0, -10, 110);
    glow.addColorStop(0, 'rgba(255, 200, 90, 0.55)');
    glow.addColorStop(1, 'rgba(255, 200, 90, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -10, 110, 0, Math.PI * 2); ctx.fill();
  }

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body: a castaway in a red shirt and straw hat.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath();
  ctx.arc(0, -14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4d35e';
  ctx.beginPath();
  ctx.ellipse(0, -17, 14, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4d35e';
  ctx.beginPath();
  ctx.arc(0, -19, 7, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(p.face * 3.5, -15, 1.6, 0, Math.PI * 2);
  ctx.fill();

  if (p.torchLit) {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.face * 12, 2); ctx.lineTo(p.face * 20, -12);
    ctx.stroke();
    ctx.fillStyle = '#ff9f1a';
    ctx.beginPath();
    ctx.arc(p.face * 21, -14, 5 + Math.sin(state.time * 11) * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (p.hurtFlash > 0) {
    ctx.fillStyle = `rgba(255, 40, 40, ${Math.min(0.35, p.hurtFlash)})`;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }
}

function drawNightOverlay(ctx, state) {
  const f = timeOfDay(state.time);
  let alpha = 0;
  if (f >= DAY_FRACTION + 0.06) alpha = 0.42;
  else if (f >= DAY_FRACTION - 0.06) alpha = ((f - (DAY_FRACTION - 0.06)) / 0.12) * 0.42;
  if (alpha <= 0) return;
  ctx.fillStyle = `rgba(6, 16, 48, ${alpha})`;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  if (isNight(state.time)) {
    // Stars and a moon over the lagoon.
    const star = mulberry32(4242);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const x = star() * WORLD_W;
      const y = star() * 260;
      ctx.globalAlpha = 0.35 + star() * 0.6;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f5f0d0';
    ctx.beginPath();
    ctx.arc(1120, 90, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(6,16,48,0.35)';
    ctx.beginPath(); ctx.arc(1112, 84, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(1128, 98, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawGame(ctx, state) {
  ctx.clearRect(0, 0, WORLD_W, WORLD_H);
  drawSea(ctx, state);
  drawLagoon(ctx, state);
  drawSand(ctx, state);
  drawTideWater(ctx, state);
  drawRocks(ctx, state);
  drawResources(ctx, state);
  drawPalms(ctx, state);
  drawRaft(ctx, state);
  drawHut(ctx, state);
  drawFire(ctx, state);
  drawShark(ctx, state);
  drawPlayer(ctx, state);
  drawNightOverlay(ctx, state);
}
