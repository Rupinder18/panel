'use strict';

const crypto = require('node:crypto');

const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS_SET = Boolean(process.env.ADMIN_PASS);
const ADMIN_PASS = process.env.ADMIN_PASS || 'admin';

// Firebase Hosting forwards only a cookie named __session to Cloud Run, so use that name.
const SESSION_COOKIE = '__session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 60 * 1000;

const sessions = new Map(); // token -> expiresAt (sliding)
const failedAttempts = new Map(); // ip -> { count, lockedUntil }

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function parseCookies(header = '') {
  const cookies = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index > 0) cookies[part.slice(0, index).trim()] = part.slice(index + 1).trim();
  }
  return cookies;
}

function sessionToken(req) {
  return parseCookies(req.headers.cookie)[SESSION_COOKIE] || null;
}

function isLoggedIn(req) {
  const token = sessionToken(req);
  if (!token) return false;
  const expiresAt = sessions.get(token);
  if (!expiresAt || expiresAt < Date.now()) {
    sessions.delete(token);
    return false;
  }
  sessions.set(token, Date.now() + SESSION_TTL_MS);
  return true;
}

function login(ip, username, password) {
  const now = Date.now();
  const attempts = failedAttempts.get(ip);
  if (attempts && attempts.lockedUntil > now) {
    const seconds = Math.ceil((attempts.lockedUntil - now) / 1000);
    return { ok: false, status: 429, error: `Too many attempts. Try again in ${seconds}s.` };
  }

  if (safeEqual(username || '', ADMIN_USER) && safeEqual(password || '', ADMIN_PASS)) {
    failedAttempts.delete(ip);
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, now + SESSION_TTL_MS);
    return { ok: true, token };
  }

  const count = (attempts?.count || 0) + 1;
  const locked = count >= MAX_FAILED_ATTEMPTS;
  failedAttempts.set(ip, { count: locked ? 0 : count, lockedUntil: locked ? now + LOCKOUT_MS : 0 });
  return { ok: false, status: 401, error: 'Invalid username or password' };
}

function logout(req) {
  const token = sessionToken(req);
  if (token) sessions.delete(token);
}

function sessionCookie(token, secure) {
  return `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/admin; Max-Age=${SESSION_TTL_MS / 1000}${secure ? '; Secure' : ''}`;
}

function clearedSessionCookie() {
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/admin; Max-Age=0`;
}

module.exports = { ADMIN_USER, ADMIN_PASS, ADMIN_PASS_SET, isLoggedIn, login, logout, sessionCookie, clearedSessionCookie };
