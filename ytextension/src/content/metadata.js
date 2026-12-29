(function () {
  'use strict';

  const YTX = (globalThis.YTX = globalThis.YTX || {});

  const CARD_SELECTOR = [
    'ytd-rich-item-renderer',
    'ytd-video-renderer',
    'ytd-grid-video-renderer',
    'ytd-playlist-renderer',
    'ytd-grid-playlist-renderer',
    'ytd-compact-video-renderer',
    'ytd-compact-playlist-renderer',
    'ytd-playlist-panel-video-renderer',
    'ytd-reel-item-renderer',
    'yt-lockup-view-model',
    'ytm-shorts-lockup-view-model'
  ].join(',');

  function cleanText(value) {
    if (!value) return '';
    return String(value).replace(/\s+/g, ' ').trim();
  }

  function pickText(root, selectors) {
    for (const selector of selectors) {
      const el = root.querySelector(selector);
      if (!el) continue;
      const text = cleanText(el.textContent || el.getAttribute('title'));
      if (text) return text;
    }
    return '';
  }

  function metaContent(selector) {
    const el = document.querySelector(selector);
    return el ? cleanText(el.getAttribute('content')) : '';
  }

  function imageUrlFrom(img) {
    if (!img) return '';

    const candidates = [img.currentSrc, img.src, img.getAttribute('data-thumb')];
    const srcset = img.getAttribute('srcset') || '';
    if (srcset) candidates.push(srcset.split(',')[0].trim().split(/\s+/)[0]);

    for (const src of candidates) {
      if (src && !src.startsWith('data:')) return src;
    }
    return '';
  }

  function imageFrom(root) {
    const img = root.querySelector('img');
    return imageUrlFrom(img);
  }

  function isVisible(node) {
    if (!node || !node.isConnected) return false;
    const rect = node.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const style = getComputedStyle(node);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }

  function pickVisible(selector) {
    for (const node of document.querySelectorAll(selector)) {
      if (isVisible(node)) return node;
    }
    return null;
  }

  function itemCountFromText(text) {
    const source = cleanText(text);
    if (!source) return 0;

    const slash = source.match(/\/\s*(\d[\d\s.,]*)/);
    if (slash) {
      const value = Number(slash[1].replace(/[^\d]/g, ''));
      if (Number.isFinite(value) && value > 0) return value;
    }

    const match = source.match(/(\d[\d\s.,]*)\s*(?:videos?|видео|ролик(?:ов|а)?)/i);
    if (!match) return 0;

    const value = Number(match[1].replace(/[^\d]/g, ''));
    return Number.isFinite(value) ? value : 0;
  }

  function durationFrom(root) {
    return pickText(root, [
      'ytd-thumbnail-overlay-time-status-renderer #text',
      'ytd-thumbnail-overlay-time-status-renderer',
      '.ytp-time-duration'
    ]);
  }

  function itemCountFrom(root) {
    if (!root) return 0;

    const direct = pickText(root, ['#video-count', '#stats']);
    const source = direct || cleanText(root.textContent || '');
    const match = source.match(/(\d[\d\s.,]*)\s*(?:видео|videos?)/i);
    if (!match) return 0;

    const value = Number(match[1].replace(/[^\d]/g, ''));
    return Number.isFinite(value) ? value : 0;
  }

  function channelFrom(root) {
    return pickText(root, [
      '#channel-name a',
      '#channel-name',
      'ytd-channel-name a',
      'ytd-channel-name',
      '.yt-content-metadata-view-model__metadata-row'
    ]);
  }

  function titleFrom(root) {
    return pickText(root, [
      '#video-title',
      '#video-title-link',
      '#playlist-title',
      'h3 a',
      'h3',
      '.yt-lockup-metadata-view-model__title',
      '#title'
    ]);
  }

  function fallbackThumb(parsed) {
    if (parsed.type === 'video') {
      return `https://i.ytimg.com/vi/${parsed.id}/hqdefault.jpg`;
    }
    return '';
  }

  function cardToPin(card, parsed) {
    return {
      type: parsed.type,
      id: parsed.id,
      url: parsed.url,
      title: titleFrom(card) || (parsed.type === 'playlist' ? 'Плейлист' : 'Видео'),
      thumbnail: imageFrom(card) || fallbackThumb(parsed),
      channel: channelFrom(card),
      duration: parsed.type === 'video' ? durationFrom(card) : '',
      itemCount: parsed.type === 'playlist' ? itemCountFrom(card) : 0
    };
  }

  function matchesTarget(anchor, target) {
    const href = anchor.getAttribute('href') || '';
    if (!href) return false;

    if (target.type === 'playlist') {
      return new RegExp(`[?&]list=${target.id}(?:[&#]|$)`).test(href);
    }

    const parsed = YTX.parseYouTubeUrl(href);
    return !!parsed && parsed.type === 'video' && parsed.id === target.id;
  }

  function findCard(target) {
    const anchors = document.querySelectorAll(`a[href*="${target.id}"]`);

    for (const anchor of anchors) {
      if (!matchesTarget(anchor, target)) continue;
      const card = anchor.closest(CARD_SELECTOR);
      if (card) return card;
    }
    return null;
  }

  function playlistIdFromLocation() {
    try {
      const list = new URL(location.href).searchParams.get('list');
      if (!list || list.startsWith('RD')) return '';
      return list;
    } catch (_) {
      return '';
    }
  }

  function isPlaylistPage() {
    return location.pathname.replace(/\/+$/, '') === '/playlist';
  }

  function currentPlaylistPin() {
    const listId = playlistIdFromLocation();
    if (!listId) return null;

    const parsed = YTX.parseYouTubeUrl(
      `https://www.youtube.com/playlist?list=${encodeURIComponent(listId)}`
    );
    if (!parsed) return null;

    const panel = pickVisible('ytd-playlist-panel-renderer');
    const playlistPage = isPlaylistPage();
    const header = playlistPage ? pickVisible('yt-page-header-view-model') : null;

    let title = '';
    let channel = '';
    let thumbnail = '';
    let itemCount = 0;

    if (panel) {
      title = pickText(panel, [
        '#header-description h3:not(#next-video-title)',
        '#header-description h3',
        '#header-contents h3',
        '#playlist-title',
        '#title'
      ]);
      channel = pickText(panel, [
        '#publisher-container .publisher',
        '#publisher-container ytd-channel-name a',
        '#publisher-container #channel-name a'
      ]);
      const index = panel.querySelector('#publisher-container .index-message');
      itemCount = itemCountFromText(index ? index.textContent : '');
      const firstImg =
        [...panel.querySelectorAll('ytd-playlist-panel-video-renderer img')].find(isVisible) ||
        panel.querySelector('ytd-playlist-panel-video-renderer img');
      thumbnail = imageUrlFrom(firstImg);
    }

    if (playlistPage || header) {
      if (!title) {
        title =
          metaContent('meta[property="og:title"]') ||
          cleanText(document.title.replace(/\s*-\s*YouTube\s*$/, ''));
        if (!title && header) {
          title = pickText(header, [
            'h1#title',
            'yt-dynamic-text-view-model[ytPageHeaderViewModelTitle]',
            '#title'
          ]);
        }
      }

      if (!channel && header) {
        const meta = header.querySelector('yt-content-metadata-view-model');
        const link = meta && meta.querySelector('a');
        if (link) {
          channel = cleanText(link.textContent).replace(/^by\s+/i, '');
        }
        if (!channel) {
          const metaText = cleanText(meta ? meta.innerText || meta.textContent : '');
          const byline = metaText.match(/\bby\s+([^\n•]+)/i);
          if (byline) channel = byline[1].trim();
        }
      }

      if (!itemCount) {
        const meta =
          (header && header.querySelector('yt-content-metadata-view-model')) ||
          document.querySelector('yt-content-metadata-view-model');
        itemCount = itemCountFromText(meta ? meta.textContent : '');
        if (!itemCount && header) itemCount = itemCountFrom(header);
      }

      if (!thumbnail) {
        thumbnail = metaContent('meta[property="og:image"]') || (header ? imageFrom(header) : '');
      }
    }

    if (!thumbnail) {
      const current = YTX.parseYouTubeUrl(location.href);
      if (current && current.type === 'video') {
        thumbnail = `https://i.ytimg.com/vi/${current.id}/hqdefault.jpg`;
      }
    }

    if (!title) {
      title = cleanText(document.title.replace(/\s*-\s*YouTube\s*$/, '')) || 'Плейлист';
    }

    return {
      type: 'playlist',
      id: parsed.id,
      url: parsed.url,
      title,
      thumbnail,
      channel,
      duration: '',
      itemCount
    };
  }

  function currentVideoPin() {
    const parsed = YTX.parseYouTubeUrl(location.href);
    if (!parsed || parsed.type !== 'video') return null;
    const pin = pagePin();
    if (pin && pin.type === 'video' && pin.id === parsed.id) return pin;
    return null;
  }

  function currentPin(kind) {
    if (kind === 'playlist') return currentPlaylistPin();
    if (kind === 'video') return currentVideoPin();
    return null;
  }

  function pagePin() {
    const parsed = YTX.parseYouTubeUrl(location.href);
    if (!parsed) return null;

    if (parsed.type === 'playlist') {
      const playlistPin = currentPlaylistPin();
      if (playlistPin) return playlistPin;
    }

    const title =
      metaContent('meta[property="og:title"]') ||
      pickText(document, [
        'ytd-watch-metadata h1',
        'ytd-watch-metadata h1 yt-formatted-string',
        'ytd-video-primary-info-renderer h1',
        'ytd-playlist-header-renderer h1',
        'ytd-playlist-header-renderer #title'
      ]) ||
      cleanText(document.title.replace(/\s*-\s*YouTube\s*$/, ''));

    const thumbnail =
      metaContent('meta[property="og:image"]') ||
      imageFrom(document.querySelector('ytd-watch-metadata, ytd-playlist-header-renderer, ytd-shorts') || document.body) ||
      fallbackThumb(parsed);

    const channel = pickText(document, [
      'ytd-watch-metadata #owner #channel-name a',
      '#owner ytd-channel-name a',
      'ytd-video-owner-renderer #channel-name a',
      'ytd-playlist-header-renderer #channel-name a',
      '#owner #channel-name'
    ]);

    return {
      type: parsed.type,
      id: parsed.id,
      url: parsed.url,
      title,
      thumbnail,
      channel,
      duration: parsed.type === 'video' ? pickText(document, ['.ytp-time-duration']) : '',
      itemCount:
        parsed.type === 'playlist'
          ? itemCountFrom(document.querySelector('ytd-playlist-header-renderer') || document.body)
          : 0
    };
  }

  function resolvePin(url) {
    const parsed = YTX.parseYouTubeUrl(url);
    if (!parsed) return null;

    const card = findCard(parsed);
    if (card) return cardToPin(card, parsed);

    const current = YTX.parseYouTubeUrl(location.href);
    if (current && current.type === parsed.type && current.id === parsed.id) {
      return pagePin();
    }

    return {
      type: parsed.type,
      id: parsed.id,
      url: parsed.url,
      title: '',
      thumbnail: fallbackThumb(parsed),
      channel: '',
      duration: '',
      itemCount: 0
    };
  }

  YTX.metadata = {
    resolvePin,
    pagePin,
    fallbackThumb,
    currentPin,
    currentPlaylistPin,
    currentVideoPin
  };
})();
