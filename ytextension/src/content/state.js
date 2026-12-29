(function () {
  'use strict';

  const YTX = (globalThis.YTX = globalThis.YTX || {});
  const settingsApi = YTX.settings;

  let current = { ...settingsApi.DEFAULT_SETTINGS };
  const listeners = new Set();
  let initialized = false;
  let resolveReady;
  const ready = new Promise((resolve) => {
    resolveReady = resolve;
  });

  function apply(raw) {
    current = settingsApi.normalizeSettings(raw);
    const root = document.documentElement;

    if (root) {
      root.dataset.ytx = current.enabled ? 'on' : 'off';
      root.dataset.ytxHomeFeed = current.hideHomeFeed ? 'off' : 'on';
      root.dataset.ytxShortsGuide = current.hideShortsGuide ? 'on' : 'off';
      root.dataset.ytxShortsHome = current.hideShortsHome ? 'on' : 'off';
      root.dataset.ytxShortsSearch = current.hideShortsSearch ? 'on' : 'off';
      root.dataset.ytxWatchRelated = current.hideWatchRelated ? 'on' : 'off';
    }

    for (const listener of listeners) {
      try {
        listener(current);
      } catch (error) {
        console.error('[YTX] state listener failed', error);
      }
    }
  }

  function init() {
    if (initialized) return ready;
    initialized = true;

    if (document.documentElement) {
      apply(current);
    } else {
      document.addEventListener('DOMContentLoaded', () => apply(current), { once: true });
    }

    settingsApi
      .loadSettings()
      .then((settings) => {
        apply(settings);
        resolveReady(settings);
      })
      .catch((error) => {
        console.error('[YTX] failed to load settings', error);
        resolveReady(current);
      });

    browser.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      const change = changes[settingsApi.SETTINGS_KEY];
      if (!change) return;
      apply(change.newValue);
    });

    return ready;
  }

  YTX.state = {
    init,
    apply,
    ready,
    get: () => ({ ...current }),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };
})();
