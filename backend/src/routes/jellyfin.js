import express from 'express';
import { Readable } from 'stream';
import { auth, mediaAuth } from '../middleware/auth.js';
import { getSetting } from './admin.js';

const router = express.Router();

export const getJellyfinConfig = async () => {
  const jellyfinUrl = await getSetting('jellyfinUrl', '');
  const jellyfinUsername = await getSetting('jellyfinUsername', '');
  const jellyfinPassword = await getSetting('jellyfinPassword', '');
  const jellyfinApiKey = await getSetting('jellyfinApiKey', '');
  const cleanUrl = jellyfinUrl ? jellyfinUrl.replace(/\/+$/, '') : '';
  return {
    jellyfinUrl: cleanUrl,
    jellyfinUsername: jellyfinUsername ? jellyfinUsername.trim() : '',
    jellyfinPassword: jellyfinPassword ? jellyfinPassword.trim() : '',
    jellyfinApiKey: jellyfinApiKey ? jellyfinApiKey.trim() : '',
    isConfigured: !!(cleanUrl && (jellyfinUsername || jellyfinApiKey))
  };
};

let cachedToken = null;
let cachedUserId = null;
const jellyfinItemMetaCache = new Map(); // itemId -> { title, durationSec, expiresAt }

export const clearJellyfinCache = () => {
  cachedToken = null;
  cachedUserId = null;
  jellyfinItemMetaCache.clear();
};

export const getCachedJellyfinItemMeta = async (itemId) => {
  const cleanId = String(itemId || '').split('?')[0].trim();
  if (!cleanId) return null;
  const cached = jellyfinItemMetaCache.get(cleanId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached;
  }
  const config = await getJellyfinConfig();
  if (!config.isConfigured) return null;
  const { token, userId } = await getJellyfinAuth(config);
  const res = await fetch(`${config.jellyfinUrl}/Users/${userId}/Items/${encodeURIComponent(cleanId)}`, {
    headers: makeAuthHeaders(token)
  });
  if (!res.ok) return null;
  const itemData = await res.json();
  let title = itemData.Name || 'Jellyfin Media';
  if (itemData.SeriesName) {
    const s = itemData.ParentIndexNumber ? `S${String(itemData.ParentIndexNumber).padStart(2, '0')}` : '';
    const e = itemData.IndexNumber ? `E${String(itemData.IndexNumber).padStart(2, '0')}` : '';
    title = `${itemData.SeriesName} ${s}${e} - ${itemData.Name}`;
  } else if (itemData.ProductionYear) {
    title = `${itemData.Name} (${itemData.ProductionYear})`;
  }
  const durationSec = itemData.RunTimeTicks ? itemData.RunTimeTicks / 10000000 : 0;
  const entry = {
    id: itemData.Id || cleanId,
    name: itemData.Name || title,
    title,
    type: itemData.Type,
    durationSec,
    durationMs: itemData.RunTimeTicks ? Math.round(itemData.RunTimeTicks / 10000) : null,
    expiresAt: Date.now() + 10 * 60 * 1000
  };
  jellyfinItemMetaCache.set(cleanId, entry);
  return entry;
};

export const makeAuthHeaders = (token, extraHeaders = {}) => {
  const headers = {
    'Accept': 'application/json',
    ...extraHeaders
  };
  if (token) {
    headers['Authorization'] = `MediaBrowser Token="${token}"`;
    headers['X-Emby-Token'] = token;
  }
  return headers;
};

export const getJellyfinAuth = async (config) => {
  if (cachedToken && cachedUserId) {
    return { token: cachedToken, userId: cachedUserId };
  }

  if (!config.jellyfinUrl) {
    throw new Error('Jellyfin server URL is not configured. Please set it in Alaap Control Center.');
  }

  // 1. Try API Key authentication if provided or if password looks like an API key token
  const candidateApiKey = config.jellyfinApiKey || (config.jellyfinPassword && /^[a-fA-F0-9]{32,}$/.test(config.jellyfinPassword) ? config.jellyfinPassword : null);

  if (candidateApiKey) {
    try {
      const usersRes = await fetch(`${config.jellyfinUrl}/Users`, {
        headers: makeAuthHeaders(candidateApiKey)
      });
      if (usersRes.ok) {
        const usersList = await usersRes.json();
        if (Array.isArray(usersList) && usersList.length > 0) {
          let targetUser = null;
          if (config.jellyfinUsername) {
            targetUser = usersList.find(u => u.Name && u.Name.toLowerCase() === config.jellyfinUsername.toLowerCase());
          }
          if (!targetUser) {
            targetUser = usersList.find(u => u.Policy?.IsAdministrator) || usersList[0];
          }
          cachedToken = candidateApiKey;
          cachedUserId = targetUser.Id || targetUser.id;
          return { token: cachedToken, userId: cachedUserId };
        }
      }
    } catch (apiErr) {
      console.warn('[Jellyfin] API key test failed:', apiErr.message);
    }
  }

  // 2. Try Username & Password authentication via AuthenticateByName
  if (!config.jellyfinUsername) {
    throw new Error('Please configure either a Jellyfin Account Username & Password, or an API Key in Alaap Control Center.');
  }

  const authUrl = `${config.jellyfinUrl}/Users/AuthenticateByName`;
  const authHeader = 'MediaBrowser Client="Alaap", Device="Server", DeviceId="Alaap-Server-SyncPlay", Version="1.0.0"';

  const response = await fetch(authUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': authHeader,
      'X-Emby-Authorization': authHeader
    },
    body: JSON.stringify({
      Username: config.jellyfinUsername,
      Pw: config.jellyfinPassword || ''
    })
  });

  if (!response.ok) {
    clearJellyfinCache();
    const errText = await response.text().catch(() => '');
    console.error(`Jellyfin authentication error (${response.status}):`, errText);

    // If AuthenticateByName returned 400 or 401, check if config.jellyfinPassword was an API key
    if (config.jellyfinPassword && config.jellyfinPassword !== candidateApiKey) {
      try {
        const fallbackRes = await fetch(`${config.jellyfinUrl}/Users`, {
          headers: makeAuthHeaders(config.jellyfinPassword)
        });
        if (fallbackRes.ok) {
          const uList = await fallbackRes.json();
          if (Array.isArray(uList) && uList.length > 0) {
            const targetUser = uList.find(u => u.Name && u.Name.toLowerCase() === config.jellyfinUsername.toLowerCase()) || uList[0];
            cachedToken = config.jellyfinPassword;
            cachedUserId = targetUser.Id || targetUser.id;
            return { token: cachedToken, userId: cachedUserId };
          }
        }
      } catch (e) {}
    }

    let detail = '';
    if (response.status === 401) {
      detail = 'Invalid username or password.';
    } else if (response.status === 400) {
      detail = `Jellyfin server rejected the request (HTTP 400): ${errText || 'Error processing request'}. Please check your credentials, or enter a Jellyfin API Key instead.`;
    } else {
      detail = errText || response.statusText;
    }
    throw new Error(`Jellyfin authentication failed for "${config.jellyfinUsername}": ${detail}`);
  }

  const data = await response.json();
  cachedToken = data.AccessToken;
  cachedUserId = data.User?.Id || data.User?.id;
  return { token: cachedToken, userId: cachedUserId };
};

export const checkJellyfinAccess = async (req, res) => {
  const config = await getJellyfinConfig();
  if (!config.isConfigured) {
    res.status(400).json({ error: 'Jellyfin server is not configured in Alaap Control Center.' });
    return false;
  }
  const globalVal = await getSetting('jellyfinEnabled', 'true');
  const globalEnabled = String(globalVal) === 'true' || globalVal === true;
  if (!globalEnabled) {
    res.status(403).json({ error: 'Jellyfin integration is currently disabled by system administrator.', disabled: true, reason: 'global' });
    return false;
  }
  const isRoot = req.user?.role === 'Root' || (req.user?.isAdmin && !req.user?.role);
  const userEnabled = isRoot ? true : Boolean(req.user?.jellyfinEnabled);
  if (!userEnabled) {
    res.status(403).json({ error: 'Jellyfin feature is not enabled for your account. Please contact administrator.', disabled: true, reason: 'user' });
    return false;
  }
  return true;
};

// GET /api/jellyfin/status - Check if Jellyfin is configured
router.get('/status', auth, async (req, res) => {
  try {
    const config = await getJellyfinConfig();
    const globalVal = await getSetting('jellyfinEnabled', 'true');
    const globalEnabled = String(globalVal) === 'true' || globalVal === true;
    const isRoot = req.user?.role === 'Root' || (req.user?.isAdmin && !req.user?.role);
    const userEnabled = isRoot ? true : Boolean(req.user?.jellyfinEnabled);
    const canUseJellyfin = config.isConfigured && globalEnabled && userEnabled;

    res.json({
      configured: config.isConfigured,
      serverUrl: config.jellyfinUrl ? config.jellyfinUrl : '',
      globalEnabled,
      userEnabled,
      canUseJellyfin
    });
  } catch (error) {
    console.error('Jellyfin Status Error:', error);
    res.status(500).json({ error: 'Failed to check Jellyfin configuration status.' });
  }
});

// POST /api/jellyfin/test - Test Jellyfin connection & account credentials
router.post('/test', auth, async (req, res) => {
  try {
    const { jellyfinUrl, jellyfinUsername, jellyfinPassword, jellyfinApiKey } = req.body;
    let config;
    if (jellyfinUrl && (jellyfinUsername !== undefined || jellyfinApiKey !== undefined)) {
      config = {
        jellyfinUrl: jellyfinUrl.replace(/\/+$/, ''),
        jellyfinUsername: jellyfinUsername ? jellyfinUsername.trim() : '',
        jellyfinPassword: (jellyfinPassword && jellyfinPassword !== '********') ? jellyfinPassword.trim() : (await getSetting('jellyfinPassword', '')),
        jellyfinApiKey: (jellyfinApiKey && jellyfinApiKey !== '********') ? jellyfinApiKey.trim() : (await getSetting('jellyfinApiKey', ''))
      };
    } else {
      config = await getJellyfinConfig();
    }

    if (!config.jellyfinUrl || (!config.jellyfinUsername && !config.jellyfinApiKey)) {
      return res.status(400).json({ error: 'Please provide Jellyfin Server Address and either Account Username or API Key.' });
    }

    clearJellyfinCache();
    const { token, userId } = await getJellyfinAuth(config);
    
    // Fetch views / granted libraries for this user
    const url = `${config.jellyfinUrl}/Users/${userId}/Views`;
    const response = await fetch(url, {
      headers: makeAuthHeaders(token)
    });
    
    if (!response.ok) {
      throw new Error(`Connected but failed to fetch libraries: ${response.statusText}`);
    }

    const data = await response.json();
    const libraries = (data.Items || []).map(item => item.Name);

    res.json({
      success: true,
      message: `Successfully connected & authenticated as "${config.jellyfinUsername || 'API User'}"! Granted ${libraries.length} media ${libraries.length === 1 ? 'library' : 'libraries'}.`,
      libraries
    });
  } catch (error) {
    console.error('Jellyfin Connection Test Error:', error);
    res.status(400).json({ error: error.message || 'Failed to connect to Jellyfin server.' });
  }
});

// GET /api/jellyfin/libraries - Get User Libraries
router.get('/libraries', auth, async (req, res) => {
  try {
    if (!(await checkJellyfinAccess(req, res))) return;
    const config = await getJellyfinConfig();
    if (!config.jellyfinUrl) {
      return res.status(400).json({ error: 'Jellyfin server URL is not configured.' });
    }
    const { token, userId } = await getJellyfinAuth(config);
    
    const url = `${config.jellyfinUrl}/Users/${userId}/Views`;
    let response = await fetch(url, {
      headers: makeAuthHeaders(token)
    });
    
    if (response.status === 401) {
      clearJellyfinCache();
      const freshAuth = await getJellyfinAuth(config);
      response = await fetch(url, {
        headers: makeAuthHeaders(freshAuth.token)
      });
    }

    if (!response.ok) throw new Error('Failed to fetch user libraries from Jellyfin');
    const data = await response.json();
    
    const libraries = (data.Items || []).map(item => ({
      id: item.Id,
      name: item.Name,
      type: item.CollectionType
    }));
    
    res.json({ libraries });
  } catch (error) {
    console.error('Jellyfin Libraries Error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch Jellyfin libraries.' });
  }
});

// GET /api/jellyfin/items - Browse & Search Movies and Series from Jellyfin
router.get('/items', auth, async (req, res) => {
  try {
    if (!(await checkJellyfinAccess(req, res))) return;
    const config = await getJellyfinConfig();
    if (!config.jellyfinUrl) {
      return res.status(400).json({
        error: 'Jellyfin server URL is not configured yet. Root users can configure it in Alaap Control Center.',
        configured: false
      });
    }

    const { search = '', parentId = '', seasonId = '', type = '', libraryId = '' } = req.query;
    let url = '';

    const { token, userId } = await getJellyfinAuth(config);
    const authHeader = makeAuthHeaders(token);

    if (type === 'Seasons' && parentId) {
      // Fetch Seasons for a Series
      url = `${config.jellyfinUrl}/Shows/${parentId}/Seasons?UserId=${userId}&Fields=PrimaryImageAspectRatio,Overview`;
    } else if (type === 'Episodes' && parentId) {
      // Fetch Episodes for a Series/Season
      url = `${config.jellyfinUrl}/Shows/${parentId}/Episodes?UserId=${userId}&Fields=PrimaryImageAspectRatio,Overview,MediaSources,RunTimeTicks`;
      if (seasonId) {
        url += `&SeasonId=${seasonId}`;
      }
    } else {
      let includeTypes = 'Movie,Series,Video,MusicVideo';
      if (type === 'Movie') includeTypes = 'Movie';
      if (type === 'Series') includeTypes = 'Series';
      if (type === 'Episode') includeTypes = 'Episode';

      url = `${config.jellyfinUrl}/Users/${userId}/Items?Recursive=true&Fields=PrimaryImageAspectRatio,Overview,MediaSources,RunTimeTicks&Limit=200`;

      if (type !== 'All' && type !== 'Library') {
        url += `&IncludeItemTypes=${includeTypes}`;
      }

      const activeParent = parentId || libraryId;
      if (activeParent) {
        url += `&ParentId=${activeParent}`;
      }

      if (search && search.trim()) {
        url += `&SearchTerm=${encodeURIComponent(search.trim())}`;
      } else {
        url += `&SortBy=DateCreated,SortName&SortOrder=Descending`;
      }
    }

    const response = await fetch(url, { headers: authHeader });
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Jellyfin API response error:', response.status, errorText);
      return res.status(response.status).json({ error: `Jellyfin server error: ${response.statusText}` });
    }

    const data = await response.json();
    const rawItems = data.Items || [];

    const formattedItems = rawItems.map(item => {
      const isSeries = item.Type === 'Series';
      const isSeason = item.Type === 'Season';
      const isMovie = item.Type === 'Movie';
      const isEpisode = item.Type === 'Episode';
      const isFolder = item.IsFolder === true || item.Type === 'Folder' || item.Type === 'CollectionFolder' || item.Type === 'UserView' || item.Type === 'BoxSet';
      const isMedia = !isSeries && !isSeason && !isFolder;

      let title = item.Name || 'Untitled';
      if (isEpisode && item.SeriesName) {
        const season = item.ParentIndexNumber !== undefined ? `S${String(item.ParentIndexNumber).padStart(2, '0')}` : '';
        const ep = item.IndexNumber !== undefined ? `E${String(item.IndexNumber).padStart(2, '0')}` : '';
        title = `${item.SeriesName} ${season}${ep} - ${item.Name}`;
      }

      const hasPrimaryImage = !!(
        (item.ImageTags && item.ImageTags.Primary) ||
        item.PrimaryImageTag ||
        item.SeriesPrimaryImageTag ||
        (item.ImageTags && (item.ImageTags.Thumb || item.ImageTags.Banner || item.ImageTags.Backdrop)) ||
        item.SeriesId ||
        item.ParentBackdropItemId ||
        item.ParentPrimaryImageItemId
      );

      let imageItemId = item.Id;
      let imageType = 'Primary';

      if (item.ImageTags?.Primary || item.PrimaryImageTag) {
        imageItemId = item.Id;
        imageType = 'Primary';
      } else if (item.SeriesPrimaryImageTag || ((item.Type === 'Episode' || item.Type === 'Season') && item.SeriesId)) {
        imageItemId = item.SeriesId || item.Id;
        imageType = 'Primary';
      } else if (item.ImageTags?.Thumb) {
        imageType = 'Thumb';
      } else if (item.ImageTags?.Backdrop) {
        imageType = 'Backdrop';
      }

      return {
        id: item.Id,
        name: title,
        rawName: item.Name,
        type: item.Type,
        isFolder,
        overview: item.Overview || '',
        year: item.ProductionYear || null,
        seriesName: item.SeriesName || '',
        seriesId: item.SeriesId || (isSeries ? item.Id : null),
        seasonNumber: isSeason ? (item.IndexNumber !== undefined ? item.IndexNumber : null) : (item.ParentIndexNumber || null),
        episodeNumber: isEpisode ? (item.IndexNumber || null) : null,
        durationMs: item.RunTimeTicks ? Math.round(item.RunTimeTicks / 10000) : null,
        durationSec: item.RunTimeTicks ? item.RunTimeTicks / 10000000 : null,
        hasImage: hasPrimaryImage,
        imageUrl: hasPrimaryImage ? `/api/jellyfin/image/${imageItemId}?type=${imageType}` : null,
        streamUrl: isMedia ? `/api/jellyfin/stream/${item.Id}` : null
      };
    });

    res.json({
      configured: true,
      items: formattedItems
    });

  } catch (error) {
    console.error('Jellyfin Items Fetch Error:', error);
    res.status(500).json({ error: `Failed to fetch media from Jellyfin: ${error.message}` });
  }
});

// Helper to safely pipe a Web ReadableStream to Express res without crashing Node on HTTP/2 resets or client aborts
function pipeWebStreamSafely(webBody, req, res, abortController, label = 'Jellyfin') {
  if (!webBody) {
    if (!res.writableEnded) res.end();
    return;
  }

  let cleanedUp = false;
  const nodeStream = Readable.fromWeb(webBody);

  const cleanup = (abortUpstream = false) => {
    if (cleanedUp) return;
    cleanedUp = true;
    if (abortUpstream && abortController && !abortController.signal.aborted) {
      try {
        abortController.abort();
      } catch (e) {}
    }
    if (!nodeStream.destroyed) {
      nodeStream.destroy();
    }
  };

  nodeStream.on('error', (err) => {
    const code = err?.code || err?.cause?.code || '';
    const isExpectedAbort =
      err?.name === 'AbortError' ||
      err?.message === 'terminated' ||
      code === 'ERR_HTTP2_STREAM_ERROR' ||
      code === 'UND_ERR_ABORTED' ||
      code === 'ECONNRESET' ||
      code === 'ERR_STREAM_PREMATURE_CLOSE' ||
      req.aborted ||
      res.destroyed;

    if (!isExpectedAbort) {
      console.error(`[${label}] Stream error:`, err.message || err);
    }
    cleanup(true);
    if (!res.headersSent) {
      res.status(502).end();
    } else if (!res.writableEnded) {
      res.end();
    }
  });

  res.on('error', () => {
    cleanup(true);
  });

  res.on('close', () => {
    if (!res.writableEnded) {
      cleanup(true);
    }
  });

  req.on('close', () => {
    if (!res.writableEnded) {
      cleanup(true);
    }
  });

  nodeStream.pipe(res);
}

// GET /api/jellyfin/image/:itemId - Proxy Primary/Thumb/Backdrop Poster Image
router.get('/image/:itemId', mediaAuth, async (req, res) => {
  const abortController = new AbortController();
  const onReqClose = () => {
    if (!res.writableEnded && !abortController.signal.aborted) {
      abortController.abort();
    }
  };
  req.on('close', onReqClose);

  try {
    const config = await getJellyfinConfig();
    if (!config.jellyfinUrl) {
      return res.status(400).send('Jellyfin not configured');
    }

    const requestedType = typeof req.query.type === 'string' ? req.query.type : 'Primary';
    const type = /^[A-Za-z]{1,20}$/.test(requestedType) ? requestedType : 'Primary';
    const { token } = await getJellyfinAuth(config);
    const imgUrl = `${config.jellyfinUrl}/Items/${encodeURIComponent(req.params.itemId)}/Images/${type}?fillWidth=400&fillHeight=600&quality=90`;
    const response = await fetch(imgUrl, {
      headers: makeAuthHeaders(token),
      signal: abortController.signal
    });

    if (!response.ok) {
      return res.status(response.status).send('Image not found');
    }

    const contentType = response.headers.get('content-type') || 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'private, max-age=86400');

    req.off('close', onReqClose);
    pipeWebStreamSafely(response.body, req, res, abortController, 'Jellyfin Image');
  } catch (error) {
    req.off('close', onReqClose);
    if (error?.name === 'AbortError' || req.aborted) return;
    console.error('Jellyfin Image Proxy Error:', error.message || error);
    if (!res.headersSent) {
      res.status(500).send('Error proxying image');
    } else if (!res.writableEnded) {
      res.end();
    }
  }
});

// GET /api/jellyfin/stream/:itemId - Proxy Video Stream with HTTP Range Support & CORS headers
router.options('/stream/:itemId', (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Range, Authorization, Content-Type');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges, Content-Type');
  return res.status(200).end();
});

router.get('/stream/:itemId', mediaAuth, async (req, res) => {
  req.socket?.setNoDelay?.(true);
  res.socket?.setNoDelay?.(true);
  const abortController = new AbortController();
  const onReqClose = () => {
    if (!res.writableEnded && !abortController.signal.aborted) {
      abortController.abort();
    }
  };
  req.on('close', onReqClose);

  try {
    const config = await getJellyfinConfig();
    if (!config.jellyfinUrl) {
      return res.status(400).json({ error: 'Jellyfin is not configured.' });
    }

    const cleanItemId = String(req.params.itemId || '').split('?')[0].trim();
    const { token } = await getJellyfinAuth(config);
    
    // Use direct play (static stream) instead of transcoding
    const videoUrl = `${config.jellyfinUrl}/Videos/${encodeURIComponent(cleanItemId)}/stream?static=true`;

    const headers = makeAuthHeaders(token);
    if (req.headers.range) {
      headers['Range'] = req.headers.range;
    }

    const response = await fetch(videoUrl, {
      headers,
      signal: abortController.signal
    });

    res.status(response.status);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Range, Authorization, Content-Type');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges, Content-Type');

    ['content-type', 'content-length', 'content-range', 'accept-ranges'].forEach(h => {
      const val = response.headers.get(h);
      if (val) res.setHeader(h, val);
    });
    if (!response.headers.get('accept-ranges')) {
      res.setHeader('Accept-Ranges', 'bytes');
    }

    req.off('close', onReqClose);
    pipeWebStreamSafely(response.body, req, res, abortController, 'Jellyfin Stream');
  } catch (error) {
    req.off('close', onReqClose);
    if (error?.name === 'AbortError' || req.aborted) return;
    console.error('Jellyfin Stream Error:', error.message || error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to stream video from Jellyfin.' });
    } else if (!res.writableEnded) {
      res.end();
    }
  }
});

// GET /api/jellyfin/info/:itemId - Get metadata (including duration) for a Jellyfin media item
router.get('/info/:itemId', auth, async (req, res) => {
  try {
    const meta = await getCachedJellyfinItemMeta(req.params.itemId);
    if (!meta) {
      return res.status(404).json({ error: 'Failed to fetch Jellyfin item info' });
    }
    res.json({
      id: meta.id,
      name: meta.name,
      type: meta.type,
      duration: meta.durationSec,
      durationMs: meta.durationMs
    });
  } catch (error) {
    console.error('Jellyfin Item Info Error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch Jellyfin item info.' });
  }
});

export default router;
