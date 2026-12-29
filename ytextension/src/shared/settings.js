(function () {
  'use strict';

  const YTX = (globalThis.YTX = globalThis.YTX || {});

  const DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    hideHomeFeed: true,
    hideShortsGuide: true,
    hideShortsHome: true,
    hideShortsSearch: true,
    hideWatchRelated: true
  });

  const SETTINGS_KEY = 'settings';
  const PINS_KEY = 'pins';
  const SCHEMA_VERSION = 1;

  function normalizeSettings(raw) {
    const result = { ...DEFAULT_SETTINGS };
    if (raw && typeof raw === 'object') {
      for (const key of Object.keys(DEFAULT_SETTINGS)) {
        if (typeof raw[key] === 'boolean') result[key] = raw[key];
      }
    }
    return result;
  }

  async function loadSettings() {
    const data = await browser.storage.local.get({ [SETTINGS_KEY]: null });
    return normalizeSettings(data[SETTINGS_KEY]);
  }

  async function saveSettings(settings) {
    const normalized = normalizeSettings(settings);
    await browser.storage.local.set({
      [SETTINGS_KEY]: normalized,
      schemaVersion: SCHEMA_VERSION
    });
    return normalized;
  }

  async function patchSettings(patch) {
    const current = await loadSettings();
    return saveSettings({ ...current, ...patch });
  }

  function normalizePin(pin) {
    if (!pin || typeof pin !== 'object') return null;

    const parsed = YTX.parseYouTubeUrl(pin.url);
    if (!parsed) return null;

    const fallbackTitle = parsed.type === 'playlist' ? 'Плейлист' : 'Видео';

    return {
      type: parsed.type,
      id: parsed.id,
      url: parsed.url,
      title: typeof pin.title === 'string' && pin.title.trim() ? pin.title.trim() : fallbackTitle,
      thumbnail: typeof pin.thumbnail === 'string' ? pin.thumbnail : '',
      channel: typeof pin.channel === 'string' ? pin.channel : '',
      duration: typeof pin.duration === 'string' ? pin.duration : '',
      itemCount: Number.isFinite(pin.itemCount) ? pin.itemCount : 0,
      addedAt: Number.isFinite(pin.addedAt) ? pin.addedAt : Date.now()
    };
  }

  async function loadPins() {
    const data = await browser.storage.local.get({ [PINS_KEY]: [] });
    const pins = Array.isArray(data[PINS_KEY]) ? data[PINS_KEY] : [];
    return pins.map(normalizePin).filter(Boolean);
  }

  async function savePins(pins) {
    const normalized = pins.map(normalizePin).filter(Boolean);
    await browser.storage.local.set({
      [PINS_KEY]: normalized,
      schemaVersion: SCHEMA_VERSION
    });
    return normalized;
  }

  async function addPin(pin) {
    const next = normalizePin(pin);
    if (!next) return { added: false, reason: 'invalid' };

    const pins = await loadPins();
    const index = pins.findIndex((p) => p.type === next.type && p.id === next.id);

    if (index !== -1) {
      pins[index] = { ...pins[index], ...next, addedAt: pins[index].addedAt };
      await savePins(pins);
      return { added: false, reason: 'exists', pin: pins[index] };
    }

    pins.push(next);
    await savePins(pins);
    return { added: true, pin: next };
  }

  async function removePin(type, id) {
    const pins = await loadPins();
    const next = pins.filter((p) => !(p.type === type && p.id === id));
    if (next.length === pins.length) return false;
    await savePins(next);
    return true;
  }

  async function reorderPins(type, id, targetIndex) {
    const pins = await loadPins();
    const from = pins.findIndex((p) => p.type === type && p.id === id);
    if (from === -1) return pins;

    const [moved] = pins.splice(from, 1);
    const clamped = Math.max(0, Math.min(targetIndex, pins.length));
    pins.splice(clamped, 0, moved);
    return savePins(pins);
  }

  YTX.settings = {
    DEFAULT_SETTINGS,
    SETTINGS_KEY,
    PINS_KEY,
    normalizeSettings,
    loadSettings,
    saveSettings,
    patchSettings,
    loadPins,
    savePins,
    addPin,
    removePin,
    reorderPins
  };
})();
