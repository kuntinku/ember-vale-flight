// Scene rendering: dawn sky, ridged mountains, the patchwork valley in
// perspective, river and road, rings and pads, and the home runway.
// One projection function places everything, so the world agrees with itself.
import { clamp, lerp, PALETTE, COURSE, hash, TAU } from './config.js';
import { riverLane, roadLane, fieldColor, featuresInBand, ridgeHeight, cloudField } from './terrain.js';
import { drawAircraft } from './aircraft.js';

const clouds = cloudField(18);

export function makeProjector(state, w, h) {
  const horizon = h * 0.46 + state.pitch * 86 + clamp((state.alt - 620) * 0.03, -26, 40);
  const cx = w / 2;
  return {
    horizon, cx,
    // distAhead in metres, lane -1.35..1.35 across the vale, alt in metres.
    project(distAhead, lane, alt) {
      const d = Math.max(40, distAhead);
      return {
        x: cx + (lane - state.lane) * COURSE.laneHalf * 430 / d,
        y: horizon + (state.alt - alt) * 172 / d,
        scale: 430 / d,
      };
    },
  };
}

function drawSky(ctx, w, h, horizon, t, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, horizon * 1.25);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.45, PALETTE.skyMid);
  sky.addColorStop(0.8, PALETTE.skyLow);
  sky.addColorStop(1, PALETTE.skyGlow);
  ctx.fillStyle = sky;
  ctx.fillRect(-w * 0.2, -h * 0.2, w * 1.4, horizon + h * 0.2);
  // Stars fading out of the top of the sky.
  ctx.fillStyle = 'rgba(255,244,220,0.8)';
  for (let i = 0; i < 70; i++) {
    const sx = hash(i * 1.7) * w, sy = hash(i * 2.9) * horizon * 0.42;
    ctx.globalAlpha = 0.25 + hash(i) * 0.6 * (1 - sy / (horizon * 0.42));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Sun low over the ridge, with a halo the whole valley is lit by.
  const sunX = w * 0.68 - state.lane * 30, sunY = horizon - h * 0.17;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, h * 0.55);
  halo.addColorStop(0, 'rgba(255,217,138,0.95)');
  halo.addColorStop(0.18, 'rgba(255,179,71,0.55)');
  halo.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, horizon + 4);
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, TAU);
  ctx.fillStyle = PALETTE.sun; ctx.fill();
  // Clouds: lit bellies, purple backs, drifting with the wind.
  for (const cloud of clouds) {
    const drift = ((cloud.x + t * 0.0022 * cloud.speed + state.dist * 0.000004) % 1.3) - 0.15;
    const cx = drift * w, cy = cloud.y * horizon + state.pitch * 30;
    const s = cloud.scale * (0.7 + state.alt / 2600);
    ctx.fillStyle = 'rgba(92,52,108,0.5)';
    for (let k = 0; k < 7; k++) {
      const px = cx + (k - 3) * 26 * s;
      const py = cy + Math.sin(cloud.seed * 2 + k * 1.3) * 8 * s - (3 - Math.abs(k - 3)) * 5 * s;
      const pr = (20 + (3 - Math.abs(k - 3)) * 7) * s;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,183,120,0.22)';
    for (let k = 1; k < 6; k++) {
      ctx.beginPath();
      ctx.arc(cx + (k - 3) * 26 * s, cy + 13 * s, (13 + (3 - Math.abs(k - 3)) * 4) * s, 0, TAU);
      ctx.fill();
    }
  }
  // Birds heading home across the light.
  ctx.strokeStyle = 'rgba(30,16,44,0.8)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = ((hash(i * 4.1) + t * 0.008) % 1.1) * w;
    const by = horizon * (0.3 + hash(i * 6.3) * 0.25) + Math.sin(t * 2 + i) * 5;
    const flap = Math.sin(t * 9 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap); ctx.quadraticCurveTo(bx, by - 3, bx, by);
    ctx.quadraticCurveTo(bx, by - 3, bx + 9, by + flap);
    ctx.stroke();
  }
}

function drawRidge(ctx, w, horizon, seed, color, height, parallax, snow) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-w * 0.15, horizon + 3);
  const steps = 96;
  const peaks = [];
  for (let i = 0; i <= steps; i++) {
    const fx = i / steps;
    const x = -w * 0.15 + fx * w * 1.3;
    const y = horizon - ridgeHeight(seed, fx * 6 + parallax) * height;
    peaks.push({ x, y });
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w * 1.15, horizon + 3);
  ctx.closePath(); ctx.fill();
  if (snow) {
    ctx.fillStyle = 'rgba(244,232,255,0.9)';
    for (let i = 1; i < peaks.length - 1; i++) {
      const p = peaks[i];
      if (p.y < peaks[i - 1].y && p.y < peaks[i + 1].y && p.y < horizon - height * 0.62) {
        ctx.beginPath();
        ctx.moveTo(p.x - 17, p.y + 15); ctx.lineTo(p.x, p.y - 1); ctx.lineTo(p.x + 17, p.y + 15);
        ctx.lineTo(p.x + 6, p.y + 10); ctx.lineTo(p.x, p.y + 15); ctx.lineTo(p.x - 7, p.y + 9);
        ctx.closePath(); ctx.fill();
      }
    }
  }
}

function quad(ctx, a, b, c, d, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
  ctx.closePath(); ctx.fill();
}

function drawGround(ctx, state, proj, w, h) {
  // Base wash under everything, then field strips from far to near.
  const base = ctx.createLinearGradient(0, proj.horizon, 0, h);
  base.addColorStop(0, '#6e8a4a'); base.addColorStop(1, '#274d2a');
  ctx.fillStyle = base;
  ctx.fillRect(-w * 0.2, proj.horizon, w * 1.4, h - proj.horizon + h * 0.2);
  const rows = [];
  let d = 130;
  while (d < 15000) { rows.push(d); d *= 1.16; }
  for (let r = rows.length - 2; r >= 0; r--) {
    const dNear = rows[r], dFar = rows[r + 1];
    const worldRow = Math.floor((state.dist + dNear) / 620);
    for (let col = -5; col < 5; col++) {
      const laneA = col * 0.52, laneB = laneA + 0.52;
      const shade = clamp(0.55 + r / rows.length * 0.6, 0.55, 1.1);
      quad(ctx,
        proj.project(dFar, laneA, 0), proj.project(dFar, laneB, 0),
        proj.project(dNear, laneB, 0), proj.project(dNear, laneA, 0),
        shadeColor(fieldColor(worldRow, col + 5), shade));
    }
    // River and road wind through the strips.
    const inRunwayZone = state.dist + dNear > COURSE.runwayStart - 3400 && state.dist + dFar < COURSE.runwayEnd + 900;
    if (!inRunwayZone) {
      const riverFar = riverLane(state.dist + dFar), riverNear = riverLane(state.dist + dNear);
      quad(ctx,
        proj.project(dFar, riverFar - 0.055, 0), proj.project(dFar, riverFar + 0.055, 0),
        proj.project(dNear, riverNear + 0.055, 0), proj.project(dNear, riverNear - 0.055, 0),
        shadeColor(PALETTE.river, 0.8 + (r % 3) * 0.12));
    }
    const roadFar = roadLane(state.dist + dFar), roadNear = roadLane(state.dist + dNear);
    quad(ctx,
      proj.project(dFar, roadFar - 0.035, 0), proj.project(dFar, roadFar + 0.035, 0),
      proj.project(dNear, roadNear + 0.035, 0), proj.project(dNear, roadNear - 0.035, 0),
      shadeColor(PALETTE.road, 0.85));
  }
}

function shadeColor(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) * f, 0, 255);
  const g = clamp(((n >> 8) & 255) * f, 0, 255);
  const b = clamp((n & 255) * f, 0, 255);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function drawRunway(ctx, state, proj, t) {
  const startAhead = COURSE.runwayStart - state.dist;
  const endAhead = COURSE.runwayEnd - state.dist;
  if (endAhead < 60 || startAhead > 13000) return;
  const near = Math.max(90, startAhead), far = Math.max(near + 60, endAhead);
  quad(ctx,
    proj.project(far, -0.17, 0), proj.project(far, 0.17, 0),
    proj.project(near, 0.17, 0), proj.project(near, -0.17, 0), PALETTE.runway);
  // Threshold stripes, centreline dashes and edge lights.
  for (let i = 0; i < 6; i++) {
    const lane = -0.125 + i * 0.05;
    const a = proj.project(near + 260, lane, 0), b = proj.project(near + 40, lane, 0);
    ctx.strokeStyle = 'rgba(255,243,214,0.95)';
    ctx.lineWidth = Math.max(1.5, a.scale * 14);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (let d = near + 400; d < far; d += 420) {
    const a = proj.project(d, 0, 0), b = proj.project(Math.min(far, d + 210), 0, 0);
    ctx.strokeStyle = 'rgba(255,243,214,0.9)';
    ctx.lineWidth = Math.max(1.2, a.scale * 10);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (let d = near; d < far; d += 300) {
    for (const side of [-0.2, 0.2]) {
      const p = proj.project(d, side, 0);
      const lit = (Math.floor(d / 300) + Math.floor(t * 2)) % 2 === 0;
      ctx.fillStyle = lit ? '#ffe9a8' : '#c98a2c';
      ctx.beginPath(); ctx.arc(p.x, p.y - 2, clamp(p.scale * 16, 1.2, 5), 0, TAU); ctx.fill();
    }
  }
  // Approach chevrons guiding the eye home.
  for (let i = 1; i <= 3; i++) {
    const d = near - i * 520;
    if (d < 120) continue;
    const p = proj.project(d, 0, 0);
    const s = clamp(p.scale * 150, 3, 46);
    ctx.strokeStyle = 'rgba(255,179,71,0.85)';
    ctx.lineWidth = clamp(p.scale * 22, 1.5, 7);
    ctx.beginPath();
    ctx.moveTo(p.x - s, p.y); ctx.lineTo(p.x, p.y - s * 0.4); ctx.lineTo(p.x + s, p.y);
    ctx.stroke();
  }
}

function drawFeature(ctx, feature, state, proj, t) {
  const ahead = feature.dist - state.dist;
  if (ahead < 300 || ahead > 9000) return;
  const p = proj.project(ahead, feature.lane, 0);
  const s = p.scale;
  if (feature.kind === 'trees') {
    for (let i = 0; i < 6; i++) {
      const ox = (hash(feature.seed + i) - 0.5) * 260 * s;
      const size = (46 + hash(feature.seed * 2 + i) * 40) * s;
      if (size < 2) continue;
      ctx.fillStyle = '#5a3d22';
      ctx.fillRect(p.x + ox - size * 0.05, p.y - size * 0.3, size * 0.1, size * 0.3);
      ctx.fillStyle = i % 2 ? '#1f4d2a' : '#2a6136';
      ctx.beginPath();
      ctx.moveTo(p.x + ox, p.y - size);
      ctx.lineTo(p.x + ox + size * 0.34, p.y - size * 0.22);
      ctx.lineTo(p.x + ox - size * 0.34, p.y - size * 0.22);
      ctx.closePath(); ctx.fill();
    }
  } else if (feature.kind === 'barn') {
    const bw = 150 * s, bh = 78 * s;
    if (bw < 3) return;
    ctx.fillStyle = '#8a3b2e';
    ctx.fillRect(p.x - bw / 2, p.y - bh, bw, bh);
    ctx.fillStyle = '#5e2a3a';
    ctx.beginPath();
    ctx.moveTo(p.x - bw * 0.58, p.y - bh); ctx.lineTo(p.x, p.y - bh * 1.55); ctx.lineTo(p.x + bw * 0.58, p.y - bh);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(p.x - bw * 0.1, p.y - bh * 0.62, bw * 0.2, bh * 0.34);
  } else if (feature.kind === 'windmill') {
    const mh = 155 * s;
    if (mh < 4) return;
    ctx.strokeStyle = '#d8cbb2'; ctx.lineWidth = Math.max(1.4, 9 * s);
    ctx.beginPath(); ctx.moveTo(p.x - 26 * s, p.y); ctx.lineTo(p.x, p.y - mh); ctx.lineTo(p.x + 26 * s, p.y); ctx.stroke();
    ctx.save();
    ctx.translate(p.x, p.y - mh);
    ctx.rotate(t * 1.4 + feature.seed);
    ctx.fillStyle = 'rgba(255,243,214,0.92)';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(10 * s, -62 * s); ctx.lineTo(-10 * s, -62 * s);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  } else {
    for (let i = 0; i < 4; i++) {
      const ox = (hash(feature.seed + i * 3) - 0.5) * 300 * s;
      const r = 26 * s;
      if (r < 1.5) continue;
      ctx.fillStyle = '#d9b45c';
      ctx.beginPath(); ctx.arc(p.x + ox, p.y - r * 0.7, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(140,100,30,0.6)'; ctx.lineWidth = Math.max(1, 3 * s);
      ctx.beginPath(); ctx.arc(p.x + ox, p.y - r * 0.7, r * 0.55, 0, TAU); ctx.stroke();
    }
  }
}

function drawRing(ctx, ring, state, proj, t, isNext) {
  const ahead = ring.dist - state.dist;
  if (ahead < 60 || ahead > 12000 || ring.done) return;
  const p = proj.project(ahead, ring.lane, ring.alt);
  const r = clamp(ring.radius * p.scale * 1.55, 3, 340);
  const pulse = 1 + Math.sin(t * 3.2 + ring.pulse) * 0.045;
  const color = ring.missed ? 'rgba(255,90,90,0.5)' : isNext ? '#ffd98a' : 'rgba(255,160,80,0.75)';
  ctx.save();
  ctx.globalAlpha = clamp(1.25 - ahead / 11000, 0.25, 1);
  ctx.strokeStyle = color;
  ctx.lineWidth = clamp(r * 0.09, 2, 15);
  ctx.shadowColor = '#ff9a3c'; ctx.shadowBlur = isNext ? 26 : 10;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * pulse, 0, TAU); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,243,214,0.9)';
  ctx.lineWidth = clamp(r * 0.03, 1, 5);
  ctx.setLineDash([r * 0.22, r * 0.16]);
  ctx.lineDashOffset = -t * 60;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.86 * pulse, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  // Chevrons pointing through the hoop.
  ctx.fillStyle = color;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(p.x + side * r * 1.22, p.y - r * 0.16);
    ctx.lineTo(p.x + side * r * 1.02, p.y);
    ctx.lineTo(p.x + side * r * 1.22, p.y + r * 0.16);
    ctx.closePath(); ctx.fill();
  }
  if (isNext && ahead > 500) {
    ctx.font = `700 ${clamp(r * 0.24, 12, 30)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d6';
    ctx.fillText(`${Math.round(ahead)} m`, p.x, p.y - r - 14);
  }
  ctx.restore();
}

function drawPad(ctx, pad, state, proj, t) {
  const ahead = pad.dist - state.dist;
  if (ahead < 60 || ahead > 11000) return;
  const p = proj.project(ahead, pad.lane, 0);
  const r = clamp(pad.radius * p.scale * 1.5, 3, 300);
  ctx.save();
  ctx.globalAlpha = clamp(1.2 - ahead / 10000, 0.3, 1);
  for (const [frac, color] of [[1, pad.done ? '#7dff9a' : '#ffd98a'], [0.66, '#fff3d6'], [0.34, pad.done ? '#7dff9a' : '#e2703a']]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = clamp(r * 0.07, 1.6, 10);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * frac, r * frac * 0.34, 0, 0, TAU); ctx.stroke();
  }
  if (!pad.done) {
    const beam = ctx.createLinearGradient(0, p.y - r * 2.4, 0, p.y);
    beam.addColorStop(0, 'rgba(255,217,138,0)');
    beam.addColorStop(1, `rgba(255,217,138,${0.2 + Math.sin(t * 4) * 0.08})`);
    ctx.fillStyle = beam;
    ctx.fillRect(p.x - r * 0.09, p.y - r * 2.4, r * 0.18, r * 2.4);
  }
  ctx.restore();
}

function drawCrate(ctx, crate, state, proj) {
  const ahead = crate.dist - state.dist;
  if (ahead < 40) return;
  const p = proj.project(Math.max(60, ahead), crate.lane, crate.alt);
  const s = clamp(p.scale * 120, 3, 60);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin(crate.spin) * 0.16);
  ctx.fillStyle = '#e2703a';
  ctx.beginPath(); ctx.arc(0, -s * 0.7, s * 0.85, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,243,214,0.8)'; ctx.lineWidth = Math.max(1, s * 0.05);
  for (const ox of [-0.7, 0, 0.7]) {
    ctx.beginPath(); ctx.moveTo(ox * s, -s * 0.72); ctx.lineTo(0, 0); ctx.stroke();
  }
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(-s * 0.42, 0, s * 0.84, s * 0.72);
  ctx.strokeStyle = '#5e3d1c'; ctx.strokeRect(-s * 0.42, 0, s * 0.84, s * 0.72);
  ctx.restore();
}

export function drawWorld(ctx, state, w, h, t, planeY = 0.7) {
  const proj = makeProjector(state, w, h);
  ctx.save();
  // The world banks against the pilot.
  ctx.translate(w / 2, h * 0.58);
  ctx.rotate(-state.roll * 0.3);
  ctx.translate(-w / 2, -h * 0.58);
  drawSky(ctx, w, h, proj.horizon, t, state);
  drawRidge(ctx, w, proj.horizon, 3.7, PALETTE.mountainFar, h * 0.26, state.dist * 0.00002 + state.lane * 0.4, true);
  drawRidge(ctx, w, proj.horizon, 9.2, PALETTE.mountainNear, h * 0.19, state.dist * 0.00005 - state.lane * 0.7, false);
  drawGround(ctx, state, proj, w, h);
  drawRunway(ctx, state, proj, t);
  const features = featuresInBand(state.dist, state.dist + 9500)
    .sort((a, b) => b.dist - a.dist);
  for (const feature of features) drawFeature(ctx, feature, state, proj, t);
  for (const pad of state.pads) drawPad(ctx, pad, state, proj, t);
  const nextRing = state.rings.find(r => !r.done && !r.missed);
  for (const ring of [...state.rings].sort((a, b) => b.dist - a.dist)) {
    drawRing(ctx, ring, state, proj, t, ring === nextRing);
  }
  for (const crate of state.crates) drawCrate(ctx, crate, state, proj);
  ctx.restore();

  // Wind streaks at speed.
  if (state.speed > 150) {
    ctx.strokeStyle = `rgba(255,243,214,${clamp((state.speed - 150) / 220, 0, 0.4)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const sx = hash(i * 8.3 + Math.floor(t * 9)) * w;
      const sy = hash(i * 3.1 + Math.floor(t * 9)) * h;
      const len = 40 + hash(i) * 70;
      const dx = (sx - w / 2) / w * len, dy = (sy - h / 2) / h * len;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + dx, sy + dy); ctx.stroke();
    }
  }
  drawAircraft(ctx, w / 2, h * planeY, state, t);
  // Vignette to seat the eye in the cockpit.
  const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95);
  vig.addColorStop(0, 'rgba(10,4,20,0)');
  vig.addColorStop(1, 'rgba(10,4,20,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  return proj;
}
