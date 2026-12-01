// Kebun Senja: mouse and keyboard — the player's hands. One file, one job: turn
// clicks and keys into garden moves. It never draws and never owns the rules; it
// asks state.js to change the garden and audio.js to answer the player.

import {
  COLS,
  CROPS,
  GARDEN_X,
  GARDEN_Y,
  PLOT_H,
  PLOT_W,
  ROWS,
} from './config.js';
import {
  TOOL_CAN,
  TOOL_COMPOST,
  TOOL_HAND,
  buyCompost,
  buySeed,
  compostPlot,
  endDay,
  harvestPlot,
  plantSeed,
  sellHarvest,
  setMessage,
  waterPlot,
} from './state.js';
import {
  soundCoins,
  soundEndDay,
  soundError,
  soundHarvest,
  soundPlant,
  soundWater,
  toggleMute,
  unlockAudio,
} from './audio.js';

// The pitch between beds: a plot plus its little path of grass.
export const PLOT_PITCH_X = 126;
export const PLOT_PITCH_Y = 140;

// Shared hit boxes, so input and render always agree where a button is.
export const END_DAY_RECT = { x: 1040, y: 744, w: 216, h: 44 };
export const RESTART_RECT = { x: 540, y: 470, w: 200, h: 48 };
export const MUTE_RECT = { x: 1236, y: 18, w: 32, h: 32 };
export const TOOLBELT = { x: 8, y: 96, w: 152, h: 56, gap: 6 };
export const SHOP = { x: 940, y: 530, w: 332, h: 28, gap: 3 };
export const HARVEST_ROWS = { x: 940, y: 330, w: 332, h: 26, gap: 3 };
export const COMPOST_BUY_RECT = { x: 940, y: 716, w: 332, h: 26 };

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function plotAt(x, y) {
  const col = Math.floor((x - GARDEN_X) / PLOT_PITCH_X);
  const row = Math.floor((y - GARDEN_Y) / PLOT_PITCH_Y);
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return -1;
  const px = GARDEN_X + col * PLOT_PITCH_X;
  const py = GARDEN_Y + row * PLOT_PITCH_Y;
  if (x > px + PLOT_W || y > py + PLOT_H) return -1;
  return row * COLS + col;
}

function plotCentre(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: GARDEN_X + col * PLOT_PITCH_X + PLOT_W / 2,
    y: GARDEN_Y + row * PLOT_PITCH_Y + PLOT_H / 2,
  };
}

/**
 * Wire the canvas to the garden. `fx` is the little effects board main.js owns:
 * burst(x, y, colour, count) for particles and floatText(x, y, text, colour).
 * Returns the live pointer, which render.js draws the watering can at.
 */
export function attachInput(canvas, state, fx) {
  const pointer = { x: -100, y: -100, inside: false, plot: -1 };

  function applyTool(index) {
    const centre = plotCentre(index);
    const plot = state.plots[index];
    if (state.tool === TOOL_CAN) {
      if (waterPlot(state, index)) {
        soundWater();
        fx.burst(centre.x, centre.y - 20, '#6ec6ff', 14);
      } else soundError();
    } else if (state.tool === TOOL_HAND) {
      if (plot && plot.crop && plot.ready) {
        const cropName = plot.crop;
        if (harvestPlot(state, index)) {
          soundHarvest();
          fx.burst(centre.x, centre.y - 10, '#ffd94d', 16);
          fx.floatText(centre.x, centre.y - 40, 'Panen!', '#2e7d32');
        }
      } else if (plot && plot.crop) {
        harvestPlot(state, index);
        soundError();
      } else {
        setMessage(state, 'Tidak ada yang bisa dipanen di sini. Pilih benih untuk menanam.', 'bad');
        soundError();
      }
    } else if (state.tool === TOOL_COMPOST) {
      if (compostPlot(state, index)) {
        soundPlant();
        fx.burst(centre.x, centre.y + 20, '#8d6e63', 10);
      } else soundError();
    }
  }

  function plantAt(index) {
    const centre = plotCentre(index);
    if (plantSeed(state, index)) {
      soundPlant();
      fx.burst(centre.x, centre.y, '#7ec850', 8);
    } else soundError();
  }

  function clickAt(x, y) {
    unlockAudio();
    if (state.over) {
      if (inside(RESTART_RECT, x, y)) return 'restart';
      return null;
    }
    if (inside(END_DAY_RECT, x, y)) {
      if (endDay(state)) soundEndDay();
      return null;
    }
    if (inside(MUTE_RECT, x, y)) {
      const nowMuted = toggleMute();
      setMessage(state, nowMuted ? 'Suara dimatikan (M untuk menyalakan).' : 'Suara dinyalakan.', 'info');
      return null;
    }
    // Toolbelt: rows 0..5 are seeds, rows 6..8 are the can, the hand and compost.
    for (let i = 0; i < CROPS.length + 3; i += 1) {
      const rect = { x: TOOLBELT.x, y: TOOLBELT.y + i * (TOOLBELT.h + TOOLBELT.gap), w: TOOLBELT.w, h: TOOLBELT.h };
      if (!inside(rect, x, y)) continue;
      if (i < CROPS.length) {
        state.selectedSeed = CROPS[i].id;
        state.tool = 'seed';
        setMessage(state, `Benih ${CROPS[i].name} dipilih. Klik bedeng kosong untuk menanam.`, 'info');
      } else if (i === CROPS.length) {
        state.tool = TOOL_CAN;
        setMessage(state, 'Gayung di tangan. Klik tanaman untuk menyiram.', 'info');
      } else if (i === CROPS.length + 1) {
        state.tool = TOOL_HAND;
        setMessage(state, 'Tangan panen siap. Klik tanaman yang sudah berbuah.', 'info');
      } else {
        state.tool = TOOL_COMPOST;
        setMessage(state, 'Kompos dipilih. Klik bedeng yang tanahnya lelah.', 'info');
      }
      return null;
    }
    // Seed shop: the little + buys one seed of that row's crop.
    for (let i = 0; i < CROPS.length; i += 1) {
      const rect = { x: SHOP.x, y: SHOP.y + i * (SHOP.h + SHOP.gap), w: SHOP.w, h: SHOP.h };
      if (!inside(rect, x, y)) continue;
      const plus = { x: SHOP.x + SHOP.w - 34, y: rect.y + 4, w: 28, h: 26 };
      if (inside(plus, x, y)) {
        if (buySeed(state, CROPS[i].id)) soundCoins();
        else soundError();
      } else {
        state.selectedSeed = CROPS[i].id;
        state.tool = 'seed';
        setMessage(state, `Benih ${CROPS[i].name} dipilih. Klik bedeng kosong untuk menanam.`, 'info');
      }
      return null;
    }
    // Harvest basket: click a row to sell one of that crop.
    for (let i = 0; i < CROPS.length; i += 1) {
      const rect = { x: HARVEST_ROWS.x, y: HARVEST_ROWS.y + i * (HARVEST_ROWS.h + HARVEST_ROWS.gap), w: HARVEST_ROWS.w, h: HARVEST_ROWS.h };
      if (!inside(rect, x, y)) continue;
      if (sellHarvest(state, CROPS[i].id)) soundCoins();
      else {
        setMessage(state, `Belum ada ${CROPS[i].name} di keranjang panen.`, 'info');
        soundError();
      }
      return null;
    }
    // Compost buy button, under the seed shop.
    const compostBuy = COMPOST_BUY_RECT;
    if (inside(compostBuy, x, y)) {
      if (buyCompost(state)) soundCoins();
      else soundError();
      return null;
    }
    // A bed: the tool in hand decides what the click does.
    const index = plotAt(x, y);
    if (index >= 0) {
      if (state.tool === 'seed') plantAt(index);
      else applyTool(index);
    }
    return null;
  }

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    pointer.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    pointer.inside = true;
    pointer.plot = plotAt(pointer.x, pointer.y);
  });
  canvas.addEventListener('mouseleave', () => {
    pointer.inside = false;
    pointer.plot = -1;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    const action = clickAt(x, y);
    if (action === 'restart') fx.restart();
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '6') {
      const crop = CROPS[Number(key) - 1];
      state.selectedSeed = crop.id;
      state.tool = 'seed';
      setMessage(state, `Benih ${crop.name} dipilih. Klik bedeng kosong untuk menanam.`, 'info');
    } else if (key === 'w') {
      state.tool = TOOL_CAN;
      setMessage(state, 'Gayung di tangan. Klik tanaman untuk menyiram.', 'info');
    } else if (key === 'h') {
      state.tool = TOOL_HAND;
      setMessage(state, 'Tangan panen siap. Klik tanaman yang sudah berbuah.', 'info');
    } else if (key === 'c') {
      state.tool = TOOL_COMPOST;
      setMessage(state, 'Kompos dipilih. Klik bedeng yang tanahnya lelah.', 'info');
    } else if (key === 'e' || key === ' ') {
      event.preventDefault();
      if (!state.over && endDay(state)) soundEndDay();
    } else if (key === 'm') {
      const nowMuted = toggleMute();
      setMessage(state, nowMuted ? 'Suara dimatikan.' : 'Suara dinyalakan.', 'info');
    } else if (key === 'r' && state.over) {
      fx.restart();
    }
    unlockAudio();
  });

  return pointer;
}
