// Instruments: compass tape, speed and altitude tapes, artificial horizon,
// throttle/fuel/hull bars, course minimap and warnings. Lit glass, readable
// at a glance — altitude, speed and heading are always on screen.
import { clamp, PALETTE, COURSE, fmt, compassName, TAU } from './config.js';
import { nextObjective } from './physics.js';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PALETTE.panel; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
}
function label(ctx, text, x, y, size = 13, color = PALETTE.hudDim, align = 'left') {
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
function value(ctx, text, x, y, size = 30, color = PALETTE.cream, align = 'left') {
  ctx.font = `800 ${size}px ui-monospace, monospace`;
  ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawCompass(ctx, state, w) {
  const cw = 430, x = w / 2 - cw / 2, y = 16;
  panel(ctx, x, y, cw, 52);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 6, y + 6, cw - 12, 40, 8); ctx.clip();
  const pxPerDeg = 3.4;
  for (let deg = Math.floor((state.heading - 70) / 5) * 5; deg < state.heading + 70; deg += 5) {
    const norm = ((deg % 360) + 360) % 360;
    const tx = w / 2 + (deg - state.heading) * pxPerDeg;
    const major = norm % 45 === 0;
    ctx.strokeStyle = major ? PALETTE.amber : PALETTE.hudDim;
    ctx.lineWidth = major ? 2.4 : 1.4;
    ctx.beginPath(); ctx.moveTo(tx, y + 34); ctx.lineTo(tx, y + (major ? 20 : 27)); ctx.stroke();
    if (major) label(ctx, compassName(norm), tx, y + 17, 14, PALETTE.cream, 'center');
    else if (norm % 15 === 0) label(ctx, fmt(norm / 10, 2), tx, y + 17, 11, PALETTE.hudDim, 'center');
  }
  // Objective bug on the tape.
  const obj = nextObjective(state);
  const bearing = clamp((obj.lane - state.lane) * 46, -62, 62);
  const bx = w / 2 + bearing * pxPerDeg;
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.moveTo(bx, y + 40); ctx.lineTo(bx - 7, y + 50); ctx.lineTo(bx + 7, y + 50);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.red;
  ctx.beginPath(); ctx.moveTo(w / 2, y + 56); ctx.lineTo(w / 2 - 8, y + 68); ctx.lineTo(w / 2 + 8, y + 68);
  ctx.closePath(); ctx.fill();
  value(ctx, `${fmt(state.heading, 3)}°`, w / 2, y + 96, 24, PALETTE.cream, 'center');
}

function drawTape(ctx, x, y, h, current, step, unit, title, dangerBelow = null) {
  panel(ctx, x, y, 104, h);
  label(ctx, title, x + 52, y + 22, 12, PALETTE.hudDim, 'center');
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 6, y + 30, 92, h - 62, 8); ctx.clip();
  const pxPerUnit = (h - 80) / (step * 6);
  const base = Math.floor(current / step) * step;
  for (let v = base - step * 4; v <= base + step * 4; v += step) {
    if (v < 0) continue;
    const ty = y + h / 2 - (v - current) * pxPerUnit;
    const danger = dangerBelow !== null && v < dangerBelow;
    ctx.strokeStyle = danger ? PALETTE.red : PALETTE.hudDim;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + 14, ty); ctx.lineTo(x + 34, ty); ctx.stroke();
    label(ctx, fmt(v), x + 92, ty + 5, 14, danger ? PALETTE.red : PALETTE.hud, 'right');
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,179,71,0.92)';
  ctx.beginPath(); ctx.roundRect(x + 8, y + h / 2 - 19, 88, 38, 7); ctx.fill();
  value(ctx, fmt(current), x + 52, y + h / 2 + 10, 27, '#241203', 'center');
  label(ctx, unit, x + 52, y + h - 12, 12, PALETTE.hudDim, 'center');
}

function drawHorizonBall(ctx, state, x, y, r) {
  panel(ctx, x - r - 10, y - r - 10, (r + 10) * 2, (r + 10) * 2, 16);
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-state.roll * 0.85);
  const pitchPx = state.pitch * r * 0.62;
  const sky = ctx.createLinearGradient(0, -r, 0, pitchPx);
  sky.addColorStop(0, '#3a6e9e'); sky.addColorStop(1, '#e2703a');
  ctx.fillStyle = sky; ctx.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 1.5 + pitchPx);
  ctx.fillStyle = '#4a5e2e'; ctx.fillRect(-r * 1.5, pitchPx, r * 3, r * 1.5);
  ctx.strokeStyle = 'rgba(255,243,214,0.85)'; ctx.lineWidth = 2;
  for (const deg of [-20, -10, 10, 20]) {
    const ly = pitchPx - deg * r * 0.028;
    const half = Math.abs(deg) === 10 ? r * 0.34 : r * 0.2;
    ctx.beginPath(); ctx.moveTo(-half, ly); ctx.lineTo(half, ly); ctx.stroke();
  }
  ctx.restore();
  // Fixed aircraft symbol.
  ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.62, y); ctx.lineTo(x - r * 0.22, y); ctx.lineTo(x - r * 0.22, y + 8);
  ctx.moveTo(x + r * 0.62, y); ctx.lineTo(x + r * 0.22, y); ctx.lineTo(x + r * 0.22, y + 8);
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath(); ctx.arc(x, y, 3.6, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
}

function drawBars(ctx, state, x, y) {
  panel(ctx, x, y, 252, 128);
  const rows = [
    ['THROTTLE', state.throttle, '#ffb347'],
    ['FUEL', state.fuel / 100, state.fuel < 18 ? PALETTE.red : '#7dff9a'],
    ['HULL', state.hull / 100, state.hull < 40 ? PALETTE.red : '#8ad8ff'],
  ];
  rows.forEach(([name, frac, color], i) => {
    const ry = y + 24 + i * 38;
    label(ctx, name, x + 16, ry + 5, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.roundRect(x + 104, ry - 8, 88, 15, 7); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x + 104, ry - 8, Math.max(8, 88 * clamp(frac, 0, 1)), 15, 7); ctx.fill();
    value(ctx, `${fmt(frac * 100)}`, x + 238, ry + 6, 16, PALETTE.cream, 'right');
  });
}

function drawMinimap(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h);
  label(ctx, 'EMBER VALE COURSE', x + 14, y + 22, 12);
  const mapX = d => x + 18 + (d / COURSE.length) * (w - 36);
  const mapY = lane => y + h / 2 + 8 - lane * (h * 0.3);
  ctx.strokeStyle = 'rgba(184,255,217,0.4)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(mapX(0), mapY(0)); ctx.lineTo(mapX(COURSE.length), mapY(0)); ctx.stroke();
  ctx.setLineDash([]);
  for (const ring of state.rings) {
    ctx.fillStyle = ring.done ? '#7dff9a' : ring.missed ? PALETTE.red : '#ffd98a';
    ctx.beginPath(); ctx.arc(mapX(ring.dist), mapY(ring.lane), 5.5, 0, TAU); ctx.fill();
  }
  for (const pad of state.pads) {
    ctx.fillStyle = pad.done ? '#7dff9a' : '#e2703a';
    ctx.fillRect(mapX(pad.dist) - 5, mapY(pad.lane) - 5, 10, 10);
  }
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(mapX(COURSE.runwayStart), mapY(0) - 4, mapX(COURSE.runwayEnd) - mapX(COURSE.runwayStart), 8);
  label(ctx, 'HOME STRIP', mapX(COURSE.runwayEnd), y + h - 10, 10, PALETTE.hudDim, 'right');
  // Aircraft marker with heading wedge.
  const px = mapX(state.dist), py = mapY(state.lane);
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.roll * 0.7);
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-8, -7); ctx.lineTo(-4, 0); ctx.lineTo(-8, 7);
  ctx.closePath(); ctx.fill(); ctx.restore();
}

export function drawHud(ctx, state, w, h, t) {
  drawCompass(ctx, state, w);
  drawTape(ctx, 22, h * 0.24, 330, state.speed, 20, 'KNOTS', 'AIRSPEED', 60);
  drawTape(ctx, w - 126, h * 0.24, 330, state.alt, 200, 'METRES', 'ALTITUDE');
  drawHorizonBall(ctx, state, 150, h - 118, 66);
  drawBars(ctx, state, 252, h - 150);
  drawMinimap(ctx, state, w - 356, h - 150, 334, 128);

  // Mission card, top left.
  panel(ctx, 22, 16, 300, 104);
  label(ctx, state.mission.name, 40, 44, 17, PALETTE.amber);
  const obj = nextObjective(state);
  const objDist = Math.max(0, Math.round(obj.dist - state.dist));
  value(ctx, `${obj.kind} ${objDist} m`, 40, 78, 24);
  label(ctx, `RINGS ${state.ringsHit}/${state.mission.rings}` +
    (state.mission.cargo ? `   CARGO ${state.padsHit}/${state.mission.cargo} · CRATES ${state.cratesLeft}` : '') +
    `   SCORE ${fmt(state.score)}`, 40, 104, 13, PALETTE.hud);

  // Flight-path marker and objective arrow at centre.
  const fpmX = w / 2 + state.roll * 60, fpmY = h * 0.46 - state.pitch * 60;
  ctx.strokeStyle = 'rgba(184,255,217,0.9)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(fpmX, fpmY, 13, 0, TAU); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(fpmX - 26, fpmY); ctx.lineTo(fpmX - 13, fpmY);
  ctx.moveTo(fpmX + 13, fpmY); ctx.lineTo(fpmX + 26, fpmY);
  ctx.moveTo(fpmX, fpmY - 13); ctx.lineTo(fpmX, fpmY - 22);
  ctx.stroke();
  const laneErr = obj.lane - state.lane;
  if (Math.abs(laneErr) > 0.14) {
    const ax = w / 2 + Math.sign(laneErr) * 170, ay = h * 0.4;
    ctx.fillStyle = 'rgba(255,217,138,0.92)';
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.sign(laneErr) * Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(10, 8); ctx.lineTo(-10, 8);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  // Warnings, in the pilot's face where they belong.
  const warnings = [];
  if (state.stall) warnings.push('STALL — NOSE DOWN');
  if (state.fuel < 15 && state.fuel > 0) warnings.push('LOW FUEL');
  if (state.fuel <= 0) warnings.push('TANK DRY — GLIDE HOME');
  if (state.alt < 170 && state.dist < COURSE.runwayStart - 400) warnings.push('PULL UP');
  if (Math.abs(state.gust) > 1.1) warnings.push('GUST FRONT');
  warnings.forEach((text, i) => {
    if ((t * 2 + i) % 1 < 0.72) {
      ctx.font = '800 25px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(20,6,6,0.55)';
      const tw = ctx.measureText(text).width;
      ctx.beginPath(); ctx.roundRect(w / 2 - tw / 2 - 16, 128 + i * 40, tw + 32, 34, 8); ctx.fill();
      ctx.fillStyle = PALETTE.red;
      ctx.fillText(text, w / 2, 153 + i * 40);
    }
  });

  if (state.messageT > 0) {
    ctx.font = '800 27px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.globalAlpha = clamp(state.messageT, 0, 1);
    ctx.fillStyle = 'rgba(18,10,32,0.6)';
    const tw = ctx.measureText(state.message).width;
    ctx.beginPath(); ctx.roundRect(w / 2 - tw / 2 - 20, h * 0.545, tw + 40, 42, 10); ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(state.message, w / 2, h * 0.545 + 30);
    ctx.globalAlpha = 1;
  }
  // Sortie clock.
  const mins = Math.floor(state.time / 60), secs = Math.floor(state.time % 60);
  label(ctx, `T+${mins}:${fmt(secs, 2)}`, w - 40, 44, 17, PALETTE.cream, 'right');
}
