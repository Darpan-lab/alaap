import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import User from '../models/User.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Private directory outside /uploads so cookie files are never served publicly over HTTP
export const COOKIES_DIR = path.resolve(__dirname, '../../data/cookies');

function ensureCookiesDirSync() {
  if (!fs.existsSync(COOKIES_DIR)) {
    fs.mkdirSync(COOKIES_DIR, { recursive: true, mode: 0o700 });
  }
}
ensureCookiesDirSync();

const MAX_COOKIES_BYTES = 2 * 1024 * 1024; // 2 MB safety cap

/**
 * Validates and normalizes Netscape cookies.txt content for yt-dlp.
 * Returns { ok, normalized, cookieCount, domains, error }.
 */
export function normalizeAndValidateCookiesText(rawInput) {
  if (typeof rawInput !== 'string') {
    return { ok: false, error: 'Cookies content must be text.' };
  }

  // Strip UTF-8 BOM and normalize CRLF/CR to Unix LF (yt-dlp requires LF)
  let text = rawInput.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!text) {
    return { ok: false, error: 'Cookies content cannot be empty.' };
  }

  if (Buffer.byteLength(text, 'utf8') > MAX_COOKIES_BYTES) {
    return { ok: false, error: 'Cookies content exceeds the 2 MB size limit.' };
  }

  if ((text.startsWith('[') && text.endsWith(']')) || (text.startsWith('{') && text.endsWith('}'))) {
    return {
      ok: false,
      error: 'JSON cookies detected. yt-dlp requires Netscape cookies.txt format (tab-separated .txt).'
    };
  }

  const rawLines = text.split('\n');
  let cookieCount = 0;
  const domainSet = new Set();

  for (const line of rawLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // #HttpOnly_ lines are valid Netscape cookie entries, whereas other # lines are comments
    const isHttpOnlyEntry = trimmed.startsWith('#HttpOnly_');
    if (trimmed.startsWith('#') && !isHttpOnlyEntry) continue;

    const parts = trimmed.split('\t');
    if (parts.length >= 7) {
      cookieCount++;
      const rawDomain = (isHttpOnlyEntry ? parts[0].slice('#HttpOnly_'.length) : parts[0]).replace(/^\./, '').trim();
      if (rawDomain) domainSet.add(rawDomain.toLowerCase());
    }
  }

  if (cookieCount === 0) {
    return {
      ok: false,
      error: 'No valid Netscape cookie entries found. Paste tab-separated Netscape cookies.txt lines or upload a cookies.txt file.'
    };
  }

  // Ensure mandatory Netscape header is on line 1 so yt-dlp's MozillaCookieJar accepts it
  const firstLine = rawLines[0].trim();
  if (!/^#\s*(Netscape\s+)?HTTP\s+Cookie\s+File/i.test(firstLine)) {
    text = `# Netscape HTTP Cookie File\n${text}`;
  }

  if (!text.endsWith('\n')) {
    text += '\n';
  }

  return {
    ok: true,
    normalized: text,
    cookieCount,
    domains: Array.from(domainSet).slice(0, 8)
  };
}

/**
 * Summarizes stored Netscape cookies without exposing raw secret token values.
 */
export function summarizeStoredCookies(cookiesText) {
  if (!cookiesText || typeof cookiesText !== 'string' || !cookiesText.trim()) {
    return { hasCookies: false, cookieCount: 0, domains: [] };
  }
  const parsed = normalizeAndValidateCookiesText(cookiesText);
  if (!parsed.ok) {
    return { hasCookies: false, cookieCount: 0, domains: [] };
  }
  return {
    hasCookies: true,
    cookieCount: parsed.cookieCount,
    domains: parsed.domains
  };
}

export function getUserMasterCookiesPath(userId) {
  ensureCookiesDirSync();
  return path.join(COOKIES_DIR, `user_${String(userId)}.txt`);
}

export async function writeUserCookiesFile(userId, normalizedText) {
  ensureCookiesDirSync();
  const filePath = getUserMasterCookiesPath(userId);
  await fs.promises.writeFile(filePath, normalizedText, { encoding: 'utf8', mode: 0o600 });
  return filePath;
}

export async function removeUserCookiesFile(userId) {
  const filePath = getUserMasterCookiesPath(userId);
  try {
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  } catch {}
}

/**
 * Creates an isolated per-process temporary cookies file so yt-dlp's in-place cookie jar writeback
 * never corrupts concurrent downloads or the user's/Root's saved master cookies.
 */
export async function createTempCookiesRunFile(ownerId, cookiesText) {
  if (!cookiesText || !cookiesText.trim()) return null;
  ensureCookiesDirSync();
  const parsed = normalizeAndValidateCookiesText(cookiesText);
  const finalContent = parsed.ok ? parsed.normalized : cookiesText;
  const suffix = `${String(ownerId || 'anon')}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const tempPath = path.join(COOKIES_DIR, `.run_${suffix}.txt`);
  await fs.promises.writeFile(tempPath, finalContent, { encoding: 'utf8', mode: 0o600 });
  return tempPath;
}

export async function cleanupTempCookiesRunFile(tempPath) {
  if (!tempPath) return;
  try {
    if (fs.existsSync(tempPath)) {
      await fs.promises.unlink(tempPath);
    }
  } catch {}
}

/**
 * Resolves the ordered cookie fallback chain for a user requesting a yt-dlp download:
 *   1. Requesting user's personal cookies (if configured)
 *   2. Root user's cookies (if user has no cookies OR if user's cookies fail)
 */
export async function resolveCookiesChainForUser(userId) {
  const candidates = [];

  try {
    let reqUser = null;
    if (userId) {
      reqUser = await User.findById(userId).select('+ytdlpCookies role username').lean();
      if (reqUser?.ytdlpCookies && reqUser.ytdlpCookies.trim()) {
        candidates.push({
          source: 'user',
          ownerId: String(reqUser._id),
          username: reqUser.username,
          cookiesText: reqUser.ytdlpCookies
        });
      }
    }

    const rootUser = await User.findOne({
      role: 'Root',
      ytdlpCookies: { $exists: true, $ne: '' }
    })
      .select('+ytdlpCookies role username')
      .sort({ createdAt: 1 })
      .lean();

    if (
      rootUser?.ytdlpCookies &&
      rootUser.ytdlpCookies.trim() &&
      (!reqUser || String(rootUser._id) !== String(reqUser._id))
    ) {
      candidates.push({
        source: 'root',
        ownerId: String(rootUser._id),
        username: rootUser.username,
        cookiesText: rootUser.ytdlpCookies
      });
    }
  } catch (err) {
    console.error('[yt-dlp cookies] Error resolving cookies chain:', err);
  }

  return candidates;
}
