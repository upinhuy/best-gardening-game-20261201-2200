// Kebun Senja: the boot and the loop — the one file that ties the garden together.
// It owns the canvas, the frame, the particles and the restart; the rules live in
// state.js, the picture in render.js, the hands in input.js, the sounds in audio.js.

import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { attachInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { createState } from './state.js';
import { unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

let state = createState();
const particles = [];
const floats = [];

/** A burst of colour where something just happened — water, harvest, a new seed. */
function burst(x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * (20 + (i % 5) * 8),
      vy: Math.sin(angle) * (20 + (i % 5) * 8) - 24,
      size: 2 + (i % 3),
      color,
      life: 0.7,
      maxLife: 0.7,
    });
  }
}

function floatText(x, y, text, color) {
  floats.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

// Exposed for play-testing and debugging only: the live garden, so a test can
// click the canvas and read back what the rules did.
window.__kebunSenja = state;

const pointer = attachInput(canvas, state, {
  burst,
  floatText,
  restart: () => {
    // The input handler holds the old state object, so a restart swaps it in place.
    const fresh = createState();
    const params = new URLSearchParams(window.location.search);
    if (params.get('shot')) stageShot(params.get('shot'), fresh);
    Object.keys(state).forEach((key) => delete state[key]);
    Object.assign(state, fresh);
    particles.length = 0;
    floats.length = 0;
  },
});

// A screenshot preset (?shot=start|growth|harvest|autumn) stages the garden through
// the real rules before the first frame, so the shot is a real game, not a mock.
// It also parks the mouse over a planted bed with the can in hand, so the shot
// shows the watering can the player is holding, droplets and all.
const params = new URLSearchParams(window.location.search);
if (params.get('shot')) {
  stageShot(params.get('shot'), state);
  const planted = state.plots.findIndex((plot) => plot.crop && !plot.ready);
  const hover = planted >= 0 ? planted : state.plots.findIndex((plot) => plot.crop);
  if (hover >= 0) {
    const col = hover % 6;
    const row = Math.floor(hover / 6);
    pointer.x = 176 + col * 126 + 59;
    pointer.y = 108 + row * 140 + 40;
    pointer.inside = true;
    pointer.plot = hover;
  }
}

document.addEventListener('pointerdown', unlockAudio, { once: true });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 90 * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floats.length - 1; i >= 0; i -= 1) {
    const f = floats[i];
    f.y -= 28 * dt;
    f.life -= dt;
    if (f.life <= 0) floats.splice(i, 1);
  }
  render(ctx, state, pointer, particles, floats);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
