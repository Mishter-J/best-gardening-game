// Canvas rendering: beds, crops at every stage, soil moisture, gardener.
import { BED_COLS, BED_ROWS, CROPS, SEASONS } from './config.js';
import { isRipe, stageOf } from './crops.js';
import { seasonOfDay, weatherForDay } from './state.js';

export const BED_W = 150;
export const BED_H = 118;
export const GAP_X = 26;
export const GAP_Y = 30;
export const ORIGIN_X = 52;
export const ORIGIN_Y = 96;

export function bedRect(bed) {
  return {
    x: ORIGIN_X + bed.col * (BED_W + GAP_X),
    y: ORIGIN_Y + bed.row * (BED_H + GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

export function bedAtPoint(state, px, py) {
  for (const bed of state.beds) {
    const r = bedRect(bed);
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return bed;
  }
  return null;
}

function soilColor(moisture) {
  const dry = [150, 102, 62];
  const wet = [88, 54, 30];
  const mix = dry.map((v, i) => Math.round(v + (wet[i] - v) * moisture));
  return 'rgb(' + mix.join(',') + ')';
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(size / 2, 0, size / 2, size / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCrop(ctx, bed, rect, tick) {
  const stage = stageOf(bed);
  if (stage < 0) return;
  const crop = CROPS[bed.crop];
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + rect.h - 26;
  const sway = Math.sin(tick / 600 + bed.col * 2 + bed.row) * 2;
  if (stage === 0) {
    ctx.fillStyle = '#e8dcc0';
    for (const dx of [-22, 0, 22]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, baseY, 5, 3.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const stemH = [0, 16, 34, 52, 58][stage];
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - stemH / 2, cx + sway * 1.6, baseY - stemH);
  ctx.stroke();
  const topX = cx + sway * 1.6;
  const topY = baseY - stemH;
  drawLeaf(ctx, cx, baseY - stemH * 0.45, 22 + stage * 4, -0.5, crop.leaf);
  drawLeaf(ctx, cx, baseY - stemH * 0.6, 20 + stage * 4, Math.PI + 0.5, crop.leaf);
  if (stage >= 2) drawLeaf(ctx, topX, topY + 6, 18 + stage * 3, -0.9, crop.leaf);
  if (stage === 3) {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(topX, topY - 4, 7, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 4) {
    ctx.fillStyle = crop.color;
    for (const [dx, dy, r] of [[-14, -2, 11], [12, -8, 13], [0, -18, 10]]) {
      ctx.beginPath();
      ctx.arc(topX + dx, topY + dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.beginPath();
      ctx.arc(topX + dx - r / 3, topY + dy - r / 3, r / 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.color;
    }
  }
}

export function drawBed(ctx, bed, tick, hovered) {
  const r = bedRect(bed);
  ctx.fillStyle = '#6d4426';
  ctx.fillRect(r.x - 6, r.y - 6, r.w + 12, r.h + 12);
  ctx.fillStyle = soilColor(bed.moisture);
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = 'rgba(0,0,0,.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * i);
    ctx.stroke();
  }
  if (bed.moisture >= 0.35) {
    ctx.fillStyle = 'rgba(90,160,220,.35)';
    ctx.fillRect(r.x, r.y + r.h - 10, r.w * bed.moisture, 5);
  }
  drawCrop(ctx, bed, r, tick);
  if (isRipe(bed)) {
    ctx.fillStyle = '#ffd970';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ RIPE ★', r.x + r.w / 2, r.y + r.h - 8);
  }
  if (bed.sparkle > 0) {
    ctx.fillStyle = 'rgba(255,240,170,' + (bed.sparkle * 0.8).toFixed(2) + ')';
    for (let i = 0; i < 5; i++) {
      const sx = r.x + 18 + ((i * 37 + tick / 9) % (r.w - 30));
      const sy = r.y + 14 + ((i * 23) % (r.h - 28));
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    bed.sparkle = Math.max(0, bed.sparkle - 0.02);
  }
  if (hovered) {
    ctx.strokeStyle = '#fff6c9';
    ctx.lineWidth = 4;
    ctx.strokeRect(r.x - 8, r.y - 8, r.w + 16, r.h + 16);
  }
}

export function drawWateringCan(ctx, x, y, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt || 0);
  ctx.fillStyle = '#3f7fbf';
  ctx.fillRect(-13, -8, 26, 18);
  ctx.fillStyle = '#356da6';
  ctx.fillRect(-13, -13, 26, 6);
  ctx.strokeStyle = '#356da6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(13, 2);
  ctx.lineTo(26, -6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-13, -4);
  ctx.quadraticCurveTo(-24, 2, -13, 8);
  ctx.stroke();
  ctx.restore();
}

export function drawGardener(ctx, state, tick) {
  const g = state.gardener;
  const bob = Math.abs(Math.sin(g.walk)) * 3;
  const x = g.x;
  const y = g.y - bob;
  ctx.fillStyle = 'rgba(0,0,0,.2)';
  ctx.beginPath();
  ctx.ellipse(x, g.y + 26, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5b4a8a';
  ctx.fillRect(x - 9, y + 8, 18, 16);
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(x, y - 4, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c98a1b';
  ctx.fillRect(x - 13, y - 14, 26, 5);
  ctx.fillRect(x - 8, y - 20, 16, 7);
  const handX = x + g.face * 16;
  const handY = y + 10;
  if (state.tool === 'water') {
    drawWateringCan(ctx, handX, handY, g.face * 0.25);
  } else if (state.tool === 'harvest') {
    ctx.fillStyle = '#b5522d';
    ctx.fillRect(handX - 6, handY - 4, 13, 10);
  } else {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(handX - 6, handY - 5, 12, 11);
    ctx.fillStyle = CROPS[state.seedChoice].color;
    ctx.beginPath();
    ctx.arc(handX, handY, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawGarden(ctx, state, tick, hoverBed) {
  const season = SEASONS[seasonOfDay(state.day).index];
  const weather = weatherForDay(state.day);
  ctx.fillStyle = season.tint;
  ctx.fillRect(0, 0, 780, 560);
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  for (let i = 0; i < 26; i++) {
    const gx = (i * 97) % 780;
    const gy = (i * 61) % 560;
    ctx.fillRect(gx, gy, 22, 3);
  }
  ctx.fillStyle = '#35582a';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Emberwick Rows — ' + season.name, 24, 36);
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText(season.note + '  ·  Weather: ' + weather + (weather === 'rain' ? ' (beds soak tonight)' : ''), 24, 58);
  ctx.font = '12px Georgia, serif';
  ctx.fillText('Blue bar = damp soil. Crops grow overnight only when damp.', 24, 76);
  for (const bed of state.beds) drawBed(ctx, bed, tick, bed === hoverBed);
  drawGardener(ctx, state, tick);
  if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(70,130,200,.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = (i * 53 + tick / 4) % 780;
      const ry = (i * 37 + tick / 2) % 560;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 3, ry + 10);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(36,48,32,.85)';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('Beds ' + (BED_COLS * BED_ROWS) + ' · Click a bed or press E beside it', 24, 545);
}
