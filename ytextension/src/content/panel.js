(function () {
  'use strict';

  const YTX = (globalThis.YTX = globalThis.YTX || {});

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const PIN_PATH =
    'M14.5 3.5 20.5 9.5 19 11l-1.6-.5-3.6 3.6.9 3.2-1.4 1.4-3.7-3.7L5 19.5l-.5.5-1-1 .5-.5 ' +
    '4.5-4.5-3.7-3.7 1.4-1.4 3.2.9 3.6-3.6L12.5 5l1.4-1.4Z';

  const TRIGGER_STYLES = `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 auto;
      color: var(--yt-spec-text-primary, #0f0f0f);
    }
    :host([data-theme="dark"]) {
      color: var(--yt-spec-text-primary, #f1f1f1);
    }
    .trigger {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: inherit;
      cursor: pointer;
    }
    .trigger:hover { background: var(--yt-spec-10-percent-layer, rgba(128, 128, 128, 0.18)); }
    .trigger:focus-visible { outline: 2px solid #3ea6ff; outline-offset: -2px; }
    .trigger svg { display: block; }
  `;

  const PANEL_STYLES = `
    :host {
      --ytx-bg: var(--yt-spec-raised-background, #212121);
      --ytx-text: var(--yt-spec-text-primary, #f1f1f1);
      --ytx-text-2: var(--yt-spec-text-secondary, #aaaaaa);
      --ytx-border: var(--yt-spec-10-percent-layer, rgba(255, 255, 255, 0.14));
      --ytx-hover: var(--yt-spec-10-percent-layer, rgba(255, 255, 255, 0.08));
      --ytx-red: #ff0033;
    }
    :host([data-theme="light"]) {
      --ytx-bg: var(--yt-spec-raised-background, #ffffff);
      --ytx-text: var(--yt-spec-text-primary, #0f0f0f);
      --ytx-text-2: var(--yt-spec-text-secondary, #606060);
      --ytx-border: var(--yt-spec-10-percent-layer, rgba(0, 0, 0, 0.12));
      --ytx-hover: var(--yt-spec-10-percent-layer, rgba(0, 0, 0, 0.06));
    }
    .panel {
      position: fixed;
      top: 64px;
      right: 16px;
      z-index: 2147483000;
      width: 320px;
      max-height: calc(100vh - 96px);
      overflow: auto;
      box-sizing: border-box;
      background: var(--ytx-bg);
      color: var(--ytx-text);
      border: 1px solid var(--ytx-border);
      border-radius: 14px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.38);
      font-family: "Roboto", "Arial", sans-serif;
      font-size: 13px;
      line-height: 1.3;
      opacity: 0;
      visibility: hidden;
      transform: translateY(-6px) scale(0.98);
      transition: opacity 0.14s ease, transform 0.14s ease, visibility 0.14s ease;
      pointer-events: none;
    }
    .panel.open {
      opacity: 1;
      visibility: visible;
      transform: none;
      pointer-events: auto;
    }
    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 10px 10px 14px;
      border-bottom: 1px solid var(--ytx-border);
    }
    .head-title { font-size: 14px; font-weight: 700; }
    .close {
      width: 28px;
      height: 28px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: var(--ytx-text);
      font-size: 22px;
      line-height: 1;
      cursor: pointer;
    }
    .close:hover { background: var(--ytx-hover); }
    .body { padding: 4px 0 6px; }
    .section-title {
      padding: 12px 14px 4px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--ytx-text-2);
    }
    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 9px 14px;
      cursor: pointer;
    }
    .row:hover { background: var(--ytx-hover); }
    .master { font-weight: 600; }
    .label { min-width: 0; }
    .sub {
      margin: 0 0 4px 14px;
      padding-left: 10px;
      border-left: 2px solid var(--ytx-border);
    }
    .sub .row { padding: 7px 12px 7px 10px; color: var(--ytx-text-2); }
    .disabled .row:not(.master),
    .disabled .sub,
    .disabled .section-title:not(:first-of-type) { opacity: 0.55; }
    .switch {
      position: relative;
      display: inline-flex;
      flex: 0 0 auto;
      width: 38px;
      height: 22px;
    }
    .switch input {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      margin: 0;
      opacity: 0;
      z-index: 1;
      cursor: pointer;
    }
    .track {
      position: absolute;
      inset: 0;
      border-radius: 999px;
      background: rgba(128, 128, 128, 0.45);
      transition: background 0.15s ease;
    }
    .track::after {
      content: "";
      position: absolute;
      top: 3px;
      left: 3px;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: #ffffff;
      transition: transform 0.15s ease;
    }
    .switch input:checked + .track { background: var(--ytx-red); }
    .switch input:checked + .track::after { transform: translateX(16px); }
    .switch input:indeterminate + .track { background: rgba(255, 0, 51, 0.55); }
    .switch input:indeterminate + .track::after { transform: translateX(8px); }
    .switch input:focus-visible + .track { outline: 2px solid #3ea6ff; outline-offset: 2px; }
    .switch input:disabled + .track { opacity: 0.5; }
    .switch input:disabled { cursor: default; }
    .foot {
      padding: 10px 14px 12px;
      border-top: 1px solid var(--ytx-border);
    }
    .hint { font-size: 11px; line-height: 1.5; color: var(--ytx-text-2); }
    .pins-count {
      margin-top: 6px;
      font-size: 12px;
      font-weight: 600;
      color: var(--ytx-text);
    }
    .pin-section[hidden] { display: none; }
    .pin-section .section-title { padding-bottom: 6px; }
    .disabled .pin-section .section-title { opacity: 1; }
    .pin-actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 2px 14px 8px;
    }
    .pin-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      padding: 8px 12px;
      box-sizing: border-box;
      border: 1px solid var(--ytx-border);
      border-radius: 999px;
      background: transparent;
      color: var(--ytx-text);
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
    }
    .pin-btn[hidden] { display: none; }
    .pin-btn:hover { background: var(--ytx-hover); }
    .pin-btn:focus-visible { outline: 2px solid #3ea6ff; outline-offset: 2px; }
    .pin-btn svg { width: 16px; height: 16px; flex: 0 0 auto; }
    .pin-btn.pinned {
      border-color: rgba(255, 0, 51, 0.55);
      color: var(--ytx-red);
    }
    .pin-btn.pinned:hover { background: rgba(255, 0, 51, 0.08); }
  `;

  let triggerHost = null;
  let panelHost = null;
  let panelShadow = null;
  let panelEl = null;
  let isOpen = false;
  let pins = [];
  let pinSectionEl = null;
  let initialized = false;
  let docListenersAdded = false;

  const themeObserver = new MutationObserver(syncTheme);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function makePinIcon() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '22');
    svg.setAttribute('height', '22');
    svg.setAttribute('fill', 'currentColor');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', PIN_PATH);
    svg.appendChild(path);
    return svg;
  }

  function makeRow(key, labelText, className) {
    const row = el('label', className ? `row ${className}` : 'row');

    const label = el('span', 'label', labelText);

    const sw = el('span', 'switch');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.dataset.key = key;
    const track = el('span', 'track');
    sw.append(input, track);

    row.append(label, sw);
    return row;
  }

  function makePinButton(kind, labelText) {
    const button = el('button', 'pin-btn');
    button.type = 'button';
    button.dataset.pinKind = kind;
    button.hidden = true;
    button.appendChild(makePinIcon());
    button.appendChild(el('span', 'pin-btn-label', labelText));
    return button;
  }

  function getCurrentTargets() {
    const targets = { video: null, playlist: null };
    if (!YTX.parseYouTubeUrl) return targets;

    try {
      const parsed = YTX.parseYouTubeUrl(location.href);
      if (parsed && parsed.type === 'video') targets.video = parsed;

      const list = new URL(location.href).searchParams.get('list');
      if (list && !list.startsWith('RD')) {
        const playlist = YTX.parseYouTubeUrl(
          `https://www.youtube.com/playlist?list=${encodeURIComponent(list)}`
        );
        if (playlist && playlist.type === 'playlist') targets.playlist = playlist;
      }
    } catch (error) {
      console.error('[YTX] failed to detect current page target', error);
    }
    return targets;
  }

  function buildPanel() {
    const panel = el('div', 'panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'YouTube Clean Feed');
    panel.setAttribute('aria-hidden', 'true');

    const head = el('div', 'head');
    const close = el('button', 'close', '×');
    close.type = 'button';
    close.title = 'Закрыть';
    close.setAttribute('aria-label', 'Закрыть');
    head.append(el('span', 'head-title', 'YouTube Clean Feed'), close);

    const body = el('div', 'body');
    const addSection = (titleText) => body.appendChild(el('div', 'section-title', titleText));

    body.appendChild(makeRow('enabled', 'Включить расширение', 'master'));

    const pinSection = el('div', 'pin-section');
    pinSection.dataset.pinSection = '';
    pinSection.hidden = true;
    pinSection.appendChild(el('div', 'section-title', 'Текущая страница'));
    const pinActions = el('div', 'pin-actions');
    pinActions.append(
      makePinButton('video', 'Закрепить видео'),
      makePinButton('playlist', 'Закрепить плейлист')
    );
    pinSection.appendChild(pinActions);
    body.appendChild(pinSection);

    addSection('Главная');
    body.appendChild(makeRow('hideHomeFeed', 'Скрывать ленту рекомендаций'));

    addSection('Shorts');
    body.appendChild(makeRow('hideShorts', 'Скрывать Shorts'));
    const sub = el('div', 'sub');
    sub.append(
      makeRow('hideShortsGuide', 'В левой панели'),
      makeRow('hideShortsHome', 'На главной и в подписках'),
      makeRow('hideShortsSearch', 'В поиске')
    );
    body.appendChild(sub);

    addSection('Страница видео');
    body.appendChild(makeRow('hideWatchRelated', 'Скрывать рекомендованные справа'));

    const foot = el('div', 'foot');
    foot.appendChild(
      el(
        'div',
        'hint',
        'Кнопки выше закрепляют открытые видео и плейлисты. ПКМ по ссылке тоже работает.'
      )
    );
    const count = el('div', 'pins-count', 'Закреплено: 0');
    count.dataset.pinsCount = '';
    foot.appendChild(count);

    panel.append(head, body, foot);
    return { panel, close, body, pinSection };
  }

  function syncTheme() {
    const theme = document.documentElement.hasAttribute('dark') ? 'dark' : 'light';
    if (triggerHost) triggerHost.dataset.theme = theme;
    if (panelHost) panelHost.dataset.theme = theme;
  }

  function ensureTrigger() {
    const end = document.querySelector('ytd-masthead #end');
    if (!end) return;

    if (triggerHost && triggerHost.isConnected && triggerHost.parentElement === end) return;

    if (triggerHost) triggerHost.remove();
    triggerHost = document.createElement('div');
    triggerHost.id = 'ytx-panel-trigger';
    triggerHost.style.cssText =
      'display:flex;align-items:center;height:100%;margin-inline-end:4px;flex:0 0 auto;';

    const shadow = triggerHost.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = TRIGGER_STYLES;
    shadow.appendChild(style);

    const button = el('button', 'trigger');
    button.type = 'button';
    button.title = 'YouTube Clean Feed';
    button.setAttribute('aria-label', 'YouTube Clean Feed');
    button.appendChild(makePinIcon());
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      setOpen(!isOpen);
    });
    shadow.appendChild(button);

    const buttons = end.querySelector('#buttons');
    if (buttons) end.insertBefore(triggerHost, buttons);
    else end.appendChild(triggerHost);

    syncTheme();
  }

  function refreshUi() {
    if (!panelShadow) return;

    const settings = YTX.state.get();
    const inputs = panelShadow.querySelectorAll('input[data-key]');

    for (const input of inputs) {
      const key = input.dataset.key;

      if (key === 'enabled') {
        input.checked = !!settings.enabled;
        input.disabled = false;
        continue;
      }

      input.disabled = !settings.enabled;

      if (key === 'hideShorts') {
        const values = [
          settings.hideShortsGuide,
          settings.hideShortsHome,
          settings.hideShortsSearch
        ];
        const onCount = values.filter(Boolean).length;
        input.checked = onCount === values.length;
        input.indeterminate = onCount > 0 && onCount < values.length;
      } else {
        input.checked = !!settings[key];
      }
    }

    const body = panelShadow.querySelector('.body');
    if (body) body.classList.toggle('disabled', !settings.enabled);

    updatePinButtons();

    const count = panelShadow.querySelector('[data-pins-count]');
    if (count) count.textContent = `Закреплено: ${pins.length}`;
  }

  function updatePinButtons() {
    if (!pinSectionEl) return;
    const targets = getCurrentTargets();
    let any = false;

    for (const button of pinSectionEl.querySelectorAll('button[data-pin-kind]')) {
      const kind = button.dataset.pinKind;
      const target = targets[kind];
      if (!target) {
        button.hidden = true;
        continue;
      }

      any = true;
      button.hidden = false;
      const pinned = pins.some((pin) => pin.type === target.type && pin.id === target.id);
      const noun = kind === 'playlist' ? 'плейлист' : 'видео';
      button.classList.toggle('pinned', pinned);
      button.dataset.pinned = pinned ? '1' : '0';
      const label = button.querySelector('.pin-btn-label');
      if (label) label.textContent = pinned ? `Открепить ${noun}` : `Закрепить ${noun}`;
      button.title = pinned
        ? 'Уже закреплено на главной — нажмите, чтобы открепить'
        : kind === 'playlist'
          ? 'Закрепить текущий плейлист на главной'
          : 'Закрепить текущее видео на главной';
    }

    pinSectionEl.hidden = !any;
  }

  async function onPinButtonClick(event) {
    const button = event.target && event.target.closest ? event.target.closest('button[data-pin-kind]') : null;
    if (!button || button.hidden) return;

    const kind = button.dataset.pinKind;
    const target = getCurrentTargets()[kind];
    if (!target) return;

    const pinned = pins.some((pin) => pin.type === target.type && pin.id === target.id);

    try {
      if (pinned) {
        const removed = await YTX.settings.removePin(target.type, target.id);
        if (removed) {
          pins = pins.filter((pin) => !(pin.type === target.type && pin.id === target.id));
          YTX.toast.show('Откреплено');
          refreshUi();
        }
        return;
      }

      let pin = null;
      if (YTX.metadata && typeof YTX.metadata.currentPin === 'function') {
        pin = YTX.metadata.currentPin(kind);
      }
      if (!pin || pin.type !== target.type || pin.id !== target.id) {
        pin = {
          type: target.type,
          id: target.id,
          url: target.url,
          title: kind === 'playlist' ? 'Плейлист' : 'Видео',
          thumbnail:
            YTX.metadata && typeof YTX.metadata.fallbackThumb === 'function'
              ? YTX.metadata.fallbackThumb(target)
              : '',
          channel: '',
          duration: '',
          itemCount: 0
        };
      }

      const result = await YTX.settings.addPin(pin);
      pins = await YTX.settings.loadPins();
      if (result.added) YTX.toast.show('Закреплено на главной');
      else if (result.reason === 'exists') YTX.toast.show('Уже есть в закреплённых');
      else YTX.toast.show('Не удалось закрепить');
      refreshUi();
    } catch (error) {
      console.error('[YTX] pin action failed', error);
      YTX.toast.show('Не удалось закрепить');
    }
  }

  function setOpen(open) {
    isOpen = !!open;
    if (!panelEl) return;
    panelEl.classList.toggle('open', isOpen);
    panelEl.setAttribute('aria-hidden', String(!isOpen));
    if (isOpen) refreshUi();
  }

  function onToggleChange(event) {
    const input = event.target;
    if (!input || !input.dataset || !input.dataset.key) return;

    const key = input.dataset.key;

    if (key === 'hideShorts') {
      const value = input.checked;
      input.indeterminate = false;
      YTX.settings.patchSettings({
        hideShortsGuide: value,
        hideShortsHome: value,
        hideShortsSearch: value
      });
      return;
    }

    YTX.settings.patchSettings({ [key]: input.checked });
  }

  function onDocumentClick(event) {
    if (!isOpen) return;
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    if (path.includes(panelHost) || (triggerHost && path.includes(triggerHost))) return;
    setOpen(false);
  }

  function onDocumentKeydown(event) {
    if (event.key === 'Escape' && isOpen) setOpen(false);
  }

  function ensurePanel() {
    if (!document.body) return;
    if (panelHost && panelHost.isConnected) return;

    panelHost = document.createElement('div');
    panelHost.id = 'ytx-panel';
    panelHost.style.cssText = 'all: initial;';
    panelShadow = panelHost.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = PANEL_STYLES;
    panelShadow.appendChild(style);

    const { panel, close, body, pinSection } = buildPanel();
    panelEl = panel;
    pinSectionEl = pinSection;
    panelShadow.appendChild(panel);

    close.addEventListener('click', () => setOpen(false));
    body.addEventListener('change', onToggleChange);
    pinSection.addEventListener('click', onPinButtonClick);

    document.body.appendChild(panelHost);

    if (!docListenersAdded) {
      docListenersAdded = true;
      document.addEventListener('click', onDocumentClick, true);
      document.addEventListener('keydown', onDocumentKeydown, true);
    }

    syncTheme();
    refreshUi();
    setOpen(isOpen);
  }

  function refresh() {
    ensureTrigger();
    ensurePanel();
    syncTheme();
    refreshUi();
  }

  function init() {
    if (initialized) return;
    initialized = true;

    ensureTrigger();
    ensurePanel();

    YTX.state.subscribe(() => refreshUi());

    YTX.settings
      .loadPins()
      .then((loaded) => {
        pins = loaded;
        refreshUi();
      })
      .catch((error) => console.error('[YTX] failed to load pins', error));

    browser.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;

      if (changes[YTX.settings.PINS_KEY]) {
        const next = changes[YTX.settings.PINS_KEY].newValue;
        pins = Array.isArray(next) ? next : [];
        refreshUi();
      }

      if (changes[YTX.settings.SETTINGS_KEY]) refreshUi();
    });

    if (document.documentElement) {
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['dark']
      });
    }
  }

  YTX.panel = { init, refresh, close: () => setOpen(false) };
})();
