import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getJwtSecret } from '../config/security.js';

// Media (<img>, <video>, <audio>) requests cannot send an Authorization header, so authenticated API
// calls hand the browser a short-lived, httpOnly cookie that only the media routes accept.
const MEDIA_COOKIE = 'alaap_media';
const MEDIA_TOKEN_TYPE = 'media';
const MEDIA_TTL_SEC = 7 * 24 * 60 * 60;

function readCookie(req, name) {
  const header = req.headers?.cookie;
  if (!header) return '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return '';
}

function isSecureRequest(req) {
  return Boolean(req.secure || String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https');
}

function setMediaCookie(req, res, userId) {
  const mediaToken = jwt.sign({ id: String(userId), typ: MEDIA_TOKEN_TYPE }, getJwtSecret(), { expiresIn: MEDIA_TTL_SEC });
  const attrs = [
    `${MEDIA_COOKIE}=${mediaToken}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${MEDIA_TTL_SEC}`
  ];
  if (isSecureRequest(req)) attrs.push('Secure');
  res.append('Set-Cookie', attrs.join('; '));
}

export function clearMediaCookie(req, res) {
  const attrs = [`${MEDIA_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (isSecureRequest(req)) attrs.push('Secure');
  res.append('Set-Cookie', attrs.join('; '));
}

/** Issues the media cookie when it is missing, belongs to another user, or is past half its lifetime. */
function refreshMediaCookie(req, res, userId) {
  try {
    const existing = readCookie(req, MEDIA_COOKIE);
    if (existing) {
      const decoded = jwt.verify(existing, getJwtSecret());
      const remainingSec = (decoded.exp || 0) - Math.floor(Date.now() / 1000);
      if (decoded.typ === MEDIA_TOKEN_TYPE && decoded.id === String(userId) && remainingSec > MEDIA_TTL_SEC / 2) {
        return;
      }
    }
  } catch {
    // Expired or tampered cookie: fall through and issue a fresh one
  }
  setMediaCookie(req, res, userId);
}

/** Verifies a session token. Media-only tokens are rejected so the cookie can never be used as an API login. */
export function verifySessionToken(token) {
  const decoded = jwt.verify(token, getJwtSecret());
  if (decoded.typ === MEDIA_TOKEN_TYPE) {
    throw new Error('Media tokens cannot be used as session tokens.');
  }
  return decoded;
}

export const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. No token provided.' });
    }
    const decoded = verifySessionToken(token);
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ error: 'User not found. Authentication failed.' });
    }
    if (user.role === 'Admin') {
      user.role = 'Regular';
      user.isAdmin = false;
    } else if (user.isAdmin && (!user.role || user.role === 'Regular')) {
      user.role = 'Root';
    }
    user.isAdmin = user.role === 'Root';
    req.user = user;
    req.token = token;
    refreshMediaCookie(req, res, user._id);
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid authentication token.' });
  }
};

/**
 * Lightweight auth for media/stream routes. Accepts the media cookie, a Bearer header, or a ?token= query.
 * Signature-only (no DB lookup) because a single video playback issues many Range requests.
 */
export const mediaAuth = (req, res, next) => {
  if (req.method === 'OPTIONS') return next();

  const bearer = req.header('Authorization')?.replace('Bearer ', '');
  const queryToken = typeof req.query?.token === 'string' ? req.query.token : '';
  const candidates = [readCookie(req, MEDIA_COOKIE), bearer, queryToken].filter(Boolean);

  for (const candidate of candidates) {
    try {
      const decoded = jwt.verify(candidate, getJwtSecret());
      if (decoded?.id) {
        req.mediaUserId = String(decoded.id);
        return next();
      }
    } catch {
      // Try the next credential
    }
  }
  res.status(401).json({ error: 'Authentication required to access media.' });
};

export const adminAuth = (req, res, next) => {
  if (!req.user || req.user.role !== 'Root') {
    return res.status(403).json({ error: 'Access denied. Root privileges required.' });
  }
  next();
};
