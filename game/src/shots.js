// Kebun Senja: the screenshot scenes behind ?shot=start|growth|harvest|autumn.
// Each one plays the real rules forward from a fresh garden — planting, watering
// and ending days through state.js itself — so every frame is what a short game
// really looks like, and the same preset always gives the same frame. No random
// numbers anywhere: the scenes are fixed scripts, not dice.

import { CROP_BY_ID } from './config.js';
import { TOOL_CAN, TOOL_HAND, createState, endDay, harvestPlot, plantSeed, setMessage, waterPlot } from './state.js';

function plant(state, index, cropId) {
  state.selectedSeed = cropId;
  plantSeed(state, index);
}

function water(state, index) {
  waterPlot(state, index);
}

function waterAllPlanted(state) {
  state.plots.forEach((plot, index) => {
    if (plot.crop) waterPlot(state, index);
  });
}

function plantRow(state, day, plan) {
  for (const [index, cropId] of plan) plant(state, index, cropId);
  waterAllPlanted(state);
  void day;
}

/** Day one of spring: the first seeds are in, the can is in hand. */
function stageStart(state) {
  plantRow(state, 1, [
    [0, 'bayam'],
    [1, 'bayam'],
    [2, 'wortel'],
    [3, 'tomat'],
    [6, 'wortel'],
    [7, 'stroberi'],
    [12, 'bayam'],
    [13, 'labu'],
  ]);
  // A couple of beds already sprouting, so the stages read at a glance.
  state.plots[0].growth = 0.5;
  state.plots[2].growth = 0.4;
  state.plots[3].growth = 0.25;
  state.tool = TOOL_CAN;
  state.selectedSeed = 'wortel';
  setMessage(state, 'Hari 1 · Musim Semi — benih ditanam, gayung di tangan. Siram, lalu akhiri hari (E).', 'info');
}

/** Day four: the same beds a few mornings later — sprouts, bushes and buds side by side. */
function stageGrowth(state) {
  plantRow(state, 1, [
    [0, 'bayam'],
    [1, 'bayam'],
    [2, 'wortel'],
    [3, 'tomat'],
    [4, 'cabai'],
    [6, 'wortel'],
    [7, 'stroberi'],
    [8, 'tomat'],
    [12, 'bayam'],
    [13, 'labu'],
    [14, 'cabai'],
    [18, 'stroberi'],
  ]);
  endDay(state);
  waterAllPlanted(state);
  plant(state, 5, 'bayam');
  plant(state, 9, 'wortel');
  waterAllPlanted(state);
  endDay(state);
  waterAllPlanted(state);
  endDay(state);
  waterAllPlanted(state);
  state.tool = TOOL_CAN;
  state.selectedSeed = 'tomat';
  setMessage(state, 'Hari 4 · Musim Semi — bayam hampir siap, tomat dan labu masih muda. Siram yang kehausan!', 'good');
}

/** Day seven: the first harvest — ripe beds, a full basket, coins coming in. */
function stageHarvest(state) {
  plantRow(state, 1, [
    [0, 'bayam'],
    [1, 'bayam'],
    [2, 'wortel'],
    [3, 'tomat'],
    [4, 'cabai'],
    [5, 'stroberi'],
    [6, 'wortel'],
    [7, 'stroberi'],
    [8, 'tomat'],
    [12, 'bayam'],
    [13, 'labu'],
    [14, 'cabai'],
    [18, 'stroberi'],
    [19, 'wortel'],
  ]);
  endDay(state);
  waterAllPlanted(state);
  endDay(state);
  waterAllPlanted(state);
  endDay(state);
  waterAllPlanted(state);
  plant(state, 9, 'bayam');
  plant(state, 15, 'wortel');
  waterAllPlanted(state);
  endDay(state);
  waterAllPlanted(state);
  plant(state, 10, 'wortel');
  plant(state, 11, 'tomat');
  waterAllPlanted(state);
  endDay(state);
  waterAllPlanted(state);
  endDay(state);
  waterAllPlanted(state);
  // Pick the ripe spinach and carrots; the tomatoes stay for one more morning.
  state.tool = TOOL_HAND;
  const picked = [];
  const emptied = [];
  state.plots.forEach((plot, index) => {
    if (plot.ready && (plot.crop === 'bayam' || plot.crop === 'wortel')) {
      picked.push(CROP_BY_ID[plot.crop].name);
      emptied.push(index);
      harvestPlot(state, index);
    }
  });
  // Fresh seeds go straight into the emptied beds, so sprouts stand beside the
  // ripe tomatoes and pumpkins in the same frame.
  const freshCrops = ['tomat', 'stroberi', 'labu', 'cabai', 'bayam', 'wortel'];
  emptied.forEach((index, i) => plant(state, index, freshCrops[i % freshCrops.length]));
  waterAllPlanted(state);
  state.tool = TOOL_CAN;
  state.selectedSeed = 'labu';
  setMessage(state, `Hari 7 · akhir Musim Semi — panen ${picked.length} bedeng! Tomat dan labu menunggu musimnya.`, 'good');
}

/** Day fifteen, autumn: the slow crops pay off and the garden turns gold. */
function stageAutumn(state) {
  plantRow(state, 1, [
    [0, 'bayam'],
    [1, 'wortel'],
    [2, 'tomat'],
    [3, 'cabai'],
    [6, 'wortel'],
    [7, 'stroberi'],
    [12, 'labu'],
    [13, 'labu'],
  ]);
  for (let morning = 0; morning < 6; morning += 1) {
    endDay(state);
    waterAllPlanted(state);
    if (morning === 2) {
      plant(state, 8, 'wortel');
      plant(state, 14, 'labu');
      plant(state, 19, 'bayam');
      waterAllPlanted(state);
    }
    if (morning === 4) {
      plant(state, 4, 'stroberi');
      plant(state, 9, 'tomat');
      waterAllPlanted(state);
    }
  }
  endDay(state);
  waterAllPlanted(state);
  endDay(state);
  waterAllPlanted(state);
  endDay(state);
  waterAllPlanted(state);
  endDay(state);
  waterAllPlanted(state);
  endDay(state);
  waterAllPlanted(state);
  // A mid-season round goes in over the last three mornings — strawberries out of
  // their bonus season, then carrots that hit their autumn bonus — so half-grown
  // beds stand beside the ripe autumn crops.
  plant(state, 17, 'stroberi');
  waterAllPlanted(state);
  endDay(state);
  waterAllPlanted(state);
  plant(state, 22, 'wortel');
  plant(state, 23, 'cabai');
  waterAllPlanted(state);
  endDay(state);
  waterAllPlanted(state);
  endDay(state);
  waterAllPlanted(state);
  // Fresh beds started for the cold weeks ahead, so young sprouts stand beside
  // the ripe autumn crops.
  plant(state, 10, 'cabai');
  plant(state, 11, 'bayam');
  plant(state, 15, 'tomat');
  plant(state, 16, 'stroberi');
  plant(state, 20, 'wortel');
  plant(state, 21, 'bayam');
  waterAllPlanted(state);
  // Autumn's bonus crops, ripe and waiting, with fresh beds started behind them.
  state.tool = TOOL_CAN;
  state.selectedSeed = 'wortel';
  setMessage(state, 'Hari 15 · Musim Gugur — wortel dan labu panen bonus! Tanam lagi sebelum dingin tiba.', 'good');
}

/**
 * Set `state` to the named scene (start, growth, harvest or autumn; anything else
 * is start) and return the message the scene should show.
 */
export function stageShot(name, state) {
  const fresh = createState();
  Object.assign(state, fresh);
  // A staged scene starts well stocked, the way a player who shopped would be;
  // every seed still goes through plantSeed and every day through endDay.
  for (const crop of ['bayam', 'wortel', 'tomat', 'cabai', 'stroberi', 'labu']) state.seeds[crop] = 12;
  state.coins = 120;
  if (name === 'growth') stageGrowth(state);
  else if (name === 'harvest') stageHarvest(state);
  else if (name === 'autumn') stageAutumn(state);
  else stageStart(state);
  return state.message;
}
