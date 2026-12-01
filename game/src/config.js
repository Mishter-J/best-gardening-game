// Static tuning for Emberwick Rows: seasons, crops, and the year goal.

export const SEASONS = [
  { name: 'Spring', days: 7, tint: '#a8d97e', note: 'Frostmint loves the cool start' },
  { name: 'Summer', days: 7, tint: '#7fc25e', note: 'Moonmelons swell in the heat' },
  { name: 'Autumn', days: 7, tint: '#c9a24e', note: 'Emberpeppers ripen late' },
  { name: 'Winter', days: 7, tint: '#b9cdb4', note: 'Slow days; sell what you stored' },
];

export const CROPS = {
  sunberry: {
    name: 'Sunberry', color: '#e2492f', leaf: '#57a047',
    growDays: 2, seedCost: 4, sellPrice: 11, favSeason: 0,
    blurb: 'Fast and cheerful. Ready in 2 damp days.',
  },
  moonmelon: {
    name: 'Moonmelon', color: '#7d5ba6', leaf: '#4e7d3a',
    growDays: 4, seedCost: 9, sellPrice: 30, favSeason: 1,
    blurb: 'Slow, heavy, valuable. Ready in 4 damp days.',
  },
  emberpepper: {
    name: 'Emberpepper', color: '#e07b24', leaf: '#3f6d31',
    growDays: 3, seedCost: 6, sellPrice: 19, favSeason: 2,
    blurb: 'A patient middle crop. Ready in 3 damp days.',
  },
  frostmint: {
    name: 'Frostmint', color: '#3fa7a0', leaf: '#6db56a',
    growDays: 5, seedCost: 12, sellPrice: 44, favSeason: 0,
    blurb: 'The long game. Ready in 5 damp days.',
  },
};

export const CROP_KEYS = Object.keys(CROPS);
export const BED_COLS = 4;
export const BED_ROWS = 3;
export const YEAR_DAYS = 28;
export const GOAL_COINS = 260;
export const START_COINS = 40;
export const DAY_ENERGY = 14;
export const STAGE_NAMES = ['Seed', 'Sprout', 'Young', 'Budding', 'Ripe'];
