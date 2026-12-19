// Ember Vale — Dawn Patrol. Three sorties over one valley at first light:
// thread the ember rings, drop cargo on the farm pads, or ride the storm
// front home on a half-dry tank. Every sortie ends the same way — the strip.
import { VIEW, clamp, PALETTE, fmt } from './config.js';
import { MISSIONS, gradeSortie } from './missions.js';
import { newSortie, stepFlight, dropCrate } from './physics.js';
import { drawWorld } from './scene.js';
import { drawHud } from './hud.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = new Input(canvas);
const sound = new SoundBank();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let screen = 'title'; // title | flying | paused | debrief
let selected = 0;
let state = newSortie(MISSIONS[0]);
let clock = 0;
let lastTs = performance.now();

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', resize);
resize();

function startSortie(index) {
  selected = index;
  state = newSortie(MISSIONS[index]);
  screen = 'flying';
  sound.ensure(); sound.play('click');
  status.textContent = `${MISSIONS[index].name} started. ${MISSIONS[index].brief}`;
}

// Demo flight behind the title: the valley sells itself.
function autopilot(dt) {
  const ring = state.rings.find(r => !r.done && !r.missed);
  const targetLane = ring ? ring.lane : 0;
  const targetAlt = ring ? ring.alt : 620;
  stepFlight(state, {
    pitch: clamp((targetAlt - state.alt) / 320, -0.6, 0.6),
    roll: clamp((targetLane - state.lane) * 1.6, -0.7, 0.7),
    throttleDelta: state.speed < 126 ? 0.4 : -0.2,
  }, dt);
  if (state.dist > 15000 || state.crashed || state.landed) state = newSortie(MISSIONS[selected]);
  state.events.length = 0;
}

function panel(x, y, w, h, r = 16) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(18,10,32,0.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.4)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(str, x, y, size, color = PALETTE.cream, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function wrap(str, x, y, maxWidth, lineHeight, size, color) {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  const words = str.split(' ');
  let line = '', ly = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxWidth && line) {
      text(line.trim(), x, ly, size, color, 'center', 600);
      line = ''; ly += lineHeight;
    }
    line += word + ' ';
  }
  if (line.trim()) text(line.trim(), x, ly, size, color, 'center', 600);
  return ly;
}

function drawTitle(w, h) {
  const grad = ctx.createLinearGradient(0, 0, 0, h * 0.5);
  grad.addColorStop(0, 'rgba(20,8,36,0.55)');
  grad.addColorStop(1, 'rgba(20,8,36,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h * 0.5);
  text('EMBER VALE', w / 2, 108, 84, PALETTE.cream);
  text('— DAWN PATROL —', w / 2, 152, 30, PALETTE.amber);
  text('Three sorties. One valley. Land her home before the light goes.', w / 2, 190, 19, '#ffe9c9', 'center', 600);

  const cardW = 352, cardH = 196, gap = 26;
  const totalW = cardW * 3 + gap * 2;
  MISSIONS.forEach((mission, i) => {
    const x = w / 2 - totalW / 2 + i * (cardW + gap);
    const y = h - cardH - 118;
    const active = i === selected;
    ctx.beginPath(); ctx.roundRect(x, y, cardW, cardH, 16);
    ctx.fillStyle = active ? 'rgba(58,30,54,0.92)' : 'rgba(18,10,32,0.8)';
    ctx.fill();
    ctx.strokeStyle = active ? PALETTE.amber : 'rgba(255,217,138,0.3)';
    ctx.lineWidth = active ? 3 : 1.4; ctx.stroke();
    text(`${i + 1}`, x + 34, y + 48, 30, active ? PALETTE.amber : PALETTE.hudDim, 'center');
    text(mission.name, x + cardW / 2 + 12, y + 48, 27, PALETTE.cream);
    text(mission.tag, x + cardW / 2, y + 80, 16, PALETTE.amber, 'center', 700);
    wrap(mission.brief, x + cardW / 2, y + 112, cardW - 44, 21, 15, '#e8dcc4');
    text(`FUEL ${mission.fuel}% · WIND ${mission.wind < 0.4 ? 'LIGHT' : mission.wind < 1 ? 'FRESH' : 'STORM'}`,
      x + cardW / 2, y + cardH - 18, 13, PALETTE.hudDim, 'center', 700);
  });
  text('ENTER / CLICK — TAKE OFF      1·2·3 — CHOOSE SORTIE', w / 2, h - 72, 19, PALETTE.cream);
  text('Arrows or mouse steer · SHIFT / CTRL throttle · SPACE drop cargo · P pause · R restart',
    w / 2, h - 40, 16, '#d8cbb2', 'center', 600);
}

function drawDebrief(w, h) {
  ctx.fillStyle = 'rgba(14,6,26,0.45)';
  ctx.fillRect(0, 0, w, h);
  const result = gradeSortie(state);
  const pw = 620, ph = 470, x = w / 2 - pw / 2, y = h / 2 - ph / 2;
  panel(x, y, pw, ph, 20);
  if (state.landed) {
    text('SORTIE COMPLETE', w / 2, y + 66, 40, PALETTE.cream);
    text(state.smoothLanding ? 'A greaser. The strip crew applauds.' : 'Down safe. She will fly again tomorrow.',
      w / 2, y + 102, 18, PALETTE.amber, 'center', 600);
  } else {
    text('AIRCRAFT DOWN', w / 2, y + 66, 40, PALETTE.red);
    text(state.crashReason, w / 2, y + 102, 18, '#ffd9c9', 'center', 600);
  }
  // Grade stamp.
  ctx.save();
  ctx.translate(x + pw - 104, y + 128); ctx.rotate(-0.16);
  ctx.strokeStyle = result.grade === 'S' ? PALETTE.amber : PALETTE.hud;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();
  text(result.grade, 0, 24, 62, result.grade === 'S' ? PALETTE.amber : PALETTE.hud);
  ctx.restore();
  const rows = [
    ['Objectives', `${result.objectives} / ${result.total}`],
    ['Rings threaded', `${state.ringsHit} / ${state.mission.rings}`],
    ...(state.mission.cargo ? [['Cargo delivered', `${state.padsHit} / ${state.mission.cargo}`]] : []),
    ['Fuel remaining', `${fmt(state.fuel)}%`],
    ['Hull', `${fmt(state.hull)}%`],
    ['Sortie time', `${Math.floor(state.time / 60)}:${fmt(state.time % 60, 2)}`],
    ['Score', fmt(result.score)],
  ];
  rows.forEach(([name, val], i) => {
    const ry = y + 156 + i * 38;
    text(name, x + 56, ry, 19, '#d8cbb2', 'left', 600);
    text(val, x + pw - 170, ry, 21, PALETTE.cream, 'right');
  });
  if (state.landed && result.grade === 'S') {
    text(`★ ${state.mission.medal} ★`, w / 2, y + ph - 76, 24, PALETTE.amber);
  }
  text('ENTER — FLY AGAIN      ESC — SORTIE BOARD', w / 2, y + ph - 34, 17, PALETTE.cream);
}

function drawPaused(w, h) {
  ctx.fillStyle = 'rgba(14,6,26,0.5)'; ctx.fillRect(0, 0, w, h);
  panel(w / 2 - 300, h / 2 - 170, 600, 340, 20);
  text('PAUSED — HOLDING PATTERN', w / 2, h / 2 - 104, 32);
  const lines = [
    'Arrows / mouse — pitch and roll',
    'SHIFT / CTRL or W / S — throttle',
    'SPACE — drop cargo crate',
    'Dive to gain speed, climb to spend it.',
    'Bank to turn. Slow + nose-up = stall.',
    'Land slow, centred, on the lit strip.',
  ];
  lines.forEach((line, i) => text(line, w / 2, h / 2 - 52 + i * 34, 19, '#e8dcc4', 'center', 600));
  text('P — RESUME', w / 2, h / 2 + 132, 19, PALETTE.amber);
}

// Screenshot presets: real states of the real game, framed for the dossier.
function applyShot(name) {
  if (name === 'cover') {
    state = newSortie(MISSIONS[0]);
    Object.assign(state, { dist: 9900, lane: -0.05, alt: 700, speed: 138, throttle: 0.72, pitch: 0.08, roll: -0.22, heading: 48, ringsHit: 3, score: 3000, time: 64, message: 'RING 3/8 — CLEAN THROUGH', messageT: 2 });
    state.rings[0].done = state.rings[1].done = state.rings[2].done = true;
    screen = 'flying';
  } else if (name === 'title') {
    state = newSortie(MISSIONS[0]);
    Object.assign(state, { dist: 900, lane: 0.05, alt: 820, speed: 126, pitch: 0.05, roll: 0.12 });
    screen = 'title';
  } else if (name === 'cargo') {
    state = newSortie(MISSIONS[1]);
    Object.assign(state, { dist: 9750, lane: -0.02, alt: 540, speed: 104, throttle: 0.5, pitch: -0.12, roll: 0.18, heading: 39, padsHit: 1, ringsHit: 1, score: 2200, time: 88, cratesLeft: 2 });
    state.pads[0].done = true; state.rings[0].done = true;
    state.crates.push({ dist: 10700, lane: -0.16, alt: 330, speed: 104, vy: 90, spin: 1.2 });
    screen = 'flying';
  } else if (name === 'landing') {
    state = newSortie(MISSIONS[0]);
    Object.assign(state, { dist: 23420, lane: 0.02, alt: 118, speed: 88, throttle: 0.34, pitch: -0.06, roll: 0.04, heading: 42, ringsHit: 8, score: 8000, fuel: 41, time: 141, message: 'HOME STRIP AHEAD — GEAR DOWN', messageT: 2 });
    state.rings.forEach(r => { r.done = true; });
    screen = 'flying';
  } else if (name === 'debrief') {
    state = newSortie(MISSIONS[0]);
    Object.assign(state, { dist: 24700, lane: 0.01, alt: 0, speed: 0, throttle: 0, ringsHit: 8, score: 8000, fuel: 38, hull: 100, time: 148, landed: true, smoothLanding: true });
    state.rings.forEach(r => { r.done = true; });
    screen = 'debrief';
  }
}
if (shot) applyShot(shot);

function handleKeys() {
  if (screen === 'title') {
    for (let i = 0; i < 3; i++) if (input.take(`Digit${i + 1}`)) selected = i;
    if (input.take('Enter') || input.take('Space') || input.take('Pointer')) startSortie(selected);
  } else if (screen === 'flying') {
    if (input.take('Space')) dropCrate(state);
    if (input.take('KeyP') || input.take('Escape')) screen = 'paused';
    if (input.take('KeyR')) startSortie(selected);
    for (let i = 0; i < 3; i++) if (input.take(`Digit${i + 1}`)) startSortie(i);
  } else if (screen === 'paused') {
    if (input.take('KeyP') || input.take('Enter') || input.take('Escape')) screen = 'flying';
    if (input.take('KeyR')) startSortie(selected);
  } else if (screen === 'debrief') {
    if (input.take('Enter') || input.take('Space')) startSortie(selected);
    if (input.take('Escape') || input.take('Pointer')) { screen = 'title'; state = newSortie(MISSIONS[selected]); }
  }
  input.clearPressed();
}

function frame(ts) {
  const dt = clamp((ts - lastTs) / 1000, 0, 0.05);
  lastTs = ts;
  clock += dt;
  const w = canvas.width, h = canvas.height;
  const scale = Math.min(w / VIEW.w, h / VIEW.h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#1a1026'; ctx.fillRect(0, 0, w, h);
  ctx.translate((w - VIEW.w * scale) / 2, (h - VIEW.h * scale) / 2);
  ctx.scale(scale, scale);

  if (!shot) handleKeys();
  if (screen === 'title') {
    if (!shot) autopilot(dt);
    drawWorld(ctx, state, VIEW.w, VIEW.h, clock, 0.5);
    drawTitle(VIEW.w, VIEW.h);
    sound.update(0, 0, false);
  } else if (screen === 'flying' || screen === 'paused') {
    if (screen === 'flying' && !shot) {
      stepFlight(state, input.stick(), dt);
      for (const event of state.events) sound.play(event);
      state.events.length = 0;
      if (state.landed || state.crashed) {
        screen = 'debrief';
        status.textContent = state.landed ? 'Sortie complete.' : `Aircraft down. ${state.crashReason}`;
      }
    }
    drawWorld(ctx, state, VIEW.w, VIEW.h, clock);
    drawHud(ctx, state, VIEW.w, VIEW.h, clock);
    if (screen === 'paused') drawPaused(VIEW.w, VIEW.h);
    sound.update(state.throttle, state.speed, screen === 'flying');
  } else if (screen === 'debrief') {
    drawWorld(ctx, state, VIEW.w, VIEW.h, clock);
    drawHud(ctx, state, VIEW.w, VIEW.h, clock);
    drawDebrief(VIEW.w, VIEW.h);
    sound.update(0, 0, false);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
