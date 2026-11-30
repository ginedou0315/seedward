'use strict';

const icons = {
  sprout: '<path d="M12 21v-7m0 2C6 16 3 13 3 7c5 0 9 3 9 9Zm0-2c0-6 3-9 9-9 0 6-3 9-9 9Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',
  chart: '<path d="M4 4v16h16M8 16v-4m5 4V8m5 8V5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  dumbbell: '<path d="M8 12h8M4 9H2v6h2m16-6h2v6h-2"/><rect x="4" y="6" width="4" height="12" rx="1"/><rect x="16" y="6" width="4" height="12" rx="1"/>',
  spark: '<path d="m13 2-8 12h6l-1 8 9-12h-7z"/>',
  blossom: '<path fill="currentColor" stroke="none" d="M12 4a3.2 3.2 0 0 1 3.14 2.58 3.2 3.2 0 0 1 3.68 4.97 3.2 3.2 0 0 1-2.08 5.87 3.2 3.2 0 0 1-5.98 1.98 3.2 3.2 0 0 1-5.02-3.74 3.2 3.2 0 0 1-.04-6.24A3.2 3.2 0 0 1 12 4Z"/><circle cx="12" cy="12" r="2.4" fill="#28533a" stroke="none"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  edit: '<path d="m14 6 4 4M4 20l4-.8L20 7l-3-3L5 16z"/>',
  drop: '<path d="M12 3c-2 4-6 7-6 11a6 6 0 1 0 12 0c0-4-4-7-6-11Z"/>',
  book: '<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14"/>',
  shoe: '<path d="M3 17V9l4-2 3 5 3-2 4 4 4 1v4H3zM3 16h18"/>',
  moon: '<path d="M20 15A8 8 0 0 1 9 4a8.5 8.5 0 1 0 11 11Z"/>',
  seed: '<path d="M19 5c1 8-3 14-9 14a5 5 0 0 1-5-5c0-6 6-10 14-9ZM8 16l7-7"/>',
  flower: '<path d="M12 21v-6m0 4-4-2m4 2 4-2"/><circle cx="12" cy="9" r="2"/><path d="M12 4c2-3 6 0 4 3 4 0 4 5 0 5 2 3-2 6-4 2-2 4-6 1-4-2-4 0-4-5 0-5-2-3 2-6 4-3Z"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>'
};
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + icons[name] + '</svg>';
const $ = selector => document.querySelector(selector);
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const shift = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const key = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2,'0')).join('-');
const format = (date, options) => new Intl.DateTimeFormat('en', options).format(date);
const longDate = date => format(date, {weekday:'long', month:'long', day:'numeric'});
const start = date => shift(date, -((date.getDay() + 6) % 7));
const storage = 'seedward:v1';
const themeStorage = 'seedward:theme';
let theme = 'spring';
try {
  if (localStorage.getItem(themeStorage) === 'gym') theme = 'gym';
} catch {}
const completionIcon = () => icon(theme === 'gym' ? 'dumbbell' : 'blossom');
let now = new Date();
let selected = now;
let week = start(now);
let habits = readHabits();
let editing = null;
let confirmRemove = false;
let noticeTimer;

function readHabits() {
  try {
    const stored = JSON.parse(localStorage.getItem(storage));
    if (Array.isArray(stored)) return stored;
  } catch {}
  return [
    ['water','Drink a glass of water','Before your morning coffee','drop'],
    ['read','Read a few pages','A little time away from screens','book'],
    ['walk','Take a walk','Ten minutes outside','shoe'],
    ['pause','Take a mindful pause','Three slow breaths','sprout']
  ].map(([id,name,detail,category]) => ({id,name,detail,category,created:key(now),done:{}}));
}

function save() {
  try {
    localStorage.setItem(storage, JSON.stringify(habits));
    return true;
  } catch {
    notify('This browser couldn’t save your changes. They’ll last until you close or reload the page.');
    return false;
  }
}

function notify(message) {
  $('#notice').textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('#notice').textContent = ''; }, 3400);
}

function stats(date) {
  const stamp = key(date);
  const active = habits.filter(habit => habit.created <= stamp);
  return {active, total: active.length, done: active.filter(habit => habit.done[stamp]).length};
}

function habitRows(date) {
  const {active} = stats(date);
  const stamp = key(date);
  if (!active.length) return '<div class="panel empty">No habits for this day.</div>';
  return active.map(habit => {
    const complete = Boolean(habit.done[stamp]);
    const name = esc(habit.name);
    return '<div class="habit"><button class="habit-main" data-toggle="' + habit.id + '" aria-pressed="' + complete + '"><span class="tile ' + habit.category + '">' + icon(habit.category) + '</span><span class="habit-text"><strong>' + name + '</strong>' + (habit.detail ? '<small>' + esc(habit.detail) + '</small>' : '') + '</span><span class="check">' + (complete ? completionIcon() : '') + '</span></button><button class="icon-button" data-edit="' + habit.id + '" aria-label="Edit ' + name + '">' + icon('edit') + '</button></div>';
  }).join('');
}

function weekGrid(currentWeek, selectedDate) {
  return '<div class="week-grid">' + Array.from({length:7}, (_, index) => {
    const date = shift(currentWeek, index);
    const {done,total} = stats(date);
    const full = total > 0 && done === total;
    return '<button class="day" data-day="' + key(date) + '" aria-label="' + longDate(date) + ', ' + done + ' of ' + total + ' complete" aria-pressed="' + (selectedDate && key(date) === key(selectedDate) ? 'true' : 'false') + '"' + (key(date) > key(now) ? ' disabled' : '') + '><span>' + format(date,{weekday:'short'}) + '</span><span class="day-mark ' + (full ? 'full' : done ? 'partial' : '') + '">' + (full ? completionIcon() : date.getDate()) + '</span></button>';
  }).join('') + '</div>';
}

function dailyFlower(done, total) {
  const progress = total ? done / total : 0;
  const stage = !done ? 'seed' : done === total ? 'bloom' : done === 1 || progress < 0.5 ? 'sprout' : 'bud';

  return `<div class="daily-flower" data-stage="${stage}" aria-hidden="true">
    <span class="gym-progress-icon">${icon('dumbbell')}</span>
    <span class="flower-soil"></span>
    <span class="flower-seed"></span>
    <span class="flower-growth">
      <span class="flower-stem"></span>
      <span class="flower-leaf"></span>
      <span class="flower-leaf flower-leaf-right"></span>
      <span class="flower-head">
        <span class="flower-petals"></span>
        <span class="flower-center"></span>
      </span>
    </span>
  </div>`;
}

function applyTheme() {
  document.documentElement.dataset.theme = theme;
  $('#theme').value = theme;
  $('meta[name="theme-color"]').content = theme === 'gym' ? '#151922' : '#f4faeb';
}

function addParticles(container, count, radius, iconName) {
  for (let index = 0; index < count; index++) {
    const piece = document.createElement('span');
    const angle = index / count * 2 * Math.PI;
    const distance = radius * (0.65 + (index % 4) * 0.15);
    piece.style.setProperty('--x', Math.cos(angle) * distance + 'px');
    piece.style.setProperty('--y', Math.sin(angle) * distance - 15 + 'px');
    piece.style.setProperty('--spin', (index % 2 ? -1 : 1) * (45 + index * 13) + 'deg');
    piece.style.setProperty('--delay', (index % 5) * 30 + 'ms');
    if (iconName) piece.innerHTML = icon(iconName);
    container.append(piece);
  }
}

function celebrate(target) {
  if (!target || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  target.classList.add('completion-pop');
  target.addEventListener('animationend', () => target.classList.remove('completion-pop'), {once:true});
  const {left, top, width, height} = target.getBoundingClientRect();
  const burst = document.createElement('div');
  burst.className = 'completion-burst';
  burst.setAttribute('aria-hidden','true');
  burst.style.left = left + width / 2 + 'px';
  burst.style.top = top + height / 2 + 'px';
  addParticles(burst, 8, 56, theme === 'gym' ? 'spark' : 'blossom');
  document.body.append(burst);
  setTimeout(() => burst.remove(), 850);
}

function celebrateDay(done, total) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  $('.day-celebration')?.remove();
  const overlay = document.createElement('div');
  overlay.className = 'day-celebration';
  overlay.setAttribute('aria-hidden','true');
  overlay.innerHTML = `<div class="day-celebration-burst completion-burst"></div>
    <div class="day-celebration-card">
      ${dailyFlower(done, total)}
      <strong>100%</strong>
      <span>Day complete</span>
    </div>`;
  const radius = Math.min(window.innerWidth, window.innerHeight) * 0.43;
  addParticles(overlay.firstElementChild, 26, radius, theme === 'gym' ? 'spark' : '');
  document.body.append(overlay);
  setTimeout(() => overlay.remove(), 2300);
}

function render(focus) {
  now = new Date();
  const tab = ['week','garden'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
  for (const link of document.querySelectorAll('[data-tab]')) {
    if (link.dataset.tab === tab) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  $('#today-label').textContent = longDate(now);
  $('#hero-title').innerHTML = (theme === 'gym' ? {today:'Train your<br><em>routine.</em>',week:'Find your<br><em>rhythm.</em>',garden:'See your<br><em>progress.</em>'} : {today:'Small steps.<br><em>Deep roots.</em>',week:'Find your<br><em>rhythm.</em>',garden:'See what<br><em>you grow.</em>'})[tab];
  $('#hero-text').textContent = {today:'Make time for what matters, one day at a time.',week:'Review your week and fill in a missed check-in.',garden:'Each habit grows as you keep showing up.'}[tab];
  const data = stats(now);

  if (tab === 'today') {
    const percent = data.total ? Math.round(data.done / data.total * 100) : 0;
    const message = !data.total ? 'Add a habit to begin.' : data.done === data.total ? 'Every habit checked off.' : data.done ? 'You’re making progress.' : 'Ready when you are.';
    $('#content').innerHTML = '<div class="dashboard"><section><div class="section-head"><div><h2>Today’s habits</h2><p>Tap a habit to check it off.</p></div><span class="count">' + data.done + ' of ' + data.total + ' done</span></div>' + habitRows(now) + '</section><aside class="stack"><section class="panel progress-card"><div class="progress-copy"><h3>Daily progress</h3><strong class="progress-percentage">' + percent + '%</strong><p>' + message + '</p></div>' + dailyFlower(data.done, data.total) + '</section><section class="panel"><h3>This week</h3><p>Choose a day to see its habits.</p>' + weekGrid(start(now),now) + '</section></aside></div>';
  } else if (tab === 'week') {
    const end = shift(week,6);
    const range = format(week,{month:'short',day:'numeric'}) + ' – ' + format(end,{month:'short',day:'numeric',year:'numeric'});
    const selectedStats = stats(selected);
    $('#content').innerHTML = '<div class="dashboard"><section><div class="section-head"><div><h2>' + longDate(selected) + '</h2><p>Daily check-ins</p></div><span class="count">' + selectedStats.done + ' of ' + selectedStats.total + ' done</span></div>' + habitRows(selected) + '</section><aside class="stack"><section class="panel"><div class="section-head"><div><h3>Weekly rhythm</h3><p>' + range + '</p></div><div class="week-controls"><button class="icon-button" data-turn="-7" aria-label="Previous week">' + icon('left') + '</button><button class="icon-button" data-turn="7" aria-label="Next week"' + (key(week) >= key(start(now)) ? ' disabled' : '') + '>' + icon('right') + '</button></div></div>' + weekGrid(week,selected) + '</section></aside></div>';
  } else {
    const plants = habits.map(habit => {
      const count = Object.keys(habit.done).length;
      const stage = count >= 7 ? ['flower','Flowering'] : count >= 3 ? ['sprout','Sprout'] : ['seed','Seed'];
      let streak = 0;
      let date = habit.done[key(now)] ? now : shift(now,-1);
      while (habit.done[key(date)]) {
        streak++;
        date = shift(date,-1);
      }
      return '<article class="plant ' + (count >= 7 ? 'flowering' : '') + '"><span>' + icon(stage[0]) + '</span><h3>' + esc(habit.name) + '</h3><p>' + stage[1] + ' · ' + count + ' check-ins</p><p>' + streak + '-day streak</p></article>';
    }).join('');
    $('#content').innerHTML = '<section class="panel week-summary"><h2>Your habit garden</h2><p>Three check-ins grow a sprout. Seven bring it into bloom.</p>' + (plants ? '<div class="garden-grid">' + plants + '</div>' : '<p>Add a habit to plant your first seed.</p>') + '</section>';
  }
  if (focus) (document.querySelector(focus) || $('#add')).focus();
}

function openEditor(habit) {
  editing = habit || null;
  confirmRemove = false;
  $('#editor-title').textContent = habit ? 'Edit habit' : 'Plant a new habit';
  $('#habit-name').value = habit?.name || '';
  $('#habit-detail').value = habit?.detail || '';
  $('#habit-icon').value = habit?.category || 'sprout';
  $('#remove').hidden = !habit;
  $('#remove').textContent = 'Remove habit';
  $('#editor').showModal();
  $('#habit-name').focus();
}

for (const node of document.querySelectorAll('[data-icon]')) node.innerHTML = icon(node.dataset.icon);
applyTheme();
$('#theme').addEventListener('change', event => {
  $('.day-celebration')?.remove();
  theme = event.target.value;
  try {
    localStorage.setItem(themeStorage, theme);
  } catch {}
  applyTheme();
  render();
});
$('#add').addEventListener('click', () => openEditor());
$('#close').addEventListener('click', () => $('#editor').close());
$('#habit-name').addEventListener('input', event => event.target.setCustomValidity(''));
$('#habit-form').addEventListener('submit', event => {
  event.preventDefault();
  const name = $('#habit-name').value.trim();
  if (!name) {
    $('#habit-name').setCustomValidity('Enter a habit name.');
    $('#habit-name').reportValidity();
    return;
  }
  const fields = {name,detail:$('#habit-detail').value.trim(),category:$('#habit-icon').value};
  const existing = editing;
  if (existing) Object.assign(existing,fields);
  else habits.push({id:crypto.randomUUID(),created:key(new Date()),done:{},...fields});
  if (save()) notify(existing ? 'Habit updated.' : 'New habit planted.');
  $('#editor').close();
  render(existing ? '[data-edit="' + existing.id + '"]' : '#add');
});
$('#remove').addEventListener('click', () => {
  if (!confirmRemove) {
    confirmRemove = true;
    $('#remove').textContent = 'Confirm removal';
    return;
  }
  habits = habits.filter(habit => habit !== editing);
  if (save()) notify('Habit and its check-ins removed.');
  $('#editor').close();
  render('#add');
});
$('#editor').addEventListener('close', () => $('#habit-name').setCustomValidity(''));
$('#content').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const {toggle,edit,day,turn} = button.dataset;
  if (toggle) {
    const habit = habits.find(item => item.id === toggle);
    const date = location.hash === '#week' ? selected : new Date();
    const stamp = key(date);
    const completed = !habit.done[stamp];
    if (completed) habit.done[stamp] = true;
    else delete habit.done[stamp];

    const today = stamp === key(new Date());
    const {done,total} = stats(date);
    const finishedToday = completed && today && done === total;
    if (save()) notify(finishedToday ? 'Every habit checked off.' : completed ? 'Checked in.' : 'Check-in undone.');
    const focus = '[data-toggle="' + toggle + '"]';
    render(focus);
    if (finishedToday) {
      celebrateDay(done,total);
    } else if (completed) {
      celebrate($(focus + ' .check'));
      $('#content .daily-flower')?.classList.add('progress-pop');
    } else if (today) {
      $('.day-celebration')?.remove();
    }
  } else if (edit) {
    openEditor(habits.find(item => item.id === edit));
  } else if (day) {
    selected = new Date(day + 'T12:00:00');
    week = start(selected);
    if (location.hash !== '#week') {
      history.pushState(null,'','#week');
    }
    render('[data-day="' + day + '"]');
  } else if (turn) {
    week = shift(week,Number(turn));
    selected = key(week) === key(start(now)) ? now : week;
    render('[data-day="' + key(selected) + '"]');
  }
});
document.querySelector('[data-tab="week"]').addEventListener('click', () => {
  now = new Date();
  selected = now;
  week = start(now);
  if (location.hash === '#week') render();
});
window.addEventListener('hashchange', () => render());
window.addEventListener('storage', event => {
  if (event.key === storage) {
    habits = readHabits();
    if ($('#editor').open) $('#editor').close();
    render();
  }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && key(now) !== key(new Date())) {
    selected = new Date();
    week = start(selected);
    render();
  }
});
render();
