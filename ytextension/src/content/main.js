(function () {
  'use strict';

  const YTX = (globalThis.YTX = globalThis.YTX || {});

  let refreshTimer = null;

  function refresh() {
    try {
      YTX.home.refresh();
    } catch (error) {
      console.error('[YTX] home refresh failed', error);
    }
    try {
      YTX.panel.refresh();
    } catch (error) {
      console.error('[YTX] panel refresh failed', error);
    }
  }

  function scheduleRefresh() {
    if (refreshTimer !== null) return;
    refreshTimer = setTimeout(() => {
      refreshTimer = null;
      refresh();
    }, 120);
  }

  function onMessage(message) {
    if (!message || typeof message !== 'object') return undefined;

    if (message.type === 'ytx-resolve-pin') {
      let pin = null;
      try {
        pin = YTX.metadata.resolvePin(message.url);
      } catch (error) {
        console.error('[YTX] failed to resolve pin from page', error);
      }
      if (pin && pin.title) return Promise.resolve({ ok: true, pin });
      return Promise.resolve({ ok: false });
    }

    if (message.type === 'ytx-pin-result') {
      const result = message.result || {};
      if (result.added) YTX.toast.show('Закреплено на главной');
      else if (result.reason === 'exists') YTX.toast.show('Уже есть в закреплённых');
      else YTX.toast.show('Не удалось закрепить');
      return undefined;
    }

    return undefined;
  }

  function boot() {
    YTX.home.init();
    YTX.panel.init();
    refresh();

    window.addEventListener('yt-navigate-finish', scheduleRefresh);
    window.addEventListener('yt-page-data-updated', scheduleRefresh);
    window.addEventListener('popstate', scheduleRefresh);

    const observer = new MutationObserver(scheduleRefresh);
    observer.observe(document.body, { childList: true, subtree: true });

    // Страховка на случай, если YouTube дорисовал шапку/главную без мутаций после boot.
    for (const delay of [400, 1200, 2500]) setTimeout(refresh, delay);
  }

  // Настройки применяются сразу на document_start, до отрисовки страницы.
  YTX.state.init();

  browser.runtime.onMessage.addListener(onMessage);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
