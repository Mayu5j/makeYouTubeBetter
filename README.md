YouTube Clean Feed


A Mozilla Firefox extension (Manifest V3) that removes recommendations and Shorts from YouTube
and lets you pin the videos and playlists you want to the home page.


Features


Shorts: hides the item in the left sidebar (including the collapsed mini sidebar), the Shorts shelves
on the home and subscriptions pages, and Shorts in search results.
Home page recommendation feed: hidden completely, along with the filter chips bar.
Pinned videos and playlists: as many as you like.

Add them straight from the mini panel: on a video or playlist page, open the panel and click
"Pin video" and/or "Pin playlist" (both buttons appear if the video is opened within a playlist).
Clicking again ("Unpin …") removes the item.
You can also use the context menu: right-click a video, playlist or link → "Pin to YouTube home page".
Pinned items appear as cards at the top of the home page (above the recommendation feed, or on their
own if the feed is hidden).
Drag and drop cards to reorder them; click the cross on a card to unpin it.
A playlist is shown as a single card with a "Playlist" badge and the number of videos.
Watch page: the recommended videos column on the right is hidden; the player is unchanged.
Mini panel: a pushpin button in the YouTube header opens a panel with a "Current page" section
for pinning the open video or playlist, and toggles (extension on/off, feed, Shorts,
watch page recommendations). Changes apply immediately.
Settings and the pinned list are stored locally in browser.storage.local.


Installation (temporary, for development)


Open about:debugging#/runtime/this-firefox.
Click "Load Temporary Add-on…" and select manifest.json from this folder.
Open https://www.youtube.com. A pushpin button will appear on the right side of the header.


Or use web-ext:


npx web-ext run --firefox=/usr/bin/firefox



A temporary add-on lasts until Firefox is restarted. For a permanent installation, the extension must be
signed on AMO (it can be unlisted), or you can use Firefox Developer Edition / Nightly
with xpinstall.signatures.required = false set in about:config.


Using pinned items


Add: the easiest way is to click the pushpin in the YouTube header and then click
"Pin video" or "Pin playlist" in the "Current page" section. Alternatively, right-click a video or
playlist card, the page itself, or a YouTube link → "Pin to YouTube home page".
View: open the YouTube home page. Pinned cards come first.
Remove: hover over a card and click "×" in the top right corner of the thumbnail.
Reorder: drag a card with the mouse.


Project structure


manifest.json
icons/                      extension icons
src/
  background.js             context menu, metadata loading (oEmbed, playlist RSS)
  shared/
    url.js                  YouTube link parsing (video, playlist, Shorts)
    settings.js             default settings and storage operations
  content/
    hide.css                hiding rules (controlled by attributes on <html>)
    state.js                applies settings to <html data-ytx-*>
    metadata.js             extracts title/thumbnail/channel from the YouTube DOM
    home.js                 pinned items block on the home page (Shadow DOM, drag-and-drop)
    panel.js                header button and mini panel with toggles (Shadow DOM)
    toast.js                pop-up notifications
    main.js                 startup, SPA navigation, messaging with the background script



Checks


npx web-ext lint



Limitations


YouTube changes its markup regularly. All selectors are kept in src/content/hide.css and
src/content/metadata.js; if hiding or metadata extraction breaks, fix it there.
Pinned items store a snapshot of the metadata (title, thumbnail, channel) taken at the time of pinning.
Hiding recommendations on the watch page leaves empty space on the right; the player does not stretch to fill it.
