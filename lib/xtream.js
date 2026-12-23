'use strict';

const db = require('./db');
const activity = require('./activity');
const { requestOrigin } = require('./request');
const { serveMediaFile } = require('./media');
const { sendJson, sendText } = require('./http');

// Xtream Codes compatible endpoints: player_api.php, get.php, xmltv.php and stream URLs.

const str = (value) => (value === null || value === undefined ? '' : String(value));

function findLine(username, password) {
  if (!username || !password) return null;
  return db.data().lines.find((line) => line.username === username && line.password === password) || null;
}

function lineStatus(line) {
  if (line.status === 'Disabled') return 'Disabled';
  if (line.exp_date && line.exp_date * 1000 < Date.now()) return 'Expired';
  return 'Active';
}

function formatUtc(date) {
  return date.toISOString().replace('T', ' ').slice(0, 19);
}

function durationToSeconds(duration) {
  const text = str(duration).trim();
  if (!text) return 0;
  if (/^\d+$/.test(text)) return Number(text) * 60; // plain number = minutes
  const parts = text.split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  return parts.reduce((total, part) => total * 60 + part, 0);
}

function secondsToDuration(seconds) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`;
}

function rating5(rating) {
  return Math.round((Number(rating) || 0) * 5) / 10;
}

function categoriesOf(type) {
  return db
    .data()
    .categories.filter((category) => category.type === type)
    .map((category) => ({ category_id: str(category.id), category_name: category.name, parent_id: 0 }));
}

function filterByCategory(items, url) {
  const categoryId = url.searchParams.get('category_id');
  return categoryId ? items.filter((item) => str(item.category_id) === categoryId) : items;
}

function accountInfo(line, status, req) {
  const now = new Date();
  const host = new URL(requestOrigin(req));
  return {
    user_info: {
      username: line.username,
      password: line.password,
      message: '',
      auth: status === 'Disabled' ? 0 : 1,
      status,
      exp_date: line.exp_date ? str(line.exp_date) : null,
      is_trial: line.is_trial ? '1' : '0',
      active_cons: '0',
      created_at: str(line.created_at),
      max_connections: str(line.max_connections),
      allowed_output_formats: ['m3u8', 'ts'],
    },
    server_info: {
      url: host.hostname,
      port: host.port || (host.protocol === 'https:' ? '443' : '80'),
      https_port: host.protocol === 'https:' ? host.port || '443' : '443',
      server_protocol: host.protocol.replace(':', ''),
      rtmp_port: '0',
      timezone: 'UTC',
      timestamp_now: Math.floor(now.getTime() / 1000),
      time_now: formatUtc(now),
      process: true,
    },
  };
}

function liveStreamJson(stream, index) {
  return {
    num: index + 1,
    name: stream.name,
    stream_type: 'live',
    stream_id: stream.id,
    stream_icon: stream.stream_icon,
    epg_channel_id: stream.epg_channel_id || null,
    added: str(stream.added),
    is_adult: '0',
    category_id: str(stream.category_id),
    category_ids: stream.category_id ? [stream.category_id] : [],
    custom_sid: '',
    tv_archive: 0,
    direct_source: '',
    tv_archive_duration: 0,
  };
}

function vodStreamJson(movie, index) {
  return {
    num: index + 1,
    name: movie.name,
    stream_type: 'movie',
    stream_id: movie.id,
    stream_icon: movie.stream_icon,
    tmdb_id: str(movie.tmdb_id),
    rating: str(movie.rating),
    rating_5based: rating5(movie.rating),
    added: str(movie.added),
    is_adult: '0',
    category_id: str(movie.category_id),
    category_ids: movie.category_id ? [movie.category_id] : [],
    container_extension: movie.container_extension,
    custom_sid: '',
    direct_source: '',
  };
}

function seriesInfoJson(series) {
  return {
    name: series.name,
    cover: series.cover,
    plot: series.plot,
    cast: series.cast,
    director: series.director,
    genre: series.genre,
    releaseDate: series.releaseDate,
    last_modified: str(series.added),
    rating: str(series.rating),
    rating_5based: rating5(series.rating),
    backdrop_path: series.backdrop ? [series.backdrop] : [],
    youtube_trailer: series.youtube_trailer,
    episode_run_time: '',
    category_id: str(series.category_id),
    category_ids: series.category_id ? [series.category_id] : [],
  };
}

function seriesListJson(series, index) {
  return { num: index + 1, series_id: series.id, ...seriesInfoJson(series) };
}

function vodInfo(id) {
  const movie = db.data().movies.find((item) => str(item.id) === id);
  if (!movie) return {};
  const seconds = durationToSeconds(movie.duration);
  return {
    info: {
      name: movie.name,
      tmdb_id: str(movie.tmdb_id),
      movie_image: movie.stream_icon,
      cover_big: movie.stream_icon,
      backdrop_path: movie.backdrop ? [movie.backdrop] : [],
      youtube_trailer: movie.youtube_trailer,
      genre: movie.genre,
      plot: movie.plot,
      description: movie.plot,
      cast: movie.cast,
      actors: movie.cast,
      director: movie.director,
      releasedate: movie.releasedate,
      rating: str(movie.rating),
      duration_secs: seconds,
      duration: secondsToDuration(seconds),
    },
    movie_data: {
      stream_id: movie.id,
      name: movie.name,
      added: str(movie.added),
      category_id: str(movie.category_id),
      category_ids: movie.category_id ? [movie.category_id] : [],
      container_extension: movie.container_extension,
      custom_sid: '',
      direct_source: '',
    },
  };
}

function seriesInfo(id) {
  const series = db.data().series.find((item) => str(item.id) === id);
  if (!series) return {};

  const episodes = {};
  const sorted = [...series.episodes].sort((a, b) => a.season - b.season || a.episode_num - b.episode_num);
  for (const episode of sorted) {
    const seconds = durationToSeconds(episode.duration);
    (episodes[episode.season] ||= []).push({
      id: str(episode.id),
      episode_num: episode.episode_num,
      title: episode.title,
      container_extension: episode.container_extension,
      info: {
        movie_image: episode.movie_image,
        plot: episode.plot,
        duration_secs: seconds,
        duration: secondsToDuration(seconds),
        releasedate: '',
        rating: '',
      },
      custom_sid: '',
      added: str(episode.added),
      season: episode.season,
      direct_source: '',
    });
  }

  const seasons = Object.keys(episodes).map((season) => ({
    season_number: Number(season),
    name: `Season ${season}`,
    episode_count: episodes[season].length,
    cover: series.cover,
    cover_big: series.cover,
    air_date: '',
    overview: '',
  }));

  return { seasons, info: seriesInfoJson(series), episodes };
}

function playerApi(req, res, url) {
  const username = url.searchParams.get('username');
  const line = findLine(username, url.searchParams.get('password'));
  const action = url.searchParams.get('action');
  if (!line) {
    if (!action) activity.recordLogin(username, null, null, req);
    return sendJson(res, { user_info: { auth: 0 } });
  }

  const status = lineStatus(line);
  if (!action) {
    activity.recordLogin(username, line, status, req);
    return sendJson(res, accountInfo(line, status, req));
  }
  if (status !== 'Active') return sendJson(res, { user_info: { auth: 0, status } }, 403);
  activity.recordApi(line, req);

  const store = db.data();
  const id = url.searchParams.get('vod_id') || url.searchParams.get('series_id') || '';

  switch (action) {
    case 'get_live_categories':
      return sendJson(res, categoriesOf('live'));
    case 'get_vod_categories':
      return sendJson(res, categoriesOf('movie'));
    case 'get_series_categories':
      return sendJson(res, categoriesOf('series'));
    case 'get_live_streams':
      return sendJson(res, filterByCategory(store.live, url).map(liveStreamJson));
    case 'get_vod_streams':
      return sendJson(res, filterByCategory(store.movies, url).map(vodStreamJson));
    case 'get_series':
      return sendJson(res, filterByCategory(store.series, url).map(seriesListJson));
    case 'get_vod_info':
      return sendJson(res, vodInfo(id));
    case 'get_series_info':
      return sendJson(res, seriesInfo(id));
    case 'get_short_epg':
    case 'get_simple_data_table':
      return sendJson(res, { epg_listings: [] });
    default:
      return sendJson(res, []);
  }
}

const attr = (value) => str(value).replace(/"/g, "'");

function m3uPlaylist(req, res, url) {
  const line = findLine(url.searchParams.get('username'), url.searchParams.get('password'));
  if (!line || lineStatus(line) !== 'Active') return sendText(res, 'Invalid or inactive line', 403);

  const store = db.data();
  const origin = requestOrigin(req);
  const credentials = `${encodeURIComponent(line.username)}/${encodeURIComponent(line.password)}`;
  const output = url.searchParams.get('output');
  const liveExtension = output === 'm3u8' || output === 'hls' ? 'm3u8' : 'ts';
  const categoryName = (id) => store.categories.find((category) => category.id === id)?.name || '';

  const entries = ['#EXTM3U'];
  const add = (name, logo, group, epgId, streamUrl) => {
    entries.push(
      `#EXTINF:-1 tvg-id="${attr(epgId)}" tvg-name="${attr(name)}" tvg-logo="${attr(logo)}" group-title="${attr(group)}",${name}`,
      streamUrl,
    );
  };

  for (const stream of store.live) {
    add(stream.name, stream.stream_icon, categoryName(stream.category_id), stream.epg_channel_id,
      `${origin}/live/${credentials}/${stream.id}.${liveExtension}`);
  }
  for (const movie of store.movies) {
    add(movie.name, movie.stream_icon, categoryName(movie.category_id), '',
      `${origin}/movie/${credentials}/${movie.id}.${movie.container_extension}`);
  }
  for (const series of store.series) {
    for (const episode of series.episodes) {
      const label = `${series.name} S${String(episode.season).padStart(2, '0')} E${String(episode.episode_num).padStart(2, '0')}`;
      add(label, episode.movie_image || series.cover, categoryName(series.category_id), '',
        `${origin}/series/${credentials}/${episode.id}.${episode.container_extension}`);
    }
  }

  return sendText(res, `${entries.join('\n')}\n`, 200, 'audio/x-mpegurl; charset=utf-8');
}

const xml = (value) =>
  str(value).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);

function xmltv(req, res, url) {
  const line = findLine(url.searchParams.get('username'), url.searchParams.get('password'));
  if (!line || lineStatus(line) !== 'Active') return sendText(res, 'Invalid or inactive line', 403);

  const channels = db
    .data()
    .live.map((stream) => {
      const id = stream.epg_channel_id || `live-${stream.id}`;
      const icon = stream.stream_icon ? `<icon src="${xml(stream.stream_icon)}"/>` : '';
      return `  <channel id="${xml(id)}"><display-name>${xml(stream.name)}</display-name>${icon}</channel>`;
    })
    .join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<tv generator-info-name="xtream-test-panel">\n${channels}\n</tv>\n`;
  return sendText(res, body, 200, 'application/xml; charset=utf-8');
}

function findStreamItem(kind, id) {
  const store = db.data();
  if (kind === 'live') {
    const channel = store.live.find((item) => item.id === id);
    return channel && { kind, id, source: channel.source, title: channel.name, image: channel.stream_icon, durationSecs: 0, extension: '' };
  }
  if (kind === 'movie') {
    const movie = store.movies.find((item) => item.id === id);
    return movie && {
      kind, id, source: movie.source, title: movie.name, image: movie.stream_icon,
      durationSecs: durationToSeconds(movie.duration), extension: movie.container_extension,
    };
  }
  for (const series of store.series) {
    const episode = series.episodes.find((item) => item.id === id);
    if (episode) {
      const code = `S${String(episode.season).padStart(2, '0')}E${String(episode.episode_num).padStart(2, '0')}`;
      return {
        kind, id, source: episode.source, title: `${series.name} · ${code} ${episode.title}`,
        image: episode.movie_image || series.cover, durationSecs: durationToSeconds(episode.duration),
        extension: episode.container_extension,
      };
    }
  }
  return undefined;
}

// Remote sources are redirected to; relative paths are served from the media folder.
function stream(req, res, kind, username, password, id) {
  const line = findLine(username, password);
  if (!line) return sendText(res, 'Invalid credentials', 401);
  if (lineStatus(line) !== 'Active') return sendText(res, `Line ${lineStatus(line).toLowerCase()}`, 403);

  const item = findStreamItem(kind, id);
  if (!item) return sendText(res, 'Stream not found', 404);
  if (req.method === 'GET') activity.recordPlay(line, item, req);

  const { source } = item;

  if (/^https?:\/\//i.test(source)) {
    res.writeHead(302, { Location: source, 'Cache-Control': 'no-store' });
    return res.end();
  }
  return serveMediaFile(req, res, source);
}

module.exports = { playerApi, m3uPlaylist, xmltv, stream, lineStatus };
