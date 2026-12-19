// Ember Vale — Dawn Patrol: shared constants, palette and small math helpers.
export const VIEW = { w: 1280, h: 800, horizon: 0.46 };
export const COURSE = { length: 26000, runwayStart: 23800, runwayEnd: 25600, laneHalf: 900 };
export const PLANE = {
  minSpeed: 38, stallSpeed: 58, cruiseSpeed: 132, maxSpeed: 215,
  maxAlt: 2400, startAlt: 620, startSpeed: 118,
};
export const PALETTE = {
  skyTop: '#2b1b4d', skyMid: '#7a3a6e', skyLow: '#e2703a', skyGlow: '#ffb347',
  sun: '#ffd98a', mountainFar: '#4a2c5e', mountainNear: '#33204a', snow: '#f4e8ff',
  fieldA: '#3f7a3a', fieldB: '#5d9c46', fieldC: '#c9a13b', fieldD: '#2e5e34',
  river: '#3f8fae', road: '#8a7a63', runway: '#3a3f4a', ink: '#160d24',
  hud: '#b8ffd9', hudDim: 'rgba(120,255,190,0.55)', amber: '#ffb347', red: '#ff5a5a',
  cream: '#fff3d6', panel: 'rgba(18,10,32,0.72)',
};
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;
// Deterministic hash noise so the valley is the same on every flight.
export function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
export function smoothNoise(x) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i), hash(i + 1), u);
}
export const fmt = (n, pad = 0) => String(Math.round(n)).padStart(pad, '0');
export function compassName(deg) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return names[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}
