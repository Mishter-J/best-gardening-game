// Keyboard and mouse input: walking, tool keys, bed clicks.
import { CROP_KEYS } from './config.js';
import { bedAtPoint, bedRect } from './render.js';

export const keysDown = new Set();

export function nearestBed(state) {
  let best = null;
  let bestDist = 130;
  for (const bed of state.beds) {
    const r = bedRect(bed);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const d = Math.hypot(state.gardener.x - cx, state.gardener.y - cy);
    if (d < bestDist) { bestDist = d; best = bed; }
  }
  return best;
}

export function moveGardener(state, dt) {
  const speed = 190 * dt;
  let dx = 0;
  let dy = 0;
  if (keysDown.has('a') || keysDown.has('arrowleft')) dx -= 1;
  if (keysDown.has('d') || keysDown.has('arrowright')) dx += 1;
  if (keysDown.has('w') || keysDown.has('arrowup')) dy -= 1;
  if (keysDown.has('s') || keysDown.has('arrowdown')) dy += 1;
  if (dx === 0 && dy === 0) return;
  const len = Math.hypot(dx, dy);
  state.gardener.x += (dx / len) * speed;
  state.gardener.y += (dy / len) * speed;
  state.gardener.x = Math.max(24, Math.min(756, state.gardener.x));
  state.gardener.y = Math.max(92, Math.min(530, state.gardener.y));
  if (dx !== 0) state.gardener.face = dx > 0 ? 1 : -1;
  state.gardener.walk += dt * 14;
}

export function walkTowardBed(state, bed) {
  const r = bedRect(bed);
  state.gardener.x = r.x + r.w / 2;
  state.gardener.y = r.y + r.h + 24;
  state.gardener.face = 1;
}

export function bindInput(canvas, state, handlers) {
  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    keysDown.add(k);
    if (k === ' ') { ev.preventDefault(); handlers.onEndDay(); }
    if (k === 'e') handlers.onInteract();
    if (k === 'h') handlers.onTool('harvest');
    if (k === 'q') handlers.onTool('water');
    const idx = ['1', '2', '3', '4'].indexOf(k);
    if (idx >= 0) handlers.onSeed(CROP_KEYS[idx]);
  });
  window.addEventListener('keyup', (ev) => keysDown.delete(ev.key.toLowerCase()));
  canvas.addEventListener('mousemove', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const px = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const py = (ev.clientY - rect.top) * (canvas.height / rect.height);
    handlers.onHover(bedAtPoint(state, px, py));
  });
  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const px = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const py = (ev.clientY - rect.top) * (canvas.height / rect.height);
    const bed = bedAtPoint(state, px, py);
    if (bed) handlers.onBedClick(bed);
  });
}
