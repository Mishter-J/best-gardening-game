// Game state: beds, moisture that carries between days, inventory, weather.
import { BED_COLS, BED_ROWS, CROP_KEYS, DAY_ENERGY, SEASONS, START_COINS } from './config.js';

export function seasonOfDay(day) {
  let rest = day;
  for (let i = 0; i < SEASONS.length; i++) {
    if (rest <= SEASONS[i].days) return { index: i, dayInSeason: rest };
    rest -= SEASONS[i].days;
  }
  return { index: SEASONS.length - 1, dayInSeason: SEASONS[SEASONS.length - 1].days };
}

export function weatherForDay(day) {
  // Deterministic weather so a year can be planned: rain on a fixed rhythm.
  const table = ['sun', 'sun', 'rain', 'sun', 'cloud', 'rain', 'sun'];
  return table[(day * 3 + 1) % table.length];
}

export function makeBed(col, row) {
  return { col, row, crop: null, growth: 0, moisture: 0.35, sparkle: 0 };
}

export function newGame() {
  const beds = [];
  for (let r = 0; r < BED_ROWS; r++) {
    for (let c = 0; c < BED_COLS; c++) beds.push(makeBed(c, r));
  }
  const seeds = {};
  const basket = {};
  for (const k of CROP_KEYS) { seeds[k] = 0; basket[k] = 0; }
  seeds.sunberry = 4; seeds.emberpepper = 2; seeds.moonmelon = 1;
  const state = {
    day: 1,
    coins: START_COINS,
    energy: DAY_ENERGY,
    beds,
    seeds,
    basket,
    tool: 'water',
    seedChoice: 'sunberry',
    gardener: { x: 390, y: 300, face: 1, walk: 0 },
    log: ['Welcome to Emberwick Rows. The beds are thirsty.'],
    over: false,
    earned: 0,
  };
  seedShowcaseGarden(state);
  return state;
}

// The opening garden is already alive: crops at several growth stages so the
// first screen shows what the game is about. The player takes it from here.
export function seedShowcaseGarden(state) {
  const plant = (i, crop, growth, moisture) => {
    state.beds[i].crop = crop;
    state.beds[i].growth = growth;
    state.beds[i].moisture = moisture;
  };
  plant(0, 'sunberry', 2, 0.8);
  plant(1, 'sunberry', 1, 0.6);
  plant(2, 'moonmelon', 3, 0.7);
  plant(3, 'frostmint', 1, 0.5);
  plant(4, 'emberpepper', 2, 0.9);
  plant(5, 'sunberry', 0, 0.4);
  plant(6, 'moonmelon', 2, 0.3);
  plant(8, 'emberpepper', 0, 0.6);
  plant(9, 'frostmint', 2, 0.7);
  state.basket.sunberry = 1;
}

export function bedIndexAt(state, col, row) {
  return state.beds.findIndex((b) => b.col === col && b.row === row);
}

export function pushLog(state, text) {
  state.log.unshift('Day ' + state.day + ': ' + text);
  state.log = state.log.slice(0, 6);
}
