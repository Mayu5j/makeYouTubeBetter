(function () {
  'use strict';

  const YTX = (globalThis.YTX = globalThis.YTX || {});

  const PIN_LINK_ID = 'ytx-pin-link';
  const PIN_PAGE_ID = 'ytx-pin-page';

  const LINK_PATTERNS = [
    '*://*.youtube.com/watch*',
    '*://*.youtube.com/playlist*',
    '*://*.youtube.com/shorts/*',
    '*://youtu.be/*'
  ];

  const PAGE_PATTERNS = [
    '*://*.youtube.com/watch*',
    '*://*.youtube.com/playlist*',
    '*://*.youtube.com/shorts/*'
  ];

  function createMenus() {
    return browser.contextMenus
      .removeAll()
      .then(() => {
        browser.contextMenus.create({
          id: PIN_LINK_ID,
          title: 'Закрепить на главной YouTube',
          contexts: ['link'],
          targetUrlPatterns: LINK_PATTERNS
        });
        browser.contextMenus.create({
          id: PIN_PAGE_ID,
          title: 'Закрепить на главной YouTube',
          contexts: ['page'],
          documentUrlPatterns: PAGE_PATTERNS
        });
      })
      .catch((error) => console.error('[YTX] failed to create context menus', error));
  }

  createMenus();

  browser.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId !== PIN_LINK_ID && info.menuItemId !== PIN_PAGE_ID) return;
    const url = info.menuItemId === PIN_LINK_ID ? info.linkUrl : info.pageUrl;
    handlePin(url, tab && tab.id).catch((error) =>
      console.error('[YTX] failed to pin url', url, error)
    );
  });

  async function resolveFromTab(tabId, url) {
    if (typeof tabId !== 'number') return null;

    try {
      const response = await browser.tabs.sendMessage(tabId, {
        type: 'ytx-resolve-pin',
        url
      });
      if (response && response.ok && response.pin) return response.pin;
    } catch (_) {
      // Вкладка не YouTube или content script недоступен — берём метаданные сами.
    }
    return null;
  }

  async function fetchVideoMeta(video) {
    const endpoint =
      'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(video.url);
    const response = await fetch(endpoint, { credentials: 'omit' });
    if (!response.ok) throw new Error(`oembed ${response.status}`);

    const data = await response.json();
    return {
      title: typeof data.title === 'string' ? data.title : '',
      thumbnail: typeof data.thumbnail_url === 'string' ? data.thumbnail_url : '',
      channel: typeof data.author_name === 'string' ? data.author_name : '',
      duration: '',
      itemCount: 0
    };
  }

  async function fetchPlaylistMeta(playlist) {
    const endpoint =
      'https://www.youtube.com/feeds/videos.xml?playlist_id=' + encodeURIComponent(playlist.id);
    const response = await fetch(endpoint, { credentials: 'omit' });
    if (!response.ok) throw new Error(`playlist feed ${response.status}`);

    const xml = await response.text();
    const doc = new DOMParser().parseFromString(xml, 'text/xml');

    const titleNode = doc.getElementsByTagName('title')[0];
    const title = titleNode ? titleNode.textContent.trim() : '';

    let thumbnail = '';
    const thumbs = doc.getElementsByTagName('media:thumbnail');
    if (thumbs.length) thumbnail = thumbs[0].getAttribute('url') || '';

    if (!thumbnail) {
      const match = xml.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
      if (match) {
        thumbnail = `https://i.ytimg.com/vi/${match[1].trim()}/hqdefault.jpg`;
      }
    }

    return { title, thumbnail, channel: '', duration: '', itemCount: 0 };
  }

  async function buildPin(url, tabId) {
    const parsed = YTX.parseYouTubeUrl(url);
    if (!parsed) return null;

    const fromTab = await resolveFromTab(tabId, url);
    if (fromTab) return fromTab;

    let meta = { title: '', thumbnail: '', channel: '', duration: '', itemCount: 0 };

    try {
      meta = parsed.type === 'video' ? await fetchVideoMeta(parsed) : await fetchPlaylistMeta(parsed);
    } catch (error) {
      console.warn('[YTX] metadata fetch failed, pinning with fallback', error);
    }

    return {
      type: parsed.type,
      id: parsed.id,
      url: parsed.url,
      title: meta.title || (parsed.type === 'playlist' ? 'Плейлист' : 'Видео'),
      thumbnail:
        meta.thumbnail ||
        (parsed.type === 'video' ? `https://i.ytimg.com/vi/${parsed.id}/hqdefault.jpg` : ''),
      channel: meta.channel || '',
      duration: meta.duration || '',
      itemCount: meta.itemCount || 0
    };
  }

  async function handlePin(url, tabId) {
    const pin = await buildPin(url, tabId);
    if (!pin) return;

    const result = await YTX.settings.addPin(pin);

    if (typeof tabId === 'number') {
      try {
        await browser.tabs.sendMessage(tabId, { type: 'ytx-pin-result', result });
      } catch (_) {
        // Вкладка не YouTube — молча сохранили.
      }
    }
  }
})();
