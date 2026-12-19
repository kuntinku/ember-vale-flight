// Flight model: throttle, pitch and roll trade against speed, altitude and fuel.
// Diving buys speed, climbing spends it, banking turns you off the course line —
// the three decisions every sortie is made of.
import { clamp, lerp, PLANE, COURSE, smoothNoise } from './config.js';
import { buildCourse } from './missions.js';

export function newSortie(mission) {
  const { rings, pads } = buildCourse(mission);
  return {
    mission, rings, pads, crates: [],
    dist: 0, lane: 0, alt: PLANE.startAlt, heading: 42,
    speed: PLANE.startSpeed, throttle: 0.62, pitch: 0, roll: 0,
    fuel: mission.fuel, hull: 100, time: 0, score: 0,
    ringsHit: 0, padsHit: 0, cratesLeft: mission.cargo + 1,
    landed: false, smoothLanding: false, crashed: false, crashReason: '',
    stall: false, gust: 0, message: '', messageT: 0, events: [],
  };
}

function say(s, text) { s.message = text; s.messageT = 2.6; }

export function stepFlight(s, input, dt) {
  if (s.landed || s.crashed) return;
  s.time += dt;
  s.messageT = Math.max(0, s.messageT - dt);

  // Throttle: Shift/Ctrl, W/S, or the mouse wheel notch the lever.
  s.throttle = clamp(s.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  // Pitch and roll ease toward the stick so the aircraft has weight.
  const targetPitch = clamp(input.pitch, -1, 1);
  const targetRoll = clamp(input.roll, -1, 1);
  s.pitch = lerp(s.pitch, targetPitch, 1 - Math.exp(-dt * 3.2));
  s.roll = lerp(s.roll, targetRoll, 1 - Math.exp(-dt * 3.8));

  // Wind gusts shove the lane around; the storm mission earns its name here.
  s.gust = (smoothNoise(s.time * 0.55) - 0.5) * 2 * s.mission.wind;
  const gustRoll = s.gust * 0.05;

  // Energy: engine pushes, drag and climbing bleed, diving pays back.
  const engine = s.throttle * 46;
  const drag = (s.speed - 60) * 0.16;
  const gravityTrade = -s.pitch * 34;
  s.speed = clamp(s.speed + (engine - drag + gravityTrade) * dt, PLANE.minSpeed, PLANE.maxSpeed);
  s.stall = s.speed < PLANE.stallSpeed && s.alt > 40;
  const lift = s.stall ? -260 : s.pitch * s.speed * 1.55;
  s.alt = clamp(s.alt + lift * dt, 0, PLANE.maxAlt);

  // Banking turns the heading and slides the aircraft across the valley.
  s.heading = (s.heading + (s.roll + gustRoll) * 26 * dt + 360) % 360;
  s.lane = clamp(s.lane + (s.roll * 0.34 + s.gust * 0.045) * dt * (s.speed / 120), -1.35, 1.35);
  s.dist += s.speed * 2.05 * dt;

  // Fuel burn follows the throttle; empty tanks mean a glider with opinions.
  s.fuel = Math.max(0, s.fuel - dt * (0.22 + s.throttle * 0.85));
  if (s.fuel <= 0) s.throttle = Math.max(0, s.throttle - dt * 0.4);

  checkRings(s);
  checkCrates(s, dt);
  checkGround(s);
}

function checkRings(s) {
  for (const ring of s.rings) {
    if (ring.done || ring.missed) continue;
    if (s.dist >= ring.dist) {
      const laneErr = Math.abs(s.lane - ring.lane) * COURSE.laneHalf;
      const altErr = Math.abs(s.alt - ring.alt);
      if (laneErr < ring.radius && altErr < ring.radius) {
        ring.done = true; s.ringsHit++; s.score += 1000;
        s.events.push('ring'); say(s, `RING ${s.ringsHit}/${s.mission.rings} — CLEAN THROUGH`);
      } else {
        ring.missed = true; s.events.push('miss');
        say(s, 'RING MISSED — HOLD YOUR LINE');
      }
    }
  }
}

export function dropCrate(s) {
  if (s.cratesLeft <= 0 || s.landed || s.crashed) return false;
  s.cratesLeft--;
  s.crates.push({ dist: s.dist, lane: s.lane, alt: s.alt, speed: s.speed, vy: 0, spin: 0 });
  s.events.push('drop');
  return true;
}

function checkCrates(s, dt) {
  for (const crate of s.crates) {
    if (crate.alt <= 0) continue;
    crate.vy += 320 * dt;
    crate.alt = Math.max(0, crate.alt - crate.vy * dt);
    crate.speed *= Math.exp(-dt * 0.85); // parachute drag bleeds forward speed
    crate.dist += crate.speed * 1.5 * dt;
    crate.spin += dt * 2;
    if (crate.alt === 0) {
      let best = null;
      for (const pad of s.pads) {
        if (pad.done) continue;
        const err = Math.hypot(crate.dist - pad.dist, (crate.lane - pad.lane) * COURSE.laneHalf);
        if (!best || err < best.err) best = { pad, err };
      }
      if (best && best.err < best.pad.radius) {
        best.pad.done = true; s.padsHit++; s.score += 1200;
        s.events.push('pad'); say(s, `CARGO DELIVERED ${s.padsHit}/${s.mission.cargo}`);
      } else {
        s.events.push('splat'); say(s, 'CRATE IN A FIELD — AIM EARLIER');
      }
    }
  }
  for (const pad of s.pads) {
    if (!pad.done && !pad.missed && s.dist > pad.dist + 900) pad.missed = true;
  }
}

function checkGround(s) {
  const onRunway = s.dist >= COURSE.runwayStart && s.dist <= COURSE.runwayEnd;
  if (s.alt > 6) {
    if (s.dist > COURSE.length && !s.landed) {
      s.crashed = true; s.crashReason = 'You flew past the vale and into the ridge.';
      s.events.push('crash');
    }
    return;
  }
  // Touchdown: the strip forgives a lot, the fields forgive nothing.
  if (onRunway && Math.abs(s.lane) < 0.22 && s.speed < 128 && s.pitch > -0.55) {
    s.landed = true;
    s.smoothLanding = s.speed < 96 && Math.abs(s.lane) < 0.1;
    s.events.push('land');
    say(s, s.smoothLanding ? 'GREASED IT. WELCOME HOME.' : 'DOWN SAFE — A LITTLE HOT.');
  } else if (onRunway && s.speed >= 128) {
    s.hull -= 34; s.alt = 60; s.pitch = 0.3; s.events.push('bounce');
    say(s, 'TOO FAST — BOUNCED! GO AROUND OR SLOW DOWN');
    if (s.hull <= 0) { s.crashed = true; s.crashReason = 'The gear folded on the third bounce.'; }
  } else {
    s.crashed = true;
    s.crashReason = onRunway ? 'Off the strip and into the ditch.' : 'The valley floor arrived early.';
    s.events.push('crash');
  }
}

export function nextObjective(s) {
  const ring = s.rings.find(r => !r.done && !r.missed);
  const pad = s.pads.find(p => !p.done && !p.missed);
  const candidates = [];
  if (ring) candidates.push({ kind: 'RING', dist: ring.dist, lane: ring.lane, alt: ring.alt });
  if (pad) candidates.push({ kind: 'DROP PAD', dist: pad.dist, lane: pad.lane, alt: 0 });
  candidates.sort((a, b) => a.dist - b.dist);
  if (candidates.length) return candidates[0];
  return { kind: 'RUNWAY', dist: (COURSE.runwayStart + COURSE.runwayEnd) / 2, lane: 0, alt: 0 };
}
