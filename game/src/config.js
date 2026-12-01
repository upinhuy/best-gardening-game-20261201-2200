// Kebun Senja: every number the garden runs on — crops, seasons, prices and the board.
// One file, one job: the tunables. Nothing here draws, moves or listens.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

// The board: 6 beds across, 4 down. Each plot is a patch of soil the player owns.
export const COLS = 6;
export const ROWS = 4;
export const PLOT_W = 118;
export const PLOT_H = 132;
export const GARDEN_X = 176;
export const GARDEN_Y = 108;

// A season lasts 7 days; a full year is 4 seasons, 28 days. The goal is a coin target
// by the last day of winter.
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const GOAL_COINS = 400;
export const START_COINS = 60;
export const COMPOST_PRICE = 3;

// Four seasons, each with its own sky, soil tint and the two crops it rewards.
// A crop planted in its bonus season grows half again as fast and yields one extra.
export const SEASONS = [
  {
    id: 'semi',
    name: 'Semi',
    long: 'Musim Semi',
    sky: '#aee3ff',
    skyTop: '#7cc7f2',
    soil: '#8a5a33',
    grass: '#7ec850',
    bonusCrops: ['bayam', 'stroberi'],
    bonusText: 'Bonus: Bayam & Stroberi tumbuh 1,5x dan panen +1',
  },
  {
    id: 'panas',
    name: 'Panas',
    long: 'Musim Panas',
    sky: '#ffe9a8',
    skyTop: '#ffd25e',
    soil: '#9c6a35',
    grass: '#8fcb3f',
    bonusCrops: ['tomat', 'cabai'],
    bonusText: 'Bonus: Tomat & Cabai tumbuh 1,5x dan panen +1',
  },
  {
    id: 'gugur',
    name: 'Gugur',
    long: 'Musim Gugur',
    sky: '#ffd9a0',
    skyTop: '#f2a65e',
    soil: '#7d4e2a',
    grass: '#c98f3d',
    bonusCrops: ['wortel', 'labu'],
    bonusText: 'Bonus: Wortel & Labu tumbuh 1,5x dan panen +1',
  },
  {
    id: 'dingin',
    name: 'Dingin',
    long: 'Musim Dingin',
    sky: '#dfe9f5',
    skyTop: '#a9bedd',
    soil: '#6b4a2e',
    grass: '#9db98a',
    bonusCrops: [],
    bonusText: 'Musim Dingin: semua tanaman tumbuh setengah kecepatan',
  },
];

// Six crops on different schedules: fast and cheap against slow and rich, plus one
// that fruits again after the first harvest. No names, art or levels borrowed from
// any commercial game — these are ordinary vegetables with their own palette.
export const CROPS = [
  {
    id: 'bayam',
    name: 'Bayam',
    days: 2,
    seedPrice: 4,
    sellPrice: 9,
    leaf: '#2fae4e',
    leafDark: '#1e7d34',
    fruit: '#37c65a',
    fruitColor: '#37c65a',
    blurb: '2 hari · cepat & murah',
    shape: 'leafy',
  },
  {
    id: 'wortel',
    name: 'Wortel',
    days: 3,
    seedPrice: 6,
    sellPrice: 14,
    leaf: '#3fae5a',
    leafDark: '#2a7d3c',
    fruit: '#ff8c2e',
    fruitColor: '#ff8c2e',
    blurb: '3 hari · umbi oranye',
    shape: 'root',
  },
  {
    id: 'tomat',
    name: 'Tomat',
    days: 4,
    seedPrice: 8,
    sellPrice: 20,
    leaf: '#2e9e4a',
    leafDark: '#1f6e33',
    fruit: '#e8382a',
    fruitColor: '#e8382a',
    blurb: '4 hari · buah merah',
    shape: 'round',
  },
  {
    id: 'cabai',
    name: 'Cabai',
    days: 4,
    seedPrice: 10,
    sellPrice: 24,
    leaf: '#2b8f46',
    leafDark: '#1d6330',
    fruit: '#d61f1f',
    fruitColor: '#d61f1f',
    blurb: '4 hari · pedas, mahal',
    shape: 'chili',
  },
  {
    id: 'stroberi',
    name: 'Stroberi',
    days: 5,
    seedPrice: 12,
    sellPrice: 18,
    leaf: '#35a854',
    leafDark: '#22753a',
    fruit: '#f23a6e',
    fruitColor: '#f23a6e',
    blurb: '5 hari · berbuah ulang',
    shape: 'berry',
    regrows: true,
  },
  {
    id: 'labu',
    name: 'Labu',
    days: 6,
    seedPrice: 15,
    sellPrice: 38,
    leaf: '#2f9448',
    leafDark: '#206832',
    fruit: '#ff9d1e',
    fruitColor: '#ff9d1e',
    blurb: '6 hari · panen besar',
    shape: 'pumpkin',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((crop) => [crop.id, crop]));

// Tools on the belt. Seeds are tools too: pick one, click a bed to plant it.
export const TOOLS = [
  { id: 'can', name: 'Gayung Siram', key: 'W', blurb: 'Siram bedeng' },
  { id: 'hand', name: 'Tangan Panen', key: 'H', blurb: 'Petik yang siap' },
  { id: 'compost', name: 'Kompos', key: 'C', blurb: 'Pulihkan tanah' },
];

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonBonus(cropId, day) {
  return seasonOf(day).bonusCrops.includes(cropId);
}

export function growthRate(cropId, day) {
  const season = seasonOf(day);
  let rate = 1;
  if (season.id === 'dingin') rate *= 0.5;
  if (season.bonusCrops.includes(cropId)) rate *= 1.5;
  return rate;
}
