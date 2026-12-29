(function () {
  'use strict';

  const YTX = (globalThis.YTX = globalThis.YTX || {});

  const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
  const PLAYLIST_ID_RE = /^[A-Za-z0-9_-]{10,64}$/;

  function makeVideo(id) {
    if (!VIDEO_ID_RE.test(id)) return null;
    return { type: 'video', id, url: `https://www.youtube.com/watch?v=${id}` };
  }

  function makePlaylist(id) {
    if (!PLAYLIST_ID_RE.test(id)) return null;
    return { type: 'playlist', id, url: `https://www.youtube.com/playlist?list=${id}` };
  }

  function parseYouTubeUrl(input) {
    if (!input) return null;

    let url;
    try {
      url = new URL(String(input), 'https://www.youtube.com');
    } catch (_) {
      return null;
    }

    let host = url.hostname.toLowerCase();
    if (host.startsWith('www.')) host = host.slice(4);

    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id ? makeVideo(id) : null;
    }

    if (host !== 'youtube.com' && host !== 'm.youtube.com' && host !== 'music.youtube.com') {
      return null;
    }

    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (path === '/watch') {
      const id = url.searchParams.get('v');
      return id ? makeVideo(id) : null;
    }

    if (path.startsWith('/shorts/')) {
      return makeVideo(path.split('/')[2] || '');
    }

    if (path.startsWith('/embed/')) {
      return makeVideo(path.split('/')[2] || '');
    }

    if (path === '/playlist') {
      const id = url.searchParams.get('list');
      return id ? makePlaylist(id) : null;
    }

    return null;
  }

  function isYouTubeUrl(input) {
    try {
      const host = new URL(input).hostname.toLowerCase().replace(/^www\./, '');
      return host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com';
    } catch (_) {
      return false;
    }
  }

  YTX.parseYouTubeUrl = parseYouTubeUrl;
  YTX.isYouTubeUrl = isYouTubeUrl;
})();
