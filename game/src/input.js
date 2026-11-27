// Keyboard, mouse and touch, unified into one stick.
// The plane answers to arrows/WASD for pitch and bank, Shift/Ctrl (or E/Q)
// for throttle, the mouse as a virtual stick, and a thumb drag on touch.
// Nothing here knows about the game — it only reports what the pilot did.

import { KEYS } from './config.js';

export class PilotInput {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.stickX = 0; // -1 .. 1, mouse/touch lateral
    this.stickY = 0; // -1 .. 1, mouse/touch vertical
    this.pointerActive = false;
    this.pressed = new Set(); // edge-triggered keys, consumed by the game
    this._bind();
  }

  _bind() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      this.pressed.add(e.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointerActive = false;
    });

    const rect = () => this.canvas.getBoundingClientRect();
    const track = (clientX, clientY) => {
      const r = rect();
      this.stickX = ((clientX - r.left) / r.width) * 2 - 1;
      this.stickY = ((clientY - r.top) / r.height) * 2 - 1;
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      this.pointerActive = true;
      track(e.clientX, e.clientY);
      this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.pointerActive) track(e.clientX, e.clientY);
    });
    const release = () => {
      this.pointerActive = false;
      this.stickX = 0;
      this.stickY = 0;
    };
    this.canvas.addEventListener('pointerup', release);
    this.canvas.addEventListener('pointercancel', release);
  }

  held(group) {
    return KEYS[group].some((code) => this.keys.has(code));
  }

  tapped(group) {
    return KEYS[group].some((code) => this.pressed.has(code));
  }

  consume() {
    this.pressed.clear();
  }

  // -1..1 pitch demand: positive pulls the nose up.
  pitchAxis() {
    let v = 0;
    if (this.held('up')) v += 1;
    if (this.held('down')) v -= 1;
    if (this.pointerActive) v += -this.stickY;
    return Math.max(-1, Math.min(1, v));
  }

  // -1..1 roll demand: positive banks right.
  rollAxis() {
    let v = 0;
    if (this.held('right')) v += 1;
    if (this.held('left')) v -= 1;
    if (this.pointerActive) v += this.stickX;
    return Math.max(-1, Math.min(1, v));
  }

  throttleAxis() {
    let v = 0;
    if (this.held('throttleUp')) v += 1;
    if (this.held('throttleDown')) v -= 1;
    return v;
  }
}
