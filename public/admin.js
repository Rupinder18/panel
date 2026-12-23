'use strict';

/* ======================================================================
   Xtream Panel admin UI
   ====================================================================== */

const POLL_MS = 5000;
const ORIGIN = location.origin;

const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  tv: '<rect x="2" y="7" width="20" height="15" rx="2"/><path d="m17 2-5 5-5-5"/>',
  film: '<rect x="2" y="2" width="20" height="20" rx="2.5"/><path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7l10-5z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  play: '<path d="m7 4 12 8-12 8z"/>',
  login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  power: '<path d="M18.36 6.64a9 9 0 1 1-12.73 0M12 2v10"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
  trend: '<path d="m23 6-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>',
};
const STAR = '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/></svg>';

const icon = (name, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;

const VIEWS = {
  dashboard: { group: 'Overview', label: 'Dashboard', icon: 'dashboard', title: 'Dashboard', subtitle: 'Your panel at a glance, updated live.' },
  activity: { group: 'Overview', label: 'Activity', icon: 'activity', title: 'Activity', subtitle: 'Online devices, playback and login history.', search: 'Search user, title, IP…' },
  lines: { group: 'Subscribers', label: 'Lines', icon: 'users', title: 'Lines', subtitle: 'Accounts the player signs in with (server URL + username + password).', search: 'Search lines…' },
  live: { group: 'Content', label: 'Live TV', icon: 'tv', title: 'Live TV', subtitle: 'Channels returned by get_live_streams.', search: 'Search channels…' },
  movies: { group: 'Content', label: 'Movies', icon: 'film', title: 'Movies', subtitle: 'VOD returned by get_vod_streams and get_vod_info.', search: 'Search movies…' },
  series: { group: 'Content', label: 'Series', icon: 'layers', title: 'Series', subtitle: 'Shows returned by get_series and get_series_info.', search: 'Search series…' },
  categories: { group: 'Content', label: 'Categories', icon: 'folder', title: 'Categories', subtitle: 'Organise content for each section.', search: 'Search categories…' },
};
const LIVE_VIEWS = new Set(['dashboard', 'activity', 'lines', 'movies', 'series', 'live']);

const SOURCE_HINT = 'Full http(s) URL, or a file path inside the panel\'s media/ folder';
const FORMS = {
  lines: [
    { key: 'username', label: 'Username', required: true },
    { key: 'password', label: 'Password', required: true },
    { key: 'exp_date', label: 'Expires', type: 'datetime', hint: 'Leave empty for no expiry' },
    { key: 'max_connections', label: 'Max connections', type: 'number' },
    { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Disabled'] },
    { key: 'is_trial', label: 'Trial line', type: 'checkbox' },
    { key: 'notes', label: 'Notes', type: 'textarea' },
  ],
  live: [
    { key: 'name', label: 'Channel name', required: true },
    { key: 'category_id', label: 'Category', type: 'category', categoryType: 'live' },
    { key: 'source', label: 'Stream source', required: true, full: true, media: true, hint: SOURCE_HINT },
    { key: 'stream_icon', label: 'Logo URL', full: true, image: true },
    { key: 'epg_channel_id', label: 'EPG channel ID' },
  ],
  movies: [
    { key: 'name', label: 'Title', required: true },
    { key: 'category_id', label: 'Category', type: 'category', categoryType: 'movie' },
    { key: 'source', label: 'Video source', required: true, full: true, media: true, hint: SOURCE_HINT },
    { key: 'container_extension', label: 'Container extension', hint: 'mp4, mkv, m3u8… (auto from source if empty)' },
    { key: 'duration', label: 'Duration', hint: 'hh:mm:ss or minutes' },
    { key: 'stream_icon', label: 'Poster URL', full: true, image: true },
    { key: 'backdrop', label: 'Backdrop URL', full: true, image: true },
    { key: 'plot', label: 'Plot', type: 'textarea' },
    { key: 'genre', label: 'Genre' },
    { key: 'rating', label: 'Rating (0–10)', type: 'number', step: '0.1' },
    { key: 'director', label: 'Director' },
    { key: 'releasedate', label: 'Release date', type: 'date' },
    { key: 'tmdb_id', label: 'TMDB ID', hint: 'e.g. 1003596' },
    { key: 'youtube_trailer', label: 'YouTube trailer ID' },
    { key: 'cast', label: 'Cast', full: true },
  ],
  series: [
    { key: 'name', label: 'Series name', required: true },
    { key: 'category_id', label: 'Category', type: 'category', categoryType: 'series' },
    { key: 'cover', label: 'Cover URL', full: true, image: true },
    { key: 'backdrop', label: 'Backdrop URL', full: true, image: true },
    { key: 'plot', label: 'Plot', type: 'textarea' },
    { key: 'genre', label: 'Genre' },
    { key: 'rating', label: 'Rating (0–10)', type: 'number', step: '0.1' },
    { key: 'director', label: 'Director' },
    { key: 'releaseDate', label: 'Release date', type: 'date' },
    { key: 'cast', label: 'Cast', full: true },
    { key: 'youtube_trailer', label: 'YouTube trailer ID', full: true },
  ],
  episodes: [
    { key: 'title', label: 'Episode title', required: true, full: true },
    { key: 'season', label: 'Season', type: 'number' },
    { key: 'episode_num', label: 'Episode number', type: 'number' },
    { key: 'source', label: 'Video source', required: true, full: true, media: true, hint: SOURCE_HINT },
    { key: 'container_extension', label: 'Container extension', hint: 'auto from source if empty' },
    { key: 'duration', label: 'Duration', hint: 'hh:mm:ss or minutes' },
    { key: 'movie_image', label: 'Thumbnail URL', full: true, image: true },
    { key: 'plot', label: 'Plot', type: 'textarea' },
  ],
  categories: [{ key: 'name', label: 'Category name', required: true, full: true }],
};
const SINGULAR = { lines: 'line', live: 'channel', movies: 'movie', series: 'series', episodes: 'episode', categories: 'category' };
const KIND_LABEL = { live: 'Live', movie: 'Movie', series: 'Episode' };

/* ---------------- State ---------------- */

let state = null; // content from /api/state
let activity = null; // snapshot from /api/activity
let clockOffset = 0;
let view = 'dashboard';
let openSeriesId = null;
let query = '';
const filters = { live: '', movies: '', series: '', lines: 'all', activity: 'all' };
let generateHours = '24';

/* ---------------- Helpers ---------------- */

const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const serverNow = () => Date.now() + clockOffset;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function hue(text) {
  let hash = 0;
  for (const char of String(text)) hash = (hash * 31 + char.charCodeAt(0)) % 360;
  return hash;
}
const initials = (text) => String(text || '?').trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase();

function mediaThumb(url, title, cls) {
  const img = url ? `<img src="${esc(url)}" alt="" loading="lazy" onerror="this.remove()">` : '';
  return `<div class="media ${cls}" style="--h:${hue(title)}">${esc(initials(title))}${img}</div>`;
}

function ago(ms) {
  const seconds = Math.max(0, Math.round((serverNow() - ms) / 1000));
  if (seconds < 10) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function relativeExpiry(unix) {
  if (!unix) return 'No expiry';
  const diff = unix * 1000 - serverNow();
  const abs = Math.abs(diff);
  const text = abs < 3600e3 ? `${Math.max(1, Math.round(abs / 60e3))}m` : abs < 86400e3 ? `${Math.round(abs / 3600e3)}h` : `${Math.round(abs / 86400e3)}d`;
  return diff >= 0 ? `in ${text}` : `${text} ago`;
}

function clock(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

const formatDate = (unix) => (unix ? new Date(unix * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const formatTime = (ms) => new Date(ms).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });

function formatOf(source, extension) {
  const ext = (extension || (/\.([a-z0-9]{2,5})(?:[?#].*)?$/i.exec(source || '') || [])[1] || '').toLowerCase();
  return ext === 'm3u8' ? 'HLS' : ext.toUpperCase() || 'URL';
}

function lineStatus(line) {
  if (line.status === 'Disabled') return 'Disabled';
  if (line.exp_date && line.exp_date * 1000 < serverNow()) return 'Expired';
  return 'Active';
}
const STATUS_BADGE = { Active: 'green', Expired: 'amber', Disabled: 'red' };
const statusBadge = (status) => `<span class="badge ${STATUS_BADGE[status]}"><span class="dot"></span>${status}</span>`;

const categoryName = (id) => state.categories.find((category) => category.id === id)?.name || 'Uncategorised';
const matches = (...fields) => !query || fields.some((field) => String(field ?? '').toLowerCase().includes(query));
const watchersOf = (kind, id) => (activity?.watching || []).filter((session) => session.kind === kind && session.itemId === id).length;
const lineActivity = (id) => activity?.lines?.[id] || null;

function emptyState(iconName, title, text, action = '') {
  return `<div class="empty"><div class="empty-ico">${icon(iconName, 22)}</div><b>${title}</b>${text}${action ? `<div style="margin-top:16px">${action}</div>` : ''}</div>`;
}

/* ---------------- API ---------------- */

async function api(method, path, body) {
  const response = await fetch(`/admin/api/${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  });
  if (response.status === 401) {
    location.href = '/admin/login';
    throw new Error('Session expired');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || response.statusText);
  return data;
}

async function loadActivity() {
  activity = await api('GET', 'activity');
  clockOffset = activity.now - Date.now();
}

async function refresh() {
  const [content] = await Promise.all([api('GET', 'state'), loadActivity()]);
  state = content;
  $('#media-files').innerHTML = state.media.map((file) => `<option value="${esc(file)}">`).join('');
  render();
}

/* ---------------- Toasts & dialogs ---------------- */

function toast(message, isError = false) {
  const element = document.createElement('div');
  element.className = `toast${isError ? ' bad' : ''}`;
  element.innerHTML = `<span class="t-ico">${icon(isError ? 'alert' : 'check', 15)}</span><span>${esc(message)}</span>`;
  $('#toasts').append(element);
  setTimeout(() => {
    element.classList.add('out');
    setTimeout(() => element.remove(), 300);
  }, 2800);
}

async function copyText(text, message = 'Copied to clipboard') {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = Object.assign(document.createElement('textarea'), { value: text });
    document.body.append(area);
    area.select();
    document.execCommand('copy');
    area.remove();
  }
  toast(message);
}

function confirmDialog(title, messageHtml, okLabel = 'Delete') {
  const dialog = $('#confirm');
  $('#confirm-title').textContent = title;
  $('#confirm-body').innerHTML = messageHtml;
  $('#confirm-ok').textContent = okLabel;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'), { once: true }));
}

/* ---------------- Rendering: shell ---------------- */

function renderNav() {
  const counts = {
    lines: state.lines.length, live: state.live.length, movies: state.movies.length,
    series: state.series.length, categories: state.categories.length,
  };
  const watching = activity?.watching.length || 0;
  let lastGroup = '';
  $('#nav').innerHTML = Object.entries(VIEWS).map(([key, item]) => {
    const group = item.group !== lastGroup ? `<div class="nav-group">${item.group}</div>` : '';
    lastGroup = item.group;
    let badge = counts[key] !== undefined ? `<span class="count">${counts[key]}</span>` : '';
    if (key === 'activity' && watching) badge = `<span class="live-count"><span class="pulse"></span>${watching}</span>`;
    return `${group}<button class="nav-item ${key === view ? 'active' : ''}" data-view="${key}">${icon(item.icon)}<span class="label">${item.label}</span>${badge}</button>`;
  }).join('');
}

function renderHeader() {
  const config = VIEWS[view];
  const series = view === 'series' && openSeriesId ? state.series.find((item) => item.id === openSeriesId) : null;
  $('#page-title').textContent = series ? series.name : config.title;
  $('#page-subtitle').textContent = series ? 'Seasons and episodes' : config.subtitle;
  $('#search-wrap').style.display = config.search ? '' : 'none';
  $('#search').placeholder = series ? 'Search episodes…' : config.search || '';
}

const RENDERERS = {
  dashboard: () => renderDashboard(),
  activity: () => renderActivity(),
  lines: () => renderLines(),
  live: () => renderLive(),
  movies: () => renderMovies(),
  series: () => (openSeriesId ? renderEpisodes() : renderSeries()),
  categories: () => renderCategories(),
};

function renderMain() {
  $('#main').innerHTML = RENDERERS[view]();
}

function render() {
  renderNav();
  renderHeader();
  renderMain();
}

function navigate(nextView) {
  view = nextView;
  openSeriesId = null;
  query = '';
  $('#search').value = '';
  render();
  const main = $('#main');
  main.style.animation = 'none';
  void main.offsetWidth;
  main.style.animation = '';
  window.scrollTo({ top: 0 });
}

/* ---------------- Dashboard ---------------- */

function sparkline(values, width = 110, height = 36) {
  const max = Math.max(1, ...values);
  const step = width / (values.length - 1);
  const points = values.map((value, index) => [index * step, height - 3 - (value / max) * (height - 6)]);
  const path = points.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return `<svg class="spark" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs><linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7c5cff" stop-opacity=".45"/><stop offset="1" stop-color="#7c5cff" stop-opacity="0"/></linearGradient></defs>
    <path d="${path} L${width},${height} L0,${height} Z" fill="url(#sg)"/><path d="${path}" fill="none" stroke="#9d86ff" stroke-width="2" stroke-linejoin="round"/></svg>`;
}

function statCard({ label, value, sub, iconName, tone, extra = '' }) {
  const tones = {
    violet: ['rgba(124,92,255,.18)', 'rgba(124,92,255,.16)', '#b5a6ff'],
    green: ['rgba(47,214,123,.16)', 'rgba(47,214,123,.14)', '#2fd67b'],
    blue: ['rgba(79,140,255,.18)', 'rgba(79,140,255,.16)', '#8fb6ff'],
    amber: ['rgba(255,182,72,.14)', 'rgba(255,182,72,.14)', '#ffb648'],
  }[tone];
  return `<div class="stat" style="--glow:${tones[0]};--ico-bg:${tones[1]};--ico:${tones[2]}">
    <div class="top">${label}<span class="ico">${icon(iconName, 18)}</span></div>
    <div class="value">${value}</div><div class="sub">${sub}</div>${extra}</div>`;
}

function nowWatchingRow(session) {
  const elapsed = serverNow() - session.startedAt;
  const isLive = session.kind === 'live';
  const durationMs = session.durationSecs * 1000;
  const percent = isLive ? 100 : durationMs ? Math.min(100, (elapsed / durationMs) * 100) : 0;
  const thumbClass = isLive ? 'logo' : 'poster-sm';
  const side = isLive
    ? `<b>${clock(elapsed)}</b>watching live`
    : `<b>${clock(Math.min(elapsed, durationMs || elapsed))}${durationMs ? ` / ${clock(durationMs)}` : ''}</b>est. position`;
  return `<div class="np-row">
    ${mediaThumb(session.image, session.title, thumbClass)}
    <div class="np-main">
      <div class="np-title truncate">${esc(session.title)}</div>
      <div class="np-meta"><span class="tag ${session.kind}">${KIND_LABEL[session.kind]}</span>
        <span class="strong" style="color:var(--text)">${esc(session.username)}</span><span class="sep">•</span>
        <span>${esc(session.device)}</span><span class="sep">•</span><span class="mono">${esc(session.ip)}</span></div>
      <div class="progress ${isLive ? 'live' : ''}"><span style="width:${percent.toFixed(1)}%"></span></div>
    </div>
    <div class="np-side">${side}<div class="faint">started ${ago(session.startedAt)}</div></div>
  </div>`;
}

function feedItem(event) {
  const icons = { play: 'play', login: 'login', login_failed: 'alert' };
  let text;
  if (event.type === 'play') {
    text = `<b>${esc(event.username)}</b> started <b>${esc(event.title)}</b><small>${KIND_LABEL[event.kind]} · ${esc(event.device)} · ${ago(event.time)}</small>`;
  } else if (event.type === 'login') {
    const status = event.status && event.status !== 'Active' ? ` <span class="badge ${STATUS_BADGE[event.status]}">${event.status}</span>` : '';
    text = `<b>${esc(event.username)}</b> signed in${status}<small>${esc(event.device)} · ${esc(event.ip)} · ${ago(event.time)}</small>`;
  } else {
    text = `Failed sign-in for <b>${esc(event.username || 'unknown')}</b><small>${esc(event.device)} · ${esc(event.ip)} · ${ago(event.time)}</small>`;
  }
  return `<div class="feed-item"><span class="feed-ico ${event.type}">${icon(icons[event.type], 15)}</span><div class="feed-text">${text}</div></div>`;
}

function renderDashboard() {
  const { watching, online, totals, topContent, history } = activity;
  const statuses = state.lines.map(lineStatus);
  const active = statuses.filter((status) => status === 'Active').length;
  const expired = statuses.filter((status) => status === 'Expired').length;
  const trial = state.lines.filter((line) => line.is_trial).length;
  const liveWatching = watching.filter((session) => session.kind === 'live').length;
  const episodes = state.series.reduce((sum, series) => sum + series.episodes.length, 0);

  const stats = [
    statCard({ label: 'Watching now', value: watching.length, iconName: 'eye', tone: 'violet',
      sub: watching.length ? `<span class="pulse" style="color:var(--green)"></span>${liveWatching} live · ${watching.length - liveWatching} on demand` : 'Nobody is watching' }),
    statCard({ label: 'Online devices', value: online.length, iconName: 'wifi', tone: 'green', sub: 'Active in the last 5 minutes' }),
    statCard({ label: 'Active lines', value: `${active}<small> / ${state.lines.length}</small>`, iconName: 'users', tone: 'blue', sub: `${expired} expired · ${trial} trial` }),
    statCard({ label: 'Plays · 24h', value: totals.plays24h, iconName: 'trend', tone: 'amber',
      sub: `${totals.logins24h} sign-ins · ${totals.failedLogins24h} failed`, extra: sparkline(totals.playsByHour) }),
  ].join('');

  const nowWatching = watching.length
    ? `<div class="np-list">${watching.slice(0, 8).map(nowWatchingRow).join('')}</div>`
    : emptyState('play', 'Nobody is watching right now', 'Playback started from any player appears here instantly.');

  const feed = history.length
    ? `<div class="feed">${history.slice(0, 9).map(feedItem).join('')}</div>`
    : emptyState('activity', 'No activity yet', 'Sign in from a player to see events.');

  const tiles = [
    ['live', 'tv', 'Live channels', state.live.length],
    ['movies', 'film', 'Movies', state.movies.length],
    ['series', 'layers', 'Series', state.series.length],
    ['series', 'play', 'Episodes', episodes],
  ].map(([target, iconName, label, count]) => `<div class="lib-tile" data-view="${target}"><span>${icon(iconName, 15)}${label}</span><b>${count}</b></div>`).join('');

  const top = topContent.length
    ? topContent.map((item, index) => `<div class="list-row"><span class="rank">${index + 1}</span>
        <div class="grow"><div class="truncate strong">${esc(item.title)}</div><div class="faint small-text">${KIND_LABEL[item.kind]}</div></div>
        <span class="badge gray">${plural(item.plays, 'play')}</span></div>`).join('')
    : emptyState('trend', 'No plays yet', 'The most-played titles of the last 24 hours.');

  const soon = state.lines
    .filter((line) => line.exp_date && line.status !== 'Disabled' && line.exp_date * 1000 < serverNow() + 3 * 86400e3)
    .sort((a, b) => a.exp_date - b.exp_date).slice(0, 6);
  const expiring = soon.length
    ? soon.map((line) => {
      const status = lineStatus(line);
      return `<div class="list-row"><div class="avatar" style="--h:${hue(line.username)};width:30px;height:30px;font-size:12px;border-radius:9px">${esc(initials(line.username))}</div>
        <div class="grow"><div class="strong mono truncate">${esc(line.username)}</div><div class="faint small-text">${status === 'Expired' ? 'Expired' : 'Expires'} ${relativeExpiry(line.exp_date)}</div></div>
        ${statusBadge(status)}</div>`;
    }).join('')
    : emptyState('clock', 'Nothing expiring', 'Lines expiring within 3 days show here.');

  return `
    <div class="grid stats">${stats}</div>
    <div class="grid main">
      <div class="card"><div class="card-head"><h3>${icon('eye', 17)}Now watching</h3><span class="hint">Live · refreshes every 5s</span></div>${nowWatching}</div>
      <div class="card"><div class="card-head"><h3>${icon('activity', 17)}Recent activity</h3><button class="ghost small" data-view="activity">View all</button></div>${feed}</div>
    </div>
    <div class="grid three">
      <div class="card"><div class="card-head"><h3>${icon('film', 17)}Library</h3></div><div class="lib-grid">${tiles}</div></div>
      <div class="card"><div class="card-head"><h3>${icon('trend', 17)}Top content</h3><span class="hint">Last 24h</span></div>${top}</div>
      <div class="card"><div class="card-head"><h3>${icon('clock', 17)}Expiring soon</h3><button class="ghost small" data-view="lines">Manage</button></div>${expiring}</div>
    </div>`;
}

/* ---------------- Activity ---------------- */

function renderActivity() {
  const sessions = activity.watching.filter((session) => matches(session.username, session.title, session.ip, session.device));
  const online = activity.online.filter((client) => matches(client.username, client.ip, client.device));
  const kinds = { all: () => true, play: (e) => e.type === 'play', login: (e) => e.type === 'login', login_failed: (e) => e.type === 'login_failed' };
  const history = activity.history.filter(kinds[filters.activity]).filter((event) => matches(event.username, event.title, event.ip, event.device));

  const playingByLine = {};
  for (const session of activity.watching) playingByLine[`${session.lineId}|${session.ip}|${session.device}`] = session;

  const onlineRows = online.map((client) => {
    const playing = playingByLine[`${client.lineId}|${client.ip}|${client.device}`];
    const doing = playing
      ? `<div class="row" style="gap:6px;margin-top:4px"><span class="tag ${playing.kind}">${KIND_LABEL[playing.kind]}</span><span class="truncate small-text">${esc(playing.title)}</span></div>`
      : '<div class="faint small-text" style="margin-top:2px">Browsing</div>';
    return `<div class="list-row">
      <div class="avatar" style="--h:${hue(client.username)};width:32px;height:32px;border-radius:9px;font-size:12px">${esc(initials(client.username))}</div>
      <div class="grow">
        <div class="row" style="gap:8px"><span class="online-dot on"></span><span class="strong mono">${esc(client.username)}</span>
          <span class="faint small-text truncate">${esc(client.device)} · ${esc(client.ip)}</span></div>
        ${doing}
      </div>
      <span class="faint small-text">${ago(client.lastSeen)}</span></div>`;
  }).join('');

  const historyRows = history.map((event) => {
    const labels = { play: ['Playback', 'blue'], login: ['Sign-in', 'green'], login_failed: ['Failed sign-in', 'red'] };
    const [label, tone] = labels[event.type];
    let detail = '<span class="faint">—</span>';
    if (event.type === 'play') detail = `<div class="row"><span class="tag ${event.kind}">${KIND_LABEL[event.kind]}</span><span class="truncate max-w">${esc(event.title)}</span></div>`;
    else if (event.type === 'login' && event.status) detail = statusBadge(event.status);
    return `<tr>
      <td class="mono muted" title="${esc(new Date(event.time).toLocaleString())}">${formatTime(event.time)}</td>
      <td><span class="badge ${tone}">${label}</span></td>
      <td class="strong mono">${esc(event.username || '—')}</td>
      <td>${detail}</td>
      <td class="muted">${esc(event.device)}</td>
      <td class="mono muted">${esc(event.ip)}</td></tr>`;
  }).join('');

  const segments = [['all', 'All'], ['play', 'Playback'], ['login', 'Sign-ins'], ['login_failed', 'Failed']]
    .map(([key, label]) => `<button class="${filters.activity === key ? 'active' : ''}" data-action="filter-activity" data-value="${key}">${label}</button>`).join('');

  return `
    <div class="note">${icon('info', 16)}<span>The panel redirects streams to their source, so it sees when playback <b>starts</b>.
      "Watching" is estimated from that start and the title's duration (live: 1 hour, or until the device plays something else).
      Activity is kept in memory and resets when the server restarts.</span></div>
    <div class="grid stats">
      ${statCard({ label: 'Watching now', value: activity.watching.length, iconName: 'eye', tone: 'violet', sub: 'Estimated active streams' })}
      ${statCard({ label: 'Online devices', value: activity.online.length, iconName: 'wifi', tone: 'green', sub: 'Last 5 minutes' })}
      ${statCard({ label: 'Sign-ins · 24h', value: activity.totals.logins24h, iconName: 'login', tone: 'blue', sub: `${activity.totals.failedLogins24h} failed` })}
      ${statCard({ label: 'Plays · 24h', value: activity.totals.plays24h, iconName: 'play', tone: 'amber', sub: 'Stream starts', extra: sparkline(activity.totals.playsByHour) })}
    </div>
    <div class="grid main">
      <div class="card"><div class="card-head"><h3>${icon('eye', 17)}Now watching</h3><span class="hint">${plural(sessions.length, 'stream')}</span></div>
        ${sessions.length ? `<div class="np-list">${sessions.map(nowWatchingRow).join('')}</div>` : emptyState('play', 'Nothing playing', 'Start playback in a player to see it here.')}</div>
      <div class="card"><div class="card-head"><h3>${icon('wifi', 17)}Online devices</h3><span class="hint">${plural(online.length, 'device')}</span></div>
        ${online.length ? onlineRows
          : emptyState('wifi', 'No devices online', 'Devices appear when a player calls the API.')}</div>
    </div>
    <div class="card">
      <div class="card-head"><h3>${icon('clock', 17)}History</h3><div class="segmented">${segments}</div></div>
      ${history.length ? `<div class="table-wrap"><table><thead><tr><th>Time</th><th>Event</th><th>Line</th><th>Details</th><th>Device</th><th>IP</th></tr></thead><tbody>${historyRows}</tbody></table></div>`
        : emptyState('clock', 'No events', query ? 'Nothing matches your search.' : 'Events appear as players sign in and play.')}
    </div>`;
}

/* ---------------- Lines ---------------- */

function renderLines() {
  const statusFilter = {
    all: () => true,
    active: (line) => lineStatus(line) === 'Active',
    expired: (line) => lineStatus(line) === 'Expired',
    disabled: (line) => lineStatus(line) === 'Disabled',
    online: (line) => lineActivity(line.id)?.online,
  }[filters.lines];
  const lines = state.lines.filter(statusFilter).filter((line) => matches(line.username, line.notes, line.password));

  const segments = [['all', 'All'], ['active', 'Active'], ['online', 'Online'], ['expired', 'Expired'], ['disabled', 'Disabled']]
    .map(([key, label]) => `<button class="${filters.lines === key ? 'active' : ''}" data-action="filter-lines" data-value="${key}">${label}</button>`).join('');
  const hours = [['24', '24 hours'], ['72', '3 days'], ['168', '7 days'], ['720', '30 days']]
    .map(([value, label]) => `<option value="${value}" ${generateHours === value ? 'selected' : ''}>${label}</option>`).join('');

  const rows = lines.map((line) => {
    const status = lineStatus(line);
    const seen = lineActivity(line.id);
    let connection = '<span class="faint">Never connected</span>';
    if (seen?.nowPlaying) connection = `<div class="stack"><div class="row" style="gap:8px"><span class="online-dot on"></span><span class="truncate max-w strong">▶ ${esc(seen.nowPlaying)}</span></div><span class="faint small-text">${esc(seen.device)} · ${esc(seen.ip)}</span></div>`;
    else if (seen?.online) connection = `<div class="stack"><div class="row" style="gap:8px"><span class="online-dot on"></span><span>Online</span></div><span class="faint small-text">${esc(seen.device)} · ${esc(seen.ip)}</span></div>`;
    else if (seen) connection = `<div class="stack"><div class="row" style="gap:8px"><span class="online-dot"></span><span class="muted">Last seen ${ago(seen.lastSeen)}</span></div><span class="faint small-text">${esc(seen.device)}</span></div>`;
    const watching = seen?.watching || 0;
    const over = watching > line.max_connections;

    return `<tr>
      <td><div class="row"><div class="avatar" style="--h:${hue(line.username)}">${esc(initials(line.username))}</div>
        <div class="stack"><span class="strong mono">${esc(line.username)}</span><span class="faint small-text truncate max-w">${esc(line.notes || 'No notes')}</span></div></div></td>
      <td><div class="row" style="gap:6px"><span class="mono">${esc(line.password)}</span>
        <button class="ghost icon" data-action="copy-text" data-text="${esc(line.password)}" title="Copy password">${icon('copy', 14)}</button></div></td>
      <td><div class="row" style="gap:6px">${statusBadge(status)}${line.is_trial ? '<span class="badge violet">Trial</span>' : ''}</div></td>
      <td>${connection}</td>
      <td><div class="stack"><span>${formatDate(line.exp_date)}</span><span class="faint small-text">${relativeExpiry(line.exp_date)}</span></div></td>
      <td><span class="badge ${over ? 'red' : watching ? 'green' : 'gray'}">${watching} / ${line.max_connections}</span></td>
      <td class="actions"><div class="row-btns">
        <button class="ghost icon" data-action="copy-line" data-id="${line.id}" title="Copy login details">${icon('key', 16)}</button>
        <button class="ghost icon" data-action="toggle-line" data-id="${line.id}" title="${line.status === 'Disabled' ? 'Enable' : 'Disable'} line">${icon('power', 16)}</button>
        <button class="ghost icon" data-action="edit" data-kind="lines" data-id="${line.id}" title="Edit">${icon('edit', 16)}</button>
        <button class="ghost icon" data-action="delete" data-kind="lines" data-id="${line.id}" title="Delete">${icon('trash', 16)}</button>
      </div></td></tr>`;
  }).join('');

  return `
    <div class="toolbar">
      <div class="segmented">${segments}</div>
      <div class="group">
        <select id="generate-hours" data-action="generate-hours">${hours}</select>
        <button class="primary" data-action="generate">${icon('zap', 16)}Generate test line</button>
        <button data-action="new" data-kind="lines">${icon('plus', 16)}New line</button>
      </div>
    </div>
    <div class="card">${lines.length
      ? `<div class="table-wrap"><table><thead><tr><th>Line</th><th>Password</th><th>Status</th><th>Connection</th><th>Expires</th><th>Streams</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
      : emptyState('users', state.lines.length ? 'No matching lines' : 'No lines yet', state.lines.length ? 'Try a different filter or search.' : 'Generate a test line to get started.')}
    </div>`;
}

/* ---------------- Content views ---------------- */

function categorySelect(type, filterKey) {
  const options = state.categories.filter((category) => category.type === type)
    .map((category) => `<option value="${category.id}" ${String(category.id) === filters[filterKey] ? 'selected' : ''}>${esc(category.name)}</option>`).join('');
  return `<select data-action="filter-category" data-filter="${filterKey}"><option value="">All categories</option>${options}</select>`;
}

const inCategory = (item, filterKey) => !filters[filterKey] || String(item.category_id) === filters[filterKey];

function renderLive() {
  const channels = state.live.filter((item) => inCategory(item, 'live') && matches(item.name, item.source, item.epg_channel_id));
  const rows = channels.map((item) => {
    const watchers = watchersOf('live', item.id);
    return `<tr>
      <td>${mediaThumb(item.stream_icon, item.name, 'logo')}</td>
      <td><div class="stack"><span class="strong">${esc(item.name)}</span><span class="faint small-text mono">ID ${item.id}${item.epg_channel_id ? ` · EPG ${esc(item.epg_channel_id)}` : ''}</span></div></td>
      <td><span class="badge gray">${esc(categoryName(item.category_id))}</span></td>
      <td><span class="tag fmt">${formatOf(item.source)}</span></td>
      <td class="mono muted"><div class="truncate max-w" title="${esc(item.source)}">${esc(item.source)}</div></td>
      <td>${watchers ? `<span class="badge green"><span class="pulse"></span>${watchers}</span>` : '<span class="faint">—</span>'}</td>
      <td class="actions"><div class="row-btns">
        <button class="ghost icon" data-action="edit" data-kind="live" data-id="${item.id}" title="Edit">${icon('edit', 16)}</button>
        <button class="ghost icon" data-action="delete" data-kind="live" data-id="${item.id}" title="Delete">${icon('trash', 16)}</button>
      </div></td></tr>`;
  }).join('');

  return `
    <div class="toolbar"><div class="group">${categorySelect('live', 'live')}<span class="muted">${plural(channels.length, 'channel')}</span></div>
      <button class="primary" data-action="new" data-kind="live">${icon('plus', 16)}Add channel</button></div>
    <div class="card">${channels.length
      ? `<div class="table-wrap"><table><thead><tr><th>Logo</th><th>Channel</th><th>Category</th><th>Format</th><th>Source</th><th>Watching</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
      : emptyState('tv', 'No channels', 'Add a live channel with an HLS or TS source.')}</div>`;
}

function posterCard({ image, title, meta, rating, format, watchers, actions, openAction }) {
  return `<div class="poster-card ${openAction ? 'clickable' : ''}" ${openAction || ''}>
    <div class="poster" style="--h:${hue(title)}">${esc(initials(title))}
      ${image ? `<img src="${esc(image)}" alt="" loading="lazy" onerror="this.remove()">` : ''}
      <div class="shade"></div>
      <div class="corner">${format ? `<span class="fmt">${esc(format)}</span>` : '<span></span>'}${rating ? `<span class="rating">${STAR}${Number(rating).toFixed(1)}</span>` : ''}</div>
      ${watchers ? `<span class="watching"><span class="pulse"></span>${watchers} watching</span>` : ''}
      <div class="hover-actions">${actions}</div>
    </div>
    <div class="poster-title truncate" title="${esc(title)}">${esc(title)}</div>
    <div class="poster-meta truncate">${meta}</div>
  </div>`;
}

const itemActions = (kind, id) =>
  `<button class="small" data-action="edit" data-kind="${kind}" data-id="${id}">${icon('edit', 14)}Edit</button>
   <button class="small danger icon" data-action="delete" data-kind="${kind}" data-id="${id}" title="Delete">${icon('trash', 14)}</button>`;

function renderMovies() {
  const movies = state.movies.filter((item) => inCategory(item, 'movies') && matches(item.name, item.genre, item.director, item.tmdb_id));
  const cards = movies.map((movie) => posterCard({
    image: movie.stream_icon,
    title: movie.name,
    meta: [categoryName(movie.category_id), movie.releasedate ? movie.releasedate.slice(0, 4) : '', movie.tmdb_id ? `TMDB ${movie.tmdb_id}` : ''].filter(Boolean).map(esc).join(' · '),
    rating: movie.rating,
    format: formatOf(movie.source, movie.container_extension),
    watchers: watchersOf('movie', movie.id),
    actions: itemActions('movies', movie.id),
  })).join('');

  return `
    <div class="toolbar"><div class="group">${categorySelect('movie', 'movies')}<span class="muted">${plural(movies.length, 'movie')}</span></div>
      <button class="primary" data-action="new" data-kind="movies">${icon('plus', 16)}Add movie</button></div>
    ${movies.length ? `<div class="poster-grid">${cards}</div>` : `<div class="card">${emptyState('film', 'No movies', 'Add a movie with an MP4, MKV or HLS source.')}</div>`}`;
}

function renderSeries() {
  const list = state.series.filter((item) => inCategory(item, 'series') && matches(item.name, item.genre));
  const cards = list.map((series) => {
    const seasons = new Set(series.episodes.map((episode) => episode.season)).size;
    const watchers = series.episodes.reduce((sum, episode) => sum + watchersOf('series', episode.id), 0);
    return posterCard({
      image: series.cover,
      title: series.name,
      meta: `${plural(seasons, 'season')} · ${plural(series.episodes.length, 'episode')}`,
      rating: series.rating,
      watchers,
      actions: `<button class="small primary" data-action="open-series" data-id="${series.id}">${icon('layers', 14)}Episodes</button>${itemActions('series', series.id)}`,
      openAction: `data-action="open-series" data-id="${series.id}"`,
    });
  }).join('');

  return `
    <div class="toolbar"><div class="group">${categorySelect('series', 'series')}<span class="muted">${plural(list.length, 'series')}</span></div>
      <button class="primary" data-action="new" data-kind="series">${icon('plus', 16)}Add series</button></div>
    ${list.length ? `<div class="poster-grid">${cards}</div>` : `<div class="card">${emptyState('layers', 'No series', 'Add a series, then add its episodes.')}</div>`}`;
}

function renderEpisodes() {
  const series = state.series.find((item) => item.id === openSeriesId);
  if (!series) {
    openSeriesId = null;
    return renderSeries();
  }
  const bySeason = {};
  for (const episode of series.episodes) {
    if (matches(episode.title, episode.source)) (bySeason[episode.season] ||= []).push(episode);
  }
  const seasons = Object.keys(bySeason).sort((a, b) => a - b);
  const seasonCount = new Set(series.episodes.map((episode) => episode.season)).size;
  const backdrop = series.backdrop || series.cover;

  const seasonCards = seasons.map((season) => {
    const rows = bySeason[season].sort((a, b) => a.episode_num - b.episode_num).map((episode) => {
      const watchers = watchersOf('series', episode.id);
      return `<tr>
        <td style="width:60px"><span class="ep-num">${episode.episode_num}</span></td>
        <td><div class="row">${mediaThumb(episode.movie_image || series.cover, episode.title, 'wide')}
          <div class="stack"><span class="strong">${esc(episode.title)}</span><span class="faint small-text">${esc(episode.duration || 'Unknown length')} · ID ${episode.id}</span></div></div></td>
        <td><span class="tag fmt">${formatOf(episode.source, episode.container_extension)}</span></td>
        <td class="mono muted"><div class="truncate max-w" title="${esc(episode.source)}">${esc(episode.source)}</div></td>
        <td>${watchers ? `<span class="badge green"><span class="pulse"></span>${watchers}</span>` : ''}</td>
        <td class="actions"><div class="row-btns">
          <button class="ghost icon" data-action="edit" data-kind="episodes" data-id="${episode.id}" title="Edit">${icon('edit', 16)}</button>
          <button class="ghost icon" data-action="delete" data-kind="episodes" data-id="${episode.id}" title="Delete">${icon('trash', 16)}</button>
        </div></td></tr>`;
    }).join('');
    return `<div class="card" style="margin-bottom:16px">
      <div class="season-head"><h4>Season ${season}</h4><span class="faint small-text">${plural(bySeason[season].length, 'episode')}</span></div>
      <div class="table-wrap"><table><tbody>${rows}</tbody></table></div></div>`;
  }).join('');

  return `
    <div class="hero-banner">
      <div class="bg" style="${backdrop ? `background-image:url('${esc(backdrop)}')` : ''}"></div>
      <div class="hero-content">
        <div class="poster" style="--h:${hue(series.name)}">${esc(initials(series.name))}${series.cover ? `<img src="${esc(series.cover)}" alt="" onerror="this.remove()">` : ''}</div>
        <div>
          <div class="row" style="gap:8px;margin-bottom:8px"><span class="badge violet">${esc(categoryName(series.category_id))}</span>
            ${series.rating ? `<span class="badge amber">${STAR}${Number(series.rating).toFixed(1)}</span>` : ''}
            <span class="badge gray">${plural(seasonCount, 'season')} · ${plural(series.episodes.length, 'episode')}</span></div>
          <h2>${esc(series.name)}</h2>
          ${series.plot ? `<p>${esc(series.plot)}</p>` : ''}
          <div class="row" style="gap:10px">
            <button data-action="back">${icon('back', 16)}All series</button>
            <button data-action="edit" data-kind="series" data-id="${series.id}">${icon('edit', 16)}Edit series</button>
            <button class="primary" data-action="new" data-kind="episodes">${icon('plus', 16)}Add episode</button>
          </div>
        </div>
      </div>
    </div>
    ${seasons.length ? seasonCards : `<div class="card">${emptyState('layers', query ? 'No matching episodes' : 'No episodes yet', query ? 'Try a different search.' : 'Add the first episode of this series.')}</div>`}`;
}

function renderCategories() {
  const groups = [['live', 'Live TV', 'live', 'tv'], ['movie', 'Movies', 'movies', 'film'], ['series', 'Series', 'series', 'layers']];
  const cards = groups.map(([type, label, collection, iconName]) => {
    const categories = state.categories.filter((category) => category.type === type && matches(category.name));
    const rows = categories.map((category) => {
      const used = state[collection].filter((item) => item.category_id === category.id).length;
      return `<div class="cat-row">
        <div class="avatar" style="--h:${hue(category.name)};width:32px;height:32px;border-radius:9px;font-size:12px">${esc(initials(category.name))}</div>
        <div class="grow"><div class="strong truncate">${esc(category.name)}</div><div class="faint small-text">ID ${category.id} · ${plural(used, 'item')}</div></div>
        <div class="row-btns">
          <button class="ghost icon" data-action="edit" data-kind="categories" data-id="${category.id}" title="Rename">${icon('edit', 15)}</button>
          <button class="ghost icon" data-action="delete" data-kind="categories" data-id="${category.id}" title="Delete">${icon('trash', 15)}</button>
        </div></div>`;
    }).join('') || `<div class="empty" style="padding:28px">No categories</div>`;
    return `<div class="card"><div class="card-head"><h3>${icon(iconName, 17)}${label}</h3><span class="hint">${categories.length}</span></div>
      ${rows}
      <form class="cat-add" data-type="${type}"><input name="name" placeholder="New ${label} category" required><button class="primary icon" title="Add">${icon('plus', 16)}</button></form></div>`;
  }).join('');
  return `<div class="grid three">${cards}</div>`;
}

/* ---------------- Forms ---------------- */

function toLocalInput(unix) {
  if (!unix) return '';
  const date = new Date(unix * 1000);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function fieldHtml(field, value) {
  const id = `f-${field.key}`;
  const full = field.full || field.type === 'textarea' ? ' full' : '';
  const hint = field.hint ? `<span class="hint">${esc(field.hint)}</span>` : '';
  const label = `<label for="${id}">${field.label}${field.required ? ' <span style="color:var(--red)">*</span>' : ''}</label>`;
  switch (field.type) {
    case 'textarea':
      return `<div class="field${full}">${label}<textarea id="${id}" rows="3">${esc(value)}</textarea>${hint}</div>`;
    case 'checkbox':
      return `<div class="field check${full}"><input type="checkbox" id="${id}" ${value ? 'checked' : ''}><label for="${id}">${field.label}</label></div>`;
    case 'select':
      return `<div class="field${full}">${label}<select id="${id}">${field.options.map((option) => `<option ${option === value ? 'selected' : ''}>${option}</option>`).join('')}</select>${hint}</div>`;
    case 'category': {
      const options = state.categories.filter((category) => category.type === field.categoryType)
        .map((category) => `<option value="${category.id}" ${category.id === value ? 'selected' : ''}>${esc(category.name)}</option>`).join('');
      return `<div class="field${full}">${label}<select id="${id}"><option value="">— None —</option>${options}</select>${hint}</div>`;
    }
    case 'datetime':
      return `<div class="field${full}">${label}<input type="datetime-local" id="${id}" value="${toLocalInput(value)}">${hint}</div>`;
    default: {
      const type = field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text';
      const extra = `${field.media ? 'list="media-files"' : ''} ${field.step ? `step="${field.step}"` : ''} ${field.image ? 'data-preview' : ''}`;
      const input = `<input type="${type}" id="${id}" value="${esc(value)}" ${extra}>`;
      const body = field.image
        ? `<div class="with-preview"><div class="media" id="${id}-preview" style="--h:${hue(field.key)}">${value ? `<img src="${esc(value)}" alt="" onerror="this.remove()">` : ''}</div>${input}</div>`
        : input;
      return `<div class="field${full}">${label}${body}${hint}</div>`;
    }
  }
}

function collectForm(fields) {
  const values = {};
  for (const field of fields) {
    const input = document.getElementById(`f-${field.key}`);
    if (field.type === 'checkbox') values[field.key] = input.checked;
    else if (field.type === 'datetime') values[field.key] = input.value ? Math.floor(new Date(input.value).getTime() / 1000) : null;
    else values[field.key] = input.value;
  }
  return values;
}

function formatDurationSecs(totalSeconds) {
  const secs = Math.floor(Number(totalSeconds) || 0);
  if (secs <= 0) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(Math.floor(secs / 3600))}:${pad(Math.floor((secs % 3600) / 60))}:${pad(secs % 60)}`;
}

function parseMovieJson(rawText, selectedCategoryId) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) throw new Error('Please paste movie JSON or choose a .json file.');

  let root;
  try {
    root = JSON.parse(trimmed);
  } catch (firstError) {
    if (/^['"]?message['"]?\s*:/.test(trimmed)) {
      try {
        root = JSON.parse(`{${trimmed.replace(/,\s*$/, '')}}`);
      } catch {
        throw new Error(`Invalid JSON: ${firstError.message}`);
      }
    } else {
      throw new Error(`Invalid JSON: ${firstError.message}`);
    }
  }

  if (!root || typeof root !== 'object' || Array.isArray(root)) {
    throw new Error('JSON must be an object.');
  }

  const payload = root.message && typeof root.message === 'object' ? root.message : root;
  const info = payload.info && typeof payload.info === 'object' ? payload.info : {};
  const movieData = payload.movie_data && typeof payload.movie_data === 'object' ? payload.movie_data : {};

  const name = String(info.name || info.o_name || movieData.name || payload.name || '').trim();
  const source = String(payload.streamUrl || payload.stream_url || payload.source || movieData.direct_source || '').trim();
  if (!name) throw new Error('Could not find movie name (info.name or movie_data.name) in JSON.');
  if (!source) throw new Error('Could not find streamUrl or source in JSON.');

  const tmdbFromUrl = /themoviedb\.org\/movie\/(\d+)/i.exec(String(info.kinopoisk_url || ''))?.[1] || '';
  const tmdb_id = String(info.tmdb_id ?? payload.tmdb_id ?? tmdbFromUrl).trim();

  const backdropRaw = Array.isArray(info.backdrop_path) ? info.backdrop_path[0] : info.backdrop_path;
  const backdrop = String(backdropRaw || payload.backdrop || '').trim();

  let duration = String(info.duration || payload.duration || '').trim();
  if (!duration) {
    const secs = Number(info.duration_secs || info.runtime) || (Number(info.episode_run_time) || 0) * 60;
    duration = formatDurationSecs(secs);
  }

  let category_id = selectedCategoryId || '';
  if (!category_id) {
    const jsonCatId = Number(movieData.category_id ?? movieData.category_ids?.[0] ?? payload.category_id);
    const exists = Number.isFinite(jsonCatId) && state.categories.some((cat) => cat.type === 'movie' && cat.id === jsonCatId);
    category_id = exists ? String(jsonCatId) : '';
  }

  return {
    name,
    category_id,
    source,
    container_extension: String(movieData.container_extension || payload.container_extension || '').trim(),
    duration,
    stream_icon: String(info.movie_image || info.cover_big || payload.stream_icon || '').trim(),
    backdrop,
    plot: String(info.plot || info.description || payload.plot || '').trim(),
    genre: String(info.genre || payload.genre || '').trim(),
    rating: info.rating !== undefined && info.rating !== null ? String(info.rating) : (payload.rating ?? ''),
    director: String(info.director || payload.director || '').trim(),
    releasedate: String(info.releasedate || payload.releasedate || '').trim(),
    tmdb_id,
    youtube_trailer: String(info.youtube_trailer || payload.youtube_trailer || '').trim(),
    cast: String(info.cast || info.actors || payload.cast || '').trim(),
  };
}

function fillFormValues(fields, values) {
  for (const field of fields) {
    const input = document.getElementById(`f-${field.key}`);
    if (!input || !(field.key in values)) continue;
    if (field.type === 'checkbox') input.checked = Boolean(values[field.key]);
    else if (field.type === 'datetime') input.value = toLocalInput(values[field.key]);
    else input.value = values[field.key] ?? '';
    if (field.image) {
      const preview = document.getElementById(`f-${field.key}-preview`);
      if (preview) preview.innerHTML = input.value ? `<img src="${esc(input.value)}" alt="" onerror="this.remove()">` : '';
    }
  }
}

function openForm(title, fields, record, onSave, options = {}) {
  const modal = $('#modal');
  const allowJson = Boolean(options.movieJson);
  let mode = 'form';

  $('#modal-title').textContent = title;

  if (!allowJson) {
    $('#modal-body').innerHTML = fields.map((field) => fieldHtml(field, record[field.key])).join('') + '<div class="form-error" id="form-error"></div>';
  } else {
    const catOptions = state.categories.filter((cat) => cat.type === 'movie')
      .map((cat) => `<option value="${cat.id}" ${cat.id === record.category_id ? 'selected' : ''}>${esc(cat.name)}</option>`).join('');
    $('#modal-body').innerHTML = `
      <div class="dlg-tabs">
        <div class="segmented">
          <button type="button" class="active" data-mode="form">Form</button>
          <button type="button" data-mode="json">Paste JSON</button>
        </div>
        <span class="hint">Choose Form or paste Xtream/TMDB movie JSON</span>
      </div>
      <div class="dlg-panel" id="panel-form">
        ${fields.map((field) => fieldHtml(field, record[field.key])).join('')}
      </div>
      <div class="dlg-panel hidden" id="panel-json">
        <div class="field full">
          <label for="json-category_id">Category</label>
          <select id="json-category_id"><option value="">— Auto from JSON (if matched) / None —</option>${catOptions}</select>
        </div>
        <div class="field full">
          <div class="row" style="justify-content:space-between">
            <label for="movie-json-input">Movie JSON <span style="color:var(--red)">*</span></label>
            <div class="row" style="gap:8px">
              <input type="file" id="movie-json-file" accept=".json,application/json" hidden>
              <button type="button" class="small" id="btn-load-json-file">Load .json file</button>
              <button type="button" class="small" id="btn-fill-from-json">Preview in Form</button>
            </div>
          </div>
          <textarea id="movie-json-input" class="json-box" placeholder='{\n  "message": {\n    "info": { "tmdb_id": "1003596", "name": "..." },\n    "movie_data": { "container_extension": "mp4" },\n    "streamUrl": "http://..."\n  }\n}'></textarea>
          <span class="hint">Paste JSON containing info, movie_data and streamUrl, then click Save.</span>
        </div>
      </div>
      <div class="form-error" id="form-error"></div>`;

    const setMode = (nextMode) => {
      mode = nextMode;
      $('#form-error').textContent = '';
      modal.querySelectorAll('[data-mode]').forEach((btn) => btn.classList.toggle('active', btn.dataset.mode === nextMode));
      $('#panel-form').classList.toggle('hidden', nextMode !== 'form');
      $('#panel-json').classList.toggle('hidden', nextMode !== 'json');
      if (nextMode === 'json') $('#movie-json-input').focus();
    };

    modal.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.onclick = () => setMode(btn.dataset.mode);
    });
    $('#btn-load-json-file').onclick = () => $('#movie-json-file').click();
    $('#movie-json-file').onchange = async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      $('#movie-json-input').value = await file.text();
      $('#form-error').textContent = '';
    };
    $('#btn-fill-from-json').onclick = () => {
      try {
        const parsed = parseMovieJson($('#movie-json-input').value, $('#json-category_id').value);
        fillFormValues(fields, parsed);
        setMode('form');
      } catch (error) {
        $('#form-error').textContent = error.message;
      }
    };
  }

  $('#modal-form').onsubmit = async (event) => {
    event.preventDefault();
    const submit = $('#modal-submit');
    submit.disabled = true;
    $('#form-error').textContent = '';
    try {
      const values = mode === 'json'
        ? parseMovieJson($('#movie-json-input').value, $('#json-category_id').value)
        : collectForm(fields);
      await onSave(values);
      modal.close();
      await refresh();
    } catch (error) {
      $('#form-error').textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  };
  modal.showModal();
  modal.querySelector('.dlg-body input, .dlg-body textarea, .dlg-body select')?.focus();
}

const collectionPath = (kind) => (kind === 'episodes' ? `series/${openSeriesId}/episodes` : kind);

function findRecord(kind, id) {
  if (kind === 'episodes') return state.series.find((item) => item.id === openSeriesId).episodes.find((item) => item.id === id);
  return state[kind].find((item) => item.id === id);
}

const NEW_DEFAULTS = {
  lines: () => ({ status: 'Active', max_connections: 1, exp_date: Math.floor(serverNow() / 1000) + 7 * 86400 }),
  live: () => ({ category_id: Number(filters.live) || null }),
  movies: () => ({ category_id: Number(filters.movies) || null }),
  series: () => ({ category_id: Number(filters.series) || null }),
  episodes: () => {
    const episodes = state.series.find((item) => item.id === openSeriesId).episodes;
    const season = episodes.length ? Math.max(...episodes.map((episode) => episode.season)) : 1;
    const inSeason = episodes.filter((episode) => episode.season === season);
    return { season, episode_num: inSeason.length ? Math.max(...inSeason.map((episode) => episode.episode_num)) + 1 : 1 };
  },
};

function copyLogin(line) {
  const user = encodeURIComponent(line.username);
  const pass = encodeURIComponent(line.password);
  return copyText([
    `Server URL: ${ORIGIN}`,
    `Username: ${line.username}`,
    `Password: ${line.password}`,
    `Expires: ${line.exp_date ? new Date(line.exp_date * 1000).toLocaleString() : 'Never'}`,
    `M3U: ${ORIGIN}/get.php?username=${user}&password=${pass}&type=m3u_plus&output=ts`,
    `EPG: ${ORIGIN}/xmltv.php?username=${user}&password=${pass}`,
  ].join('\n'), `Login details for ${line.username} copied`);
}

/* ---------------- Events ---------------- */

async function handleAction(target) {
  const { action, kind } = target.dataset;
  const id = Number(target.dataset.id);

  switch (action) {
    case 'new':
      return openForm(`New ${SINGULAR[kind]}`, FORMS[kind], NEW_DEFAULTS[kind]?.() || {},
        (values) => api('POST', collectionPath(kind), values).then(() => toast(`${SINGULAR[kind][0].toUpperCase()}${SINGULAR[kind].slice(1)} created`)),
        { movieJson: kind === 'movies' });
    case 'edit': {
      const title = kind === 'categories' ? 'Rename category' : `Edit ${SINGULAR[kind]}`;
      return openForm(title, FORMS[kind], findRecord(kind, id),
        (values) => api('PUT', `${collectionPath(kind)}/${id}`, values).then(() => toast('Changes saved')),
        { movieJson: kind === 'movies' });
    }
    case 'delete': {
      const record = findRecord(kind, id);
      const name = record.name || record.title || record.username;
      const extra = kind === 'series' ? ' and all of its episodes' : '';
      if (!await confirmDialog(`Delete ${SINGULAR[kind]}?`, `<b>${esc(name)}</b>${extra} will be permanently removed.`)) return;
      await api('DELETE', `${collectionPath(kind)}/${id}`);
      toast(`${name} deleted`);
      return refresh();
    }
    case 'generate': {
      const line = await api('POST', 'lines/generate', { hours: generateHours });
      await refresh();
      return copyLogin(line);
    }
    case 'copy-line':
      return copyLogin(state.lines.find((line) => line.id === id));
    case 'copy-text':
      return copyText(target.dataset.text);
    case 'copy-server':
      return copyText(ORIGIN, 'Server URL copied');
    case 'toggle-line': {
      const line = state.lines.find((item) => item.id === id);
      const status = line.status === 'Disabled' ? 'Active' : 'Disabled';
      await api('PUT', `lines/${id}`, { status });
      toast(`${line.username} ${status === 'Active' ? 'enabled' : 'disabled'}`);
      return refresh();
    }
    case 'open-series':
      openSeriesId = id;
      query = '';
      $('#search').value = '';
      renderHeader();
      renderMain();
      return window.scrollTo({ top: 0 });
    case 'back':
      openSeriesId = null;
      renderHeader();
      return renderMain();
    case 'filter-lines':
    case 'filter-activity':
      filters[action === 'filter-lines' ? 'lines' : 'activity'] = target.dataset.value;
      return renderMain();
    case 'logout':
      await api('POST', 'logout').catch(() => {});
      location.href = '/admin/login';
      return undefined;
    default:
      return undefined;
  }
}

document.addEventListener('click', async (event) => {
  if (event.target.closest('[data-close]')) return $('#modal').close();
  const target = event.target.closest('[data-action], [data-view]');
  if (!target || target.tagName === 'SELECT') return;
  if (target.dataset.view) return navigate(target.dataset.view);
  try {
    await handleAction(target);
  } catch (error) {
    toast(error.message, true);
  }
});

document.addEventListener('change', (event) => {
  const target = event.target;
  if (target.dataset.action === 'filter-category') {
    filters[target.dataset.filter] = target.value;
    renderMain();
  } else if (target.dataset.action === 'generate-hours') {
    generateHours = target.value;
  }
});

document.addEventListener('input', (event) => {
  const target = event.target;
  if (target.id === 'search') {
    query = target.value.trim().toLowerCase();
    renderMain();
  } else if (target.hasAttribute('data-preview')) {
    const preview = document.getElementById(`${target.id}-preview`);
    preview.innerHTML = target.value ? `<img src="${esc(target.value)}" alt="" onerror="this.remove()">` : '';
  }
});

document.addEventListener('submit', async (event) => {
  const form = event.target.closest('form.cat-add');
  if (!form) return;
  event.preventDefault();
  try {
    await api('POST', 'categories', { type: form.dataset.type, name: form.elements.name.value });
    toast('Category added');
    await refresh();
  } catch (error) {
    toast(error.message, true);
  }
});

document.addEventListener('keydown', (event) => {
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
  if (event.key === '/' && !typing && VIEWS[view].search) {
    event.preventDefault();
    $('#search').focus();
  }
});

/* ---------------- Live polling ---------------- */

function isBusy() {
  if (document.querySelector('dialog[open]')) return true;
  const active = document.activeElement;
  return Boolean(active && $('#main').contains(active) && ['INPUT', 'SELECT', 'TEXTAREA'].includes(active.tagName));
}

async function poll() {
  try {
    await loadActivity();
    $('#live-pill').className = 'live-pill';
    $('#live-pill').innerHTML = '<span class="pulse"></span>Live';
    renderNav();
    if (LIVE_VIEWS.has(view) && !isBusy()) renderMain();
  } catch {
    $('#live-pill').className = 'live-pill off';
    $('#live-pill').textContent = 'Offline';
  }
}

/* ---------------- Boot ---------------- */

$('#search-icon').outerHTML = icon('search', 16);
$('#copy-server').innerHTML = icon('copy', 14);
$('#logout-btn').innerHTML = icon('logout', 17);
$('#modal-x').innerHTML = icon('x', 18);
$('#server-url').textContent = ORIGIN;

refresh()
  .then(() => setInterval(poll, POLL_MS))
  .catch((error) => {
    $('#main').innerHTML = `<div class="card">${emptyState('alert', 'Could not load the panel', esc(error.message))}</div>`;
  });
