(function () {
  'use strict';

  const YTX = (globalThis.YTX = globalThis.YTX || {});

  let host = null;
  let shadow = null;
  let timer = null;

  const STYLES = `
    :host { all: initial; }
    .toast {
      font-family: "Roboto", "Arial", sans-serif;
      font-size: 14px;
      line-height: 20px;
      color: #fff;
      background: rgba(28, 28, 28, 0.95);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 10px;
      padding: 10px 18px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
      opacity: 0;
      transform: translateY(8px);
      transition: opacity 0.16s ease, transform 0.16s ease;
      white-space: nowrap;
    }
    .toast.visible { opacity: 1; transform: translateY(0); }
  `;

  function ensureHost() {
    if (host && host.isConnected) return;

    host = document.createElement('div');
    host.id = 'ytx-toast';
    host.style.cssText =
      'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);' +
      'z-index:2147483647;pointer-events:none;';
    shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = STYLES;
    shadow.appendChild(style);

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.hidden = true;
    shadow.appendChild(toast);

    document.body.appendChild(host);
  }

  function show(message, timeout = 2200) {
    if (!document.body) return;
    ensureHost();

    const el = shadow.querySelector('.toast');
    el.textContent = message;
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('visible'));

    clearTimeout(timer);
    timer = setTimeout(() => {
      el.classList.remove('visible');
      setTimeout(() => {
        if (!el.classList.contains('visible')) el.hidden = true;
      }, 200);
    }, timeout);
  }

  YTX.toast = { show };
})();
