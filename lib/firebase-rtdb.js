'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DATABASE_URL = (process.env.FIREBASE_DATABASE_URL || '').trim().replace(/\/+$/, '');
const DB_PATH = (process.env.FIREBASE_DB_PATH || 'xtream').trim().replace(/^\/+|\/+$/g, '');
const SERVICE_ACCOUNT_PATH = (process.env.FIREBASE_SERVICE_ACCOUNT || '').trim();
const SERVICE_ACCOUNT_JSON = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
const DATABASE_SECRET = (process.env.FIREBASE_DATABASE_SECRET || '').trim();

let serviceAccount = null;
let cachedToken = null;
let cachedTokenExpiresAt = 0;

function isEnabled() {
  return Boolean(DATABASE_URL);
}

function getEndpointDescription() {
  return DATABASE_URL ? `${DATABASE_URL}/${DB_PATH}.json` : '';
}

function base64Url(input) {
  return Buffer.from(input).toString('base64url');
}

function hasServiceAccount() {
  return Boolean(SERVICE_ACCOUNT_JSON || SERVICE_ACCOUNT_PATH);
}

function loadServiceAccount() {
  if (serviceAccount) return serviceAccount;
  let parsed;
  const inline = SERVICE_ACCOUNT_JSON || (SERVICE_ACCOUNT_PATH.startsWith('{') ? SERVICE_ACCOUNT_PATH : '');
  if (inline) {
    try {
      parsed = JSON.parse(inline);
    } catch (error) {
      throw new Error(`Failed to parse FIREBASE_SERVICE_ACCOUNT JSON: ${error.message}`);
    }
  } else {
    const resolved = path.isAbsolute(SERVICE_ACCOUNT_PATH)
      ? SERVICE_ACCOUNT_PATH
      : path.resolve(path.join(__dirname, '..'), SERVICE_ACCOUNT_PATH);
    try {
      parsed = JSON.parse(fs.readFileSync(resolved, 'utf8'));
    } catch (error) {
      throw new Error(`Failed to read FIREBASE_SERVICE_ACCOUNT (${resolved}): ${error.message}`);
    }
  }
  if (!parsed.client_email || !parsed.private_key) {
    throw new Error('Invalid Firebase service account: missing client_email or private_key');
  }
  serviceAccount = parsed;
  return serviceAccount;
}

async function getAccessToken() {
  if (cachedToken && Date.now() < cachedTokenExpiresAt - 60_000) {
    return cachedToken;
  }

  const account = loadServiceAccount();
  const now = Math.floor(Date.now() / 1000);
  const tokenUri = account.token_uri || 'https://oauth2.googleapis.com/token';

  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64Url(JSON.stringify({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/firebase.database',
    aud: tokenUri,
    iat: now,
    exp: now + 3600,
  }));

  const signingInput = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  const signature = signer.sign(account.private_key).toString('base64url');
  const assertion = `${signingInput}.${signature}`;

  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  });

  const response = await fetch(tokenUri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Google OAuth token error (${response.status}): ${detail}`);
  }

  const tokenData = await response.json();
  cachedToken = tokenData.access_token;
  cachedTokenExpiresAt = Date.now() + (Number(tokenData.expires_in) || 3600) * 1000;
  return cachedToken;
}

async function request(method, payload) {
  if (!DATABASE_URL) throw new Error('FIREBASE_DATABASE_URL is not configured');

  let url = `${DATABASE_URL}/${DB_PATH}.json`;
  const headers = {};

  if (hasServiceAccount()) {
    headers.Authorization = `Bearer ${await getAccessToken()}`;
  } else if (DATABASE_SECRET) {
    url += `?auth=${encodeURIComponent(DATABASE_SECRET)}`;
  }

  const options = {
    method,
    headers,
    signal: AbortSignal.timeout(15_000),
  };

  if (payload !== undefined) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(payload);
  }

  const response = await fetch(url, options);
  if (!response.ok) {
    const detail = await response.text();
    const hint = response.status === 401 || response.status === 403
      ? ' (check FIREBASE_SERVICE_ACCOUNT or Realtime Database security rules)'
      : '';
    throw new Error(`Firebase RTDB ${method} failed (${response.status})${hint}: ${detail}`);
  }

  return response.json();
}

async function readState() {
  return request('GET');
}

async function writeState(state) {
  return request('PUT', state);
}

function authMode() {
  if (hasServiceAccount()) return 'service-account';
  if (DATABASE_SECRET) return 'database-secret';
  return 'unauthenticated';
}

module.exports = { isEnabled, readState, writeState, getEndpointDescription, authMode };
