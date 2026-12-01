// Crop rules: growth stages, planting, watering, harvesting, selling.
import { CROPS, DAY_ENERGY, STAGE_NAMES, YEAR_DAYS } from './config.js';
import { pushLog, seasonOfDay, weatherForDay } from './state.js';

export function stageOf(bed) {
  if (!bed.crop) return -1;
  const need = CROPS[bed.crop].growDays;
  const ratio = bed.growth / need;
  if (ratio >= 1) return 4;
  if (ratio >= 0.66) return 3;
  if (ratio >= 0.34) return 2;
  if (ratio > 0) return 1;
  return 0;
}

export function stageName(bed) {
  const s = stageOf(bed);
  return s < 0 ? 'Empty bed' : STAGE_NAMES[s];
}

export function isRipe(bed) {
  return bed.crop !== null && stageOf(bed) === 4;
}

export function priceFor(cropKey, day) {
  const crop = CROPS[cropKey];
  const season = seasonOfDay(day).index;
  return season === crop.favSeason ? Math.round(crop.sellPrice * 1.5) : crop.sellPrice;
}

export function spendEnergy(state, amount) {
  if (state.energy < amount) return false;
  state.energy -= amount;
  return true;
}

export function plantSeed(state, bed) {
  const key = state.seedChoice;
  if (bed.crop) return 'That bed already holds a ' + CROPS[bed.crop].name + '.';
  if (state.seeds[key] <= 0) return 'No ' + CROPS[key].name + ' seeds left. Buy more in the pouch.';
  if (!spendEnergy(state, 1)) return 'Too tired. End the day to rest.';
  state.seeds[key] -= 1;
  bed.crop = key;
  bed.growth = 0;
  bed.sparkle = 1;
  pushLog(state, 'Planted ' + CROPS[key].name + '.');
  return 'Planted ' + CROPS[key].name + '. Now keep it damp.';
}

export function waterBed(state, bed) {
  if (bed.moisture >= 0.98) return 'That soil is already soaked.';
  if (!spendEnergy(state, 1)) return 'Too tired. End the day to rest.';
  bed.moisture = Math.min(1, bed.moisture + 0.55);
  bed.sparkle = 1;
  return bed.crop ? 'Watered the ' + CROPS[bed.crop].name + '.' : 'Watered the empty bed.';
}

export function harvestBed(state, bed) {
  if (!bed.crop) return 'Nothing grows there yet.';
  if (!isRipe(bed)) return 'The ' + CROPS[bed.crop].name + ' is still ' + stageName(bed).toLowerCase() + '.';
  if (!spendEnergy(state, 1)) return 'Too tired. End the day to rest.';
  const key = bed.crop;
  state.basket[key] += 1;
  bed.crop = null;
  bed.growth = 0;
  bed.sparkle = 1;
  pushLog(state, 'Harvested a ' + CROPS[key].name + '.');
  return 'Harvested a ' + CROPS[key].name + ' into the basket.';
}

export function applyTool(state, bed) {
  if (state.tool === 'water') return waterBed(state, bed);
  if (state.tool === 'harvest') return harvestBed(state, bed);
  return plantSeed(state, bed);
}

export function sellBasket(state) {
  let total = 0;
  let count = 0;
  for (const key of Object.keys(state.basket)) {
    total += state.basket[key] * priceFor(key, state.day);
    count += state.basket[key];
    state.basket[key] = 0;
  }
  if (count === 0) return 'The basket is empty.';
  state.coins += total;
  state.earned += total;
  pushLog(state, 'Sold ' + count + ' crops for ' + total + ' coins.');
  return 'Sold the basket for ' + total + ' coins.';
}

export function buySeed(state, key) {
  const cost = CROPS[key].seedCost;
  if (state.coins < cost) return 'Not enough coins for ' + CROPS[key].name + ' seed.';
  state.coins -= cost;
  state.seeds[key] += 1;
  return 'Bought a ' + CROPS[key].name + ' seed for ' + cost + ' coins.';
}

// Night: damp soil grows crops, dry soil stalls them, moisture fades,
// rain soaks every bed. Soil state carries between days on purpose.
export function endDay(state) {
  const weather = weatherForDay(state.day);
  const season = seasonOfDay(state.day).index;
  let grew = 0;
  let ripened = 0;
  for (const bed of state.beds) {
    if (weather === 'rain') bed.moisture = Math.min(1, bed.moisture + 0.6);
    if (bed.crop) {
      const wasRipe = isRipe(bed);
      if (bed.moisture >= 0.35) {
        bed.growth += CROPS[bed.crop].favSeason === season ? 1.25 : 1;
        grew += 1;
      }
      if (!wasRipe && isRipe(bed)) ripened += 1;
    }
    bed.moisture = Math.max(0, bed.moisture - (weather === 'sun' ? 0.3 : 0.18));
  }
  state.day += 1;
  state.energy = DAY_ENERGY;
  if (state.day > YEAR_DAYS) {
    state.over = true;
    return 'The year is over.';
  }
  pushLog(state, 'Night fell. ' + grew + ' crops grew' + (ripened ? ', ' + ripened + ' ripened' : '') + '.');
  return weather === 'rain' ? 'Rain soaked the beds overnight.' : 'A new day dawns over the rows.';
}
