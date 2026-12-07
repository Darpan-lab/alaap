import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { auth, mediaAuth } from '../middleware/auth.js';
import { getSetting } from './admin.js';
import User from '../models/User.js';
import VideoDeletionRequest from '../models/VideoDeletionRequest.js';
import ExternalVideo from '../models/ExternalVideo.js';
import Chat from '../models/Chat.js';
import { probeMediaInfo, ensureMp4FastStart, invalidateMediaProbeCache } from '../utils/mediaProbe.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const externalDir = path.join(__dirname, '../../uploads/external');
if (!fs.existsSync(externalDir)) {
  fs.mkdirSync(externalDir, { recursive: true });
}

// Multer storage for external videos upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync(externalDir)) {
      fs.mkdirSync(externalDir, { recursive: true });
    }
    cb(null, externalDir);
  },
  filename: (req, file, cb) => {
    // Preserve original filename, replacing unsafe characters
    const originalName = file.originalname || 'video.mp4';
    const safeName = originalName.replace(/[^a-zA-Z0-9_.\-\s()]/g, '_');
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 * 1024 } // Up to 50 GB
});

const router = express.Router();

const VIDEO_EXTENSIONS = new Set(['.mp4', '.mkv', '.webm', '.mov', '.avi', '.m4v', '.flv', '.ts', '.3gp', '.wmv']);

function formatBytes(bytes) {
  if (!bytes || isNaN(bytes) || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function extractTitle(filename) {
  if (!filename) return 'Video';
  const ext = path.extname(filename);
  return path.basename(filename, ext);
}

const checkPermission = async (req) => {
  const rawServerFolder = await getSetting('serverFolderEnabled', true);
  const globalEnabled = String(rawServerFolder) === 'true' || rawServerFolder === true;
  if (!req.user) return { canUse: false, canUpload: false, globalEnabled, userEnabled: false };
  if (!globalEnabled) {
    return { canUse: false, canUpload: false, globalEnabled: false, userEnabled: req.user.role === 'Root' || Boolean(req.user.externalVideosEnabled) };
  }
  if (req.user.role === 'Root') return { canUse: true, canUpload: true, globalEnabled: true, userEnabled: true };
  const dbUser = await User.findById(req.user._id || req.user.id);
  if (!dbUser) return { canUse: false, canUpload: false, globalEnabled, userEnabled: false };
  const isRoot = dbUser.role === 'Root';
  const userEnabled = isRoot || Boolean(dbUser.externalVideosEnabled);
  const canUse = globalEnabled && userEnabled;
  const canUpload = globalEnabled && (isRoot || (Boolean(dbUser.externalVideosEnabled) && Boolean(dbUser.externalVideosUploadEnabled)));
  return { canUse, canUpload, globalEnabled, userEnabled };
};

// Check user permission status (also includes global ytDownloadEnabled status)
router.get('/status', auth, async (req, res) => {
  try {
    const perm = await checkPermission(req);
    const rawYtDownload = await getSetting('ytDownloadEnabled', true);
    const ytDownloadEnabled = String(rawYtDownload) === 'true' || rawYtDownload === true;
    res.json({
      canUseExternalVideos: perm.canUse,
      canUploadExternalVideos: perm.canUpload,
      configured: true,
      globalEnabled: perm.globalEnabled,
      userEnabled: perm.userEnabled,
      ytDownloadEnabled
    });
  } catch (err) {
    console.error('External Videos status check error:', err);
    res.status(500).json({ error: 'Failed to check external videos status.' });
  }
});

// Get list of external videos
router.get('/list', auth, async (req, res) => {
  try {
    const perm = await checkPermission(req);
    if (!perm.canUse) {
      return res.status(403).json({ error: 'You do not have permission to access external server videos.' });
    }

    if (!fs.existsSync(externalDir)) {
      fs.mkdirSync(externalDir, { recursive: true });
    }

    const activeChatId = req.query.chatId || null;
    const currentUserId = (req.user._id || req.user.id)?.toString();
    const isRoot = req.user.role === 'Root';

    const externalMetas = await ExternalVideo.find();
    const metaMap = new Map(externalMetas.map(m => [m.filename, m]));

    const pendingRequests = await VideoDeletionRequest.find({ status: 'pending' });
    const pendingSet = new Set(pendingRequests.map(r => r.filename));

    const files = await fs.promises.readdir(externalDir);
    const candidateFiles = files.filter(fn => VIDEO_EXTENSIONS.has(path.extname(fn).toLowerCase()));

    const inspected = await Promise.all(
      candidateFiles.map(async (filename) => {
        const filePath = path.join(externalDir, filename);
        try {
          const stats = await fs.promises.stat(filePath);
          if (!stats.isFile()) return null;

          const meta = metaMap.get(filename);
          const isPrivate = meta ? Boolean(meta.isPrivate) : false;
          const videoChatId = meta?.chatId ? meta.chatId.toString() : null;
          const uploadedBy = meta?.uploadedBy ? meta.uploadedBy.toString() : null;
          const uploadedByName = meta?.uploadedByName || 'Server Admin';

          // Filter out private videos not belonging to this chat (unless uploader or Root)
          if (isPrivate) {
            const isUploader = currentUserId && uploadedBy && currentUserId === uploadedBy;
            const isSameChat = activeChatId && videoChatId && activeChatId.toString() === videoChatId;
            if (!isRoot && !isUploader && !isSameChat) {
              return null;
            }
          }

          let durationSec = meta?.durationSec > 0 ? meta.durationSec : 0;
          const mediaInfo = await probeMediaInfo(filePath, stats);
          if (mediaInfo.durationSec > 0) {
            durationSec = mediaInfo.durationSec;
            if (meta && (!meta.durationSec || Math.abs(meta.durationSec - durationSec) > 0.5)) {
              ExternalVideo.updateOne({ _id: meta._id }, { $set: { durationSec } }).catch(() => {});
            }
          }
          if (mediaInfo.moovAtFront === false) {
            ensureMp4FastStart(filePath).catch(() => {});
          }

          return {
            filename,
            title: extractTitle(filename),
            size: stats.size,
            formattedSize: formatBytes(stats.size),
            durationSec,
            updatedAt: stats.mtime,
            deletionRequested: pendingSet.has(filename),
            uploadedByName,
            uploadedBy,
            isPrivate,
            chatId: videoChatId,
            url: `/api/external-videos/stream/${encodeURIComponent(filename)}`
          };
        } catch (e) {
          console.warn(`Failed to stat file ${filename}:`, e);
          return null;
        }
      })
    );

    const videoFiles = inspected.filter(Boolean);
    videoFiles.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    res.json({
      success: true,
      videos: videoFiles
    });
  } catch (err) {
    console.error('Error fetching external videos list:', err);
    res.status(500).json({ error: 'Failed to list external videos.' });
  }
});

// Submit a video deletion request (Any user with server folder access)
router.post('/request-delete', auth, async (req, res) => {
  try {
    const perm = await checkPermission(req);
    if (!perm.canUse) {
      return res.status(403).json({ error: 'You do not have permission to access external videos.' });
    }

    const { filename } = req.body;
    if (!filename) {
      return res.status(400).json({ error: 'Filename is required.' });
    }

    const filePath = path.join(externalDir, path.basename(filename));
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Video file not found on server.' });
    }

    let request = await VideoDeletionRequest.findOne({ filename, status: 'pending' });
    if (request) {
      return res.status(400).json({ error: 'Deletion request already pending for this video file.' });
    }

    request = new VideoDeletionRequest({
      filename,
      requestedBy: req.user._id || req.user.id,
      status: 'pending'
    });

    await request.save();

    if (req.io) {
      req.io.emit('video_deletion_request_updated');
      req.io.emit('external_videos_status_updated');
    }

    res.json({
      success: true,
      message: 'Video deletion request submitted to Root administrator.',
      request
    });
  } catch (err) {
    console.error('Request video deletion error:', err);
    res.status(500).json({ error: 'Failed to submit video deletion request.' });
  }
});

// Upload video file directly to /backend/uploads/external/
router.post('/upload', auth, async (req, res) => {
  // Prevent socket timeout during large file uploads (2GB+)
  req.setTimeout(0);
  if (req.socket) {
    req.socket.setTimeout(0);
    req.socket.setKeepAlive(true);
  }

  try {
    const perm = await checkPermission(req);
    if (!perm.canUpload) {
      return res.status(403).json({ error: 'You do not have permission to upload external videos.' });
    }

    upload.single('video')(req, res, async (err) => {
      if (err) {
        console.error('External video upload error:', err);
        return res.status(400).json({ error: err.message || 'Video upload failed.' });
      }

      if (!req.file) {
        return res.status(400).json({ error: 'No video file provided.' });
      }

      const filename = req.file.filename;
      invalidateMediaProbeCache(req.file.path);
      const stats = await fs.promises.stat(req.file.path);
      const mediaInfo = await probeMediaInfo(req.file.path, stats);
      const durationSec = mediaInfo.durationSec || 0;
      if (mediaInfo.moovAtFront === false) {
        ensureMp4FastStart(req.file.path).catch(() => {});
      }

      const isPrivate = req.body.isPrivate === 'true' || req.body.isPrivate === true;
      const chatId = req.body.chatId && req.body.chatId !== 'null' && req.body.chatId !== 'undefined' ? req.body.chatId : null;

      // Upsert ExternalVideo metadata record
      let meta = await ExternalVideo.findOne({ filename });
      if (!meta) {
        meta = new ExternalVideo({
          filename,
          uploadedBy: req.user._id || req.user.id,
          uploadedByName: req.user.username || 'User',
          isPrivate,
          chatId: isPrivate ? chatId : null,
          durationSec
        });
      } else {
        meta.uploadedBy = req.user._id || req.user.id;
        meta.uploadedByName = req.user.username || 'User';
        meta.isPrivate = isPrivate;
        meta.chatId = isPrivate ? chatId : null;
        meta.durationSec = durationSec;
      }
      await meta.save();

      const videoData = {
        filename,
        title: extractTitle(filename),
        size: stats.size,
        formattedSize: formatBytes(stats.size),
        durationSec,
        updatedAt: stats.mtime,
        uploadedByName: meta.uploadedByName,
        uploadedBy: meta.uploadedBy,
        isPrivate: meta.isPrivate,
        chatId: meta.chatId,
        url: `/api/external-videos/stream/${encodeURIComponent(filename)}`
      };

      if (req.io) {
        req.io.emit('external_videos_list_updated');
      }

      res.json({
        success: true,
        message: 'Video uploaded successfully.',
        video: videoData
      });
    });
  } catch (err) {
    console.error('Error handling external video upload:', err);
    res.status(500).json({ error: 'Failed to upload video.' });
  }
});

// Serve external video file with HTTP 206 Range support, 1MB read buffer & TCP_NODELAY for instant HTML5 video start
router.options('/stream/:filename', (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Range, Authorization, Content-Type');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges, Content-Type');
  res.setHeader('Accept-Ranges', 'bytes');
  return res.status(200).end();
});

const STREAM_HIGH_WATER_MARK = 1024 * 1024; // 1 MB chunks for fast startup & seek throughput

// Private videos may only be streamed by Root, the uploader, or members of the chat they were shared in.
// Cached briefly because one playback issues many Range requests.
const streamAccessCache = new Map(); // `${userId}:${filename}` -> { allowed, expiresAt }
const STREAM_ACCESS_TTL_MS = 60 * 1000;

async function canStreamExternalVideo(userId, filename) {
  const cacheKey = `${userId}:${filename}`;
  const cached = streamAccessCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.allowed;

  let allowed = true;
  const meta = await ExternalVideo.findOne({ filename }).select('isPrivate chatId uploadedBy').lean();
  if (meta?.isPrivate) {
    const user = await User.findById(userId).select('role isAdmin').lean();
    if (!user) {
      allowed = false;
    } else if (user.role === 'Root' || (user.isAdmin && user.role !== 'Admin') || (meta.uploadedBy && meta.uploadedBy.toString() === String(userId))) {
      allowed = true;
    } else if (meta.chatId) {
      allowed = Boolean(await Chat.exists({ _id: meta.chatId, members: userId }));
    } else {
      allowed = false;
    }
  }

  if (streamAccessCache.size > 5000) streamAccessCache.clear();
  streamAccessCache.set(cacheKey, { allowed, expiresAt: Date.now() + STREAM_ACCESS_TTL_MS });
  return allowed;
}

router.get('/stream/:filename', mediaAuth, async (req, res) => {
  try {
    req.socket?.setNoDelay?.(true);
    res.socket?.setNoDelay?.(true);

    const rawFilename = req.params.filename;
    let decodedFilename;
    try {
      decodedFilename = decodeURIComponent(rawFilename);
    } catch {
      return res.status(400).json({ error: 'Invalid video filename.' });
    }
    const filename = path.basename(decodedFilename);
    const filePath = path.join(externalDir, filename);

    if (!(await canStreamExternalVideo(req.mediaUserId, filename))) {
      return res.status(403).json({ error: 'You do not have access to this video.' });
    }

    let stat;
    try {
      stat = await fs.promises.stat(filePath);
      if (!stat.isFile()) return res.status(404).json({ error: 'Video file not found.' });
    } catch {
      return res.status(404).json({ error: 'Video file not found.' });
    }

    const fileSize = stat.size;
    const range = req.headers.range;

    const ext = path.extname(filename).toLowerCase();
    const contentTypeMap = {
      '.mp4': 'video/mp4',
      '.mkv': 'video/x-matroska',
      '.webm': 'video/webm',
      '.mov': 'video/quicktime',
      '.avi': 'video/x-msvideo',
      '.m4v': 'video/mp4',
      '.flv': 'video/x-flv',
      '.ts': 'video/mp2t',
      '.3gp': 'video/3gpp',
      '.wmv': 'video/x-ms-wmv'
    };
    const contentType = contentTypeMap[ext] || 'video/mp4';
    const etag = `W/"${fileSize}-${Math.floor(stat.mtimeMs)}"`;

    // CORS & Range exposure headers required for HTML5 <video crossOrigin="anonymous">
    const baseHeaders = {
      'Accept-Ranges': 'bytes',
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Range, Authorization, Content-Type',
      'Access-Control-Expose-Headers': 'Content-Range, Content-Length, Accept-Ranges, Content-Type',
      'Cache-Control': 'private, max-age=3600',
      'ETag': etag
    };

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? Math.min(fileSize - 1, parseInt(parts[1], 10)) : fileSize - 1;

      if (isNaN(start) || isNaN(end) || start < 0 || start > end || start >= fileSize) {
        res.writeHead(416, { ...baseHeaders, 'Content-Range': `bytes */${fileSize}` });
        return res.end();
      }

      const chunksize = (end - start) + 1;
      res.writeHead(206, {
        ...baseHeaders,
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Content-Length': chunksize
      });

      if (req.method === 'HEAD') {
        return res.end();
      }

      const file = fs.createReadStream(filePath, { start, end, highWaterMark: STREAM_HIGH_WATER_MARK });
      file.on('error', () => {
        if (!res.headersSent) res.status(500).end();
        else if (!res.writableEnded) res.end();
      });
      req.on('close', () => {
        if (!file.destroyed) file.destroy();
      });
      file.pipe(res);
    } else {
      res.writeHead(200, {
        ...baseHeaders,
        'Content-Length': fileSize
      });

      if (req.method === 'HEAD') {
        return res.end();
      }

      const file = fs.createReadStream(filePath, { highWaterMark: STREAM_HIGH_WATER_MARK });
      file.on('error', () => {
        if (!res.headersSent) res.status(500).end();
        else if (!res.writableEnded) res.end();
      });
      req.on('close', () => {
        if (!file.destroyed) file.destroy();
      });
      file.pipe(res);
    }
  } catch (err) {
    console.error('Error serving external video stream:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to serve video.' });
    }
  }
});

export default router;
