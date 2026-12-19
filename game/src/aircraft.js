// The aircraft: a little dawn-patrol monoplane drawn from chase view, banking
// and pitching with the stick, ailerons deflecting, prop disc blurred, nav
// lights blinking. All shapes, no sprites — she is built, not pasted.
import { clamp, PALETTE } from './config.js';

function wing(ctx, side, aileron) {
  const g = ctx.createLinearGradient(0, -18, 0, 26);
  g.addColorStop(0, '#e8b04b'); g.addColorStop(0.55, '#c97e2c'); g.addColorStop(1, '#8a5218');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(side * 26, -14);
  ctx.lineTo(side * 238, 6);
  ctx.quadraticCurveTo(side * 252, 10, side * 246, 22);
  ctx.lineTo(side * 34, 30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,30,5,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  // Ember stripe and panel lines.
  ctx.fillStyle = '#a63d2a';
  ctx.beginPath();
  ctx.moveTo(side * 150, -2); ctx.lineTo(side * 196, 3); ctx.lineTo(side * 194, 20); ctx.lineTo(side * 148, 16);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,45,10,0.35)'; ctx.lineWidth = 1.4;
  for (const x of [70, 110, 205]) {
    ctx.beginPath(); ctx.moveTo(side * x, -8 + x * 0.05); ctx.lineTo(side * x, 24); ctx.stroke();
  }
  // Aileron, deflecting against the bank.
  ctx.save();
  ctx.translate(side * 196, 18);
  ctx.rotate(side * aileron * 0.35);
  ctx.fillStyle = '#b06a24';
  ctx.fillRect(side > 0 ? 0 : -52, -3, 52, 9);
  ctx.restore();
  // Roundel.
  ctx.beginPath(); ctx.arc(side * 118, 8, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#7a3a6e'; ctx.fill();
  ctx.beginPath(); ctx.arc(side * 118, 8, 9, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.cream; ctx.fill();
  ctx.beginPath(); ctx.arc(side * 118, 8, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#e2703a'; ctx.fill();
}

export function drawAircraft(ctx, x, y, state, t) {
  const { roll, pitch, throttle, speed, alt } = state;
  // Ground shadow, shrinking and fading with altitude.
  const shadowScale = clamp(1.15 - alt / 1600, 0.25, 1.1);
  ctx.save();
  ctx.globalAlpha = clamp(0.34 - alt / 3200, 0.05, 0.34);
  ctx.fillStyle = '#10240f';
  ctx.beginPath();
  ctx.ellipse(x + roll * -60, y + 118 + alt * 0.02, 190 * shadowScale, 20 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.restore();

  ctx.save();
  ctx.translate(x, y - pitch * 34);
  ctx.rotate(roll * 0.52);
  const bob = Math.sin(t * 7) * (0.6 + throttle);
  ctx.translate(0, bob);

  // Propeller disc, seen past the nose: a translucent blur with two ghost blades.
  ctx.save();
  ctx.translate(0, -72);
  ctx.beginPath(); ctx.ellipse(0, 0, 68, 19, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(240,220,190,0.16)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,210,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.rotate(Math.sin(t * 40) * 0.12);
  ctx.fillStyle = 'rgba(70,45,25,0.5)';
  ctx.beginPath(); ctx.ellipse(-52, 0, 38, 6, 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(52, 0, 38, 6, 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Exhaust flames when the throttle is buried.
  if (throttle > 0.78) {
    for (const side of [-1, 1]) {
      const flicker = 0.7 + Math.sin(t * 47 + side) * 0.3;
      const flame = ctx.createLinearGradient(side * 30, 44, side * 38, 44 + 58 * flicker);
      flame.addColorStop(0, 'rgba(255,220,130,0.95)');
      flame.addColorStop(0.5, 'rgba(255,130,50,0.7)');
      flame.addColorStop(1, 'rgba(255,80,30,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(side * 24, 42); ctx.lineTo(side * 40, 44); ctx.lineTo(side * 33, 44 + 62 * flicker);
      ctx.closePath(); ctx.fill();
    }
  }

  wing(ctx, -1, -roll);
  wing(ctx, 1, roll);

  // Tailplane and fin with the ember emblem.
  ctx.fillStyle = '#c97e2c';
  ctx.beginPath();
  ctx.moveTo(-92, 58); ctx.lineTo(92, 58); ctx.lineTo(78, 74); ctx.lineTo(-78, 74);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,30,5,0.5)'; ctx.stroke();
  const fin = ctx.createLinearGradient(0, -6, 0, 66);
  fin.addColorStop(0, '#a63d2a'); fin.addColorStop(1, '#6e2a3a');
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-7, 66); ctx.lineTo(-5, 2); ctx.quadraticCurveTo(0, -8, 6, 0); ctx.lineTo(8, 66);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 30, 9, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.sun; ctx.fill();
  ctx.fillStyle = '#a63d2a';
  ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(5, 36); ctx.lineTo(-5, 36); ctx.closePath(); ctx.fill();

  // Fuselage: tapered body with a lit spine.
  const body = ctx.createLinearGradient(-34, 0, 34, 0);
  body.addColorStop(0, '#7a4a1c'); body.addColorStop(0.35, '#e0a243');
  body.addColorStop(0.52, '#ffd98a'); body.addColorStop(0.68, '#d18a30'); body.addColorStop(1, '#6e3f16');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.bezierCurveTo(30, -70, 36, -28, 33, 8);
  ctx.bezierCurveTo(30, 44, 18, 66, 9, 78);
  ctx.lineTo(-9, 78);
  ctx.bezierCurveTo(-18, 66, -30, 44, -33, 8);
  ctx.bezierCurveTo(-36, -28, -30, -70, 0, -78);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,30,5,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  // Spine stripe.
  ctx.fillStyle = 'rgba(166,61,42,0.85)';
  ctx.beginPath();
  ctx.moveTo(-5, -60); ctx.lineTo(5, -60); ctx.lineTo(7, 70); ctx.lineTo(-7, 70);
  ctx.closePath(); ctx.fill();

  // Canopy glass with dawn glint.
  const glass = ctx.createLinearGradient(-18, -58, 18, -6);
  glass.addColorStop(0, '#bfe8ff'); glass.addColorStop(0.45, '#3a6e9e'); glass.addColorStop(1, '#1c3350');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -62);
  ctx.bezierCurveTo(17, -58, 20, -34, 16, -14);
  ctx.bezierCurveTo(10, -4, -10, -4, -16, -14);
  ctx.bezierCurveTo(-20, -34, -17, -58, 0, -62);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,50,0.8)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-9, -52); ctx.quadraticCurveTo(-13, -34, -8, -20); ctx.stroke();
  // Pilot silhouette.
  ctx.fillStyle = 'rgba(16,10,24,0.85)';
  ctx.beginPath(); ctx.arc(0, -30, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -15, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Scarf streaming in the slipstream.
  ctx.strokeStyle = '#e2703a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -24);
  ctx.quadraticCurveTo(26 + Math.sin(t * 9) * 6, -8, 20 + Math.sin(t * 11) * 9, 16);
  ctx.stroke();

  // Landing gear drops when slow and low.
  if (alt < 420 && speed < 125) {
    ctx.strokeStyle = '#2c2c34'; ctx.lineWidth = 5;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 22, 34); ctx.lineTo(side * 40, 66); ctx.stroke();
      ctx.fillStyle = '#1c1c22';
      ctx.beginPath(); ctx.ellipse(side * 42, 72, 9, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9aa4b2';
      ctx.beginPath(); ctx.arc(side * 42, 72, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Nav lights: port red, starboard green, tail strobe.
  const blink = (t % 1.2) < 0.12;
  ctx.fillStyle = '#ff4040';
  ctx.beginPath(); ctx.arc(-248, 16, blink ? 6 : 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#40ff80';
  ctx.beginPath(); ctx.arc(248, 16, blink ? 6 : 4, 0, Math.PI * 2); ctx.fill();
  if (blink) {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(0, 80, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
