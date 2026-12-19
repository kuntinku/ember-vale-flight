// Mission definitions: three sorties over Ember Vale, each a different decision.
// Rings test line discipline, cargo tests timing, the storm tests fuel judgement.
import { COURSE } from './config.js';

export const MISSIONS = [
  {
    id: 'rings', name: 'DAWN RINGS', tag: 'Thread every ring, then land',
    brief: 'Eight ember rings hang over the vale. Fly through each one and put her down on the home strip.',
    rings: 8, cargo: 0, fuel: 100, wind: 0.25, par: 150, medal: 'RINGRUNNER',
  },
  {
    id: 'cargo', name: 'CARGO RUN', tag: 'Drop crates on the lit pads',
    brief: 'Three valley farms are waiting on supplies. Line up, mind your speed, and drop with SPACE.',
    rings: 3, cargo: 3, fuel: 88, wind: 0.55, par: 170, medal: 'SKY PORTER',
  },
  {
    id: 'storm', name: 'STORM PATROL', tag: 'Gusts, thin fuel, no second pass',
    brief: 'A front is rolling in and the tank is half dry. Ten rings, hard gusts, one careful landing.',
    rings: 10, cargo: 0, fuel: 52, wind: 1.6, par: 165, medal: 'STORM WARDEN',
  },
];

// Lay out rings and drop pads along the course, alternating sides so the pilot
// must keep banking instead of parking on one line.
export function buildCourse(mission) {
  const rings = [];
  // Last ring sits well before the strip so the pilot can set up the landing.
  const span = COURSE.runwayStart - 4600 - 2200;
  for (let i = 0; i < mission.rings; i++) {
    const t = mission.rings === 1 ? 0.5 : i / (mission.rings - 1);
    rings.push({
      dist: 2200 + t * span,
      lane: Math.sin(i * 2.35 + mission.rings) * 0.52,
      alt: 480 + ((i * 373) % 5) * 150,
      radius: 190, done: false, missed: false, pulse: i * 0.7,
    });
  }
  const pads = [];
  for (let i = 0; i < mission.cargo; i++) {
    pads.push({
      dist: 5200 + i * 6400, lane: (i % 2 ? -0.34 : 0.3), radius: 330,
      done: false, missed: false,
    });
  }
  return { rings, pads };
}

export function gradeSortie(state) {
  const m = state.mission;
  const objectives = state.ringsHit + state.padsHit;
  const total = m.rings + m.cargo;
  let score = objectives * 1000 + Math.round(state.fuel) * 12 + Math.round(state.hull) * 8;
  if (state.landed) score += 2500;
  if (state.smoothLanding) score += 750;
  score += Math.max(0, Math.round((m.par - state.time) * 10));
  const ratio = total ? objectives / total : 1;
  const grade = !state.landed ? '—'
    : ratio === 1 && state.smoothLanding ? 'S'
    : ratio >= 0.85 ? 'A' : ratio >= 0.6 ? 'B' : ratio >= 0.35 ? 'C' : 'D';
  return { score, grade, objectives, total };
}
