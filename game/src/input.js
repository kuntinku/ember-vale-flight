// Keyboard and mouse stick. The mouse steers like a yoke: offset from centre
// is pitch and roll; arrows do the same for keyboard pilots.
import { clamp } from './config.js';

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, active: false, down: false };
    this.pressed = new Set();
    window.addEventListener('keydown', e => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    canvas.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      this.mouse.y = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      this.mouse.active = true;
    });
    canvas.addEventListener('pointerdown', e => { this.mouse.down = true; this.pressed.add('Pointer'); this.clickX = e.clientX; this.clickY = e.clientY; });
    window.addEventListener('pointerup', () => { this.mouse.down = false; });
    canvas.addEventListener('wheel', e => { this.wheel = (this.wheel || 0) - Math.sign(e.deltaY); }, { passive: true });
  }
  // One frame of stick: pitch + is climb, roll + is bank right.
  stick() {
    let pitch = 0, roll = 0, throttleDelta = 0;
    if (this.keys.has('ArrowUp')) pitch += 0.85;
    if (this.keys.has('ArrowDown')) pitch -= 0.85;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) roll -= 0.9;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) roll += 0.9;
    if (pitch === 0 && roll === 0 && this.mouse.active) {
      pitch = clamp(-this.mouse.y * 1.15, -1, 1);
      roll = clamp(this.mouse.x * 1.25, -1, 1);
      if (Math.abs(pitch) < 0.06) pitch = 0;
      if (Math.abs(roll) < 0.06) roll = 0;
    }
    if (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyW')) throttleDelta += 1;
    if (this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyS')) throttleDelta -= 1;
    if (this.wheel) { throttleDelta += this.wheel * 2.2; this.wheel = 0; }
    return { pitch, roll, throttleDelta };
  }
  take(code) {
    if (this.pressed.has(code)) { this.pressed.delete(code); return true; }
    return false;
  }
  clearPressed() { this.pressed.clear(); }
}
