// ==UserScript==
// @name         Instagram Clean
// @namespace    sociallite-personal
// @version      1.0.0
// @description  Messages, Stories, search and Following without Reels, Explore, suggested posts or ads.
// @match        *://*.instagram.com/*
// @run-at       document-start
// @inject-into  content
// @grant        none
// @noframes
// ==/UserScript==

(() => {
  'use strict';

  const DEFAULTS = {
    gray: false, pill: true, remind: 5, dmsOnly: false, strict: false,
    igReels: true, igExplore: true, igSuggested: true, igAds: true, igGuard: true,
    igFeed: false, igStories: false, igComments: false, igPostSearch: false,
  };
  const GUARD = 'igGuard';
  const INBOX = '/direct/inbox/';
  const FOLLOWING = '/?variant=following';
  const SEARCH = '/explore/';
  const BOUNCED = 'Instagram kept sending you back to a page you have hidden.';

  const videoId = (path) => path.match(/^\/(?:[\w.]+\/)?reels?\/(?!audio(?:\/|$))([\w-]+)/)?.[1] || '';
  const isFeed = (url) => url.pathname === '/';
  const singlePage = () => !/^\/reels\//.test(location.pathname) && document.querySelectorAll('video').length < 2;
  const inChat = () => /^\/direct\//.test(location.pathname);
  const isFollowing = (url) => new URLSearchParams(url.search).get('variant') === 'following';

  function routeKind(url) {
    if (url.pathname === '/') return isFollowing(url) ? 'following' : 'home';
    if (/^\/explore\/?$/.test(url.pathname)) return 'explore';
    return videoId(url.pathname) ? 'video' : 'other';
  }

  // Returns where to go instead when a page is blocked, or null when it is fine.
  function allowedTarget(url) {
    const path = url.pathname;
    if (setting('dmsOnly')) {
      const ok = /^\/(direct|accounts|challenge|auth_platform|oauth|consent|privacy|legal|stories|p)(\/|$)/.test(path) || videoId(path);
      if (!ok) return INBOX;
    }
    if (setting('igReels') && /^\/reels(\/|$)/.test(path) && !videoId(path)) return setting('igFeed') ? INBOX : FOLLOWING;
    // /reels/ID is the endless viewer. /reel/ID is a page with only that Reel.
    if (setting('igGuard') && /^\/reels\//.test(path) && videoId(path)) return '/reel/' + videoId(path) + '/';
    if (setting('igPostSearch') && /^\/explore\/search\//.test(path)) return SEARCH;
    if (setting('igComments') && /\/comments\/?$/.test(path)) return path.replace(/comments\/?$/, '');
    return null;
  }

  // Search on phones lives on the Explore page, so its tab stays and only the grid goes.
  function styles() {
    const on = (kind) => 'html[data-sl-route="' + kind + '"] ';
    return hide(setting('igReels'), ['a[href="/reels/"]', 'a[href^="/reels/?"]'])
      + hide(setting('igExplore'), ['main a[href^="/p/"]', 'main a[href*="/reel/"]', 'main a[href^="/reels/"]', 'main [role="progressbar"]'], on('explore'))
      + hide(setting('igSuggested') || setting('igFeed'), ['main article', '[data-sl-feed]'], on('home'))
      + hide(setting('igFeed'), ['main article'], on('following'))
      + hide(setting('igStories'), ['[data-pagelet="story_tray"]'])
      + hide(setting('igComments'), ['a[href$="/comments/"]', '[data-sl-comment]'])
      + hide(setting('dmsOnly'), ['a[href="/"]', 'a[href="/explore/"]', 'a[href="/reels/"]']);
  }

  const AD = /^(ad|sponsored)$/i;
  const SUGGESTED = /^(suggested for you|suggested posts|suggested reels|suggested threads)$/i;
  const leaves = (node) => [...node.querySelectorAll('span,h2,h3,h4')].filter((x) => !x.childElementCount);

  let followButton = null;
  function scan() {
    const kind = routeKind(location);
    const suggested = setting('igSuggested');

    if (kind === 'home' || kind === 'following') {
      const articles = [...document.querySelectorAll('main article:not([data-sl-hide])')];
      for (const article of articles) {
        const labels = leaves(article).slice(0, 40).map((x) => x.textContent.trim());
        if ((setting('igAds') && labels.some((t) => AD.test(t))) || (suggested && labels.some((t) => SUGGESTED.test(t)))) {
          article.dataset.slHide = '';
        }
      }
      if (suggested && kind === 'following') {
        const heading = [...document.querySelectorAll('main span, main h2, main h3, main h4')]
          .find((x) => !x.childElementCount && /^suggested posts$/i.test(x.textContent.trim()) && !x.closest('article'));
        if (heading) {
          for (const article of articles) {
            if (heading.compareDocumentPosition(article) & Node.DOCUMENT_POSITION_FOLLOWING) article.dataset.slHide = '';
          }
        }
      }
    }

    // Hiding the whole feed block, not just its posts, stops Instagram from loading more in the background.
    if (kind === 'home' && (suggested || setting('igFeed')) && !document.querySelector('[data-sl-feed]')) {
      const tray = document.querySelector('main [data-pagelet="story_tray"]');
      let block = document.querySelector('main article');
      if (tray && block) {
        while (block.parentElement && !block.parentElement.contains(tray)) block = block.parentElement;
        block.dataset.slFeed = '';
      }
    }

    const wantButton = kind === 'home' && suggested && !setting('igFeed') && !setting('dmsOnly') && document.querySelector('a[href="/direct/inbox/"]');
    if (wantButton && !followButton?.isConnected) {
      followButton = button('Open Following feed', true, () => location.assign(FOLLOWING));
      followButton.style.cssText += ';position:fixed;left:16px;bottom:calc(env(safe-area-inset-bottom) + 64px);width:calc(100% - 32px);max-width:420px;z-index:10';
      root().append(followButton);
    } else if (!wantButton && followButton) {
      followButton.remove();
      followButton = null;
    }

    // On wide screens Search has its own button, which makes the Explore link redundant.
    if (setting('igExplore')) {
      const searchIcon = [...document.querySelectorAll('svg[aria-label="Search"]')].some((s) => !s.closest('a[href="/explore/"]') && s.closest('a,[role="button"]'));
      for (const link of document.querySelectorAll('a[href="/explore/"]')) link.toggleAttribute('data-sl-hide', searchIcon);
    }
    if (setting('igComments')) {
      for (const icon of document.querySelectorAll('svg[aria-label="Comment"]')) {
        const control = icon.closest('[role="button"],button');
        if (control) control.dataset.slComment = '';
      }
    }
  }

  const STORE = 'sociallite-personal';
  const root = () => document.documentElement;

  // ---------- Settings handed over by the launcher in the link's #sl= part ----------

  const read = () => {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
  };
  const isObject = (x) => x !== null && typeof x === 'object';
  let state = read();

  function takeHandover() {
    const match = location.hash.match(/^#sl=(.+)$/);
    if (!match) return;
    history.replaceState(history.state, '', location.pathname + location.search);
    let data;
    try { data = JSON.parse(decodeURIComponent(match[1])); } catch { return; }
    if (!isObject(data) || data.v !== 1) return;
    const set = {};
    for (const [key, value] of Object.entries(DEFAULTS)) {
      const given = isObject(data.set) ? data.set[key] : undefined;
      set[key] = typeof given === typeof value ? given : value;
    }
    const pair = (x) => isObject(x) && Number.isFinite(x.start) && Number.isFinite(x.end);
    state = {
      set,
      downtime: pair(data.downtime) ? { start: data.downtime.start, end: data.downtime.end } : null,
      session: pair(data.session) ? { start: data.session.start, end: data.session.end } : null,
    };
    save();
  }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {}
  }

  takeHandover();
  const setting = (key) => (isObject(state.set) && key in state.set ? state.set[key] : DEFAULTS[key]);
  if (state.session && !setting('strict') && Date.now() - state.session.end > 10 * 60000) {
    state.session = null;
    save();
  }

  // ---------- Page elements ----------

  const FONT = '-apple-system, system-ui, sans-serif';
  function make(tag, css, text) {
    const node = document.createElement(tag);
    node.style.cssText = css;
    if (text) node.textContent = text;
    return node;
  }
  function button(text, primary, onClick) {
    const node = make('button', 'display:block;width:100%;min-height:50px;margin-top:12px;border:0;border-radius:14px;cursor:pointer;'
      + 'font:600 17px ' + FONT + ';' + (primary ? 'background:#f0b86a;color:#241703' : 'background:#252d39;color:#edf0f4'), text);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
  }

  let screen = null;
  let screenId = '';
  function showScreen(id, title, text, buttons = []) {
    if (screenId === id && screen.isConnected) return;
    hideScreen();
    screenId = id;
    screen = make('div', 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;background:#10141a;color:#edf0f4');
    screen.setAttribute('role', 'dialog');
    screen.setAttribute('aria-modal', 'true');
    screen.setAttribute('aria-label', title);
    const box = make('div', 'width:100%;max-width:380px;font:17px/1.45 ' + FONT);
    box.append(
      make('div', 'font:700 30px/1.15 ' + FONT + ';color:#edf0f4;margin-bottom:10px', title),
      make('div', 'color:#a3aebd;margin-bottom:16px', text),
      ...buttons,
    );
    screen.append(box);
    root().append(screen);
  }
  function hideScreen() {
    screen?.remove();
    screen = null;
    screenId = '';
  }

  let pill = null;
  function showPill(text) {
    if (!text) { pill?.remove(); pill = null; return; }
    if (!pill?.isConnected) {
      pill = make('div', 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 6px);transform:translateX(-50%);z-index:2147483645;'
        + 'padding:3px 11px;border-radius:12px;background:#10141a;color:#f0b86a;pointer-events:none;font:600 13px ' + FONT + ';font-variant-numeric:tabular-nums');
      root().append(pill);
    }
    pill.textContent = text;
  }

  function toast(text) {
    const node = make('div', 'position:fixed;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom) + 72px);z-index:2147483646;'
      + 'padding:14px 18px;border-radius:14px;background:#252d39;color:#edf0f4;text-align:center;pointer-events:none;font:600 16px/1.4 ' + FONT, text);
    node.setAttribute('role', 'status');
    root().append(node);
    setTimeout(() => node.remove(), 6000);
  }

  // ---------- Hiding ----------

  let sheet = null;
  function applyStyles() {
    if (!root()) return;
    if (!sheet) {
      sheet = document.createElement('style');
      sheet.textContent = '[data-sl-hide]{display:none!important}' + (setting('gray') ? 'html{filter:grayscale(1)!important}' : '') + styles();
    }
    if (!sheet.isConnected) (document.head || root()).append(sheet);
    const kind = routeKind(location);
    if (root().dataset.slRoute !== kind) root().dataset.slRoute = kind;
  }
  const hide = (on, selectors, scope = '') => (on ? selectors.map((s) => scope + s).join(',') + '{display:none!important}' : '');

  // ---------- Keeping to allowed pages ----------

  function redirect(target) {
    const key = STORE + '-redirect';
    let last = {};
    try { last = JSON.parse(sessionStorage.getItem(key)) || {}; } catch {}
    if (last.target === target && Date.now() - last.at < 10000) {
      showScreen('blocked', 'Nothing to scroll here', BOUNCED, [
        button('Search', true, () => location.assign(SEARCH)),
        button('Go back', false, () => history.back()),
      ]);
      return;
    }
    try { sessionStorage.setItem(key, JSON.stringify({ target, at: Date.now() })); } catch {}
    location.replace(target);
  }

  let lastTap = { at: 0, id: '' };
  addEventListener('click', (event) => {
    const link = event.target instanceof Element && event.target.closest('a[href]');
    let url = null;
    if (link) { try { url = new URL(link.href); } catch {} }
    const same = url && url.host === location.host;
    lastTap = { at: Date.now(), id: same ? videoId(url.pathname) : '' };
    if (!same || event.metaKey || event.ctrlKey) return;
    const target = allowedTarget(url);
    if (!target) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (location.pathname + location.search !== target) location.assign(target);
  }, true);

  // ---------- One shared video at a time ----------

  const lock = { id: '', url: '' };
  const guarding = () => Boolean(lock.id);

  function updateLock(before) {
    const id = setting(GUARD) ? videoId(location.pathname) : '';
    if (!id) { lock.id = ''; return; }
    if (!lock.id) {
      // A feed can rewrite the address while it scrolls. Only a page load or a tap counts as opening a video.
      const opened = !before || !isFeed(before) || Date.now() - lastTap.at < 2000;
      if (opened) { lock.id = id; lock.url = location.href; }
    } else if (id !== lock.id) {
      location.replace(lock.url);
    }
  }

  // A shared video can also open on top of a chat without changing the address.
  function inChatViewer(target) {
    if (!setting(GUARD) || !inChat()) return false;
    for (let node = target; node instanceof Element && node !== document.body; node = node.parentElement) {
      if ([...node.querySelectorAll('video')].some((v) => v.offsetHeight > innerHeight * 0.6)) return true;
    }
    return false;
  }
  const guardsScroll = (target) => !onScreen(target) && ((guarding() && !singlePage()) || inChatViewer(target));

  function canScrollInside(target, down) {
    for (let node = target; node instanceof Element && node !== document.body && node !== root(); node = node.parentElement) {
      const room = node.scrollHeight - node.clientHeight;
      if (room < 5 || !/auto|scroll/.test(getComputedStyle(node).overflowY)) continue;
      if (node.querySelector('video')) return false;
      return down ? node.scrollTop < room - 1 : node.scrollTop > 0;
    }
    return false;
  }
  const isTyping = (node) => node instanceof Element && Boolean(node.closest('input,textarea,select,[contenteditable="true"]'));
  const onScreen = (node) => Boolean(screen && screen.contains(node));
  const stop = (event) => {
    if (event.cancelable) event.preventDefault();
    event.stopImmediatePropagation();
  };

  let touch = null;
  addEventListener('touchstart', (event) => {
    const t = event.touches[0];
    touch = { x: t.clientX, y: t.clientY };
  }, { capture: true, passive: true });
  const onDrag = (event) => {
    if (!touch || !guardsScroll(event.target) || (event.touches && event.touches.length > 1)) return;
    const point = event.touches ? event.touches[0] : event;
    const dy = touch.y - point.clientY;
    if (Math.abs(dy) <= Math.abs(touch.x - point.clientX)) return;
    if (!canScrollInside(event.target, dy > 0)) stop(event);
  };
  addEventListener('touchmove', onDrag, { capture: true, passive: false });
  addEventListener('pointerdown', (event) => { touch = { x: event.clientX, y: event.clientY }; }, true);
  addEventListener('pointerup', (event) => { if (event.pointerType === 'mouse') touch = null; }, true);
  addEventListener('pointermove', onDrag, true);
  addEventListener('wheel', (event) => {
    if (guardsScroll(event.target) && !canScrollInside(event.target, event.deltaY > 0)) stop(event);
  }, { capture: true, passive: false });
  addEventListener('keydown', (event) => {
    if (guardsScroll(event.target) && !isTyping(event.target) && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'j', 'k'].includes(event.key)) stop(event);
  }, true);
  addEventListener('ended', (event) => {
    if (!guarding() || !(event.target instanceof HTMLVideoElement)) return;
    event.stopImmediatePropagation();
    event.target.currentTime = 0;
    event.target.play().catch(() => {});
  }, true);

  // ---------- Timer, downtime and strict mode ----------

  const LAUNCHER = 'Open SocialLite from your Home Screen';

  function inDowntime() {
    if (!state.downtime) return false;
    const now = new Date();
    const minute = now.getHours() * 60 + now.getMinutes();
    const { start, end } = state.downtime;
    return (minute - start + 1440) % 1440 < (end - start + 1440) % 1440;
  }

  function endedButtons() {
    if (setting('strict')) return [];
    const list = [];
    if (!state.session.extended) {
      list.push(button('One more minute', true, () => {
        state.session = { ...state.session, end: Date.now() + 60000, extended: true };
        save();
        update();
      }));
    }
    list.push(button('Continue without a timer', false, () => {
      state.session = null;
      save();
      update();
    }));
    return list;
  }

  const nextReminder = () => Date.now() + setting('remind') * 60000;
  let remindAt = nextReminder();

  function checkTime() {
    const left = state.session ? state.session.end - Date.now() : 0;
    if (inDowntime()) showScreen('downtime', 'Downtime', 'This is your time to rest. The site unlocks when downtime ends.');
    else if (state.session && left <= 0) showScreen('ended', "Time's up", LAUNCHER + ' if you want to start another session.', endedButtons());
    else if (setting('strict') && !state.session) showScreen('strict', 'Start with a reason', 'Strict mode is on. ' + LAUNCHER + ' to begin a session.');
    else if (screenId && screenId !== 'blocked') hideScreen();

    const minutes = Math.floor(left / 60000);
    const seconds = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
    showPill(setting('pill') && left > 0 && !screenId ? minutes + ':' + seconds : '');

    if (screenId) {
      for (const media of document.querySelectorAll('video,audio')) if (!media.paused) media.pause();
    } else if (setting('remind') > 0 && Date.now() >= remindAt) {
      remindAt = nextReminder();
      if (!document.hidden) toast('Still here for the reason you opened this?');
    }
  }

  // ---------- Main loop ----------

  // The sites change pages without reloading, and that is not visible from a content script, so compare addresses.
  let current = null;
  function update() {
    if (!root()) return;
    if (location.href !== current?.href) {
      const before = current;
      current = new URL(location.href);
      if (screenId === 'blocked') hideScreen();
      const target = allowedTarget(current);
      if (target && location.pathname + location.search !== target) redirect(target);
      else updateLock(before);
    }
    applyStyles();
    checkTime();
    scan();
  }

  update();
  setInterval(update, 300);
  addEventListener('popstate', update);
  document.addEventListener('DOMContentLoaded', update);
})();
