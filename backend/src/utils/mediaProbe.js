import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';

const probeCache = new Map(); // filePath -> { mtimeMs, size, durationSec, moovAtFront }
const activeFastStartSet = new Set();

const MP4_FAMILY_EXTS = new Set(['.mp4', '.m4v', '.mov']);

const CANDIDATE_BIN_DIRS = ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin'];

function resolveMediaBinary(name) {
  for (const dir of CANDIDATE_BIN_DIRS) {
    const full = path.join(dir, name);
    try {
      if (fs.existsSync(full)) return full;
    } catch {}
  }
  return name;
}

const FFPROBE_BIN = resolveMediaBinary('ffprobe');
const FFMPEG_BIN = resolveMediaBinary('ffmpeg');

/**
 * Parses an ISO-BMFF (MP4/MOV/M4V) mvhd atom inside a moov buffer to extract exact duration in seconds.
 */
function parseMvhdFromMoovBuffer(moovBuf) {
  let offset = 8; // skip moov header (size + 'moov')
  while (offset + 8 <= moovBuf.length) {
    let boxSize = moovBuf.readUInt32BE(offset);
    const boxType = moovBuf.toString('ascii', offset + 4, offset + 8);
    let headerLen = 8;

    if (boxSize === 1) {
      if (offset + 16 > moovBuf.length) break;
      const bigSize = Number(moovBuf.readBigUInt64BE(offset + 8));
      boxSize = bigSize;
      headerLen = 16;
    } else if (boxSize === 0) {
      boxSize = moovBuf.length - offset;
    }

    if (boxSize < headerLen || offset + boxSize > moovBuf.length) break;

    if (boxType === 'mvhd') {
      const bodyStart = offset + headerLen;
      if (bodyStart + 4 > moovBuf.length) break;
      const version = moovBuf.readUInt8(bodyStart);
      if (version === 1) {
        if (bodyStart + 32 > moovBuf.length) break;
        const timescale = moovBuf.readUInt32BE(bodyStart + 20);
        const duration = Number(moovBuf.readBigUInt64BE(bodyStart + 24));
        if (timescale > 0 && duration > 0 && isFinite(duration / timescale)) {
          return duration / timescale;
        }
      } else {
        if (bodyStart + 20 > moovBuf.length) break;
        const timescale = moovBuf.readUInt32BE(bodyStart + 12);
        const duration = moovBuf.readUInt32BE(bodyStart + 16);
        if (timescale > 0 && duration > 0 && duration !== 0xffffffff) {
          return duration / timescale;
        }
      }
      break;
    }

    offset += boxSize;
  }
  return 0;
}

/**
 * Walks top-level MP4/MOV atoms in <1ms without reading mdat payload.
 * Returns { durationSec, moovAtFront } where moovAtFront is false if mdat precedes moov.
 */
async function inspectMp4File(filePath, fileSize) {
  let fh;
  try {
    fh = await fs.promises.open(filePath, 'r');
    const headerBuf = Buffer.alloc(16);
    let pos = 0;
    let sawMdat = false;
    let moovAtFront = null;
    let durationSec = 0;

    while (pos + 8 <= fileSize) {
      const { bytesRead } = await fh.read(headerBuf, 0, Math.min(16, fileSize - pos), pos);
      if (bytesRead < 8) break;

      let boxSize = headerBuf.readUInt32BE(0);
      const boxType = headerBuf.toString('ascii', 4, 8);
      let headerLen = 8;

      if (boxSize === 1) {
        if (bytesRead < 16) break;
        boxSize = Number(headerBuf.readBigUInt64BE(8));
        headerLen = 16;
      } else if (boxSize === 0) {
        boxSize = fileSize - pos;
      }

      if (!boxSize || boxSize < headerLen || pos + boxSize > fileSize) break;

      if (boxType === 'mdat') {
        sawMdat = true;
      } else if (boxType === 'moov') {
        moovAtFront = !sawMdat;
        // Read moov box up to 12 MB to extract mvhd duration in pure JS
        if (boxSize <= 12 * 1024 * 1024) {
          const moovBuf = Buffer.allocUnsafe(boxSize);
          const { bytesRead: moovRead } = await fh.read(moovBuf, 0, boxSize, pos);
          if (moovRead === boxSize) {
            durationSec = parseMvhdFromMoovBuffer(moovBuf);
          }
        }
        break;
      }

      pos += boxSize;
    }

    return { durationSec, moovAtFront };
  } catch {
    return { durationSec: 0, moovAtFront: null };
  } finally {
    if (fh) {
      try { await fh.close(); } catch {}
    }
  }
}

function probeDurationWithFfprobe(filePath) {
  return new Promise((resolve) => {
    execFile(
      FFPROBE_BIN,
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
      { timeout: 4000 },
      (err, stdout) => {
        if (err || !stdout) return resolve(0);
        const parsed = parseFloat(String(stdout).trim());
        resolve(isFinite(parsed) && parsed > 0 ? parsed : 0);
      }
    );
  });
}

/**
 * Fast, cached duration & faststart check for any video file.
 */
export async function probeMediaInfo(filePath, existingStat = null) {
  try {
    const stat = existingStat || await fs.promises.stat(filePath);
    const cached = probeCache.get(filePath);
    if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size && cached.durationSec > 0) {
      return cached;
    }

    const ext = path.extname(filePath).toLowerCase();
    let durationSec = 0;
    let moovAtFront = true;

    if (MP4_FAMILY_EXTS.has(ext)) {
      const mp4Info = await inspectMp4File(filePath, stat.size);
      durationSec = mp4Info.durationSec;
      if (mp4Info.moovAtFront !== null) {
        moovAtFront = mp4Info.moovAtFront;
      }
    }

    if (!durationSec || durationSec <= 0) {
      durationSec = await probeDurationWithFfprobe(filePath);
    }

    const record = {
      mtimeMs: stat.mtimeMs,
      size: stat.size,
      durationSec: durationSec > 0 ? Math.round(durationSec * 100) / 100 : 0,
      moovAtFront
    };
    probeCache.set(filePath, record);
    return record;
  } catch {
    return { mtimeMs: 0, size: 0, durationSec: 0, moovAtFront: true };
  }
}

export async function probeMediaDuration(filePath, existingStat = null) {
  const info = await probeMediaInfo(filePath, existingStat);
  return info.durationSec || 0;
}

export function invalidateMediaProbeCache(filePath) {
  probeCache.delete(filePath);
}

/**
 * Losslessly moves the MP4/M4V/MOV `moov` atom to byte 0 in the background if it sits after `mdat`,
 * eliminating multi-Range seeks when opening large videos in HTML5 <video>.
 */
export async function ensureMp4FastStart(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (!MP4_FAMILY_EXTS.has(ext)) return false;
  if (activeFastStartSet.has(filePath)) return false;

  const info = await probeMediaInfo(filePath);
  if (info.moovAtFront !== false) return false;

  activeFastStartSet.add(filePath);
  const dir = path.dirname(filePath);
  const base = path.basename(filePath, ext);
  const tmpPath = path.join(dir, `.${base}.faststart-${Date.now()}${ext}`);

  return new Promise((resolve) => {
    execFile(
      FFMPEG_BIN,
      ['-nostdin', '-y', '-v', 'error', '-i', filePath, '-map', '0', '-c', 'copy', '-movflags', '+faststart', tmpPath],
      { timeout: 10 * 60 * 1000 },
      async (err) => {
        try {
          if (!err && fs.existsSync(tmpPath)) {
            const tmpStat = await fs.promises.stat(tmpPath);
            if (tmpStat.size > 1024) {
              await fs.promises.rename(tmpPath, filePath);
              probeCache.delete(filePath);
              await probeMediaInfo(filePath);
              console.log(`[MediaOptimize] Moved moov atom to front (+faststart) for ${path.basename(filePath)}`);
              activeFastStartSet.delete(filePath);
              return resolve(true);
            }
          }
        } catch (renameErr) {
          console.warn(`[MediaOptimize] Faststart finalize warning for ${path.basename(filePath)}:`, renameErr.message);
        }
        try {
          if (fs.existsSync(tmpPath)) await fs.promises.unlink(tmpPath);
        } catch {}
        activeFastStartSet.delete(filePath);
        resolve(false);
      }
    );
  });
}
