(function () {
  'use strict';

  const YTX = (globalThis.YTX = globalThis.YTX || {});

  const HOST_ID = 'ytx-home';

  const STYLES = `
    :host {
      display: block;
      width: 100%;
      box-sizing: border-box;
      font-family: "Roboto", "Arial", sans-serif;
      --ytx-text: var(--yt-spec-text-primary, #0f0f0f);
      --ytx-text-2: var(--yt-spec-text-secondary, #606060);
      --ytx-chip: var(--yt-spec-badge-chip-background, rgba(0, 0, 0, 0.05));
    }
    :host([data-theme="dark"]) {
      --ytx-text: var(--yt-spec-text-primary, #f1f1f1);
      --ytx-text-2: var(--yt-spec-text-secondary, #aaaaaa);
      --ytx-chip: var(--yt-spec-badge-chip-background, rgba(255, 255, 255, 0.1));
    }
    .ytx-section { box-sizing: border-box; padding: 0 24px 8px; }
    .ytx-head { display: flex; align-items: center; gap: 10px; padding: 10px 0 14px; }
    .ytx-head-title { font-size: 20px; font-weight: 700; color: var(--ytx-text); }
    .ytx-head-count {
      font-size: 12px; color: var(--ytx-text-2); background: var(--ytx-chip);
      border-radius: 999px; padding: 2px 9px;
    }
    .ytx-grid {
      display: grid;
      grid-template-columns: repeat(1, minmax(0, 1fr));
      gap: 20px 16px;
    }
    @media (min-width: 700px) { .ytx-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (min-width: 1100px) { .ytx-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    @media (min-width: 1600px) { .ytx-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
    .ytx-card {
      position: relative; cursor: pointer; border-radius: 12px; outline: none;
      transition: transform 0.12s ease;
    }
    .ytx-card:focus-visible { box-shadow: 0 0 0 2px #3ea6ff; }
    .ytx-card.ytx-dragging { opacity: 0.4; }
    .ytx-thumb {
      position: relative; width: 100%; aspect-ratio: 16 / 9;
      border-radius: 12px; overflow: hidden; background: var(--ytx-chip);
    }
    .ytx-thumb img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .ytx-thumb-fallback {
      display: flex; align-items: center; justify-content: center;
      width: 100%; height: 100%; font-size: 12px; font-weight: 700;
      letter-spacing: 0.08em; color: var(--ytx-text-2);
      background: linear-gradient(135deg, rgba(255, 0, 51, 0.18), rgba(62, 166, 255, 0.18));
    }
    .ytx-badge, .ytx-type {
      position: absolute; color: #fff; background: rgba(0, 0, 0, 0.8);
      border-radius: 4px; font-size: 12px; font-weight: 500; padding: 1px 5px;
    }
    .ytx-badge { right: 6px; bottom: 6px; }
    .ytx-type { left: 6px; bottom: 6px; font-size: 11px; font-weight: 600; }
    .ytx-unpin {
      position: absolute; top: 6px; right: 6px; width: 28px; height: 28px;
      display: flex; align-items: center; justify-content: center;
      border: 0; border-radius: 50%; background: rgba(0, 0, 0, 0.78);
      color: #fff; font-size: 18px; line-height: 1; cursor: pointer;
      opacity: 0; transition: opacity 0.12s ease;
    }
    .ytx-card:hover .ytx-unpin, .ytx-unpin:focus-visible { opacity: 1; }
    .ytx-unpin:hover { background: #f00; }
    .ytx-meta { padding: 10px 2px 0; }
    .ytx-title {
      margin: 0; font-size: 15px; font-weight: 600; line-height: 1.35;
      color: var(--ytx-text); display: -webkit-box; -webkit-line-clamp: 2;
      -webkit-box-orient: vertical; overflow: hidden;
    }
    .ytx-sub {
      margin-top: 4px; font-size: 13px; color: var(--ytx-text-2);
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .ytx-empty {
      padding: 48px 24px; text-align: center; color: var(--ytx-text-2);
      font-size: 14px; line-height: 1.6;
    }
    .ytx-empty b { color: var(--ytx-text); font-weight: 600; }
  `;

  let host = null;
  let shadow = null;
  let pins = [];
  let initialized = false;
  let lastRenderKey = '';
  let draggedEl = null;
  let suppressClickUntil = 0;

  const themeObserver = new MutationObserver(syncTheme);

  function homeBrowse() {
    return document.querySelector('ytd-browse[page-subtype="home"]');
  }

  function syncTheme() {
    if (!host) return;
    host.dataset.theme = document.documentElement.hasAttribute('dark') ? 'dark' : 'light';
  }

  function ensureHost() {
    const browse = homeBrowse();
    if (!browse) return null;
    if (host && host.isConnected) return host;

    host = document.createElement('div');
    host.id = HOST_ID;
    host.style.cssText = 'display:block;width:100%;box-sizing:border-box;';
    shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = STYLES;
    shadow.appendChild(style);

    const grid = browse.querySelector('ytd-rich-grid-renderer');
    if (grid && grid.parentElement) {
      grid.parentElement.insertBefore(host, grid);
    } else {
      browse.appendChild(host);
    }

    lastRenderKey = '';
    syncTheme();
    return host;
  }

  function emptyState() {
    const el = document.createElement('div');
    el.className = 'ytx-empty';
    el.innerHTML =
      'Лента рекомендаций скрыта.<br>' +
      'Закрепите видео или плейлист: <b>ПКМ → «Закрепить на главной»</b>.';
    return el;
  }

  function buildCard(pin) {
    const card = document.createElement('article');
    card.className = 'ytx-card';
    card.draggable = true;
    card.tabIndex = 0;
    card.setAttribute('role', 'link');
    card.dataset.key = `${pin.type}:${pin.id}`;
    card.dataset.url = pin.url;
    card.title = pin.title;

    const thumb = document.createElement('div');
    thumb.className = 'ytx-thumb';

    if (pin.thumbnail) {
      const img = document.createElement('img');
      img.src = pin.thumbnail;
      img.alt = '';
      img.loading = 'lazy';
      img.draggable = false;
      thumb.appendChild(img);
    } else {
      const fallback = document.createElement('div');
      fallback.className = 'ytx-thumb-fallback';
      fallback.textContent = 'ПЛЕЙЛИСТ';
      thumb.appendChild(fallback);
    }

    if (pin.type === 'video' && pin.duration) {
      const badge = document.createElement('span');
      badge.className = 'ytx-badge';
      badge.textContent = pin.duration;
      thumb.appendChild(badge);
    }

    if (pin.type === 'playlist') {
      const type = document.createElement('span');
      type.className = 'ytx-type';
      type.textContent = pin.itemCount > 0 ? `Плейлист · ${pin.itemCount}` : 'Плейлист';
      thumb.appendChild(type);
    }

    const unpin = document.createElement('button');
    unpin.className = 'ytx-unpin';
    unpin.type = 'button';
    unpin.title = 'Открепить';
    unpin.setAttribute('aria-label', 'Открепить');
    unpin.textContent = '×';
    thumb.appendChild(unpin);

    const meta = document.createElement('div');
    meta.className = 'ytx-meta';
    const title = document.createElement('h3');
    title.className = 'ytx-title';
    title.textContent = pin.title;
    meta.appendChild(title);

    if (pin.channel) {
      const sub = document.createElement('div');
      sub.className = 'ytx-sub';
      sub.textContent = pin.channel;
      meta.appendChild(sub);
    }

    card.append(thumb, meta);
    return card;
  }

  function render(force = false) {
    if (!host || !shadow) return;

    const settings = YTX.state.get();
    const key =
      `${settings.hideHomeFeed ? 1 : 0}#` +
      pins.map((pin) => `${pin.type}:${pin.id}:${pin.title}`).join('|');

    if (!force && key === lastRenderKey) return;
    lastRenderKey = key;

    for (const child of [...shadow.children]) {
      if (child.tagName !== 'STYLE') child.remove();
    }

    if (!pins.length) {
      if (!settings.hideHomeFeed) {
        host.style.display = 'none';
        return;
      }
      host.style.display = 'block';
      shadow.appendChild(emptyState());
      return;
    }

    host.style.display = 'block';

    const section = document.createElement('section');
    section.className = 'ytx-section';

    const head = document.createElement('div');
    head.className = 'ytx-head';
    const title = document.createElement('div');
    title.className = 'ytx-head-title';
    title.textContent = 'Закреплённое';
    const count = document.createElement('div');
    count.className = 'ytx-head-count';
    count.textContent = String(pins.length);
    head.append(title, count);

    const grid = document.createElement('div');
    grid.className = 'ytx-grid';
    pins.forEach((pin) => grid.appendChild(buildCard(pin)));

    section.append(head, grid);
    shadow.appendChild(section);
    wireGrid(grid);
  }

  function navigate(card) {
    if (card.dataset.url) location.href = card.dataset.url;
  }

  function onGridClick(event) {
    const unpin = event.target.closest('.ytx-unpin');
    if (unpin) {
      event.preventDefault();
      event.stopPropagation();
      const card = unpin.closest('.ytx-card');
      if (!card) return;
      const index = card.dataset.key.indexOf(':');
      const type = card.dataset.key.slice(0, index);
      const id = card.dataset.key.slice(index + 1);
      YTX.settings.removePin(type, id).then((removed) => {
        if (removed) YTX.toast.show('Откреплено');
      });
      return;
    }

    const card = event.target.closest('.ytx-card');
    if (!card || Date.now() < suppressClickUntil) return;
    navigate(card);
  }

  function onGridKeydown(event) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const card = event.target.closest('.ytx-card');
    if (!card) return;
    event.preventDefault();
    navigate(card);
  }

  function onDragStart(event) {
    const card = event.target.closest('.ytx-card');
    if (!card) return;
    draggedEl = card;
    card.classList.add('ytx-dragging');
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', card.dataset.key);
  }

  function onDragOver(event) {
    if (!draggedEl) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';

    const target = event.target.closest('.ytx-card');
    if (!target || target === draggedEl) return;

    const rect = target.getBoundingClientRect();
    const after = event.clientX > rect.left + rect.width / 2;
    target.parentElement.insertBefore(draggedEl, after ? target.nextSibling : target);
  }

  function onDragEnd() {
    if (!draggedEl) return;
    draggedEl.classList.remove('ytx-dragging');
    draggedEl = null;
    suppressClickUntil = Date.now() + 300;
    persistOrder();
  }

  async function persistOrder() {
    if (!shadow) return;

    const keys = [...shadow.querySelectorAll('.ytx-card')].map((card) => card.dataset.key);
    const current = await YTX.settings.loadPins();
    const byKey = new Map(current.map((pin) => [`${pin.type}:${pin.id}`, pin]));
    const ordered = keys.map((key) => byKey.get(key)).filter(Boolean);

    for (const pin of current) {
      if (!keys.includes(`${pin.type}:${pin.id}`)) ordered.push(pin);
    }

    await YTX.settings.savePins(ordered);
  }

  function wireGrid(grid) {
    grid.addEventListener('click', onGridClick);
    grid.addEventListener('keydown', onGridKeydown);
    grid.addEventListener('dragstart', onDragStart);
    grid.addEventListener('dragover', onDragOver);
    grid.addEventListener('dragend', onDragEnd);
    grid.addEventListener('drop', (event) => event.preventDefault());
  }

  function refresh() {
    const browse = homeBrowse();
    if (!browse) {
      if (host) {
        host.remove();
        host = null;
        shadow = null;
        lastRenderKey = '';
      }
      return;
    }

    ensureHost();
    syncTheme();
    render();
  }

  function init() {
    if (initialized) return;
    initialized = true;

    YTX.state.subscribe(() => {
      if (host) render();
    });

    YTX.settings
      .loadPins()
      .then((loaded) => {
        pins = loaded;
        refresh();
      })
      .catch((error) => console.error('[YTX] failed to load pins', error));

    browser.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;

      if (changes[YTX.settings.PINS_KEY]) {
        const next = changes[YTX.settings.PINS_KEY].newValue;
        pins = Array.isArray(next) ? next.filter((pin) => pin && pin.url) : [];
        if (host) render();
      }

      if (changes[YTX.settings.SETTINGS_KEY] && host) render();
    });

    if (document.documentElement) {
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['dark']
      });
    }
  }

  YTX.home = { init, refresh };
})();
