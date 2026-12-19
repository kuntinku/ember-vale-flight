// The valley itself: deterministic fields, river, road, farms and windmills.
// Everything is a function of course distance, so the world never pops or repeats badly.
import { hash, smoothNoise, PALETTE } from './config.js';

export function riverLane(dist) {
  return Math.sin(dist * 0.00042) * 0.55 + Math.sin(dist * 0.0017) * 0.14;
}
export function roadLane(dist) {
  return Math.sin(dist * 0.00031 + 2.1) * 0.42;
}
const FIELD_COLORS = [PALETTE.fieldA, PALETTE.fieldB, PALETTE.fieldC, PALETTE.fieldD, '#7fae4a', '#b98a3e'];
export function fieldColor(row, col) {
  return FIELD_COLORS[Math.floor(hash(row * 31.7 + col * 7.3) * FIELD_COLORS.length)];
}
// Ground features in a distance band: trees, barns, windmills, hay bales.
export function featuresInBand(startDist, endDist) {
  const out = [];
  const step = 420;
  for (let d = Math.floor(startDist / step) * step; d < endDist; d += step) {
    const n = hash(d * 0.013);
    if (n < 0.34) out.push({ kind: 'trees', dist: d + n * 300, lane: -1.25 + hash(d) * 2.5, seed: d });
    else if (n < 0.5) out.push({ kind: 'barn', dist: d + 120, lane: (hash(d * 3) - 0.5) * 1.9, seed: d });
    else if (n < 0.6) out.push({ kind: 'windmill', dist: d + 200, lane: (hash(d * 5) - 0.5) * 2.2, seed: d });
    else if (n < 0.78) out.push({ kind: 'bales', dist: d + 80, lane: (hash(d * 7) - 0.5) * 2.0, seed: d });
  }
  return out;
}
export function ridgeHeight(seed, x) {
  return 0.35 + smoothNoise(x * 3.1 + seed) * 0.65;
}
export function cloudField(count = 26) {
  const clouds = [];
  for (let i = 0; i < count; i++) {
    clouds.push({
      x: hash(i * 3.3), y: 0.06 + hash(i * 7.1) * 0.3,
      scale: 0.5 + hash(i * 11.7) * 1.3, speed: 0.4 + hash(i * 5.9) * 0.8, seed: i,
    });
  }
  return clouds;
}
