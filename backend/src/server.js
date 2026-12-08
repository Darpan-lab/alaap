import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';
import crypto from 'crypto';
import registerCallHandlers from './socket/callHandler.js';

// Models
import User from './models/User.js';
import Chat from './models/Chat.js';
import Message from './models/Message.js';
import Setting from './models/Setting.js';

// Routes
import authRoutes from './routes/auth.js';
import usersRoutes from './routes/users.js';
import chatsRoutes from './routes/chats.js';
import adminRoutes, { getSetting } from './routes/admin.js';
import uploadRoutes from './routes/upload.js';
import jellyfinRoutes, { getJellyfinConfig, getJellyfinAuth, getCachedJellyfinItemMeta } from './routes/jellyfin.js';
import externalVideosRoutes from './routes/externalVideos.js';
import callsRoutes from './routes/calls.js';
import webhooksRoutes from './routes/webhooks.js';
import { probeMediaDuration, ensureMp4FastStart } from './utils/mediaProbe.js';

import bcrypt from 'bcryptjs';

import { getYtdlpBinary, getYtdlpTitleArgs, getYtdlpDownloadArgs } from './config/ytdlpConfig.js';
import {
  resolveCookiesChainForUser,
  createTempCookiesRunFile,
  cleanupTempCookiesRunFile
} from './utils/ytdlpCookies.js';
import { assertSecurityConfig, getAllowedOrigins, escapeRegExp } from './config/security.js';
import { mediaAuth, verifySessionToken } from './middleware/auth.js';

dotenv.config();
assertSecurityConfig();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
// Behind Nginx on the same host: trust loopback proxies so req.ip is the real client (needed for rate limiting)
app.set('trust proxy', 'loopback');
const server = http.createServer(app);

// Alaap is served same-origin (Vite proxy in dev, Nginx/Express in production), so cross-origin access
// stays off unless CORS_ORIGIN explicitly lists trusted origins.
const allowedOrigins = getAllowedOrigins();
const io = new Server(server, allowedOrigins.length > 0
  ? { cors: { origin: allowedOrigins, methods: ['GET', 'POST'] } }
  : {});

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
const syncPlayDir = path.join(__dirname, '../uploads/syncplay');
if (!fs.existsSync(syncPlayDir)) {
  fs.mkdirSync(syncPlayDir, { recursive: true });
}
const externalVideosDir = path.join(__dirname, '../uploads/external');
if (!fs.existsSync(externalVideosDir)) {
  fs.mkdirSync(externalVideosDir, { recursive: true });
}

// Track active background downloads in memory: videoKey -> { progress: number, chatIds: Set<string> }
const activeDownloads = new Map();

function getVideoKey(url) {
  if (!url) return '';
  const ytId = extractYouTubeId(url);
  if (ytId) return ytId;
  const isYtId = /^[a-zA-Z0-9_-]{11}$/.test(url.trim());
  if (isYtId) return url.trim();
  return crypto.createHash('md5').update(url).digest('hex');
}

function getDownloadUrl(input) {
  const key = getVideoKey(input);
  if (key.length === 11 && !input.includes('http')) {
    return `https://www.youtube.com/watch?v=${key}`;
  }
  return input;
}

function extractYouTubeId(url) {
  if (!url) return '';
  const regExp = /^.*(?:youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=|shorts\/)([a-zA-Z0-9_-]{11})/;
  const match = url.match(regExp);
  return match ? match[1] : '';
}

function isYouTubeUrl(url) {
  if (!url) return false;
  const trimmed = url.trim();
  return !!(
    extractYouTubeId(trimmed) || 
    /^[a-zA-Z0-9_-]{11}$/.test(trimmed) || 
    trimmed.includes('youtube.com') || 
    trimmed.includes('youtu.be')
  );
}

function runYtdlpTitleAttempt(url, cookiesFilePath = null) {
  return new Promise((resolve) => {
    const binary = getYtdlpBinary();
    const args = getYtdlpTitleArgs(url, { cookiesFilePath });

    const child = spawn(binary, args);
    let title = '';
    let settled = false;

    const finish = (code, out) => {
      if (settled) return;
      settled = true;
      resolve({ code, title: out.trim() });
    };

    const timeout = setTimeout(() => {
      try {
        child.kill();
      } catch (e) {}
      finish(-1, '');
    }, 6000);

    child.stdout.on('data', (data) => {
      title += data.toString();
    });

    child.on('error', () => {
      clearTimeout(timeout);
      finish(-1, '');
    });

    child.on('close', (code) => {
      clearTimeout(timeout);
      finish(code ?? -1, title);
    });
  });
}

async function getVideoTitle(url, userId = null) {
  let defaultTitle = 'Video';
  try {
    if (url.includes('http')) {
      const parsed = new URL(url);
      const filename = path.basename(parsed.pathname);
      if (filename && filename.includes('.')) {
        defaultTitle = filename;
      }
    } else {
      defaultTitle = url;
    }
  } catch (e) {}

  const candidates = await resolveCookiesChainForUser(userId);
  const attempts = candidates.length > 0 ? candidates : [{ source: 'none', ownerId: null, cookiesText: null }];

  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    let tempCookiesPath = null;
    try {
      if (attempt.cookiesText) {
        tempCookiesPath = await createTempCookiesRunFile(attempt.ownerId, attempt.cookiesText);
      }
      const { code, title } = await runYtdlpTitleAttempt(url, tempCookiesPath);
      if (code === 0 && isValidTitle(title, url)) {
        return title;
      }
    } catch (e) {
      // Fall through to next cookies candidate (e.g. Root fallback)
    } finally {
      await cleanupTempCookiesRunFile(tempCookiesPath);
    }
  }

  return defaultTitle;
}

function isValidTitle(title, inputUrl = '') {
  if (!title || typeof title !== 'string') return false;
  const trimmed = title.trim();
  if (!trimmed || trimmed === 'Video') return false;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('www.')) return false;
  if (inputUrl && trimmed === inputUrl.trim()) return false;
  return true;
}

async function findOrFetchVideoTitle(videoInput, videoKey, userId = null) {
  if (!videoKey) {
    videoKey = getVideoKey(videoInput);
  }
  const relativeUrl = `/uploads/syncplay/${videoKey}.mp4`;

  // 1. Search DB across all chats for existing title
  try {
    const chatsWithVideo = await Chat.find({
      $or: [
        { "syncPlay.videoUrl": relativeUrl },
        { "syncPlay.history.videoUrl": relativeUrl },
        { "syncPlay.videoId": videoInput },
        { "syncPlay.history.videoId": videoInput },
        { "syncPlay.videoId": videoKey },
        { "syncPlay.history.videoId": videoKey }
      ]
    }).lean();

    for (const chat of chatsWithVideo) {
      if (chat.syncPlay && Array.isArray(chat.syncPlay.history)) {
        for (const h of chat.syncPlay.history) {
          if (
            (h.videoUrl === relativeUrl || h.videoId === videoInput || h.videoId === videoKey || getVideoKey(h.videoId) === videoKey) &&
            isValidTitle(h.videoTitle, videoInput)
          ) {
            console.log(`[Title Lookup] Found cached title in chat history: "${h.videoTitle}" for key ${videoKey}`);
            return h.videoTitle;
          }
        }
      }
      if (
        chat.syncPlay &&
        (chat.syncPlay.videoUrl === relativeUrl || chat.syncPlay.videoId === videoInput || chat.syncPlay.videoId === videoKey || getVideoKey(chat.syncPlay.videoId) === videoKey) &&
        isValidTitle(chat.syncPlay.videoTitle, videoInput)
      ) {
        console.log(`[Title Lookup] Found cached title in syncPlay root: "${chat.syncPlay.videoTitle}" for key ${videoKey}`);
        return chat.syncPlay.videoTitle;
      }
    }
  } catch (err) {
    console.error('[Title Lookup] DB search error:', err);
  }

  // 2. Fallback: Title not found in DB or generic/invalid -> fetch title using yt-dlp
  console.log(`[Title Lookup] Title not found in DB for key ${videoKey}. Fetching via yt-dlp fallback...`);
  try {
    const downloadUrl = getDownloadUrl(videoInput);
    const fetchedTitle = await getVideoTitle(downloadUrl, userId);
    if (isValidTitle(fetchedTitle, videoInput)) {
      console.log(`[Title Lookup] Successfully fetched title via yt-dlp: "${fetchedTitle}" for key ${videoKey}`);
      
      // Retroactively update DB records with generic title for this video URL
      Chat.updateMany(
        { "syncPlay.history.videoUrl": relativeUrl, "syncPlay.history.videoTitle": { $in: ['', 'Video'] } },
        { $set: { "syncPlay.history.$.videoTitle": fetchedTitle } }
      ).catch(e => console.error('[Title Lookup] Error retroactively updating history titles:', e));

      return fetchedTitle;
    }
  } catch (err) {
    console.error('[Title Lookup] yt-dlp title fetch error:', err);
  }

  // 3. Ultimate Fallback: Extract filename from URL or use default
  let fallbackTitle = 'Video';
  try {
    if (videoInput.includes('http')) {
      const parsed = new URL(videoInput);
      const filename = path.basename(parsed.pathname);
      if (filename && filename.includes('.')) {
        fallbackTitle = filename;
      }
    } else if (videoInput) {
      fallbackTitle = videoInput;
    }
  } catch (e) {}

  return fallbackTitle;
}

function broadcastToChats(chatIds, io, event, data) {
  for (const cid of chatIds) {
    io.to(cid).emit(event, {
      chatId: cid,
      ...data
    });
  }
}

async function cleanupSyncPlayStorage(syncplayDir, limitBytes = 5 * 1024 * 1024 * 1024) {
  try {
    if (!fs.existsSync(syncplayDir)) {
      return;
    }
    
    const files = await fs.promises.readdir(syncplayDir);
    const fileInfos = [];
    
    for (const file of files) {
      if (file === '.' || file === '..') continue;
      const filePath = path.join(syncplayDir, file);
      try {
        const stats = await fs.promises.stat(filePath);
        if (stats.isFile() && file.endsWith('.mp4')) {
          fileInfos.push({
            name: file,
            path: filePath,
            size: stats.size,
            mtime: stats.mtime.getTime()
          });
        }
      } catch (err) {
        console.error(`Error statting file ${filePath}:`, err);
      }
    }

    let totalSize = fileInfos.reduce((sum, f) => sum + f.size, 0);
    console.log(`[Storage Safety] Current SyncPlay storage size: ${(totalSize / (1024 * 1024 * 1024)).toFixed(3)} GB / ${(limitBytes / (1024 * 1024 * 1024)).toFixed(1)} GB limit`);

    if (totalSize <= limitBytes) {
      return;
    }

    // Never delete a video file currently being streamed in any active SyncPlay session across any group/chat
    const activeStreamUrls = new Set();
    for (const s of syncPlaySessions.values()) {
      if (s.active && s.videoUrl) {
        activeStreamUrls.add(s.videoUrl);
      }
    }

    // Sort files by modification time (oldest first)
    fileInfos.sort((a, b) => a.mtime - b.mtime);

    for (const fileInfo of fileInfos) {
      if (totalSize <= limitBytes) break;

      const relativeUrl = `/uploads/syncplay/${fileInfo.name}`;
      if (activeStreamUrls.has(relativeUrl)) {
        continue;
      }

      console.log(`[Storage Safety] limit exceeded. Deleting oldest video: ${fileInfo.name} (${(fileInfo.size / (1024 * 1024)).toFixed(2)} MB)`);
      
      try {
        await fs.promises.unlink(fileInfo.path);
        totalSize -= fileInfo.size;

        // Reset corresponding chat entries in the database
        const updateResult = await Chat.updateMany(
          { "syncPlay.videoUrl": relativeUrl },
          { 
            $set: { 
              "syncPlay.downloadStatus": "idle", 
              "syncPlay.videoUrl": "", 
              "syncPlay.downloadProgress": 0,
              "syncPlay.downloadError": ""
            } 
          }
        );
        console.log(`[Storage Safety] Reset DB status for video ${fileInfo.name}. Matched: ${updateResult.matchedCount}, Modified: ${updateResult.modifiedCount}`);
      } catch (err) {
        console.error(`[Storage Safety] Failed to delete file ${fileInfo.path}:`, err);
      }
    }
  } catch (err) {
    console.error('[Storage Safety] Error during storage cleanup:', err);
  }
}

// Authoritative in-memory SyncPlay session registry (chatId -> session state)
const syncPlaySessions = new Map();
const socketUserMap = new Map(); // tracks userId -> latest socket.id for backwards-compatible presence checks
const userSocketsMap = new Map(); // tracks userId -> Set<socket.id> for accurate multi-tab online presence

function isUserOnline(uid) {
  if (!uid) return false;
  const sockets = userSocketsMap.get(String(uid));
  return Boolean(sockets && sockets.size > 0);
}

const MIN_PLAYBACK_RATE = 0.25;
const MAX_PLAYBACK_RATE = 4;
const BUFFER_WAIT_MAX_MS = 15000;   // longest the group waits for one buffering viewer
const BUFFER_COOLDOWN_MS = 30000;   // a viewer who timed out cannot hold the group again for this long

function normalizePlaybackRate(value) {
  const rate = Number(value);
  if (!isFinite(rate) || rate < MIN_PLAYBACK_RATE || rate > MAX_PLAYBACK_RATE) return 1;
  return rate;
}

function getBufferingNames(session) {
  return [...new Set([...session.bufferingSockets.values()].map(entry => entry.username))];
}

/** Drops any buffering hold without resuming playback (used when a person or a new video takes over). */
function clearBufferHold(session) {
  if (!session?.bufferingSockets) return;
  for (const entry of session.bufferingSockets.values()) {
    clearTimeout(entry.timer);
  }
  session.bufferingSockets.clear();
  session.resumeAfterBuffer = false;
}

/** Server-originated state broadcast (no sender), applied by every viewer including the one who triggered it. */
function emitSyncPlayState(session, action) {
  const now = Date.now();
  io.to(session.chatId).emit('sync_play_broadcast', {
    chatId: session.chatId,
    videoId: session.videoId,
    videoTitle: session.videoTitle,
    videoUrl: session.videoUrl,
    downloadStatus: session.downloadStatus,
    downloadProgress: session.downloadProgress,
    downloadError: session.downloadError,
    action,
    currentTime: session.currentTime,
    durationSec: session.durationSec,
    isPlaying: session.isPlaying,
    playbackRate: session.playbackRate,
    waitingFor: getBufferingNames(session),
    senderId: null,
    senderName: '',
    serverTime: now,
    lastUpdatedAt: new Date(session.updatedAtServerMs || now).toISOString(),
    version: session.version,
    activeViewerCount: session.activeViewers.size
  });
}

/** A viewer stalled: freeze the shared timeline so nobody runs ahead while they buffer. */
function markSocketBuffering(session, socket) {
  if (syncPlaySessions.get(session.chatId) !== session) return;
  if (session.bufferingSockets.has(socket.id)) return;
  if ((socket.data.bufferCooldownUntil || 0) > Date.now()) return;
  if (session.activeViewers.size < 2) return;
  // Nothing to hold when a person paused playback
  if (!session.isPlaying && !session.resumeAfterBuffer) return;

  const timer = setTimeout(() => {
    socket.data.bufferCooldownUntil = Date.now() + BUFFER_COOLDOWN_MS;
    markSocketReady(session, socket.id);
  }, BUFFER_WAIT_MAX_MS);
  session.bufferingSockets.set(socket.id, { username: socket.user.username, timer });

  if (session.isPlaying) {
    const now = Date.now();
    session.currentTime = getProjectedSyncPlayState(session).currentTime;
    session.isPlaying = false;
    session.resumeAfterBuffer = true;
    session.updatedAtServerMs = now;
  }
  session.version = (session.version || 0) + 1;
  emitSyncPlayState(session, 'buffer_wait');
}

/** A viewer recovered, left, or timed out: resume for everyone once nobody is buffering. */
function markSocketReady(session, socketId) {
  const entry = session.bufferingSockets?.get(socketId);
  if (!entry) return;
  clearTimeout(entry.timer);
  session.bufferingSockets.delete(socketId);
  if (syncPlaySessions.get(session.chatId) !== session) return;

  if (session.bufferingSockets.size === 0 && session.resumeAfterBuffer) {
    session.resumeAfterBuffer = false;
    session.isPlaying = true;
    session.updatedAtServerMs = Date.now();
    session.version = (session.version || 0) + 1;
    emitSyncPlayState(session, 'buffer_resume');
  } else if (session.resumeAfterBuffer) {
    // Still waiting on someone else: refresh the names shown to viewers
    session.version = (session.version || 0) + 1;
    emitSyncPlayState(session, 'buffer_wait');
  }
}

/** A new video always starts at normal speed with no pending buffering hold. */
function prepareSessionForNewVideo(session) {
  clearBufferHold(session);
  session.playbackRate = 1;
}

function getOrCreateSyncPlaySession(chatId, chatDoc = null) {
  const key = String(chatId);
  let session = syncPlaySessions.get(key);
  if (!session) {
    const sp = chatDoc?.syncPlay;
    const isActive = Boolean(sp?.active && (sp?.videoId || sp?.downloadStatus === 'downloading'));
    session = {
      chatId: key,
      active: isActive,
      videoId: isActive ? (sp.videoId || '') : '',
      videoTitle: isActive ? (sp.videoTitle || '') : '',
      videoUrl: isActive ? (sp.videoUrl || '') : '',
      downloadStatus: isActive ? (sp.downloadStatus || 'idle') : 'idle',
      downloadProgress: isActive ? (sp.downloadProgress || 0) : 0,
      downloadError: isActive ? (sp.downloadError || '') : '',
      currentTime: isActive ? (Number(sp.currentTime) || 0) : 0,
      durationSec: isActive ? (Number(sp.durationSec) || 0) : 0,
      isPlaying: isActive ? Boolean(sp.isPlaying) : false,
      playbackRate: isActive ? normalizePlaybackRate(sp.playbackRate) : 1,
      updatedAtServerMs: sp?.lastUpdatedAt ? new Date(sp.lastUpdatedAt).getTime() : Date.now(),
      version: 1,
      lastUpdatedBy: sp?.lastUpdatedBy ? String(sp.lastUpdatedBy) : null,
      participants: new Set(),
      activeViewers: new Set(),
      bufferingSockets: new Map(), // socket.id -> { username, timer } for viewers the group is waiting on
      resumeAfterBuffer: false     // true while playback is held only because someone is buffering
    };
    syncPlaySessions.set(key, session);
  }
  return session;
}

function getProjectedSyncPlayState(session, history = undefined) {
  const now = Date.now();
  let projectedTime = Number(session.currentTime) || 0;
  let isPlaying = Boolean(session.isPlaying);

  if (session.active && isPlaying && session.updatedAtServerMs) {
    const elapsedSec = Math.max(0, (now - session.updatedAtServerMs) / 1000);
    projectedTime += elapsedSec * (session.playbackRate || 1);
    if (session.durationSec > 0 && projectedTime >= session.durationSec) {
      projectedTime = session.durationSec;
      isPlaying = false;
      session.currentTime = session.durationSec;
      session.isPlaying = false;
      session.updatedAtServerMs = now;
    }
  }

  let onlineParticipants = 0;
  for (const uid of session.participants) {
    if (isUserOnline(uid)) onlineParticipants++;
  }

  const payload = {
    chatId: session.chatId,
    active: Boolean(session.active),
    videoId: session.videoId || '',
    videoTitle: session.videoTitle || '',
    videoUrl: session.videoUrl || '',
    downloadStatus: session.downloadStatus || 'idle',
    downloadProgress: session.downloadProgress || 0,
    downloadError: session.downloadError || '',
    currentTime: projectedTime,
    durationSec: session.durationSec || 0,
    isPlaying,
    playbackRate: session.playbackRate || 1,
    waitingFor: session.bufferingSockets ? getBufferingNames(session) : [],
    lastUpdatedBy: session.lastUpdatedBy,
    lastUpdatedAt: new Date(session.updatedAtServerMs || now).toISOString(),
    serverTime: now,
    version: session.version || 0,
    activeViewerCount: session.activeViewers.size,
    participantCount: onlineParticipants
  };

  if (history !== undefined) {
    payload.history = history;
  }
  return payload;
}

async function resetSyncPlaySession(chatId, reason = 'all_offline') {
  const key = String(chatId);
  const existing = syncPlaySessions.get(key);
  clearBufferHold(existing);
  const nextVersion = (existing?.version || 0) + 1;
  const now = Date.now();

  const resetState = {
    chatId: key,
    active: false,
    videoId: '',
    videoTitle: '',
    videoUrl: '',
    downloadStatus: 'idle',
    downloadProgress: 0,
    downloadError: '',
    currentTime: 0,
    durationSec: 0,
    isPlaying: false,
    playbackRate: 1,
    updatedAtServerMs: now,
    version: nextVersion,
    lastUpdatedBy: null,
    participants: new Set(),
    activeViewers: new Set(),
    bufferingSockets: new Map(),
    resumeAfterBuffer: false
  };
  syncPlaySessions.set(key, resetState);

  let savedHistory = [];
  try {
    const chat = await Chat.findById(key);
    if (chat) {
      savedHistory = chat.syncPlay?.history || [];
      chat.syncPlay = {
        active: false,
        videoId: '',
        videoTitle: '',
        videoUrl: '',
        downloadStatus: 'idle',
        downloadProgress: 0,
        downloadError: '',
        currentTime: 0,
        durationSec: 0,
        isPlaying: false,
        lastUpdatedBy: null,
        lastUpdatedAt: new Date(now),
        history: savedHistory
      };
      await chat.save();
    }
  } catch (err) {
    console.error(`[SyncPlay] Error persisting reset for chat ${key}:`, err);
  }

  const endedSyncPlay = {
    active: false,
    videoId: '',
    videoTitle: '',
    videoUrl: '',
    downloadStatus: 'idle',
    downloadProgress: 0,
    downloadError: '',
    currentTime: 0,
    durationSec: 0,
    isPlaying: false,
    lastUpdatedAt: new Date(now).toISOString(),
    history: savedHistory
  };

  io.to(key).emit('sync_play_session_ended', {
    chatId: key,
    reason,
    serverTime: now,
    version: nextVersion,
    syncPlay: endedSyncPlay
  });
  io.to(key).emit('sync_play_toggled', {
    chatId: key,
    active: false,
    reason,
    serverTime: now,
    version: nextVersion,
    syncPlay: endedSyncPlay
  });
  console.log(`[SyncPlay] Ended session for chat ${key} (reason: ${reason}).`);
}

async function handleUserOfflineSyncPlayCleanup(offlineUserId) {
  const uid = String(offlineUserId);
  const sessionsToEnd = [];

  for (const [chatId, session] of syncPlaySessions.entries()) {
    if (!session.participants.has(uid)) continue;

    // Check whether ANY participant in this current SyncPlay session is still online
    let anyOnline = false;
    for (const participantId of session.participants) {
      if (isUserOnline(participantId)) {
        anyOnline = true;
        break;
      }
    }

    if (!anyOnline && (session.active || session.videoId || session.downloadStatus === 'downloading' || session.participants.size > 0)) {
      sessionsToEnd.push(chatId);
    }
  }

  for (const chatId of sessionsToEnd) {
    await resetSyncPlaySession(chatId, 'all_offline');
  }
}

// Presence is only sent to people who share a chat with the user (plus Root sessions), not to everyone.
async function broadcastPresence(userId, status, knownChats = null) {
  try {
    const chats = knownChats || await Chat.find({ members: userId }).select('members').lean();
    let emitter = io.to('presence_admins').to(`user_${userId}`);
    const seen = new Set([String(userId)]);
    for (const chat of chats) {
      for (const member of chat.members || []) {
        const memberId = member.toString();
        if (seen.has(memberId)) continue;
        seen.add(memberId);
        emitter = emitter.to(`user_${memberId}`);
      }
    }
    emitter.emit('user_status_change', { userId: String(userId), status });
  } catch (err) {
    console.error('Error broadcasting presence:', err);
  }
}

async function isBlockedInDirectChat(chat, userId) {
  if (!chat || chat.isGroup) return false;
  const otherUserId = chat.members.find(m => m.toString() !== String(userId));
  if (!otherUserId) return false;
  const [user, otherUser] = await Promise.all([
    User.findById(userId).select('role blockedUsers').lean(),
    User.findById(otherUserId).select('blockedUsers').lean()
  ]);
  const otherIdStr = otherUserId.toString();
  const userIdStr = String(userId);
  if (user?.blockedUsers?.some(id => id.toString() === otherIdStr)) return true;
  if (user?.role !== 'Root' && otherUser?.blockedUsers?.some(id => id.toString() === userIdStr)) return true;
  return false;
}

async function updateChatAndBroadcastCompleted(chatId, videoId, videoKey, io, userId, username, videoTitle = 'Video') {
  try {
    const chat = await Chat.findById(chatId);
    if (!chat) return;

    // If every session participant went offline while downloading, keep file cached on disk but do not resurrect the ended session
    const existingSession = syncPlaySessions.get(String(chatId));
    if (existingSession && !existingSession.active && existingSession.participants.size === 0) {
      console.log(`[SyncPlay] Download finished for chat ${chatId}, but session already ended (all offline). Skipping broadcast.`);
      return;
    }

    if (!isValidTitle(videoTitle, videoId)) {
      videoTitle = await findOrFetchVideoTitle(videoId, videoKey, userId);
    }
    
    const localUrl = `/uploads/syncplay/${videoKey}.mp4`;
    const localFilePath = path.join(syncPlayDir, `${videoKey}.mp4`);
    let probedDurationSec = 0;
    try {
      probedDurationSec = await probeMediaDuration(localFilePath);
      ensureMp4FastStart(localFilePath).catch(() => {});
    } catch {}

    const savedHistory = chat.syncPlay?.history || [];
    savedHistory.push({
      videoId: videoId,
      videoTitle: videoTitle,
      videoUrl: localUrl,
      durationSec: probedDurationSec,
      addedBy: userId,
      addedByName: username || 'User',
      addedAt: new Date()
    });

    const now = Date.now();
    chat.syncPlay = {
      active: true,
      videoId: videoId,
      videoTitle: videoTitle,
      videoUrl: localUrl,
      downloadStatus: 'completed',
      downloadProgress: 100,
      downloadError: '',
      currentTime: 0,
      durationSec: probedDurationSec,
      isPlaying: false,
      lastUpdatedBy: userId,
      lastUpdatedAt: new Date(now),
      history: savedHistory
    };
    await chat.save();

    const session = getOrCreateSyncPlaySession(chatId, chat);
    session.active = true;
    session.videoId = videoId;
    session.videoTitle = videoTitle;
    session.videoUrl = localUrl;
    session.downloadStatus = 'completed';
    session.downloadProgress = 100;
    session.downloadError = '';
    session.currentTime = 0;
    prepareSessionForNewVideo(session);
    session.durationSec = probedDurationSec;
    session.isPlaying = false;
    session.updatedAtServerMs = now;
    session.lastUpdatedBy = String(userId);
    session.version = (session.version || 0) + 1;
    if (userId) session.participants.add(String(userId));
    
    // Trigger storage safety limit cleanup in background
    cleanupSyncPlayStorage(syncPlayDir).catch(err => {
      console.error('[Storage Safety] Cleanup error:', err);
    });
    
    io.to(chatId).emit('sync_play_broadcast', {
      chatId,
      videoId: chat.syncPlay.videoId,
      videoTitle: chat.syncPlay.videoTitle,
      videoUrl: chat.syncPlay.videoUrl,
      downloadStatus: 'completed',
      downloadProgress: 100,
      downloadError: '',
      action: 'change_video',
      currentTime: 0,
      durationSec: probedDurationSec,
      isPlaying: false,
      senderId: userId,
      senderName: username,
      serverTime: now,
      lastUpdatedAt: new Date(now).toISOString(),
      version: session.version,
      activeViewerCount: session.activeViewers.size,
      playbackRate: session.playbackRate,
      waitingFor: [],
      history: chat.syncPlay.history
    });
  } catch (err) {
    console.error('Error updating chat status to completed:', err);
  }
}

function startVideoDownload(chatId, inputUrl, io, userId, username) {
  const videoKey = getVideoKey(inputUrl);
  const downloadUrl = getDownloadUrl(inputUrl);
  const outputFilePath = path.join(syncPlayDir, `${videoKey}.mp4`);
  
  if (fs.existsSync(outputFilePath)) {
    findOrFetchVideoTitle(inputUrl, videoKey, userId).then(resolvedTitle => {
      updateChatAndBroadcastCompleted(chatId, inputUrl, videoKey, io, userId, username, resolvedTitle);
    }).catch(() => {
      updateChatAndBroadcastCompleted(chatId, inputUrl, videoKey, io, userId, username, 'Video');
    });
    return;
  }
  
  if (activeDownloads.has(videoKey)) {
    const download = activeDownloads.get(videoKey);
    download.chatIds.add(chatId);
    if (download.requesters) {
      download.requesters.set(String(chatId), { userId, username });
    }
    
    io.to(chatId).emit('sync_play_download_progress', {
      chatId,
      status: download.status || 'downloading',
      progress: download.progress || 0,
      stage: download.stage || 'metadata',
      stageName: download.stageName || 'Extracting Video Metadata',
      speed: download.speed || '',
      eta: download.eta || '',
      downloadedSize: download.downloadedSize || '',
      totalSize: download.totalSize || ''
    });
    return;
  }
  
  const downloadInfo = {
    progress: 0,
    status: 'downloading',
    stage: 'metadata',
    stageName: 'Extracting Video Metadata',
    speed: '',
    eta: '',
    downloadedSize: '',
    totalSize: '',
    username,
    chatIds: new Set([chatId]),
    requesters: new Map([[String(chatId), { userId, username }]])
  };
  activeDownloads.set(videoKey, downloadInfo);

  broadcastToChats(downloadInfo.chatIds, io, 'sync_play_download_progress', {
    status: 'downloading',
    progress: 0,
    stage: 'metadata',
    stageName: 'Extracting Video Metadata',
    speed: '',
    eta: '',
    downloadedSize: '',
    totalSize: '',
    downloadingBy: username
  });
  
  const binary = getYtdlpBinary();

  const cleanupPartialDownloadFiles = async () => {
    const candidates = [
      outputFilePath,
      `${outputFilePath}.part`,
      `${outputFilePath}.ytdl`,
      outputFilePath.replace(/\.[a-zA-Z0-9]+$/, '') + '.info.json',
      outputFilePath + '.info.json'
    ];
    for (const p of candidates) {
      try {
        if (fs.existsSync(p)) await fs.promises.unlink(p);
      } catch {}
    }
  };

  const parseLineAndEmit = (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    
    if (/\[(youtube|info|ExtractAudio)\]/i.test(trimmed) || /Extracting URL/i.test(trimmed) || /Downloading webpage/i.test(trimmed)) {
      downloadInfo.stage = 'metadata';
      downloadInfo.stageName = 'Extracting Metadata & Resolving Stream';
    } else if (/\[Merger\]|\[ffmpeg\]|\[VideoConvertor\]|\[FixupM3u8\]|\[Metadata\]/i.test(trimmed) || /Merging formats/i.test(trimmed)) {
      downloadInfo.stage = 'processing';
      downloadInfo.stageName = 'Merging & Remuxing Video/Audio';
    } else if (trimmed.includes('[download]')) {
      downloadInfo.stage = 'downloading';
      downloadInfo.stageName = 'Downloading Video & Audio Streams';
      
      const progMatch = trimmed.match(/\[download\]\s+(\d+(?:\.\d+)?)%/);
      if (progMatch) {
        downloadInfo.progress = parseFloat(progMatch[1]);
      }
      
      const totalMatch = trimmed.match(/of\s+~?\s*(\d+(?:\.\d+)?[KiMGTP]?i?B)/i);
      if (totalMatch) {
        downloadInfo.totalSize = totalMatch[1];
      }
      
      const speedMatch = trimmed.match(/at\s+(\d+(?:\.\d+)?[KiMGTP]?i?B\/s|Unknown speed|--\/s)/i);
      if (speedMatch) {
        downloadInfo.speed = speedMatch[1];
      }
      
      const etaMatch = trimmed.match(/ETA\s+(\d+:\d+(?::\d+)?|Unknown)/i);
      if (etaMatch) {
        downloadInfo.eta = etaMatch[1];
      }
    }

    for (const cid of downloadInfo.chatIds) {
      const s = syncPlaySessions.get(String(cid));
      if (s && s.downloadStatus === 'downloading') {
        s.downloadProgress = downloadInfo.progress;
      }
    }

    // Throttle Socket.IO progress broadcasts to ~6.5 Hz (150ms) unless stage changed or reached 100%
    const emitNow = Date.now();
    const stageChanged = downloadInfo.lastEmittedStage !== downloadInfo.stage;
    if (!stageChanged && downloadInfo.progress < 100 && (emitNow - (downloadInfo.lastEmitMs || 0)) < 150) {
      return;
    }
    downloadInfo.lastEmitMs = emitNow;
    downloadInfo.lastEmittedStage = downloadInfo.stage;

    broadcastToChats(downloadInfo.chatIds, io, 'sync_play_download_progress', {
      status: 'downloading',
      progress: downloadInfo.progress,
      stage: downloadInfo.stage,
      stageName: downloadInfo.stageName,
      speed: downloadInfo.speed,
      eta: downloadInfo.eta,
      downloadedSize: downloadInfo.downloadedSize,
      totalSize: downloadInfo.totalSize,
      downloadingBy: downloadInfo.username || username
    });
  };

  const runSingleDownloadAttempt = (cookiesFilePath, cookieSourceLabel) => {
    return new Promise((resolve) => {
      const args = getYtdlpDownloadArgs(downloadUrl, outputFilePath, { cookiesFilePath });
      const redactedArgs = args.map((a, idx) => (idx > 0 && args[idx - 1] === '--cookies' ? `<${cookieSourceLabel}-cookies.txt>` : a));
      console.log(`Spawning ${binary} [${cookieSourceLabel} cookies] with args: ${redactedArgs.join(' ')}`);

      const child = spawn(binary, args);
      let buffer = '';
      let lastErrLine = '';

      child.stdout.on('data', (chunk) => {
        buffer += chunk.toString();
        const lines = buffer.split(/[\r\n]+/);
        buffer = lines.pop();
        for (const line of lines) {
          parseLineAndEmit(line);
        }
      });

      child.stderr.on('data', (data) => {
        const errText = data.toString();
        console.error(`yt-dlp stderr [${videoKey} / ${cookieSourceLabel}]:`, errText);
        const errLines = errText.split(/[\r\n]+/);
        for (const eline of errLines) {
          const t = eline.trim();
          if (t) {
            if (/ERROR:/i.test(t)) lastErrLine = t.replace(/^ERROR:\s*(\[[^\]]+\]\s*[^:]+:\s*)?/i, '').trim();
            parseLineAndEmit(t);
          }
        }
      });

      child.on('error', (spawnErr) => {
        console.error(`yt-dlp spawn error [${videoKey}]:`, spawnErr);
        resolve({ code: -1, lastErrLine: spawnErr.message || 'Failed to launch yt-dlp' });
      });

      child.on('close', (code) => {
        resolve({ code: code ?? -1, lastErrLine });
      });
    });
  };

  (async () => {
    const candidates = await resolveCookiesChainForUser(userId);
    const attempts = candidates.length > 0
      ? candidates
      : [{ source: 'none', ownerId: null, cookiesText: null }];

    let finalCode = -1;
    let finalErrMsg = '';
    let succeeded = false;

    for (let i = 0; i < attempts.length; i++) {
      const attempt = attempts[i];
      let tempCookiesPath = null;

      if (i > 0) {
        // User's personal cookies failed -> clean partial files and retry automatically with Root cookies
        await cleanupPartialDownloadFiles();
        downloadInfo.progress = 0;
        downloadInfo.stage = 'metadata';
        downloadInfo.stageName = 'User cookies failed — retrying with Root cookies...';
        downloadInfo.speed = '';
        downloadInfo.eta = '';
        downloadInfo.lastEmittedStage = '';
        downloadInfo.lastEmitMs = 0;
        broadcastToChats(downloadInfo.chatIds, io, 'sync_play_download_progress', {
          status: 'downloading',
          progress: 0,
          stage: 'metadata',
          stageName: downloadInfo.stageName,
          speed: '',
          eta: '',
          downloadedSize: '',
          totalSize: '',
          downloadingBy: downloadInfo.username || username
        });
      }

      try {
        if (attempt.cookiesText) {
          tempCookiesPath = await createTempCookiesRunFile(attempt.ownerId, attempt.cookiesText);
        }
        const { code, lastErrLine } = await runSingleDownloadAttempt(tempCookiesPath, attempt.source);
        finalCode = code;
        if (lastErrLine) finalErrMsg = lastErrLine;

        const fileExistsAndValid = fs.existsSync(outputFilePath) && (await fs.promises.stat(outputFilePath).then(s => s.size > 1024).catch(() => false));
        if (code === 0 && fileExistsAndValid) {
          succeeded = true;
          break;
        }
        // Only accept non-zero exit code with existing file on the LAST attempt (e.g. minor post-warning)
        if (i === attempts.length - 1 && fileExistsAndValid) {
          succeeded = true;
          break;
        }
        if (i + 1 < attempts.length) {
          console.warn(`[yt-dlp] Attempt ${i + 1} (${attempt.source} cookies) failed with code ${code}. Retrying with ${attempts[i + 1].source} cookies...`);
        }
      } finally {
        await cleanupTempCookiesRunFile(tempCookiesPath);
      }
    }

    activeDownloads.delete(videoKey);

    let resolvedTitle = 'Video';
    const infoJsonPaths = [
      outputFilePath.replace(/\.[a-zA-Z0-9]+$/, '') + '.info.json',
      outputFilePath + '.info.json'
    ];

    for (const infoJsonPath of infoJsonPaths) {
      if (fs.existsSync(infoJsonPath)) {
        try {
          const rawData = await fs.promises.readFile(infoJsonPath, 'utf8');
          const metadata = JSON.parse(rawData);
          if (metadata && metadata.title) {
            resolvedTitle = metadata.title;
          }
          await fs.promises.unlink(infoJsonPath);
          break;
        } catch (err) {
          console.error('Error reading info JSON:', err);
        }
      }
    }

    if (succeeded && fs.existsSync(outputFilePath)) {
      console.log(`yt-dlp download completed successfully for key ${videoKey}`);
      for (const cid of downloadInfo.chatIds) {
        const reqInfo = downloadInfo.requesters?.get(String(cid)) || { userId, username };
        await updateChatAndBroadcastCompleted(cid, inputUrl, videoKey, io, reqInfo.userId, reqInfo.username, resolvedTitle);
      }
    } else {
      console.error(`yt-dlp download failed with exit code ${finalCode} for key ${videoKey}`);
      const friendlyError = finalErrMsg || `Download failed with exit code ${finalCode}`;

      broadcastToChats(downloadInfo.chatIds, io, 'sync_play_download_progress', {
        status: 'failed',
        progress: 0,
        error: friendlyError
      });

      for (const cid of downloadInfo.chatIds) {
        try {
          const failedSession = syncPlaySessions.get(String(cid));
          if (failedSession) {
            failedSession.downloadStatus = 'failed';
            failedSession.downloadProgress = 0;
            failedSession.downloadError = friendlyError;
          }
          const chat = await Chat.findById(cid);
          if (chat) {
            chat.syncPlay = {
              ...chat.syncPlay,
              downloadStatus: 'failed',
              downloadProgress: 0,
              downloadError: friendlyError
            };
            await chat.save();
          }
        } catch (e) {
          console.error(e);
        }
      }
    }
  })().catch((err) => {
    activeDownloads.delete(videoKey);
    console.error(`[yt-dlp] Unexpected download runner error for ${videoKey}:`, err);
  });
}

// Middleware
app.use(cors({ origin: allowedOrigins.length > 0 ? allowedOrigins : false }));

app.use((req, res, next) => {
  req.io = io;
  req.resetSyncPlaySession = resetSyncPlaySession;
  next();
});

// IMPORTANT: Mount webhook route BEFORE express.json()
app.use('/api/webhooks', webhooksRoutes);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Only media types browsers render passively may be displayed inline. Anything else (html, svg, js, ...)
// is forced to download inside a sandbox so an uploaded file can never run script on Alaap's origin.
const INLINE_SAFE_UPLOAD_EXTS = new Set([
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif', '.bmp', '.heic',
  '.mp4', '.m4v', '.webm', '.mov', '.mkv',
  '.mp3', '.m4a', '.ogg', '.oga', '.opus', '.wav', '.aac', '.flac',
  '.pdf'
]);

// Serve uploaded files (login required) with Range exposure headers + 1h cache for fast HTML5 <video> seeking
app.use('/uploads', mediaAuth, express.static(uploadsDir, {
  maxAge: '1h',
  acceptRanges: true,
  setHeaders: (res, filePath, stat) => {
    res.socket?.setNoDelay?.(true);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (!INLINE_SAFE_UPLOAD_EXTS.has(path.extname(filePath).toLowerCase())) {
      res.setHeader('Content-Disposition', 'attachment');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    }
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Range, Authorization, Content-Type');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges, Content-Type');
    res.setHeader('Accept-Ranges', 'bytes');
  }
}));

// A missing upload is a 404, not the single-page app's index.html
app.use('/uploads', (req, res) => {
  res.status(404).json({ error: 'File not found.' });
});

// Routes configuration
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/chats', chatsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/jellyfin', jellyfinRoutes);
app.use('/api/external-videos', externalVideosRoutes);
app.use('/api/calls', callsRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', app: 'Alaap Backend', timestamp: new Date() });
});

// Serve frontend static files
const frontendDistDir = path.join(__dirname, '../../frontend/dist');
app.use(express.static(frontendDistDir));

// Fallback to index.html for Single Page App client-side routing
app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API route not found' });
  }
  res.sendFile(path.join(frontendDistDir, 'index.html'));
});

// Socket.io Connection & Events Handler (socketUserMap & userSocketsMap declared above)

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.query.token;
    if (!token) {
      return next(new Error('Authentication error: Token missing'));
    }

    const decoded = verifySessionToken(token);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return next(new Error('Authentication error: User not found'));
    }

    socket.user = user;
    next();
  } catch (err) {
    console.error('Socket authentication failed:', err.message);
    next(new Error('Authentication error: Invalid token'));
  }
});

io.on('connection', async (socket) => {
  const userId = socket.user._id.toString();
  console.log(`User connected: ${socket.user.username} (${userId})`);

  // Map user to their active socket(s)
  if (!userSocketsMap.has(userId)) {
    userSocketsMap.set(userId, new Set());
  }
  userSocketsMap.get(userId).add(socket.id);
  socketUserMap.set(userId, socket.id);

  // Update status to online in database
  await User.findByIdAndUpdate(userId, { status: 'online' });

  // Join self room for private user updates
  socket.join(`user_${userId}`);
  if (socket.user.role === 'Root' || (socket.user.isAdmin && socket.user.role !== 'Admin')) {
    socket.join('presence_admins');
  }

  // Mark all un-delivered messages in user's chats as delivered on connection
  try {
    const userChats = await Chat.find({ members: userId }).select('members').lean();
    broadcastPresence(userId, 'online', userChats);
    const chatIds = userChats.map(c => c._id);
    const result = await Message.updateMany(
      { chat: { $in: chatIds }, deliveredTo: { $ne: userId } },
      { $addToSet: { deliveredTo: userId } }
    );
    if (result.modifiedCount > 0) {
      chatIds.forEach(chatId => {
        io.to(chatId.toString()).emit('messages_delivered_update', {
          chatId: chatId.toString(),
          userId
        });
      });
    }
  } catch (err) {
    console.error('Error marking messages as delivered on connection:', err);
  }

  // Register Voice Call Socket Handlers
  registerCallHandlers(io, socket);

  // Room Joiner
  socket.on('join_chat', async (chatId) => {
    try {
      if (!chatId) return;
      const roomKey = String(chatId);
      const chat = await Chat.findById(roomKey).select('isGroup members stealthRootAdmins').lean();
      if (!chat) return;
      const isAllowed = chat.members.some(m => m.toString() === userId) || (!chat.isGroup && socket.user.isAdmin);
      if (!isAllowed) return;

      socket.join(roomKey);
      console.log(`User ${socket.user.username} joined room: ${roomKey}`);

      const isStealthRoot = Boolean(
        chat.isGroup && (chat.stealthRootAdmins || []).some(id => id.toString() === userId)
      );
      const result = await Message.updateMany(
        { chat: roomKey, readBy: { $ne: userId } },
        { 
          $addToSet: { 
            readBy: userId,
            deliveredTo: userId
          } 
        }
      );
      if (result.modifiedCount > 0 && !isStealthRoot) {
        io.to(roomKey).emit('messages_read_update', {
          chatId: roomKey,
          userId
        });
      }
    } catch (err) {
      console.error('Error marking messages as read on join_chat:', err);
    }
  });

  // Room Leaver
  socket.on('leave_chat', (chatId) => {
    if (!chatId) return;
    const roomKey = String(chatId);
    socket.leave(roomKey);
    console.log(`User ${socket.user.username} left room: ${roomKey}`);
  });

  // Sending message
  socket.on('send_message', async (data, ack) => {
    try {
      const { chatId, content, fileUrl, fileName, fileType, fileSize, replyTo } = data || {};

      if (!chatId) {
        if (typeof ack === 'function') ack({ ok: false, error: 'Missing chatId.' });
        return;
      }

      const roomKey = String(chatId);

      // Double check member status (for groups, even Root must have joined via Registry option or regular add)
      const chat = await Chat.findById(roomKey);
      const isAllowed = chat && (
        chat.members.some(m => m.toString() === userId) ||
        (!chat.isGroup && socket.user.isAdmin)
      );
      if (!isAllowed) {
        if (typeof ack === 'function') ack({ ok: false, error: 'You are not a member of this chat.' });
        return socket.emit('error_message', 'You are not a member of this chat.');
      }

      // Check if it's a direct chat and if either member blocked the other
      if (!chat.isGroup) {
        const otherUserId = chat.members.find(m => m.toString() !== userId);
        if (otherUserId) {
          const user = await User.findById(userId);
          const otherUser = await User.findById(otherUserId);
          
          if (user && user.blockedUsers && user.blockedUsers.includes(otherUserId)) {
            if (typeof ack === 'function') ack({ ok: false, error: 'You have blocked this user. Unblock them to send messages.' });
            return socket.emit('error_message', 'You have blocked this user. Unblock them to send messages.');
          }
          if (user && user.role !== 'Root' && otherUser && otherUser.blockedUsers && otherUser.blockedUsers.includes(userId)) {
            if (typeof ack === 'function') ack({ ok: false, error: 'You cannot send messages to this user.' });
            return socket.emit('error_message', 'You cannot send messages to this user.');
          }
        }
      }

      // Ensure sender's active socket is joined to this chat room so room broadcasts never miss the sender
      socket.join(roomKey);

      // Check who is currently online/reading in this chat
      const socketsInRoom = io.sockets.adapter.rooms.get(roomKey) || new Set();
      const readUsers = [userId];
      const deliveredUsers = [userId];

      chat.members.forEach(memberId => {
        const memStr = memberId.toString();
        if (memStr === userId) return;

        const memberSocketId = socketUserMap.get(memStr);
        if (memberSocketId) {
          deliveredUsers.push(memberId);
          if (socketsInRoom.has(memberSocketId)) {
            readUsers.push(memberId);
          }
        }
      });

      // Create new message
      const newMessage = new Message({
        sender: userId,
        content: content || '',
        chat: roomKey,
        fileUrl: fileUrl || '',
        fileName: fileName || '',
        fileType: fileType || '',
        fileSize: fileSize || 0,
        replyTo: replyTo || null,
        deliveredTo: deliveredUsers,
        readBy: readUsers
      });

      await newMessage.save();

      // Update latest message in Chat and unhide it for all members
      chat.latestMessage = newMessage._id;
      if (chat.hiddenBy && chat.hiddenBy.length > 0) {
        chat.hiddenBy = [];
      }
      if (!chat.members.map(m => m.toString()).includes(userId)) {
        chat.members.push(userId);
      }
      await chat.save();

      // Populate sender and replyTo before broadcasting
      const populatedMessage = await Message.findById(newMessage._id)
        .populate('sender', 'username profilePic status')
        .populate({
          path: 'replyTo',
          populate: { path: 'sender', select: 'username' }
        });

      // Acknowledge directly to sender AND broadcast to chat room + all sender tabs (deduplicated by Socket.IO)
      if (typeof ack === 'function') {
        ack({ ok: true, message: populatedMessage });
      }
      io.to(roomKey).to(`user_${userId}`).emit('receive_message', populatedMessage);

      // Notify members who are NOT in the room
      chat.members.forEach((memberId) => {
        const memStr = memberId.toString();
        if (memStr !== userId) {
          // Check if socket is connected
          const memberSocketId = socketUserMap.get(memStr);
          if (memberSocketId) {
            // Check if socket is in this chat room
            const roomSet = io.sockets.adapter.rooms.get(roomKey);
            const isSocketInRoom = roomSet && roomSet.has(memberSocketId);

            if (!isSocketInRoom) {
              // Send notification event
              io.to(`user_${memStr}`).emit('message_notification', {
                chatId: roomKey,
                message: populatedMessage
              });
            }
          }
        }
      });

    } catch (err) {
      console.error('Error saving/sending message:', err);
      if (typeof ack === 'function') ack({ ok: false, error: 'Failed to send message.' });
      socket.emit('error_message', 'Failed to send message.');
    }
  });

  // Reaction to message listener
  socket.on('react_message', async (data) => {
    try {
      const { messageId, emoji } = data;
      if (!messageId) return;

      const message = await Message.findById(messageId);
      if (!message) return;

      // Find if this user already reacted to this message with this emoji
      const existingReactionIndex = message.reactions.findIndex(
        r => r.user.toString() === userId && r.emoji === emoji
      );

      if (existingReactionIndex > -1) {
        // If they reacted with the same emoji, remove it
        message.reactions.splice(existingReactionIndex, 1);
      } else {
        // Remove any previous reaction from this user
        message.reactions = message.reactions.filter(r => r.user.toString() !== userId);
        
        // Add new reaction
        message.reactions.push({ user: userId, emoji });
      }

      await message.save();

      // Emit the update to the chat room
      io.to(message.chat.toString()).emit('message_reaction_update', {
        messageId: message._id,
        reactions: message.reactions
      });

    } catch (err) {
      console.error('Error adding reaction:', err);
      socket.emit('error_message', 'Failed to add reaction.');
    }
  });

  // Edit message listener
  socket.on('edit_message', async (data) => {
    try {
      const { messageId, content, fileUrl, fileName, fileType, fileSize } = data;
      if (!messageId) return;

      const message = await Message.findById(messageId);
      if (!message) return;

      // Check if user is member of chat to allow collaboration on images,
      // but restrict text content editing to the message sender.
      const chat = await Chat.findById(message.chat);
      const isMember = chat && (chat.members.some(m => m.toString() === userId) || (!chat.isGroup && socket.user.isAdmin));
      if (!isMember) {
        return socket.emit('error_message', 'You are not a member of this chat.');
      }

      if (content !== undefined && message.sender.toString() !== userId) {
        return socket.emit('error_message', 'You can only edit the text of your own messages.');
      }

      // Update fields if provided
      if (content !== undefined) {
        message.content = content;
      }
      if (fileUrl !== undefined) {
        message.fileUrl = fileUrl;
      }
      if (fileName !== undefined) {
        message.fileName = fileName;
      }
      if (fileType !== undefined) {
        message.fileType = fileType;
      }
      if (fileSize !== undefined) {
        message.fileSize = fileSize;
      }

      message.isEdited = true;
      await message.save();

      // Populate sender and replyTo
      const populatedMessage = await Message.findById(message._id)
        .populate('sender', 'username profilePic status')
        .populate({
          path: 'replyTo',
          populate: { path: 'sender', select: 'username' }
        });

      // Emit update to everyone in the chat room
      io.to(message.chat.toString()).emit('message_updated', populatedMessage);

    } catch (err) {
      console.error('Error editing message:', err);
      socket.emit('error_message', 'Failed to edit message.');
    }
  });

  // Delete message listener
  socket.on('delete_message', async (data) => {
    try {
      const { messageId } = data;
      if (!messageId) return;

      const message = await Message.findById(messageId);
      if (!message) return;

      // Only sender or root can delete
      const user = await User.findById(userId);
      const isSender = message.sender.toString() === userId;
      const isRoot = user && user.role === 'Root';

      if (!isSender && !isRoot) {
        return socket.emit('error_message', 'You are not authorized to delete this message.');
      }

      const chatId = message.chat.toString();
      await Message.findByIdAndDelete(messageId);

      // Update latest message in Chat if needed
      const chat = await Chat.findById(chatId);
      let latestMessage = null;
      if (chat && chat.latestMessage && chat.latestMessage.toString() === messageId) {
        const latest = await Message.findOne({ chat: chatId }).sort({ createdAt: -1 });
        chat.latestMessage = latest ? latest._id : null;
        await chat.save();
        
        if (chat.latestMessage) {
          latestMessage = await Message.findById(chat.latestMessage)
            .populate('sender', 'username profilePic status');
        }
      }

      // Emit deletion event to the room
      io.to(chatId).emit('message_deleted', { messageId, chatId, latestMessage });

    } catch (err) {
      console.error('Error deleting message:', err);
      socket.emit('error_message', 'Failed to delete message.');
    }
  });

  // Typing indicators
  socket.on('typing', ({ chatId }) => {
    socket.to(chatId).emit('typing', { chatId, userId, username: socket.user.username });
  });

  socket.on('stop_typing', ({ chatId }) => {
    socket.to(chatId).emit('stop_typing', { chatId, userId });
  });

  // Sync Play Real-time Sync Sockets
  socket.on('sync_play_join', async ({ chatId } = {}, callback) => {
    try {
      if (!chatId) {
        if (typeof callback === 'function') callback({ active: false, error: 'Missing chatId' });
        return;
      }
      const chat = await Chat.findById(chatId);
      const isMember = chat && (chat.members.some(m => m.toString() === userId) || (!chat.isGroup && socket.user.isAdmin));
      if (!isMember) {
        if (typeof callback === 'function') callback({ active: false, error: 'Access denied' });
        return;
      }
      if (await isBlockedInDirectChat(chat, userId)) {
        if (typeof callback === 'function') callback({ active: false, blocked: true });
        return;
      }

      const session = getOrCreateSyncPlaySession(chatId, chat);
      session.participants.add(userId);
      session.activeViewers.add(socket.id);

      const state = getProjectedSyncPlayState(session, chat.syncPlay?.history || []);
      if (typeof callback === 'function') {
        callback({ success: true, ...state });
      }
    } catch (err) {
      console.error('Error in sync_play_join:', err);
      if (typeof callback === 'function') callback({ active: false, error: 'Failed to join SyncPlay session' });
    }
  });

  socket.on('sync_play_leave_view', ({ chatId } = {}) => {
    if (!chatId) return;
    const session = syncPlaySessions.get(String(chatId));
    if (session) {
      markSocketReady(session, socket.id);
      session.activeViewers.delete(socket.id);
      // Intentionally keep userId in session.participants and NEVER pause playback:
      // switching tabs/views or closing local SyncPlay pane must not pause or end the session while online.
    }
  });

  // NTP-style clock probe: the client measures round-trip time around this ack to estimate the server clock offset
  socket.on('sync_play_time', (_payload, callback) => {
    if (typeof callback === 'function') callback({ serverTime: Date.now() });
  });

  // A viewer reports that their player stalled (or recovered) so the group can wait for them
  socket.on('sync_play_buffering', ({ chatId, buffering } = {}) => {
    if (!chatId) return;
    const session = syncPlaySessions.get(String(chatId));
    // activeViewers only contains sockets that already passed the membership checks in sync_play_join
    if (!session || !session.active || !session.activeViewers.has(socket.id)) return;
    if (buffering) {
      markSocketBuffering(session, socket);
    } else {
      markSocketReady(session, socket.id);
    }
  });

  socket.on('sync_play_request_state', async ({ chatId } = {}, callback) => {
    try {
      if (!chatId || typeof callback !== 'function') return;
      const chat = await Chat.findById(chatId);
      const isMember = chat && (chat.members.some(m => m.toString() === userId) || (!chat.isGroup && socket.user.isAdmin));
      if (!isMember) {
        return callback({ success: false, active: false, error: 'Access denied' });
      }
      if (await isBlockedInDirectChat(chat, userId)) {
        return callback({ success: false, active: false, blocked: true });
      }

      const session = getOrCreateSyncPlaySession(chatId, chat);
      const state = getProjectedSyncPlayState(session, chat.syncPlay?.history || []);
      callback({ success: true, ...state });
    } catch (err) {
      console.error('Error in sync_play_request_state:', err);
      if (typeof callback === 'function') callback({ success: false, active: false, error: 'Sync request failed' });
    }
  });

  socket.on('sync_play_update', async (data) => {
    try {
      const { chatId, videoId, action, currentTime, isPlaying, durationSec, playbackRate } = data || {};
      if (!chatId) return;

      const key = String(chatId);

      // Fast path for real-time play / pause / seek on an already-active in-memory session
      if (action !== 'change_video') {
        let session = syncPlaySessions.get(key);
        let chat = null;
        if (!session) {
          chat = await Chat.findById(key);
          const isMember = chat && (chat.members.some(m => m.toString() === userId) || (!chat.isGroup && socket.user.isAdmin));
          if (!isMember) return;
          if (await isBlockedInDirectChat(chat, userId)) return;
          session = getOrCreateSyncPlaySession(key, chat);
        } else {
          // Verify membership & block quickly if not already verified as an active viewer
          if (!session.activeViewers.has(socket.id)) {
            chat = await Chat.findById(key).select('isGroup members syncPlay.history').lean();
            const isMember = chat && (chat.members.some(m => m.toString() === userId) || (!chat.isGroup && socket.user.isAdmin));
            if (!isMember) return;
            if (await isBlockedInDirectChat(chat, userId)) return;
          }
        }

        if (!session.active && !videoId && !session.videoId) return;

        const now = Date.now();
        let nextIsPlaying = isPlaying !== undefined ? Boolean(isPlaying) : (action === 'play');
        if (action === 'play' || action === 'pause') {
          // An explicit play/pause from a person always overrides a buffering hold
          clearBufferHold(session);
        } else if (session.resumeAfterBuffer) {
          // Seeking or changing speed while the group waits on a buffering viewer keeps the hold in place
          nextIsPlaying = false;
        }
        let nextTime = Number(currentTime);
        if (!isFinite(nextTime) || isNaN(nextTime) || nextTime < 0) {
          nextTime = getProjectedSyncPlayState(session).currentTime;
        }
        if (durationSec && isFinite(durationSec) && durationSec > 0) {
          session.durationSec = durationSec;
        }
        if (session.durationSec > 0 && nextTime > session.durationSec) {
          nextTime = session.durationSec;
        }

        session.active = true;
        if (videoId) session.videoId = videoId;
        session.currentTime = nextTime;
        session.isPlaying = nextIsPlaying;
        if (action === 'rate') {
          session.playbackRate = normalizePlaybackRate(playbackRate);
        }
        session.updatedAtServerMs = now;
        session.lastUpdatedBy = userId;
        session.version = (session.version || 0) + 1;
        session.participants.add(userId);
        session.activeViewers.add(socket.id);

        // Broadcast IMMEDIATELY before persisting to DB for minimal sync latency
        io.to(key).emit('sync_play_broadcast', {
          chatId: key,
          videoId: session.videoId,
          videoTitle: session.videoTitle,
          videoUrl: session.videoUrl,
          downloadStatus: session.downloadStatus,
          downloadProgress: session.downloadProgress,
          downloadError: session.downloadError,
          action,
          currentTime: session.currentTime,
          durationSec: session.durationSec,
          isPlaying: session.isPlaying,
          senderId: userId,
          senderName: socket.user.username,
          serverTime: now,
          lastUpdatedAt: new Date(now).toISOString(),
          version: session.version,
          activeViewerCount: session.activeViewers.size,
          playbackRate: session.playbackRate,
          waitingFor: getBufferingNames(session)
        });

        // Persist asynchronously with atomic $set (avoids VersionError on rapid play/pause/seek)
        Chat.updateOne(
          { _id: key },
          {
            $set: {
              'syncPlay.active': true,
              'syncPlay.videoId': session.videoId,
              'syncPlay.currentTime': session.currentTime,
              'syncPlay.durationSec': session.durationSec,
              'syncPlay.isPlaying': session.isPlaying,
              'syncPlay.playbackRate': session.playbackRate,
              'syncPlay.lastUpdatedBy': userId,
              'syncPlay.lastUpdatedAt': new Date(now)
            }
          }
        ).catch(err => console.error('[SyncPlay] Async DB persist error:', err));
        return;
      }

      // action === 'change_video'
      const chat = await Chat.findById(key);
      const isMember = chat && (chat.members.some(m => m.toString() === userId) || (!chat.isGroup && socket.user.isAdmin));
      if (!isMember) return;
      if (await isBlockedInDirectChat(chat, userId)) return;

      if (videoId) {
        let targetVideoId = videoId;
        const session = getOrCreateSyncPlaySession(key, chat);
        session.participants.add(userId);
        session.activeViewers.add(socket.id);

        // Handle Jellyfin videos
        if (targetVideoId.startsWith('jellyfin:') || targetVideoId.includes('/api/jellyfin/stream/')) {
          const itemId = targetVideoId
            .replace(/^jellyfin:/, '')
            .replace(/.*\/api\/jellyfin\/stream\//, '')
            .split('?')[0]
            .trim();
          const savedHistory = chat.syncPlay?.history || [];
          const cachedJfEntry = [...savedHistory].reverse().find(
            h => h.videoId === `jellyfin:${itemId}` || h.videoUrl === `/api/jellyfin/stream/${itemId}`
          );
          let title = cachedJfEntry?.videoTitle || 'Jellyfin Media';
          let fetchedDurationSec = durationSec || cachedJfEntry?.durationSec || 0;
          try {
            const jfMeta = await getCachedJellyfinItemMeta(itemId);
            if (jfMeta) {
              title = jfMeta.title || title;
              if (jfMeta.durationSec > 0) {
                fetchedDurationSec = jfMeta.durationSec;
              }
            }
          } catch (err) {
            console.error('Error fetching Jellyfin title:', err);
          }

          const now = Date.now();
          const streamUrl = `/api/jellyfin/stream/${itemId}`;
          savedHistory.push({
            videoId: `jellyfin:${itemId}`,
            videoTitle: title,
            videoUrl: streamUrl,
            durationSec: fetchedDurationSec,
            addedBy: userId,
            addedByName: socket.user.username || 'User',
            addedAt: new Date(now)
          });

          chat.syncPlay = {
            active: true,
            videoId: `jellyfin:${itemId}`,
            videoTitle: title,
            videoUrl: streamUrl,
            downloadStatus: 'completed',
            downloadProgress: 100,
            downloadError: '',
            currentTime: 0,
            durationSec: fetchedDurationSec,
            isPlaying: false,
            lastUpdatedBy: userId,
            lastUpdatedAt: new Date(now),
            history: savedHistory
          };
          await chat.save();

          session.active = true;
          session.videoId = chat.syncPlay.videoId;
          session.videoTitle = title;
          session.videoUrl = streamUrl;
          session.downloadStatus = 'completed';
          session.downloadProgress = 100;
          session.downloadError = '';
          session.currentTime = 0;
          prepareSessionForNewVideo(session);
          session.durationSec = fetchedDurationSec;
          session.isPlaying = false;
          session.updatedAtServerMs = now;
          session.lastUpdatedBy = userId;
          session.version = (session.version || 0) + 1;

          io.to(key).emit('sync_play_broadcast', {
            chatId: key,
            videoId: chat.syncPlay.videoId,
            videoTitle: chat.syncPlay.videoTitle,
            videoUrl: chat.syncPlay.videoUrl,
            downloadStatus: 'completed',
            downloadProgress: 100,
            downloadError: '',
            action: 'change_video',
            currentTime: 0,
            durationSec: fetchedDurationSec,
            isPlaying: false,
            senderId: userId,
            senderName: socket.user.username,
            serverTime: now,
            lastUpdatedAt: new Date(now).toISOString(),
            version: session.version,
            activeViewerCount: session.activeViewers.size,
            playbackRate: session.playbackRate,
            waitingFor: [],
            history: chat.syncPlay.history
          });
          return;
        }

        // Handle External Server videos
        if (targetVideoId.startsWith('external:') || targetVideoId.includes('/api/external-videos/stream/')) {
          const sfSetting = await Setting.findOne({ key: 'serverFolderEnabled' });
          const serverFolderEnabled = sfSetting ? (String(sfSetting.value) === 'true' || sfSetting.value === true) : true;
          if (!serverFolderEnabled) {
            socket.emit('sync_play_download_progress', {
              chatId: key,
              status: 'failed',
              progress: 0,
              error: 'Server folder access is currently disabled in Alaap Control Center.'
            });
            return;
          }
          const rawFilename = targetVideoId.replace('external:', '').replace(/.*\/api\/external-videos\/stream\//, '');
          const filename = path.basename(decodeURIComponent(rawFilename.split('?')[0]));
          const ext = path.extname(filename);
          const title = path.basename(filename, ext) || 'External Video';
          const streamUrl = `/api/external-videos/stream/${encodeURIComponent(filename)}`;
          const extFilePath = path.join(uploadsDir, 'external', filename);
          let resolvedDurationSec = durationSec && durationSec > 0 ? durationSec : 0;
          if (!resolvedDurationSec) {
            resolvedDurationSec = await probeMediaDuration(extFilePath);
          }
          ensureMp4FastStart(extFilePath).catch(() => {});
          const now = Date.now();

          const savedHistory = chat.syncPlay?.history || [];
          savedHistory.push({
            videoId: `external:${filename}`,
            videoTitle: title,
            videoUrl: streamUrl,
            durationSec: resolvedDurationSec,
            addedBy: userId,
            addedByName: socket.user.username || 'User',
            addedAt: new Date(now)
          });

          chat.syncPlay = {
            active: true,
            videoId: `external:${filename}`,
            videoTitle: title,
            videoUrl: streamUrl,
            downloadStatus: 'completed',
            downloadProgress: 100,
            downloadError: '',
            currentTime: 0,
            durationSec: resolvedDurationSec,
            isPlaying: false,
            lastUpdatedBy: userId,
            lastUpdatedAt: new Date(now),
            history: savedHistory
          };
          await chat.save();

          session.active = true;
          session.videoId = chat.syncPlay.videoId;
          session.videoTitle = title;
          session.videoUrl = streamUrl;
          session.downloadStatus = 'completed';
          session.downloadProgress = 100;
          session.downloadError = '';
          session.currentTime = 0;
          prepareSessionForNewVideo(session);
          session.durationSec = resolvedDurationSec;
          session.isPlaying = false;
          session.updatedAtServerMs = now;
          session.lastUpdatedBy = userId;
          session.version = (session.version || 0) + 1;

          io.to(key).emit('sync_play_broadcast', {
            chatId: key,
            videoId: chat.syncPlay.videoId,
            videoTitle: chat.syncPlay.videoTitle,
            videoUrl: chat.syncPlay.videoUrl,
            downloadStatus: 'completed',
            downloadProgress: 100,
            downloadError: '',
            action: 'change_video',
            currentTime: 0,
            durationSec: chat.syncPlay.durationSec,
            isPlaying: false,
            senderId: userId,
            senderName: socket.user.username,
            serverTime: now,
            lastUpdatedAt: new Date(now).toISOString(),
            version: session.version,
            activeViewerCount: session.activeViewers.size,
            playbackRate: session.playbackRate,
            waitingFor: [],
            history: chat.syncPlay.history
          });
          return;
        }
        
        // If it's a search query rather than a direct URL/ID, check database history for title matches first
        if (!targetVideoId.startsWith('http') && !targetVideoId.includes('www.') && !targetVideoId.includes('youtube.com') && !targetVideoId.includes('youtu.be') && targetVideoId.trim().length > 2) {
          const matchedChat = await Chat.findOne({
            "syncPlay.history.videoTitle": { $regex: new RegExp(escapeRegExp(targetVideoId.trim()), 'i') }
          });
          
          if (matchedChat && matchedChat.syncPlay && matchedChat.syncPlay.history) {
            const matchedEntry = matchedChat.syncPlay.history.find(h => 
              h.videoTitle && h.videoTitle.toLowerCase().includes(targetVideoId.trim().toLowerCase())
            );
            if (matchedEntry) {
              console.log(`[Search Match] Re-using cached video ID ${matchedEntry.videoId} for query "${targetVideoId}"`);
              targetVideoId = matchedEntry.videoId;
            }
          }
        }

        const ytSetting = await Setting.findOne({ key: 'ytDownloadEnabled' });
        const ytDownloadEnabled = ytSetting ? (String(ytSetting.value) === 'true' || ytSetting.value === true) : true;
        if (!ytDownloadEnabled) {
          socket.emit('sync_play_download_progress', {
            chatId: key,
            status: 'failed',
            progress: 0,
            error: 'YouTube video download is currently disabled in Alaap Control Center.'
          });
          return;
        }

        const videoKey = getVideoKey(targetVideoId);
        const outputFilePath = path.join(syncPlayDir, `${videoKey}.mp4`);
        const alreadyExists = fs.existsSync(outputFilePath);

        if (alreadyExists) {
          const title = await findOrFetchVideoTitle(targetVideoId, videoKey, userId);
          await updateChatAndBroadcastCompleted(key, targetVideoId, videoKey, io, userId, socket.user.username, title);
          return;
        } else {
          const now = Date.now();
          const savedHistory = chat.syncPlay?.history || [];
          chat.syncPlay = {
            active: true,
            videoId: targetVideoId,
            videoTitle: 'Video',
            videoUrl: '',
            downloadStatus: 'downloading',
            downloadProgress: 0,
            downloadError: '',
            currentTime: 0,
            durationSec: durationSec || 0,
            isPlaying: false,
            lastUpdatedBy: userId,
            lastUpdatedAt: new Date(now),
            history: savedHistory
          };
          await chat.save();

          session.active = true;
          session.videoId = targetVideoId;
          session.videoTitle = 'Video';
          session.videoUrl = '';
          session.downloadStatus = 'downloading';
          session.downloadProgress = 0;
          session.downloadError = '';
          session.currentTime = 0;
          prepareSessionForNewVideo(session);
          session.durationSec = durationSec || 0;
          session.isPlaying = false;
          session.updatedAtServerMs = now;
          session.lastUpdatedBy = userId;
          session.version = (session.version || 0) + 1;

          io.to(key).emit('sync_play_broadcast', {
            chatId: key,
            videoId: chat.syncPlay.videoId,
            videoTitle: chat.syncPlay.videoTitle,
            videoUrl: '',
            downloadStatus: 'downloading',
            downloadProgress: 0,
            downloadError: '',
            action: 'change_video',
            currentTime: 0,
            durationSec: chat.syncPlay.durationSec,
            isPlaying: false,
            senderId: userId,
            senderName: socket.user.username,
            serverTime: now,
            lastUpdatedAt: new Date(now).toISOString(),
            version: session.version,
            activeViewerCount: session.activeViewers.size,
            playbackRate: session.playbackRate,
            waitingFor: [],
            history: chat.syncPlay.history
          });

          startVideoDownload(key, targetVideoId, io, userId, socket.user.username);
          return;
        }
      }
    } catch (err) {
      console.error('Error in sync_play_update:', err);
    }
  });

  socket.on('sync_play_ping', ({ chatId, currentTime, isPlaying, durationSec }) => {
    if (!chatId) return;
    const key = String(chatId);
    const now = Date.now();
    const session = syncPlaySessions.get(key);

    if (session && session.active) {
      if (durationSec && isFinite(durationSec) && durationSec > 0 && !session.durationSec) {
        session.durationSec = durationSec;
        Chat.updateOne({ _id: key }, { $set: { 'syncPlay.durationSec': durationSec } }).catch(() => {});
      }
      // If this socket is the sole active viewer playing, keep the server anchor aligned with their actual playback
      // (e.g., after local buffering) so late joiners land smoothly where they actually are.
      if (
        session.isPlaying &&
        isPlaying &&
        session.activeViewers.size === 1 &&
        session.activeViewers.has(socket.id) &&
        isFinite(currentTime) &&
        currentTime >= 0
      ) {
        session.currentTime = currentTime;
        session.updatedAtServerMs = now;
      }
    }

    socket.to(key).emit('sync_play_ping_broadcast', {
      chatId: key,
      userId,
      currentTime: currentTime || 0,
      isPlaying: !!isPlaying,
      serverTime: now,
      activeViewerCount: session ? session.activeViewers.size : 1
    });
  });

  // Disconnection
  socket.on('disconnect', async () => {
    console.log(`User disconnected: ${socket.user.username}`);

    // Immediately remove this socket from active viewers (never pauses playback for others!)
    for (const session of syncPlaySessions.values()) {
      markSocketReady(session, socket.id);
      session.activeViewers.delete(socket.id);
    }

    const userSockets = userSocketsMap.get(userId);
    if (userSockets) {
      userSockets.delete(socket.id);
      if (userSockets.size > 0) {
        const remainingSocketId = userSockets.values().next().value;
        socketUserMap.set(userId, remainingSocketId);
      } else {
        userSocketsMap.delete(userId);
        socketUserMap.delete(userId);
      }
    } else {
      socketUserMap.delete(userId);
    }

    // Update status to offline after a small delay in case of page reload
    setTimeout(async () => {
      // Only set offline if they didn't reconnect on another socket
      if (!isUserOnline(userId)) {
        await User.findByIdAndUpdate(userId, { status: 'offline' });
        await broadcastPresence(userId, 'offline');
        await handleUserOfflineSyncPlayCleanup(userId);
      }
    }, 3000);
  });
});

// Database connection & Seeding
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/alaap';

const seedDatabase = async () => {
  try {
    // 1. Seed global configurations
    let signupSetting = await Setting.findOne({ key: 'signupEnabled' });
    if (!signupSetting) {
      await new Setting({ key: 'signupEnabled', value: true }).save();
      console.log('Seeded setting: signupEnabled = true');
    }

    let inviteOnlySetting = await Setting.findOne({ key: 'inviteOnlyEnabled' });
    if (!inviteOnlySetting) {
      await new Setting({ key: 'inviteOnlyEnabled', value: false }).save();
      console.log('Seeded setting: inviteOnlyEnabled = false');
    }

    let inviteCodesSetting = await Setting.findOne({ key: 'inviteCodes' });
    if (!inviteCodesSetting) {
      await new Setting({ key: 'inviteCodes', value: [] }).save();
      console.log('Seeded setting: inviteCodes = []');
    }

    let ytDownloadSetting = await Setting.findOne({ key: 'ytDownloadEnabled' });
    if (!ytDownloadSetting) {
      await new Setting({ key: 'ytDownloadEnabled', value: true }).save();
      console.log('Seeded setting: ytDownloadEnabled = true');
    }

    let serverFolderSetting = await Setting.findOne({ key: 'serverFolderEnabled' });
    if (!serverFolderSetting) {
      await new Setting({ key: 'serverFolderEnabled', value: true }).save();
      console.log('Seeded setting: serverFolderEnabled = true');
    }

    // Migrate any legacy 'Admin' user class accounts to 'Regular' (only 'Root' & 'Regular' exist)
    const demotedRes = await User.updateMany(
      { role: 'Admin' },
      { $set: { role: 'Regular', isAdmin: false } }
    );
    if (demotedRes.modifiedCount > 0) {
      console.log(`[Role Migration] Converted ${demotedRes.modifiedCount} legacy Admin user(s) to Regular.`);
    }

    // 2. Seed initial root user if database is empty
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      // No shared default password: use ROOT_INITIAL_PASSWORD if provided, otherwise a one-time random one
      const initialPassword = process.env.ROOT_INITIAL_PASSWORD || crypto.randomBytes(12).toString('base64url');
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(initialPassword, salt);

      const rootUser = new User({
        username: 'root',
        password: passwordHash,
        isAdmin: true,
        role: 'Root',
        status: 'offline'
      });

      await rootUser.save();
      console.log('--------------------------------------------------');
      console.log('DATABASE IS EMPTY. SEEDED INITIAL ROOT USER:');
      console.log('Username: root');
      console.log(process.env.ROOT_INITIAL_PASSWORD
        ? 'Password: (value of ROOT_INITIAL_PASSWORD)'
        : `Password: ${initialPassword}`);
      console.log('This password is shown only once. Log in and change it now.');
      console.log('--------------------------------------------------');
    }

  } catch (error) {
    console.error('Error seeding database:', error);
  }
};

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Successfully connected to MongoDB.');
    await seedDatabase();

    // Reset any leftover active SyncPlay sessions from before server restart (preserving history)
    try {
      const resetRes = await Chat.updateMany(
        { 'syncPlay.active': true },
        {
          $set: {
            'syncPlay.active': false,
            'syncPlay.videoId': '',
            'syncPlay.videoTitle': '',
            'syncPlay.videoUrl': '',
            'syncPlay.downloadStatus': 'idle',
            'syncPlay.downloadProgress': 0,
            'syncPlay.downloadError': '',
            'syncPlay.currentTime': 0,
            'syncPlay.durationSec': 0,
            'syncPlay.isPlaying': false
          }
        }
      );
      if (resetRes.modifiedCount > 0) {
        console.log(`[SyncPlay] Reset ${resetRes.modifiedCount} leftover session(s) on startup.`);
      }
    } catch (err) {
      console.error('[SyncPlay] Startup session reset error:', err);
    }
    
    // Storage safety cleanup on startup
    cleanupSyncPlayStorage(syncPlayDir).catch(err => {
      console.error('[Storage Safety] Startup cleanup error:', err);
    });
    
    // Set HTTP server timeouts to handle large video file uploads (2GB+)
    server.keepAliveTimeout = 7200000; // 2 hours
    server.headersTimeout = 7205000;   // 2 hours + 5s
    server.requestTimeout = 0;         // Disable request timeout for large uploads

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('MongoDB connection error:', error);
  });
