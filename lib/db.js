'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { seed } = require('./seed');
const rtdb = require('./firebase-rtdb');

const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
const DB_FILE = path.join(DATA_DIR, 'db.json');

let state = null;
let saveQueue = Promise.resolve();

function emptyState() {
  return {
    seq: { line: 0, category: 0, live: 0, movie: 0, series: 0, episode: 0 },
    lines: [],
    categories: [],
    live: [],
    movies: [],
    series: [],
  };
}

function toArray(value) {
  if (Array.isArray(value)) return value.filter((item) => item !== null && item !== undefined);
  if (value && typeof value === 'object') {
    return Object.values(value).filter((item) => item !== null && item !== undefined);
  }
  return [];
}

function normalizeState(raw) {
  const base = emptyState();
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    seq: { ...base.seq, ...(source.seq && typeof source.seq === 'object' ? source.seq : {}) },
    lines: toArray(source.lines),
    categories: toArray(source.categories),
    live: toArray(source.live),
    movies: toArray(source.movies),
    series: toArray(source.series).map((item) => ({ ...item, episodes: toArray(item.episodes) })),
  };
}

function nextId(kind) {
  state.seq[kind] = (state.seq[kind] || 0) + 1;
  return state.seq[kind];
}

function saveLocal() {
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

function save() {
  const run = async () => {
    saveLocal();
    if (rtdb.isEnabled()) {
      await rtdb.writeState(state);
    }
  };
  const next = saveQueue.then(run, run);
  saveQueue = next.catch(() => {});
  return next;
}

async function load() {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  if (rtdb.isEnabled()) {
    const remote = await rtdb.readState();
    if (remote && typeof remote === 'object') {
      state = normalizeState(remote);
      saveLocal();
      return;
    }

    if (fs.existsSync(DB_FILE)) {
      state = normalizeState(JSON.parse(fs.readFileSync(DB_FILE, 'utf8')));
    } else {
      state = emptyState();
      seed(state, nextId);
      saveLocal();
    }
    await rtdb.writeState(state);
    return;
  }

  if (fs.existsSync(DB_FILE)) {
    state = normalizeState(JSON.parse(fs.readFileSync(DB_FILE, 'utf8')));
    return;
  }
  state = emptyState();
  seed(state, nextId);
  saveLocal();
}

function data() {
  return state;
}

module.exports = { load, save, nextId, data, DB_FILE };
