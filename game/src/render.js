// Kebun Senja: everything the eye sees, drawn with plain canvas paths — no images,
// no fonts from the network, just the garden's own palette. One file, one job: the
// picture. It reads state.js and never changes it.

import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  COLS,
  CROPS,
  CROP_BY_ID,
  DAYS_PER_SEASON,
  GARDEN_X,
  GARDEN_Y,
  GOAL_COINS,
  PLOT_H,
  PLOT_W,
  ROWS,
  SEASONS,
  TOTAL_DAYS,
  dayInSeason,
  seasonOf,
} from './config.js';
import { COMPOST_BUY_RECT, END_DAY_RECT, HARVEST_ROWS, MUTE_RECT, PLOT_PITCH_X, PLOT_PITCH_Y, RESTART_RECT, SHOP, TOOLBELT } from './input.js';
import { gardenSummary } from './state.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/** The sky and the lawn the beds sit on, tinted by the season. */
function drawSky(ctx, state) {
  const season = seasonOf(state.day);
  const sky = ctx.createLinearGradient(0, 0, 0, 240);
  sky.addColorStop(0, season.skyTop);
  sky.addColorStop(1, season.sky);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // A low sun and a few drifting clouds, drawn, never loaded.
  ctx.fillStyle = 'rgba(255, 244, 180, 0.9)';
  ctx.beginPath();
  ctx.arc(1180, 44, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (const [cx, cy, s] of [[220, 44, 1], [520, 30, 0.7], [880, 52, 0.85]]) {
    ellipse(ctx, cx, cy, 34 * s, 12 * s, 'rgba(255,255,255,0.75)');
    ellipse(ctx, cx + 22 * s, cy + 4, 24 * s, 10 * s, 'rgba(255,255,255,0.75)');
  }
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 84, CANVAS_WIDTH, CANVAS_HEIGHT - 84);
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 40; i += 1) {
    ctx.fillRect((i * 173) % CANVAS_WIDTH, 700 + ((i * 47) % 80), 3, 3);
  }
}

/** The top bar: the game's name, the coins, the goal and the day — always on screen. */
function drawHeader(ctx, state) {
  ctx.fillStyle = 'rgba(46, 80, 32, 0.92)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 72);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(34, 36, 16, 0, Math.PI * 2);
  ctx.fill();
  leaf(ctx, 34, 30, 22, -0.5, '#7ec850');
  leaf(ctx, 34, 30, 22, 0.6, '#5aa838');
  text(ctx, 'KEBUN SENJA', 58, 34, 30, '#fff8e1');
  text(ctx, 'Simulasi berkebun musiman — tanam, siram, panen', 58, 58, 14, '#cfe8b8', 'normal');
  // Coins.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(560, 36, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('K', 560, 42);
  text(ctx, `${state.coins} koin`, 582, 43, 22, '#fff8e1');
  const goalPct = Math.min(1, state.coins / GOAL_COINS);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 700, 26, 150, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, 700, 26, 150 * goalPct, 14, 7);
  ctx.fill();
  text(ctx, `Target ${GOAL_COINS}`, 700, 58, 13, '#cfe8b8', 'normal');
  // Day and season, big enough to read at a glance.
  const season = seasonOf(state.day);
  text(ctx, `Hari ${state.day}/${TOTAL_DAYS}`, 900, 34, 22, '#fff8e1');
  text(ctx, `${season.long} · hari ke-${dayInSeason(state.day)}`, 900, 58, 14, '#cfe8b8', 'normal');
  // Mute.
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, MUTE_RECT.x, MUTE_RECT.y, MUTE_RECT.w, MUTE_RECT.h, 8);
  ctx.fill();
  text(ctx, '♪', MUTE_RECT.x + 16, MUTE_RECT.y + 23, 18, '#fff8e1', 'bold', 'center');
}

/** A little watering can, drawn from paths, at (x, y) and a given size. */
function drawCan(ctx, x, y, s, tilt = -0.15) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  ctx.fillStyle = '#3f8fd2';
  ctx.beginPath();
  ctx.moveTo(-14, -8);
  ctx.lineTo(10, -8);
  ctx.lineTo(14, 12);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f6ea8';
  ctx.fillRect(-16, -10, 30, 5);
  ctx.strokeStyle = '#2f6ea8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(10, -4);
  ctx.quadraticCurveTo(24, -10, 26, 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-14, -2);
  ctx.quadraticCurveTo(-26, -6, -24, 6);
  ctx.stroke();
  ctx.fillStyle = '#7ec8ff';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(28 + i * 3, 6 + i * 5, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The belt on the left: six seeds, then the can, the hand and the compost. */
function drawToolbelt(ctx, state) {
  text(ctx, 'ALAT & BENIH', 12, 90, 15, '#2e501f');
  const rows = [...CROPS.map((crop) => ({ kind: 'seed', crop })), { kind: 'can' }, { kind: 'hand' }, { kind: 'compost' }];
  rows.forEach((row, i) => {
    const y = TOOLBELT.y + i * (TOOLBELT.h + TOOLBELT.gap);
    const selected =
      (row.kind === 'seed' && state.tool === 'seed' && state.selectedSeed === row.crop.id) ||
      (row.kind === 'can' && state.tool === 'can') ||
      (row.kind === 'hand' && state.tool === 'hand') ||
      (row.kind === 'compost' && state.tool === 'compost');
    ctx.fillStyle = selected ? '#fff3c4' : 'rgba(255, 250, 235, 0.94)';
    roundRect(ctx, TOOLBELT.x, y, TOOLBELT.w, TOOLBELT.h, 10);
    ctx.fill();
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeStyle = selected ? '#e8a100' : '#8a6d3b';
    ctx.stroke();
    if (row.kind === 'seed') {
      const crop = row.crop;
      ellipse(ctx, TOOLBELT.x + 26, y + 28, 14, 14, crop.fruitColor);
      leaf(ctx, TOOLBELT.x + 26, y + 16, 14, -0.4, crop.leaf);
      text(ctx, crop.name, TOOLBELT.x + 48, y + 24, 16, '#3a2a12');
      text(ctx, `x${state.seeds[crop.id]} · ${crop.days} hari`, TOOLBELT.x + 48, y + 44, 12, '#6d5a33', 'normal');
      text(ctx, `${i + 1}`, TOOLBELT.x + TOOLBELT.w - 12, y + 18, 12, '#a08a5a', 'bold', 'right');
    } else if (row.kind === 'can') {
      drawCan(ctx, TOOLBELT.x + 20, y + 28, 0.75);
      text(ctx, 'Gayung Siram', TOOLBELT.x + 48, y + 24, 16, '#3a2a12');
      text(ctx, state.tool === 'can' ? '★ DI TANGAN' : 'tekan W', TOOLBELT.x + 48, y + 44, 12, state.tool === 'can' ? '#b8860b' : '#6d5a33');
    } else if (row.kind === 'hand') {
      text(ctx, '✋', TOOLBELT.x + 26, y + 38, 24, '#8d6e63', 'bold', 'center');
      text(ctx, 'Tangan Panen', TOOLBELT.x + 48, y + 24, 16, '#3a2a12');
      text(ctx, 'tekan H', TOOLBELT.x + 48, y + 44, 12, '#6d5a33');
    } else {
      ellipse(ctx, TOOLBELT.x + 26, y + 28, 13, 11, '#8d6e63');
      text(ctx, 'Kompos', TOOLBELT.x + 48, y + 24, 16, '#3a2a12');
      text(ctx, `x${state.compost} · tekan C`, TOOLBELT.x + 48, y + 44, 12, '#6d5a33');
    }
  });
  // Controls, small and out of the beds' way.
  ctx.fillStyle = 'rgba(255, 250, 235, 0.9)';
  roundRect(ctx, 8, 660, 152, 80, 10);
  ctx.fill();
  text(ctx, '1–6 benih · W gayung', 16, 684, 12, '#5a4a22', 'normal');
  text(ctx, 'H panen · C kompos', 16, 702, 12, '#5a4a22', 'normal');
  text(ctx, 'E akhiri hari · M suara', 16, 720, 12, '#5a4a22', 'normal');
  text(ctx, 'Klik keranjang = jual', 16, 736, 12, '#5a4a22', 'normal');
}

/** One crop at one stage of its life, drawn from paths so every stage reads. */
function drawPlant(ctx, crop, stage, cx, baseY, s) {
  const leafColor = crop.leaf;
  const dark = crop.leafDark;
  if (stage === 0) {
    leaf(ctx, cx - 4, baseY - 6, 12 * s, -0.5, leafColor);
    leaf(ctx, cx + 4, baseY - 6, 12 * s, 0.5, dark);
    return;
  }
  if (stage === 1) {
    leaf(ctx, cx - 8, baseY - 8, 18 * s, -0.7, leafColor);
    leaf(ctx, cx + 8, baseY - 8, 18 * s, 0.7, dark);
    leaf(ctx, cx, baseY - 14, 20 * s, 0, leafColor);
    return;
  }
  // Stage 2: a bushy plant with buds; stage 3: the fruit shows.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - 26 * s);
  ctx.stroke();
  leaf(ctx, cx - 12, baseY - 16, 22 * s, -0.8, leafColor);
  leaf(ctx, cx + 12, baseY - 16, 22 * s, 0.8, dark);
  leaf(ctx, cx, baseY - 26, 22 * s, -0.2, leafColor);
  leaf(ctx, cx - 6, baseY - 30, 16 * s, -1.1, dark);
  leaf(ctx, cx + 6, baseY - 30, 16 * s, 1.1, leafColor);
  if (crop.shape === 'pumpkin') {
    if (stage === 3) {
      ellipse(ctx, cx, baseY - 6, 26 * s, 19 * s, crop.fruitColor);
      ctx.strokeStyle = '#d97e0e';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 8, baseY - 22 * s);
      ctx.quadraticCurveTo(cx - 10, baseY, cx - 8, baseY + 10 * s);
      ctx.moveTo(cx + 8, baseY - 22 * s);
      ctx.quadraticCurveTo(cx + 10, baseY, cx + 8, baseY + 10 * s);
      ctx.stroke();
    } else {
      ellipse(ctx, cx, baseY - 4, 10 * s, 8 * s, '#ffd25e');
    }
    return;
  }
  if (crop.shape === 'root') {
    if (stage === 3) {
      ctx.fillStyle = crop.fruitColor;
      ctx.beginPath();
      ctx.moveTo(cx - 8, baseY - 2);
      ctx.lineTo(cx + 8, baseY - 2);
      ctx.lineTo(cx, baseY + 14 * s);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  if (stage === 2) {
    ellipse(ctx, cx - 10, baseY - 30, 4 * s, 4 * s, '#fff');
    ellipse(ctx, cx + 10, baseY - 34, 4 * s, 4 * s, '#fff');
    ellipse(ctx, cx, baseY - 38, 4 * s, 4 * s, '#ffe9f2');
    return;
  }
  // Stage 3 fruit, by shape.
  if (crop.shape === 'chili') {
    for (const [dx, dy, a] of [[-12, -26, 0.5], [2, -32, -0.3], [12, -24, 0.9]]) {
      ctx.save();
      ctx.translate(cx + dx, baseY + dy);
      ctx.rotate(a);
      ctx.fillStyle = crop.fruitColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, 4 * s, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (crop.shape === 'berry') {
    for (const [dx, dy] of [[-12, -24], [4, -30], [12, -22]]) {
      ctx.fillStyle = crop.fruitColor;
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, 6 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7ec850';
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy - 5 * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (const [dx, dy, r] of [[-13, -26, 8], [5, -32, 9], [13, -24, 7]]) {
      ctx.fillStyle = crop.fruitColor;
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, r * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(cx + dx - 2, baseY + dy - 2, r * 0.35 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The beds: 24 plots of soil, each with its crop, its water and its tiredness. */
function drawGarden(ctx, state, pointer) {
  const season = seasonOf(state.day);
  ctx.fillStyle = 'rgba(60, 90, 40, 0.35)';
  roundRect(ctx, 168, 96, 764, 580, 16);
  ctx.fill();
  text(ctx, 'BEDENG KEBUN', 184, 92, 14, '#f5f0dc');
  const summary = gardenSummary(state);
  text(ctx, `${summary.planted} ditanam · ${summary.ready} siap panen · ${summary.watered} tersiram`, 640, 92, 13, '#f5f0dc', 'normal', 'right');
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const index = row * COLS + col;
      const plot = state.plots[index];
      const x = GARDEN_X + col * PLOT_PITCH_X;
      const y = GARDEN_Y + row * PLOT_PITCH_Y;
      const cx = x + PLOT_W / 2;
      const hovered = pointer.plot === index;
      // Soil.
      ctx.fillStyle = plot.water >= 0.25 ? '#6b4226' : season.soil;
      roundRect(ctx, x, y, PLOT_W, PLOT_H, 12);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ellipse(ctx, cx, y + PLOT_H - 16, PLOT_W / 2 - 8, 12, 'rgba(0,0,0,0.18)');
      if (plot.water < 0.25 && plot.crop) {
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 16, y + PLOT_H - 34);
        ctx.lineTo(x + 30, y + PLOT_H - 22);
        ctx.moveTo(x + 84, y + PLOT_H - 30);
        ctx.lineTo(x + 96, y + PLOT_H - 18);
        ctx.stroke();
        text(ctx, 'HAUS!', x + PLOT_W - 8, y + 20, 13, '#ffe9a8', 'bold', 'right');
      }
      if (plot.crop) {
        const crop = CROP_BY_ID[plot.crop];
        const stage = plot.growth < 0.33 ? 0 : plot.growth < 0.66 ? 1 : plot.growth < 0.95 ? 2 : 3;
        drawPlant(ctx, crop, stage, cx, y + PLOT_H - 26, 1);
        text(ctx, crop.name, cx, y + 18, 13, '#fff8e1', 'bold', 'center');
        if (plot.ready) {
          ctx.fillStyle = '#ffd94d';
          roundRect(ctx, x + 14, y + 24, PLOT_W - 28, 20, 9);
          ctx.fill();
          text(ctx, 'SIAP PANEN!', cx, y + 39, 12, '#5a3d00', 'bold', 'center');
          ctx.fillStyle = 'rgba(255, 217, 77, 0.9)';
          for (const [sx, sy] of [[x + 10, y + 50], [x + PLOT_W - 10, y + 60], [x + 20, y + 90]]) {
            ctx.beginPath();
            ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          const pct = Math.round(plot.growth * 100);
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          roundRect(ctx, x + 14, y + PLOT_H - 12, PLOT_W - 28, 7, 3);
          ctx.fill();
          ctx.fillStyle = '#7ec850';
          roundRect(ctx, x + 14, y + PLOT_H - 12, (PLOT_W - 28) * plot.growth, 7, 3);
          ctx.fill();
          text(ctx, `${pct}%`, cx, y + PLOT_H - 16, 11, '#fff8e1', 'normal', 'center');
        }
      } else {
        text(ctx, '— kosong —', cx, y + 62, 13, 'rgba(255,248,225,0.65)', 'normal', 'center');
        text(ctx, 'klik benih lalu klik sini', cx, y + 80, 11, 'rgba(255,248,225,0.5)', 'normal', 'center');
      }
      // Fertility bar: tired soil is a choice the player can see.
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(x + 8, y + PLOT_H - 4, PLOT_W - 16, 3);
      ctx.fillStyle = plot.fertility > 0.5 ? '#a5d6a7' : plot.fertility > 0.25 ? '#ffcc80' : '#ef9a9a';
      ctx.fillRect(x + 8, y + PLOT_H - 4, (PLOT_W - 16) * plot.fertility, 3);
      if (hovered) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffd94d';
        roundRect(ctx, x - 2, y - 2, PLOT_W + 4, PLOT_H + 4, 13);
        ctx.stroke();
      }
    }
  }
}

/** The season calendar: four seasons, seven days each, today in gold. */
function drawCalendar(ctx, state) {
  const x = 940;
  const y = 84;
  ctx.fillStyle = 'rgba(255, 250, 235, 0.94)';
  roundRect(ctx, x, y, 332, 218, 12);
  ctx.fill();
  text(ctx, 'KALENDER MUSIM', x + 14, y + 24, 16, '#3a2a12');
  SEASONS.forEach((season, si) => {
    const rowY = y + 36 + si * 42;
    const isCurrent = seasonOf(state.day).id === season.id;
    if (isCurrent) {
      ctx.fillStyle = '#fff3c4';
      roundRect(ctx, x + 8, rowY - 4, 316, 38, 8);
      ctx.fill();
    }
    text(ctx, season.name, x + 14, rowY + 20, 14, isCurrent ? '#7a5200' : '#5a4a22');
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const dayNo = si * DAYS_PER_SEASON + d + 1;
      const cellX = x + 78 + d * 35;
      const isToday = dayNo === state.day;
      const isPast = dayNo < state.day;
      ctx.fillStyle = isToday ? '#ffd94d' : isPast ? '#d7cfae' : '#ffffff';
      roundRect(ctx, cellX, rowY, 30, 30, 6);
      ctx.fill();
      ctx.lineWidth = isToday ? 2.5 : 1;
      ctx.strokeStyle = isToday ? '#b8860b' : '#b8a888';
      ctx.stroke();
      text(ctx, `${d + 1}`, cellX + 15, rowY + 21, 13, isToday ? '#5a3d00' : '#5a4a22', 'bold', 'center');
    }
    const bonus = season.bonusCrops.map((id) => CROP_BY_ID[id].name).join(' & ');
    text(ctx, bonus ? `★ ${bonus}` : 'tumbuh ½', x + 78, rowY + 52 - 12, 11, '#8a6d3b', 'normal');
  });
  const season = seasonOf(state.day);
  text(ctx, season.bonusText, x + 14, y + 208, 12, '#6d5a33', 'normal');
}

/** The harvest basket and the seed shop: what the player owns and what it costs. */
function drawRightPanel(ctx, state) {
  text(ctx, 'KERANJANG PANEN — klik untuk jual', 940, 322, 15, '#2e501f');
  CROPS.forEach((crop, i) => {
    const y = HARVEST_ROWS.y + i * (HARVEST_ROWS.h + HARVEST_ROWS.gap);
    ctx.fillStyle = 'rgba(255, 250, 235, 0.94)';
    roundRect(ctx, HARVEST_ROWS.x, y, HARVEST_ROWS.w, HARVEST_ROWS.h, 8);
    ctx.fill();
    ellipse(ctx, HARVEST_ROWS.x + 18, y + HARVEST_ROWS.h / 2, 9, 9, crop.fruitColor);
    text(ctx, crop.name, HARVEST_ROWS.x + 34, y + 18, 13, '#3a2a12');
    text(ctx, `x${state.harvest[crop.id]}`, HARVEST_ROWS.x + 180, y + 18, 13, '#3a2a12', 'bold', 'right');
    text(ctx, `jual ${crop.sellPrice}`, HARVEST_ROWS.x + HARVEST_ROWS.w - 10, y + 18, 12, '#6d5a33', 'normal', 'right');
  });
  text(ctx, 'TOKO BENIH — klik + untuk beli', 940, 522, 15, '#2e501f');
  CROPS.forEach((crop, i) => {
    const y = SHOP.y + i * (SHOP.h + SHOP.gap);
    ctx.fillStyle = 'rgba(255, 250, 235, 0.94)';
    roundRect(ctx, SHOP.x, y, SHOP.w, SHOP.h, 8);
    ctx.fill();
    ellipse(ctx, SHOP.x + 18, y + SHOP.h / 2, 9, 9, crop.fruitColor);
    text(ctx, `${crop.name} — ${crop.blurb}`, SHOP.x + 34, y + 19, 13, '#3a2a12');
    text(ctx, `${crop.seedPrice} koin`, SHOP.x + SHOP.w - 44, y + 19, 12, '#6d5a33', 'normal', 'right');
    ctx.fillStyle = '#7ec850';
    roundRect(ctx, SHOP.x + SHOP.w - 34, y + 3, 28, 22, 7);
    ctx.fill();
    text(ctx, '+', SHOP.x + SHOP.w - 20, y + 20, 17, '#ffffff', 'bold', 'center');
  });
  // Compost, under the shop.
  ctx.fillStyle = 'rgba(255, 250, 235, 0.94)';
  roundRect(ctx, COMPOST_BUY_RECT.x, COMPOST_BUY_RECT.y, COMPOST_BUY_RECT.w, COMPOST_BUY_RECT.h, 8);
  ctx.fill();
  ellipse(ctx, 958, COMPOST_BUY_RECT.y + 13, 10, 8, '#8d6e63');
  text(ctx, `Kompos x${state.compost} — beli 3 koin (klik)`, 974, COMPOST_BUY_RECT.y + 18, 13, '#3a2a12');
}

/** The bottom bar: the garden's message and the button that ends the day. */
function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(46, 80, 32, 0.92)';
  ctx.fillRect(0, 744, CANVAS_WIDTH, 56);
  const color = state.messageKind === 'good' ? '#c8f7a5' : state.messageKind === 'bad' ? '#ffc4b8' : '#fff8e1';
  text(ctx, state.message, 176, 778, 16, color, 'normal');
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, END_DAY_RECT.x, END_DAY_RECT.y, END_DAY_RECT.w, END_DAY_RECT.h, 10);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#b8860b';
  ctx.stroke();
  text(ctx, state.over ? 'Musim Selesai' : '☀ Akhiri Hari  [E]', END_DAY_RECT.x + END_DAY_RECT.w / 2, END_DAY_RECT.y + 29, 18, '#5a3d00', 'bold', 'center');
}

/** The watering can that follows the mouse while it is the tool in hand. */
function drawCursorCan(ctx, state, pointer) {
  if (!pointer.inside || state.over) return;
  if (state.tool === 'can') {
    drawCan(ctx, pointer.x + 6, pointer.y - 6, 1.15);
    if (pointer.plot >= 0) {
      const plot = state.plots[pointer.plot];
      if (plot && plot.crop) {
        ctx.fillStyle = 'rgba(110, 198, 255, 0.8)';
        for (let i = 0; i < 3; i += 1) {
          ctx.beginPath();
          ctx.arc(pointer.x + 26 + i * 6, pointer.y + 18 + i * 7, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else if (state.tool === 'hand') {
    text(ctx, '✋', pointer.x, pointer.y, 22, '#fff', 'bold', 'center');
  }
}

function drawParticles(ctx, particles, floats) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    text(ctx, f.text, f.x, f.y, 18, f.color, 'bold', 'center');
  }
  ctx.globalAlpha = 1;
}

/** The end-of-season screen: the result, the goal, and the day's log. */
function drawEndScreen(ctx, state) {
  ctx.fillStyle = 'rgba(20, 35, 15, 0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, 340, 150, 600, 420, 18);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#e8a100';
  ctx.stroke();
  text(ctx, state.won ? '🌻 PANEN RAYA! 🌻' : 'Musim Berakhir', 640, 210, 36, state.won ? '#2e7d32' : '#8d6e63', 'bold', 'center');
  text(ctx, `Koin akhir: ${state.coins}  ·  Target: ${GOAL_COINS} koin`, 640, 252, 20, '#3a2a12', 'normal', 'center');
  text(
    ctx,
    state.won
      ? 'Kebun Senja makmur! Pilihan musim dan siramanmu membuahkan hasil.'
      : 'Belum sampai target — tanam yang musimnya beri bonus, dan siram tiap hari.',
    640,
    282,
    15,
    '#5a4a22',
    'normal',
    'center',
  );
  text(ctx, 'Catatan panen:', 400, 322, 15, '#3a2a12');
  const log = state.dayLog.slice(-6);
  log.forEach((line, i) => text(ctx, line, 400, 348 + i * 22, 14, '#5a4a22', 'normal'));
  if (log.length === 0) text(ctx, 'Belum ada panen — coba lagi!', 400, 348, 14, '#5a4a22', 'normal');
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, RESTART_RECT.x, RESTART_RECT.y, RESTART_RECT.w, RESTART_RECT.h, 10);
  ctx.fill();
  text(ctx, 'Main Lagi  [R]', RESTART_RECT.x + RESTART_RECT.w / 2, RESTART_RECT.y + 31, 18, '#5a3d00', 'bold', 'center');
}

/** The whole frame, in order: sky, header, belt, beds, calendar, panels, bar, cursor. */
export function render(ctx, state, pointer, particles, floats) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawSky(ctx, state);
  drawHeader(ctx, state);
  drawToolbelt(ctx, state);
  drawGarden(ctx, state, pointer);
  drawCalendar(ctx, state);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state);
  drawParticles(ctx, particles, floats);
  drawCursorCan(ctx, state, pointer);
  if (state.over) drawEndScreen(ctx, state);
}
