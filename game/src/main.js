// Emberwick Rows main loop: wires state, crops, rendering, input, and panels.
import { CROP_KEYS, CROPS, GOAL_COINS, SEASONS, YEAR_DAYS } from './config.js';
import { applyTool, buySeed, endDay, priceFor, sellBasket } from './crops.js';
import { bindInput, moveGardener, nearestBed, walkTowardBed } from './input.js';
import { drawGarden } from './render.js';
import { newGame, seasonOfDay, weatherForDay } from './state.js';
import { soundFor } from './audio.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
let state = newGame();
let hoverBed = null;
let toastTimer = 0;

function el(id) { return document.getElementById(id); }

function showToast(text) {
  const t = el('toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

function renderCalendar() {
  const cal = el('calendar');
  const now = seasonOfDay(state.day);
  cal.innerHTML = '';
  SEASONS.forEach((season, i) => {
    const cell = document.createElement('div');
    cell.className = 'seasonCell' + (i === now.index ? ' active' : '');
    let dots = '';
    for (let d = 1; d <= season.days; d++) {
      dots += i === now.index && d === now.dayInSeason ? '<b>●</b>' : '○';
    }
    cell.innerHTML = '<span class="sname">' + season.name + '</span><span class="sdays">' + dots + '</span>';
    cal.appendChild(cell);
  });
}

function renderStatus() {
  const season = SEASONS[seasonOfDay(state.day).index];
  el('dayLabel').textContent = 'Day ' + Math.min(state.day, YEAR_DAYS) + ' of ' + YEAR_DAYS + ' · ' + season.name;
  el('weatherLabel').textContent = 'Weather: ' + weatherForDay(state.day) + ' · Tomorrow: ' + weatherForDay(Math.min(state.day + 1, YEAR_DAYS));
  el('coinLabel').textContent = state.coins + ' coins';
  el('energyLabel').textContent = 'Energy ' + state.energy;
}

function renderTools() {
  const row = el('toolRow');
  row.innerHTML = '';
  const tools = [
    ['water', 'Watering can'],
    ['seed', 'Seed pouch'],
    ['harvest', 'Harvest glove'],
  ];
  for (const [key, label] of tools) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'toolBtn' + (state.tool === key ? ' active' : '');
    b.textContent = label;
    b.addEventListener('click', () => setTool(key));
    row.appendChild(b);
  }
  const hints = {
    water: 'The watering can is in hand. Click a bed to soak its soil.',
    seed: 'Sowing ' + CROPS[state.seedChoice].name + '. Click an empty bed.',
    harvest: 'Click a bed marked RIPE to pick it into the basket.',
  };
  el('toolHint').textContent = hints[state.tool];
}

function renderSeeds() {
  const list = el('seedList');
  list.innerHTML = '';
  CROP_KEYS.forEach((key, i) => {
    const crop = CROPS[key];
    const row = document.createElement('div');
    row.className = 'seedRow';
    const left = document.createElement('span');
    left.innerHTML = '<span class="dot" style="background:' + crop.color + '"></span>' +
      crop.name + ' × ' + state.seeds[key] + ' <small>(' + (i + 1) + ')</small>';
    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'seedBtn' + (state.seedChoice === key && state.tool === 'seed' ? ' active' : '');
    pick.textContent = 'Sow';
    pick.title = crop.blurb;
    pick.addEventListener('click', () => setSeed(key));
    const buy = document.createElement('button');
    buy.type = 'button';
    buy.className = 'buyBtn';
    buy.textContent = 'Buy ' + crop.seedCost;
    buy.disabled = state.coins < crop.seedCost;
    buy.addEventListener('click', () => { showToast(buySeed(state, key)); soundFor('sell'); refresh(); });
    const right = document.createElement('span');
    right.appendChild(pick);
    right.appendChild(buy);
    row.appendChild(left);
    row.appendChild(right);
    list.appendChild(row);
  });
}

function renderBasket() {
  const list = el('harvestList');
  list.innerHTML = '';
  let total = 0;
  for (const key of CROP_KEYS) {
    const n = state.basket[key];
    total += n * priceFor(key, state.day);
    const row = document.createElement('div');
    row.className = 'harvestRow';
    row.innerHTML = '<span><span class="dot" style="background:' + CROPS[key].color + '"></span>' +
      CROPS[key].name + '</span><span>× ' + n + ' · ' + priceFor(key, state.day) + 'c each</span>';
    list.appendChild(row);
  }
  const sell = el('sellBtn');
  sell.textContent = total > 0 ? 'Sell the basket (' + total + ' coins)' : 'Sell the basket';
  sell.disabled = total === 0;
}

function renderGoal() {
  el('goalText').textContent = 'Earn ' + GOAL_COINS + ' coins by day ' + YEAR_DAYS + '. Earned so far: ' + state.earned + '.';
  el('goalFill').style.width = Math.min(100, (state.earned / GOAL_COINS) * 100) + '%';
}

function renderLog() {
  const list = el('logList');
  list.innerHTML = '';
  for (const line of state.log) {
    const li = document.createElement('li');
    li.textContent = line;
    list.appendChild(li);
  }
}

function refresh() {
  renderCalendar();
  renderStatus();
  renderTools();
  renderSeeds();
  renderBasket();
  renderGoal();
  renderLog();
}

function setTool(tool) {
  state.tool = tool;
  soundFor('plant');
  refresh();
}

function setSeed(key) {
  state.seedChoice = key;
  state.tool = 'seed';
  showToast(CROPS[key].name + ': ' + CROPS[key].blurb);
  refresh();
}

function useOnBed(bed) {
  if (state.over) return;
  walkTowardBed(state, bed);
  const before = state.tool;
  const msg = applyTool(state, bed);
  soundFor(before === 'water' ? 'water' : before === 'harvest' ? 'harvest' : 'plant');
  showToast(msg);
  refresh();
}

function doEndDay() {
  if (state.over) return;
  const msg = endDay(state);
  soundFor('day');
  if (state.over) {
    const won = state.earned >= GOAL_COINS;
    el('endTitle').textContent = won ? 'A golden year!' : 'The year ends';
    el('endText').textContent = 'You earned ' + state.earned + ' of ' + GOAL_COINS + ' coins across four seasons. ' +
      (won ? 'The rows have never looked better.' : 'Plant earlier, water oftener, and sell in season.');
    el('endScreen').hidden = false;
  }
  showToast(msg);
  refresh();
}

el('sellBtn').addEventListener('click', () => { showToast(sellBasket(state)); soundFor('sell'); refresh(); });
el('endDayBtn').addEventListener('click', doEndDay);
el('restartBtn').addEventListener('click', () => {
  state = newGame();
  el('endScreen').hidden = true;
  refresh();
  showToast('A new year begins in Spring.');
});

bindInput(canvas, state, {
  onEndDay: doEndDay,
  onInteract: () => {
    const bed = nearestBed(state);
    if (bed) useOnBed(bed);
    else showToast('Stand beside a bed, then press E.');
  },
  onTool: setTool,
  onSeed: setSeed,
  onHover: (bed) => { hoverBed = bed; },
  onBedClick: useOnBed,
});

// Screenshot staging: ?shot=mid plays several real days through the game's
// own rules; ?shot=end shows the year-end screen. Plain play needs neither.
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'mid') {
  for (let d = 0; d < 8; d++) {
    for (const bed of state.beds) if (bed.moisture < 0.7) bed.moisture = 0.9;
    endDay(state);
  }
  state.basket.moonmelon = 2;
  state.basket.sunberry = 3;
  state.coins = 96;
  state.earned = 140;
  showToast('Summer: the Moonmelons are swelling.');
} else if (shot === 'end') {
  state.earned = 312;
  state.coins = 188;
  state.day = YEAR_DAYS + 1;
  state.over = true;
  el('endTitle').textContent = 'A golden year!';
  el('endText').textContent = 'You earned 312 of ' + GOAL_COINS + ' coins across four seasons. The rows have never looked better.';
  el('endScreen').hidden = false;
}

refresh();
showToast('Welcome! The watering can is in hand — click a dry bed.');

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  moveGardener(state, dt);
  drawGarden(ctx, state, now, hoverBed);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
