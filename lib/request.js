'use strict';

// Request details that change when the panel runs behind a reverse proxy (nginx, Caddy, a load balancer).

const TRUST_PROXY = ['1', 'true', 'yes'].includes(String(process.env.TRUST_PROXY || '').toLowerCase());
const PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/+$/, '');

const firstValue = (header) => String(header || '').split(',')[0].trim();

function clientIp(req) {
  if (TRUST_PROXY) {
    const forwarded = firstValue(req.headers['x-forwarded-for']);
    if (forwarded) return forwarded;
  }
  return (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
}

function requestProtocol(req) {
  if (TRUST_PROXY) {
    const forwarded = firstValue(req.headers['x-forwarded-proto']);
    if (forwarded) return forwarded;
  }
  return req.socket.encrypted ? 'https' : 'http';
}

// Public origin used in API responses and playlists, e.g. "https://panel.example.com".
function requestOrigin(req) {
  if (PUBLIC_URL) return PUBLIC_URL;
  return `${requestProtocol(req)}://${req.headers.host || 'localhost'}`;
}

module.exports = { TRUST_PROXY, PUBLIC_URL, clientIp, requestProtocol, requestOrigin };
