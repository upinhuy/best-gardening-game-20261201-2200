// Kebun Senja: the garden's state and its rules — planting, watering, harvesting,
// compost, the shop, and the overnight step that carries water and soil between days.
// One file, one job: what the game IS and how it changes. Nothing here draws or listens.

import {
  COLS,
  COMPOST_PRICE,
  CROP_BY_ID,
  CROPS,
  DAYS_PER_SEASON,
  GOAL_COINS,
  ROWS,
  SEASONS,
  START_COINS,
  TOTAL_DAYS,
  growthRate,
  seasonBonus,
  seasonOf,
} from './config.js';

export const TOOL_CAN = 'can';
export const TOOL_HAND = 'hand';
export const TOOL_COMPOST = 'compost';

function emptyPlot() {
  return { crop: null, growth: 0, water: 0, fertility: 1, ready: false, yield: 0 };
}

/** A fresh garden: some coins, a starter handful of seeds, empty beds. */
export function createState() {
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i += 1) plots.push(emptyPlot());
  const seeds = {};
  const harvest = {};
  for (const crop of CROPS) {
    seeds[crop.id] = 0;
    harvest[crop.id] = 0;
  }
  seeds.bayam = 4;
  seeds.wortel = 3;
  seeds.tomat = 2;
  return {
    day: 1,
    coins: START_COINS,
    compost: 3,
    seeds,
    harvest,
    plots,
    tool: TOOL_CAN,
    selectedSeed: 'bayam',
    message: 'Selamat datang di Kebun Senja! Pilih benih, klik bedeng untuk menanam, lalu siram.',
    messageKind: 'info',
    over: false,
    won: false,
    dayLog: [],
  };
}

export function plotIndex(col, row) {
  return row * COLS + col;
}

export function setMessage(state, text, kind = 'info') {
  state.message = text;
  state.messageKind = kind;
}

function seasonDayLabel(state) {
  const season = seasonOf(state.day);
  const inSeason = ((state.day - 1) % DAYS_PER_SEASON) + 1;
  return `Hari ${state.day}/${TOTAL_DAYS} · ${season.long} · hari ke-${inSeason} dari ${DAYS_PER_SEASON}`;
}

/** Plant the selected seed on an empty, fertile-enough bed. */
export function plantSeed(state, index) {
  const plot = state.plots[index];
  const cropId = state.selectedSeed;
  const crop = CROP_BY_ID[cropId];
  if (state.over) return false;
  if (!plot || plot.crop) {
    setMessage(state, 'Bedeng itu sudah ditanami. Pilih bedeng kosong.', 'bad');
    return false;
  }
  if (plot.fertility < 0.25) {
    setMessage(state, 'Tanah ini lelah. Beri kompos dulu (C) sebelum menanam.', 'bad');
    return false;
  }
  if (state.seeds[cropId] <= 0) {
    setMessage(state, `Benih ${crop.name} habis. Beli di toko benih (klik + di panel kanan).`, 'bad');
    return false;
  }
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.water = 0.35;
  plot.ready = false;
  plot.yield = 0;
  setMessage(state, `${crop.name} ditanam. Siram dengan gayung agar tumbuh.`, 'good');
  return true;
}

/** Soak a bed: water is what lets a crop grow overnight, and it carries to tomorrow. */
export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (state.over) return false;
  if (!plot || !plot.crop) {
    setMessage(state, 'Tidak ada tanaman di sini. Tanam benih dulu.', 'bad');
    return false;
  }
  if (plot.water >= 0.99) {
    setMessage(state, 'Bedeng ini sudah basah kuyup.', 'info');
    return false;
  }
  plot.water = 1;
  setMessage(state, `Disiram! ${CROP_BY_ID[plot.crop].name} akan tumbuh semalam.`, 'good');
  return true;
}

/** Pick a ripe crop: coins in, soil tired out, and a regrowing crop fruits again. */
export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (state.over) return false;
  if (!plot || !plot.crop) {
    setMessage(state, 'Tidak ada yang bisa dipanen di sini.', 'bad');
    return false;
  }
  if (!plot.ready) {
    const crop = CROP_BY_ID[plot.crop];
    setMessage(state, `${crop.name} belum siap — tunggu ${Math.ceil((1 - plot.growth) * crop.days)} hari lagi, dan siram tiap hari.`, 'info');
    return false;
  }
  const crop = CROP_BY_ID[plot.crop];
  const amount = plot.yield;
  const earned = amount * crop.sellPrice;
  state.coins += earned;
  state.harvest[plot.crop] += amount;
  state.dayLog.push(`Hari ${state.day}: panen ${amount} ${crop.name} (+${earned} koin)`);
  plot.fertility = Math.max(0, plot.fertility - 0.25);
  if (crop.regrows) {
    plot.growth = 0.5;
    plot.ready = false;
    plot.yield = 0;
    plot.water = 0.4;
    setMessage(state, `Panen ${amount} ${crop.name} (+${earned} koin)! Stroberi akan berbuah lagi — siram terus.`, 'good');
  } else {
    plot.crop = null;
    plot.growth = 0;
    plot.ready = false;
    plot.yield = 0;
    setMessage(state, `Panen ${amount} ${crop.name} (+${earned} koin)! Bedeng kosong lagi.`, 'good');
  }
  return true;
}

/** Spread compost: restores a bed's fertility so it can be planted again. */
export function compostPlot(state, index) {
  const plot = state.plots[index];
  if (state.over) return false;
  if (!plot) return false;
  if (state.compost <= 0) {
    setMessage(state, 'Kompos habis. Beli kompos di toko (3 koin).', 'bad');
    return false;
  }
  if (plot.fertility >= 0.99) {
    setMessage(state, 'Tanah ini sudah subur.', 'info');
    return false;
  }
  state.compost -= 1;
  plot.fertility = Math.min(1, plot.fertility + 0.5);
  setMessage(state, 'Kompos ditebar. Tanah pulih dan siap ditanami.', 'good');
  return true;
}

/** Buy one seed of a crop from the seed shop. */
export function buySeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (state.over) return false;
  if (state.coins < crop.seedPrice) {
    setMessage(state, `Koin kurang untuk benih ${crop.name} (${crop.seedPrice} koin). Panen dulu!`, 'bad');
    return false;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  setMessage(state, `Beli 1 benih ${crop.name} (${crop.seedPrice} koin).`, 'good');
  return true;
}

/** Buy one bag of compost. */
export function buyCompost(state) {
  if (state.over) return false;
  if (state.coins < COMPOST_PRICE) {
    setMessage(state, `Koin kurang untuk kompos (${COMPOST_PRICE} koin).`, 'bad');
    return false;
  }
  state.coins -= COMPOST_PRICE;
  state.compost += 1;
  setMessage(state, `Beli 1 kompos (${COMPOST_PRICE} koin).`, 'good');
  return true;
}

/** Sell one harvested crop straight from the harvest basket. */
export function sellHarvest(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (state.harvest[cropId] <= 0) return false;
  state.harvest[cropId] -= 1;
  state.coins += crop.sellPrice;
  setMessage(state, `Jual 1 ${crop.name} (+${crop.sellPrice} koin).`, 'good');
  return true;
}

/**
 * End the day: every watered crop grows overnight (faster in its bonus season, half
 * as fast in winter), water dries a little, and the calendar moves on. The day ends
 * cleanly — nothing is left half-applied — and the goal is checked at the last day.
 */
export function endDay(state) {
  if (state.over) return false;
  let grown = 0;
  let thirsty = 0;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    const crop = CROP_BY_ID[plot.crop];
    if (plot.water >= 0.25) {
      const before = plot.growth;
      plot.growth = Math.min(1, plot.growth + growthRate(plot.crop, state.day) / crop.days);
      // Sixths and fifths never land exactly on 1 in binary: snap a hair's width
      // from ripe, or a crop would sit at "100%" forever and never be pickable.
      if (1 - plot.growth < 1e-9) plot.growth = 1;
      if (plot.growth > before) grown += 1;
      if (plot.growth >= 1 && !plot.ready) {
        plot.ready = true;
        plot.yield = seasonBonus(plot.crop, state.day) ? 2 : 1;
      }
    } else {
      thirsty += 1;
    }
    plot.water = Math.max(0, plot.water - 0.5);
  }
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.won = state.coins >= GOAL_COINS;
    setMessage(
      state,
      state.won
        ? `PANEN RAYA! ${state.coins} koin — target ${GOAL_COINS} tercapai. Kebun Senja makmur!`
        : `Musim berakhir dengan ${state.coins} koin (target ${GOAL_COINS}). Coba lagi — tanam yang musimnya beri bonus!`,
      state.won ? 'good' : 'bad',
    );
    return true;
  }
  const season = seasonOf(state.day);
  const isNewSeason = (state.day - 1) % DAYS_PER_SEASON === 0;
  setMessage(
    state,
    `${seasonDayLabel(state)} — ${grown} tanaman tumbuh semalam${thirsty ? `, ${thirsty} tanaman kehausan (siram!)` : ''}.${isNewSeason ? ` Musim ${season.name} tiba: ${season.bonusText.toLowerCase()}.` : ''}`,
    grown > 0 ? 'good' : 'info',
  );
  return true;
}

/** Counts the player reads at a glance: planted, ripe, watered, and the goal's progress. */
export function gardenSummary(state) {
  let planted = 0;
  let ready = 0;
  let watered = 0;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    planted += 1;
    if (plot.ready) ready += 1;
    if (plot.water >= 0.25) watered += 1;
  }
  return {
    planted,
    ready,
    watered,
    empty: COLS * ROWS - planted,
    season: seasonOf(state.day),
    seasons: SEASONS,
    goalReached: state.coins >= GOAL_COINS,
  };
}
