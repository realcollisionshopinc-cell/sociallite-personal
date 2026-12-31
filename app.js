'use strict';

const $ = (id) => document.getElementById(id);
const MIN = 60000;
const PASSAGE = 'I am choosing to loosen my limits right now, and I have thought about whether I will be glad I did this tomorrow.';
const UNLOCK_WAIT = 60;
const PAUSE = 5;
const FOREVER = 100 * 365 * 24 * 60 * MIN;

const phone = /iPhone|iPad|iPod|Android|Mobi/i.test(navigator.userAgent);
const APPS = {
  instagram: {
    name: 'Instagram',
    links: [
      { id: 'ig-dms', label: 'Messages', url: 'https://www.instagram.com/direct/inbox/', dm: true },
      { id: 'ig-following', label: 'Following feed', url: 'https://www.instagram.com/?variant=following' },
    ],
  },
  tiktok: {
    name: 'TikTok',
    links: [
      { id: 'tt-dms', label: 'Messages', url: 'https://www.tiktok.com/' + (phone ? 'inbox' : 'messages'), dm: true },
      { id: 'tt-following', label: 'Following feed', url: 'https://www.tiktok.com/following' },
    ],
  },
};

const GROUPS = [
  ['Focus', [
    ['dmsOnly', true, 'DMs only', 'Hides feed buttons here and keeps both sites on messages.', false],
    ['askIntent', true, 'Ask why first', 'Write a reason before an app opens.', true],
    ['pause', true, 'Pause before opening', 'A five-second breath before the link appears.', true],
    ['calm', true, 'Grayscale', 'Drains the color from this app and both sites.', false],
    ['pill', true, 'Show time left on the sites', 'A small countdown while you browse.', true],
    ['sound', true, 'Sound when time is up', '', true],
    ['remind', 'min', 'Scroll reminder every', 'Minutes between nudges on the sites. 0 turns it off.', 5],
  ]],
  ['Daily limits', [
    ['limitInstagram', 'min', 'Instagram', 'Minutes a day. 0 means no limit.', 0],
    ['limitTiktok', 'min', 'TikTok', 'Minutes a day. 0 means no limit.', 0],
    ['baseline', 'min', 'My old daily average', 'Minutes a day before this. Used to work out time reclaimed.', 0],
  ]],
  ['Downtime', [
    ['downtime', true, 'Lock at bedtime', '', true],
    ['sleep', 'time', 'Bedtime', '', '22:00'],
    ['wake', 'time', 'Wake up', '', '07:00'],
    ['windDown', 'min', 'Wind down', 'Lock this many minutes before bedtime.', 0],
    ['morning', 'min', 'Morning buffer', 'Stay locked this many minutes after waking.', 0],
  ]],
  ['Instagram', [
    ['igReels', true, 'Hide Reels tab', '', true],
    ['igExplore', true, 'Hide Explore grid', 'Search still works.', true],
    ['igSuggested', true, 'Hide For You and suggested posts', 'Home shows Stories and a link to Following.', true],
    ['igAds', true, 'Hide ads', '', true],
    ['igGuard', true, 'One Reel at a time', 'Watch a shared Reel without swiping to the next.', true],
    ['igFeed', true, 'Hide the whole feed', '', false],
    ['igStories', true, 'Hide Stories', '', false],
    ['igComments', true, 'Hide comments', '', false],
    ['igPostSearch', true, 'Block post search', 'Search finds accounts only.', false],
  ]],
  ['TikTok', [
    ['ttForYou', true, 'Hide For You', 'Home opens Following.', true],
    ['ttExplore', true, 'Hide Discover and LIVE', '', true],
    ['ttSuggested', true, 'Hide recommended videos', '', true],
    ['ttGuard', true, 'One video at a time', 'Watch a shared TikTok without swiping to the next.', true],
    ['ttComments', true, 'Hide comments', '', false],
  ]],
  ['Commitment', [
    ['strict', true, 'Strict mode', 'Locks these settings and blocks both sites unless a session is running. Turning it off takes a minute and some typing.', false],
    ['fullSafari', true, 'Open in the Safari app', 'Needed for the scripts. Requires iOS 17 or later.', true],
  ]],
];

const DEFAULTS = { len: '10', customMin: 20, setupDone: false };
for (const [, items] of GROUPS) for (const [key, , , , value] of items) DEFAULTS[key] = value;

const load = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem('sl.' + key)) ?? fallback; } catch { return fallback; }
};
const save = (key, value) => localStorage.setItem('sl.' + key, JSON.stringify(value));

const ICONS = {
  dm: '<path d="M4 5.5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9L6 21v-3.500H4a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1z"/><path d="M8 10h8M8 13.500h5"/>',
  feed: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6"/><path d="M16 4.800a3.500 3.500 0 0 1 0 6.400M18.500 14.600c1.800.9 2.800 2.700 3 5.400"/>',
  Focus: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3"/>',
  'Daily limits': '<path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/>',
  Downtime: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>',
  Commitment: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
};
function icon(name) {
  const holder = document.createElement('template');
  holder.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  return holder.content.firstChild;
}

let settings = { ...DEFAULTS, ...load('settings', {}) };
let usage = load('usage', {});
let session = load('session', null);
let audio = null;

const dayKey = (time = Date.now()) => {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const toMinutes = (text) => { const [h, m] = text.split(':').map(Number); return h * 60 + m; };
const clock = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const rest = `${String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
  return h ? `${h}:${rest}` : rest;
};
const spoken = (ms) => {
  const m = Math.round(ms / MIN);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr ${m % 60} min`;
};
const timeLabel = (minutes) => new Date(2000, 0, 1, 0, minutes).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

function downtimeWindow() {
  if (!settings.downtime || settings.sleep === settings.wake) return null;
  const sleep = toMinutes(settings.sleep);
  const awake = (toMinutes(settings.wake) - sleep + 1440) % 1440;
  const length = Math.min(1439, awake + settings.windDown + settings.morning);
  const start = (sleep - settings.windDown + 1440) % 1440;
  return { start, end: (start + length) % 1440 };
}

function minuteNow() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}

function downtimeLeft() {
  const w = downtimeWindow();
  if (!w) return 0;
  const length = (w.end - w.start + 1440) % 1440;
  const into = (minuteNow() - w.start + 1440) % 1440;
  return into < length ? (length - into) * MIN : 0;
}

function untilDowntime() {
  const w = downtimeWindow();
  return w ? ((w.start - minuteNow() + 1440) % 1440) * MIN : Infinity;
}

const elapsed = () => (session ? Math.max(0, Math.min(Date.now(), session.end) - session.start) : 0);

function usedOn(day, app) {
  const live = session && session.app === app && dayKey(session.start) === day ? elapsed() : 0;
  return (usage[day]?.[app] || 0) + live;
}

function limitLeft(app) {
  const limit = settings[app === 'instagram' ? 'limitInstagram' : 'limitTiktok'];
  return limit ? limit * MIN - usedOn(dayKey(), app) : Infinity;
}

function creditSession() {
  const day = (usage[dayKey(session.start)] ||= {});
  day[session.app] = (day[session.app] || 0) + elapsed();
  const keep = Object.keys(usage).sort().slice(-60);
  usage = Object.fromEntries(keep.map((k) => [k, usage[k]]));
  save('usage', usage);
}

function endSession() {
  creditSession();
  session = null;
  save('session', session);
}

function startSession(app, intent) {
  const now = Date.now();
  let forever = settings.len === 'forever';
  let total = forever ? FOREVER : (settings.len === 'custom' ? settings.customMin : Number(settings.len)) * MIN;
  let end = now + total;
  if (session) {
    ({ total, forever } = session);
    end = forever ? now + FOREVER : session.end;
    intent ||= session.intent;
    creditSession();
    session = null;
  }
  end = Math.min(end, now + limitLeft(app), now + untilDowntime());
  session = { app, start: now, end, total, intent, forever };
  save('session', session);
  if (intent) {
    const saved = load('reasons', {});
    const list = saved.day === dayKey() ? saved.list : [];
    if (list.at(-1)?.text !== intent) list.push({ at: now, app, text: intent });
    save('reasons', { day: dayKey(), list: list.slice(-30) });
  }
}

function siteUrl(link) {
  const set = { gray: settings.calm };
  for (const key of ['dmsOnly', 'pill', 'remind', 'strict']) set[key] = settings[key];
  for (const key of Object.keys(DEFAULTS)) if (/^(ig|tt)[A-Z]/.test(key)) set[key] = settings[key];
  if (session.forever) set.pill = false;
  const payload = { v: 1, set, downtime: downtimeWindow(), session: { start: session.start, end: session.end } };
  return safariUrl(`${link.url}#sl=${encodeURIComponent(JSON.stringify(payload))}`);
}

// Links from a Home Screen app open in a sheet without extensions; this scheme opens Safari itself.
function safariUrl(url) {
  return navigator.standalone && settings.fullSafari ? 'x-safari-' + url : url;
}

function beep() {
  if (!settings.sound || !audio) return;
  audio.resume().then(() => {
    [0, 0.35, 0.7].forEach((offset, i) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const at = audio.currentTime + offset;
      osc.frequency.value = [523, 659, 784][i];
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.25, at + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.32);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + 0.34);
    });
  }).catch(() => {});
}

function primeAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (Ctx && settings.sound) {
    audio ||= new Ctx();
    audio.resume().catch(() => {});
  }
}

let pending = null;
let pauseTimer = 0;

function blockedReason(app) {
  if (downtimeLeft()) return 'Locked for downtime';
  if (limitLeft(app) <= 0) return 'Daily limit reached';
  return '';
}

function onLaunch(event, app, link) {
  if (blockedReason(app)) return event.preventDefault();
  primeAudio();
  if (session || (!settings.askIntent && !settings.pause)) {
    startSession(app, '');
    event.currentTarget.href = siteUrl(link);
    return setTimeout(render);
  }
  event.preventDefault();
  pending = { app, link, wait: settings.pause ? PAUSE : 0 };
  $('launch-title').textContent = `${APPS[app].name} ${link.label.toLowerCase()}`;
  $('intent').value = '';
  $('intent-row').hidden = !settings.askIntent;
  $('breath').hidden = !settings.pause;
  $('launch-sheet').showModal();
  clearInterval(pauseTimer);
  pauseTimer = setInterval(() => { pending.wait -= 1; updateSheet(); }, 1000);
  updateSheet();
}

function sheetReady() {
  return pending && pending.wait <= 0 && (!settings.askIntent || $('intent').value.trim().length >= 3);
}

function updateSheet() {
  if (!pending) return;
  if (pending.wait <= 0) clearInterval(pauseTimer);
  $('pause-text').hidden = !settings.pause;
  $('pause-text').textContent = pending.wait > 0 ? `Take a breath. ${pending.wait}` : 'Still want to open it?';
  $('launch-go').setAttribute('aria-disabled', String(!sheetReady()));
}

$('intent').addEventListener('input', updateSheet);
$('launch-go').addEventListener('click', (event) => {
  if (!sheetReady() || blockedReason(pending.app)) return event.preventDefault();
  startSession(pending.app, settings.askIntent ? $('intent').value.trim() : '');
  event.currentTarget.href = siteUrl(pending.link);
  setTimeout(() => { $('launch-sheet').close(); render(); });
});
$('launch-sheet').addEventListener('close', () => { clearInterval(pauseTimer); pending = null; });
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));

$('finish').addEventListener('click', () => { endSession(); render(); });

function renderLaunchers() {
  $('launchers').replaceChildren(...Object.entries(APPS).map(([app, info]) => {
    const reason = blockedReason(app);
    const left = limitLeft(app);
    const note = reason || `${spoken(usedOn(dayKey(), app))} today${left < Infinity ? `, ${spoken(left)} left` : ''}`;
    const box = el('section', { className: 'app' },
      el('div', { className: 'app-head' }, el('h2', { textContent: info.name }), el('span', { className: 'muted', textContent: note })));
    box.style.setProperty('--app', `var(--${app})`);
    box.classList.add(app);
    const tiles = el('div', { className: 'tiles' });
    box.append(tiles);
    for (const link of info.links) {
      if (settings.dmsOnly && !link.dm) continue;
      const a = el('a', { className: 'launch', id: link.id, href: link.url }, icon(link.dm ? 'dm' : 'feed'), link.label);
      if (link.dm) a.classList.add('main');
      if (reason) a.setAttribute('aria-disabled', 'true');
      a.addEventListener('click', (event) => onLaunch(event, app, link));
      tiles.append(a);
    }
    return box;
  }));
}

function greeting(locked) {
  if (locked) return 'Rest now';
  if (session) return 'Make it count';
  const h = new Date().getHours();
  return h < 5 ? 'Still up?' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function skyPhase() {
  const h = new Date().getHours();
  return downtimeLeft() || h < 5 || h >= 20 ? 'night' : h < 8 ? 'dawn' : h < 17 ? 'day' : 'dusk';
}

function renderSky() {
  const line = $('day-path');
  const length = line.getTotalLength();
  const spot = (minute) => line.getPointAtLength((minute / 1440) * length);
  const now = spot(minuteNow());
  $('orb').setAttribute('transform', `translate(${now.x} ${now.y})`);

  const w = downtimeWindow();
  $('night-path').style.display = w ? '' : 'none';
  $('label-sleep').textContent = $('label-wake').textContent = '';
  if (!w) return;
  $('night-path').style.strokeDasharray = w.start < w.end
    ? `0 ${w.start} ${w.end - w.start} 1440`
    : `${w.end} ${w.start - w.end} ${1440 - w.start} 0`;
  for (const [id, minute] of [['label-sleep', w.start], ['label-wake', w.end]]) {
    const p = spot(minute);
    const left = p.x < 200;
    $(id).setAttribute('x', p.x + (left ? 12 : -12));
    $(id).setAttribute('y', p.y + 10);
    $(id).setAttribute('text-anchor', left ? 'start' : 'end');
    $(id).textContent = timeLabel(minute).replace(':00', '');
  }
  if (Math.abs(spot(w.start).x - spot(w.end).x) < 110) $('label-sleep').textContent = '';
}

function renderHome() {
  const locked = downtimeLeft();
  const w = downtimeWindow();
  $('greeting').textContent = greeting(locked);
  $('status').textContent = locked ? 'The feeds will still be there tomorrow.'
    : w ? `${spoken(untilDowntime())} until downtime` : 'Downtime is off';
  renderSky();
  $('setup-hint').hidden = settings.setupDone;
  $('lock').hidden = !locked;
  if (locked) {
    $('lock-text').textContent = `Instagram and TikTok unlock at ${timeLabel(w.end)}.`;
  }
  $('active').hidden = !session;
  if (session) {
    $('active-label').textContent = `${APPS[session.app].name} time ${session.forever ? 'so far' : 'left'}`;
    $('active').style.setProperty('--app', `var(--${session.app})`);
    $('active-intent').textContent = session.intent ? `You came for: ${session.intent}` : '';
  }
  $('picker').hidden = Boolean(session || locked);
  document.querySelectorAll('[name="len"]').forEach((r) => { r.checked = r.value === settings.len; });
  $('custom-row').hidden = settings.len !== 'custom';
  if (document.activeElement !== $('custom-min')) $('custom-min').value = settings.customMin;
  renderLaunchers();
}

function renderStats() {
  const today = dayKey();
  const apps = Object.keys(APPS);
  const [ig, tt] = apps.map((app) => usedOn(today, app));
  $('today-total').textContent = spoken(ig + tt);
  $('donut').style.setProperty('--split', `${ig + tt ? (ig / (ig + tt)) * 100 : 0}%`);
  $('donut').classList.toggle('empty', !(ig + tt));
  $('today-split').replaceChildren(...apps.map((app) => {
    const term = el('dt', { className: 'key', textContent: APPS[app].name });
    term.style.setProperty('--app', `var(--${app})`);
    return el('div', {}, term, el('dd', { textContent: spoken(usedOn(today, app)) }));
  }));

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - 6 + i);
    const key = dayKey(d);
    const parts = apps.map((app) => usedOn(key, app));
    return { d, key, parts, total: parts[0] + parts[1] };
  });
  const max = Math.max(...days.map((d) => d.total), MIN);
  $('week').replaceChildren(...days.map(({ d, parts, total }) => {
    const col = el('div', { className: 'col' }, ...parts.map((ms, i) => {
      const bar = el('i', { className: apps[i] });
      bar.style.height = `${(ms / max) * 100}%`;
      return bar;
    }));
    const name = d.toLocaleDateString([], { weekday: 'short' });
    return el('div', { className: 'day' }, el('span', { textContent: `${Math.round(total / MIN)}m` }), col, el('span', { textContent: name }));
  }));

  const used = days.filter((d) => d.total);
  $('average').textContent = used.length ? `${spoken(used.reduce((sum, d) => sum + d.total, 0) / used.length)} average` : '';

  const past = days.filter((d) => d.key !== today && usage[d.key]);
  const saved = past.reduce((sum, d) => sum + Math.max(0, settings.baseline * MIN - d.total), 0);
  $('reclaimed').hidden = !settings.baseline || !past.length;
  $('reclaimed').textContent = `About ${spoken(saved)} reclaimed on the past days you used this app, against your old average.`;

  const log = load('reasons', {});
  const list = log.day === today ? log.list : [];
  $('reasons').replaceChildren(...(list.length
    ? [...list].reverse().map((r) => el('li', {}, r.text, el('br'), el('span', { textContent: `${APPS[r.app].name}, ${new Date(r.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` })))
    : [el('li', { className: 'muted', textContent: 'Nothing yet today. Your reasons show up here as you open things.' })]));
}

function buildSettings() {
  $('settings-form').replaceChildren(...GROUPS.map(([title, items]) => el('fieldset', { className: 'panel' },
    el('legend', { className: title.toLowerCase().replace(' ', '-') }, icon(ICONS[title] ? title : 'feed'), title),
    ...items.map(([key, type, label, help]) => {
      const input = el('input', type === true
        ? { type: 'checkbox', className: 'switch', checked: settings[key] }
        : type === 'time'
          ? { type: 'time', required: true, value: settings[key] }
          : { type: 'number', inputMode: 'numeric', min: 0, max: 720, value: settings[key] });
      if (type === true) input.setAttribute('role', 'switch');
      input.addEventListener('change', () => changeSetting(key, type, input));
      const text = el('span', { textContent: label });
      if (help) text.append(el('small', { textContent: help }));
      return el('label', { className: 'row' }, text, input);
    }))));
}

function changeSetting(key, type, input) {
  if (type === true) settings[key] = input.checked;
  else if (type === 'time') settings[key] = input.value || DEFAULTS[key];
  else settings[key] = Math.min(720, Math.max(0, Math.round(Number(input.value)) || 0));
  if (type !== true) input.value = settings[key];
  save('settings', settings);
  render();
}

function renderSettings() {
  $('strict-note').hidden = !settings.strict;
  document.querySelectorAll('#settings-form fieldset').forEach((f) => { f.disabled = settings.strict; });
  $('reset').disabled = settings.strict;
  $('setup-done').hidden = settings.setupDone;
}

function render() {
  document.documentElement.classList.toggle('calm', settings.calm);
  document.documentElement.dataset.phase = skyPhase();
  const view = ['stats', 'settings'].find((v) => location.hash === '#' + v) || 'home';
  for (const name of ['home', 'stats', 'settings']) $('view-' + name).hidden = name !== view;
  document.querySelectorAll('.tabs a').forEach((a) => {
    if (a.hash === '#' + view) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  ({ home: renderHome, stats: renderStats, settings: renderSettings })[view]();
  tick();
}

let lastState = '';
function tick() {
  if (session && Date.now() >= session.end) {
    const { app, start, end } = session;
    endSession();
    $('done-text').textContent = `Your ${APPS[app].name} session ran ${spoken(end - start)}. Did you get what you came for?`;
    if (!$('done-sheet').open) $('done-sheet').showModal();
    beep();
    return render();
  }
  const locked = downtimeLeft();
  const state = [Boolean(locked), Boolean(session), dayKey(), Math.floor(Date.now() / MIN)].join();
  if (state !== lastState) {
    lastState = state;
    return render();
  }
  if (locked) {
    $('lock-count').textContent = clock(locked);
    if ($('launch-sheet').open) $('launch-sheet').close();
  }
  if (session) {
    const left = session.end - Date.now();
    $('active-count').textContent = clock(session.forever ? elapsed() : left);
    $('active-ring').style.strokeDashoffset = session.forever ? 0 : 100 * (1 - Math.min(1, left / session.total));
  }
}

document.querySelectorAll('[name="len"]').forEach((r) => r.addEventListener('change', () => {
  settings.len = r.value;
  save('settings', settings);
  render();
}));
$('custom-min').addEventListener('change', () => {
  settings.customMin = Math.min(180, Math.max(1, Math.round(Number($('custom-min').value)) || 20));
  $('custom-min').value = settings.customMin;
  save('settings', settings);
});

let unlockTimer = 0;
let unlockWait = 0;
function updateUnlock() {
  const typed = $('passage-input').value.trim().replace(/\s+/g, ' ');
  $('unlock-go').disabled = unlockWait > 0 || typed !== PASSAGE;
  $('unlock-go').textContent = unlockWait > 0 ? `Wait ${unlockWait} seconds` : 'Turn it off';
}
$('unlock').addEventListener('click', () => {
  unlockWait = UNLOCK_WAIT;
  $('passage').textContent = PASSAGE;
  $('passage-input').value = '';
  clearInterval(unlockTimer);
  unlockTimer = setInterval(() => { if (unlockWait > 0) unlockWait -= 1; updateUnlock(); }, 1000);
  updateUnlock();
  $('unlock-sheet').showModal();
});
$('passage-input').addEventListener('input', updateUnlock);
$('passage-input').addEventListener('paste', (event) => event.preventDefault());
$('unlock-sheet').addEventListener('close', () => clearInterval(unlockTimer));
$('unlock-go').addEventListener('click', () => {
  settings.strict = false;
  save('settings', settings);
  $('unlock-sheet').close();
  buildSettings();
  render();
});

$('setup-done').addEventListener('click', () => {
  settings.setupDone = true;
  save('settings', settings);
  render();
});
$('reset').addEventListener('click', () => {
  if (!confirm('Erase all settings, usage and reasons on this device?')) return;
  for (const key of ['settings', 'usage', 'session', 'reasons']) localStorage.removeItem('sl.' + key);
  location.replace(location.pathname);
});
document.querySelectorAll('[data-script]').forEach((a) => {
  a.addEventListener('click', () => { a.href = safariUrl(new URL(a.dataset.script, location.origin + location.pathname).href); });
});

window.addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
window.addEventListener('pageshow', render);
$('settings-form').addEventListener('submit', (event) => event.preventDefault());

buildSettings();
render();
setInterval(tick, 500);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
