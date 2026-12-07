import React, { useState, useEffect, useRef } from 'react';
import {
  Folder, Search, X, Upload, Film, Play, Loader2, RefreshCw,
  CheckCircle2, AlertCircle, FileVideo, Trash2, Lock, User,
  Link2, ArrowRight, ArrowLeft, Clapperboard, Tv
} from 'lucide-react';
import { API_BASE_URL } from '../../config';
import { JellyfinLogo } from './JellyfinModal';

export function VideoSourceModal({
  isOpen,
  onClose,
  token,
  socket,
  chatId,
  activeChat,
  syncPlayInputUrl,
  setSyncPlayInputUrl,
  isDownloadingVideo,
  downloadingUser,
  onLoadYoutubeUrl,
  onSelectExternalVideo,
  onSelectJellyfinVideo,
  externalVideosStatus,
  jellyfinStatus,
  showAlert
}) {
  const [activeSource, setActiveSource] = useState('youtube'); // 'youtube' | 'server' | 'jellyfin'
  const [ytError, setYtError] = useState('');

  // Server Folder (External Videos) states
  const [videos, setVideos] = useState([]);
  const [serverLoading, setServerLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverSearchQuery, setServerSearchQuery] = useState('');
  const [serverSubTab, setServerSubTab] = useState('library'); // 'library' | 'upload'
  const [canUpload, setCanUpload] = useState(false);
  const [requestingDelete, setRequestingDelete] = useState({});

  // Upload states
  const [selectedFile, setSelectedFile] = useState(null);
  const [isPrivateUpload, setIsPrivateUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState('');
  const [uploadEta, setUploadEta] = useState('');
  const [uploadedSizeStr, setUploadedSizeStr] = useState('');
  const [totalSizeStr, setTotalSizeStr] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const xhrRef = useRef(null);

  // Jellyfin states
  const [jfItems, setJfItems] = useState([]);
  const [jfLoading, setJfLoading] = useState(false);
  const [jfError, setJfError] = useState('');
  const [jfNotConfigured, setJfNotConfigured] = useState(false);
  const [jfSearchTerm, setJfSearchTerm] = useState('');
  const [jfSelectedType, setJfSelectedType] = useState('All');
  const [jfLibraries, setJfLibraries] = useState([]);
  const [jfCurrentSeries, setJfCurrentSeries] = useState(null);
  const [jfCurrentSeason, setJfCurrentSeason] = useState(null);
  const [jfFolderStack, setJfFolderStack] = useState([]);

  const canUseYoutube = externalVideosStatus?.ytDownloadEnabled !== false;
  const canUseServer = Boolean(externalVideosStatus?.canUseExternalVideos);
  const canUseJellyfin = Boolean(jellyfinStatus?.canUseJellyfin);

  useEffect(() => {
    if (!isOpen) return;
    if (activeSource === 'youtube' && !canUseYoutube) {
      if (canUseServer) setActiveSource('server');
      else if (canUseJellyfin) setActiveSource('jellyfin');
    }
  }, [isOpen, canUseYoutube, canUseServer, canUseJellyfin]);

  // --- Server Folder API ---
  const fetchServerStatus = async () => {
    if (!token || !canUseServer) return;
    try {
      const res = await fetch(`${API_BASE_URL}/external-videos/status`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCanUpload(Boolean(data.canUploadExternalVideos));
      }
    } catch (err) {
      console.error('Fetch external videos status error:', err);
    }
  };

  const fetchServerVideos = async () => {
    if (!token || !canUseServer) return;
    setServerLoading(true);
    setServerError('');
    try {
      const targetChatId = chatId || activeChat?._id;
      const url = targetChatId
        ? `${API_BASE_URL}/external-videos/list?chatId=${encodeURIComponent(targetChatId)}`
        : `${API_BASE_URL}/external-videos/list`;
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setVideos(data.videos || []);
      } else {
        const err = await res.json();
        setServerError(err.error || 'Failed to load server videos.');
      }
    } catch (err) {
      console.error('Fetch external videos error:', err);
      setServerError('Network error fetching server videos.');
    } finally {
      setServerLoading(false);
    }
  };

  const handleRequestDelete = async (vid) => {
    if (vid.deletionRequested || requestingDelete[vid.filename]) return;
    setRequestingDelete(prev => ({ ...prev, [vid.filename]: true }));
    try {
      const res = await fetch(`${API_BASE_URL}/external-videos/request-delete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ filename: vid.filename })
      });
      if (res.ok) {
        fetchServerVideos();
      }
    } catch (err) {
      console.error('Request video deletion error:', err);
    } finally {
      setRequestingDelete(prev => ({ ...prev, [vid.filename]: false }));
    }
  };

  useEffect(() => {
    if (!socket) return;
    const handleListUpdate = () => {
      if (isOpen && canUseServer) {
        fetchServerVideos();
      }
    };
    socket.on('external_videos_list_updated', handleListUpdate);
    socket.on('video_deletion_request_updated', handleListUpdate);
    return () => {
      socket.off('external_videos_list_updated', handleListUpdate);
      socket.off('video_deletion_request_updated', handleListUpdate);
    };
  }, [socket, isOpen, canUseServer]);

  // --- Jellyfin API ---
  const fetchJellyfinLibraries = async () => {
    if (!token || !canUseJellyfin) return;
    try {
      const response = await fetch(`${API_BASE_URL}/jellyfin/libraries`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setJfLibraries(data.libraries || []);
      }
    } catch (err) {
      console.error('Failed to fetch Jellyfin libraries', err);
    }
  };

  const fetchJellyfinItems = async (search = '', type = 'All', parentId = '', seasonId = '') => {
    if (!token || !canUseJellyfin) return;
    setJfLoading(true);
    setJfError('');
    setJfNotConfigured(false);

    try {
      const isLibrary = !['All', 'Movie', 'Series', 'Seasons', 'Episodes'].includes(type);
      let queryType = isLibrary ? 'Library' : type;
      if (queryType === 'All') queryType = '';

      let url = `${API_BASE_URL}/jellyfin/items?search=${encodeURIComponent(search)}&type=${encodeURIComponent(queryType)}`;
      if (isLibrary) url += `&libraryId=${encodeURIComponent(type)}`;
      if (parentId) url += `&parentId=${encodeURIComponent(parentId)}`;
      if (seasonId) url += `&seasonId=${encodeURIComponent(seasonId)}`;

      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.configured === false) {
          setJfNotConfigured(true);
          setJfItems([]);
        } else {
          const fetchedItems = data.items || [];
          if (type === 'Seasons' && fetchedItems.length === 0 && parentId) {
            fetchJellyfinItems('', 'Episodes', parentId);
            return;
          }
          setJfItems(fetchedItems);
        }
      } else {
        const errData = await response.json();
        setJfError(errData.error || 'Failed to connect to Jellyfin server.');
      }
    } catch (err) {
      console.error('Error fetching Jellyfin items:', err);
      setJfError('Network error connecting to Jellyfin.');
    } finally {
      setJfLoading(false);
    }
  };

  // Load source data when modal opens or tab changes
  useEffect(() => {
    if (!isOpen) return;
    setYtError('');
    if (activeSource === 'server' && canUseServer) {
      fetchServerStatus();
      fetchServerVideos();
      setServerSubTab('library');
      setUploadSuccess('');
      setUploadError('');
      setSelectedFile(null);
    } else if (activeSource === 'jellyfin' && canUseJellyfin) {
      setJfCurrentSeries(null);
      setJfCurrentSeason(null);
      setJfFolderStack([]);
      fetchJellyfinLibraries();
      fetchJellyfinItems(jfSearchTerm, jfSelectedType);
    }
  }, [isOpen, activeSource, token]);

  // Debounced Jellyfin search
  useEffect(() => {
    if (!isOpen || activeSource !== 'jellyfin' || !canUseJellyfin) return;
    const timer = setTimeout(() => {
      if (!jfCurrentSeries && jfFolderStack.length === 0) {
        fetchJellyfinItems(jfSearchTerm, jfSelectedType);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [jfSearchTerm, jfSelectedType]);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formatBytes = (bytes) => {
    if (!bytes || isNaN(bytes) || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatDurationBadge = (secs) => {
    if (!secs || !isFinite(secs) || secs <= 0) return null;
    const total = Math.round(secs);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const isValidVideoUrl = (raw) => {
    const trimmed = (raw || '').trim();
    if (!trimmed) return false;
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return true;
    try {
      const parsed = new URL(trimmed);
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname) && parsed.hostname.includes('.');
    } catch {
      return false;
    }
  };

  const handleYoutubeSubmit = () => {
    setYtError('');
    if (!canUseYoutube) {
      setYtError('YouTube video download is currently disabled in Alaap Control Center.');
      return;
    }
    if (isDownloadingVideo) {
      setYtError('A video download is currently in progress. Please wait for it to complete.');
      return;
    }
    if (!syncPlayInputUrl || !syncPlayInputUrl.trim()) {
      setYtError('Please paste a YouTube or video link first.');
      return;
    }
    if (!isValidVideoUrl(syncPlayInputUrl)) {
      setYtError('Invalid link. Please enter a valid YouTube or video URL (e.g. https://youtu.be/...).');
      return;
    }
    onLoadYoutubeUrl(syncPlayInputUrl.trim());
    onClose();
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setUploadError('');
      setUploadSuccess('');
    }
  };

  const handleUploadSubmit = () => {
    if (!selectedFile) {
      setUploadError('Please select a video file to upload.');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setUploadError('');
    setUploadSuccess('');
    setUploadSpeed('0 MB/s');

    const formData = new FormData();
    formData.append('video', selectedFile);
    formData.append('isPrivate', isPrivateUpload ? 'true' : 'false');
    const targetChatId = chatId || activeChat?._id;
    if (targetChatId) formData.append('chatId', targetChatId);

    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;
    const startTime = Date.now();

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percentComplete = Math.round((event.loaded / event.total) * 100);
        setUploadProgress(percentComplete);
        setUploadedSizeStr(formatBytes(event.loaded));
        setTotalSizeStr(formatBytes(event.total));

        const durationSec = (Date.now() - startTime) / 1000;
        if (durationSec > 0.5) {
          const bytesPerSec = event.loaded / durationSec;
          setUploadSpeed(`${formatBytes(bytesPerSec)}/s`);
          const remainingSec = Math.ceil((event.total - event.loaded) / bytesPerSec);
          setUploadEta(remainingSec > 60 ? `${Math.floor(remainingSec / 60)}m ${remainingSec % 60}s left` : `${remainingSec}s left`);
        }
      }
    };

    xhr.onload = () => {
      setUploading(false);
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText);
          setUploadSuccess(`"${selectedFile.name}" uploaded successfully.`);
          setSelectedFile(null);
          fetchServerVideos();
          if (response.video) {
            setTimeout(() => {
              onSelectExternalVideo(response.video.url, response.video.title);
              onClose();
            }, 900);
          }
        } catch {
          setUploadSuccess('Video uploaded successfully.');
          fetchServerVideos();
        }
      } else {
        let errMessage = 'Upload failed.';
        try {
          const res = JSON.parse(xhr.responseText);
          errMessage = res.error || errMessage;
        } catch {}
        setUploadError(errMessage);
      }
    };

    xhr.onerror = () => {
      setUploading(false);
      setUploadError('Network error occurred during video upload.');
    };

    xhr.open('POST', `${API_BASE_URL}/external-videos/upload`, true);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.send(formData);
  };

  const cancelUpload = () => {
    if (xhrRef.current) {
      xhrRef.current.abort();
      setUploading(false);
      setUploadError('Upload cancelled.');
    }
  };

  // Jellyfin nav helpers
  const handleSeriesClick = (series) => {
    setJfCurrentSeries({ id: series.id, name: series.name });
    setJfCurrentSeason(null);
    fetchJellyfinItems('', 'Seasons', series.id);
  };

  const handleSeasonClick = (season) => {
    setJfCurrentSeason({ id: season.id, name: season.name });
    fetchJellyfinItems('', 'Episodes', jfCurrentSeries.id, season.id);
  };

  const handleFolderClick = (folder) => {
    const newStack = [...jfFolderStack, { id: folder.id, name: folder.name }];
    setJfFolderStack(newStack);
    fetchJellyfinItems('', jfSelectedType, folder.id);
  };

  const handleBackFolder = () => {
    const newStack = [...jfFolderStack];
    newStack.pop();
    setJfFolderStack(newStack);
    const parentId = newStack.length > 0 ? newStack[newStack.length - 1].id : '';
    fetchJellyfinItems(jfSearchTerm, jfSelectedType, parentId);
  };

  const handleBackToSeasons = () => {
    setJfCurrentSeason(null);
    if (jfCurrentSeries) fetchJellyfinItems('', 'Seasons', jfCurrentSeries.id);
  };

  const handleBackToSeriesList = () => {
    setJfCurrentSeries(null);
    setJfCurrentSeason(null);
    setJfFolderStack([]);
    fetchJellyfinItems(jfSearchTerm, jfSelectedType);
  };

  const filteredServerVideos = videos.filter(v =>
    v.title.toLowerCase().includes(serverSearchQuery.toLowerCase()) ||
    v.filename.toLowerCase().includes(serverSearchQuery.toLowerCase())
  );

  const sourceHeaderMeta = {
    youtube: { title: 'YouTube Link', desc: 'Paste a YouTube or supported video link to load in SyncPLay' },
    server: { title: 'Server Folder', desc: 'Browse or upload video files stored on the server' },
    jellyfin: { title: 'Jellyfin Library', desc: 'Browse movies and series from your connected Jellyfin server' }
  }[activeSource];

  return (
    <div
      className="video-source-modal-overlay animate-fade-in"
      onClick={onClose}
    >
      <div
        className="video-source-modal-shell"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="video-source-modal-header">
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {sourceHeaderMeta.title}
            </h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
              {sourceHeaderMeta.desc}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Main Split Body: Left Source Sidebar + Right Content */}
        <div className="video-source-modal-body">
          {/* Left Sidebar: 3 Video Source Options */}
          <div className="video-source-modal-sidebar">
            <div className="video-source-sidebar-label">Sources</div>

            <button
              type="button"
              className={`video-source-nav-item ${activeSource === 'youtube' ? 'active' : ''} ${!canUseYoutube ? 'disabled' : ''}`}
              onClick={() => setActiveSource('youtube')}
            >
              <Link2 size={18} />
              <div className="video-source-nav-text">
                <span className="video-source-nav-title">YouTube</span>
                <span className="video-source-nav-sub">{canUseYoutube ? 'Paste video link' : 'Disabled'}</span>
              </div>
              {!canUseYoutube && <Lock size={13} style={{ marginLeft: 'auto', opacity: 0.6 }} />}
            </button>

            <button
              type="button"
              className={`video-source-nav-item ${activeSource === 'server' ? 'active' : ''} ${!canUseServer ? 'disabled' : ''}`}
              onClick={() => setActiveSource('server')}
            >
              <Folder size={18} />
              <div className="video-source-nav-text">
                <span className="video-source-nav-title">Server Folder</span>
                <span className="video-source-nav-sub">
                  {canUseServer ? 'Uploaded videos' : externalVideosStatus?.globalEnabled === false ? 'Disabled' : 'Not enabled'}
                </span>
              </div>
              {!canUseServer && <Lock size={13} style={{ marginLeft: 'auto', opacity: 0.6 }} />}
            </button>

            <button
              type="button"
              className={`video-source-nav-item ${activeSource === 'jellyfin' ? 'active' : ''} ${!canUseJellyfin ? 'disabled' : ''}`}
              onClick={() => setActiveSource('jellyfin')}
            >
              <JellyfinLogo size={18} />
              <div className="video-source-nav-text">
                <span className="video-source-nav-title">Jellyfin</span>
                <span className="video-source-nav-sub">{canUseJellyfin ? 'Media library' : 'Unavailable'}</span>
              </div>
              {!canUseJellyfin && <Lock size={13} style={{ marginLeft: 'auto', opacity: 0.6 }} />}
            </button>
          </div>

          {/* Right Source Content Area */}
          <div className="video-source-modal-main">
            {/* 1. YOUTUBE SOURCE */}
            {activeSource === 'youtube' && (
              !canUseYoutube ? (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', textAlign: 'center', gap: '12px' }}>
                  <Lock size={36} style={{ color: 'var(--text-muted)' }} />
                  <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    YouTube Video Download Disabled
                  </h4>
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '380px', lineHeight: '1.5' }}>
                    YouTube and external link video downloads are currently disabled in Alaap Control Center.
                  </p>
                </div>
              ) : (
              <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '580px', width: '100%', margin: 'auto 0' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                    Video URL
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="search"
                      inputMode="url"
                      enterKeyHint="go"
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      data-form-type="other"
                      data-lpignore="true"
                      data-1p-ignore="true"
                      placeholder={
                        isDownloadingVideo
                          ? (downloadingUser ? `Downloading by ${downloadingUser}... Please wait` : 'Downloading video... Please wait')
                          : 'Paste YouTube or video link...'
                      }
                      disabled={isDownloadingVideo}
                      className="input-field"
                      style={{
                        flex: 1,
                        fontSize: '14px',
                        padding: '10px 14px',
                        opacity: isDownloadingVideo ? 0.6 : 1,
                        borderColor: ytError ? 'var(--accent-rose)' : undefined
                      }}
                      value={syncPlayInputUrl}
                      onChange={(e) => {
                        setSyncPlayInputUrl(e.target.value);
                        if (ytError) setYtError('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleYoutubeSubmit();
                      }}
                      autoFocus={typeof window !== 'undefined' && !window.matchMedia('(max-width: 768px), (pointer: coarse)').matches}
                    />
                    <button
                      type="button"
                      disabled={isDownloadingVideo}
                      className="btn btn-primary"
                      onClick={handleYoutubeSubmit}
                      style={{ whiteSpace: 'nowrap', opacity: isDownloadingVideo ? 0.5 : 1 }}
                    >
                      <span>Load</span>
                      <ArrowRight size={16} />
                    </button>
                  </div>
                  {ytError && (
                    <div style={{
                      marginTop: '4px',
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(229, 72, 77, 0.12)',
                      border: '1px solid rgba(229, 72, 77, 0.35)',
                      color: 'var(--accent-rose)',
                      fontSize: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}>
                      <AlertCircle size={15} style={{ flexShrink: 0 }} />
                      <span>{ytError}</span>
                    </div>
                  )}
                </div>

                {isDownloadingVideo && (
                  <div style={{
                    padding: '12px 16px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--glass-border-strong)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '13px',
                    color: 'var(--text-secondary)'
                  }}>
                    <Loader2 size={16} className="animate-spin" style={{ color: 'var(--primary-light)', flexShrink: 0 }} />
                    <span>A video download is currently in progress. Please wait for it to finish before loading another link.</span>
                  </div>
                )}

                <div style={{
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--glass-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Supported Links
                  </div>
                  <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                    Paste any YouTube watch URL, shortened youtu.be link, or direct video stream URL. Playback stays synced for everyone in this chat.
                  </p>
                </div>
              </div>
              )
            )}

            {/* 2. SERVER FOLDER SOURCE */}
            {activeSource === 'server' && (
              !canUseServer ? (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', textAlign: 'center', gap: '12px' }}>
                  <Lock size={36} style={{ color: 'var(--text-muted)' }} />
                  <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Server Folder Disabled
                  </h4>
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '380px', lineHeight: '1.5' }}>
                    {externalVideosStatus?.globalEnabled === false
                      ? 'Server folder access is currently disabled in Alaap Control Center.'
                      : 'Server videos are not enabled for your account. Contact a system administrator to grant access.'}
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                  {/* Sub-tabs */}
                  <div style={{
                    display: 'flex',
                    borderBottom: '1px solid var(--glass-border)',
                    padding: '0 24px',
                    gap: '20px',
                    background: 'var(--bg-primary)',
                    flexShrink: 0
                  }}>
                    <button
                      type="button"
                      onClick={() => setServerSubTab('library')}
                      style={{
                        padding: '12px 4px',
                        fontSize: '13px',
                        fontWeight: serverSubTab === 'library' ? 600 : 500,
                        color: serverSubTab === 'library' ? 'var(--primary-light)' : 'var(--text-secondary)',
                        borderBottom: serverSubTab === 'library' ? '2px solid var(--primary)' : '2px solid transparent',
                        background: 'none',
                        borderTop: 'none',
                        borderLeft: 'none',
                        borderRight: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      <FileVideo size={16} />
                      <span>Video Library ({videos.length})</span>
                    </button>

                    {canUpload && (
                      <button
                        type="button"
                        onClick={() => setServerSubTab('upload')}
                        style={{
                          padding: '12px 4px',
                          fontSize: '13px',
                          fontWeight: serverSubTab === 'upload' ? 600 : 500,
                          color: serverSubTab === 'upload' ? 'var(--primary-light)' : 'var(--text-secondary)',
                          borderBottom: serverSubTab === 'upload' ? '2px solid var(--primary)' : '2px solid transparent',
                          background: 'none',
                          borderTop: 'none',
                          borderLeft: 'none',
                          borderRight: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px'
                        }}
                      >
                        <Upload size={16} />
                        <span>Upload Video</span>
                      </button>
                    )}
                  </div>

                  {/* Sub-tab Body */}
                  <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {serverSubTab === 'library' && (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div style={{ position: 'relative', flex: 1 }}>
                            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            <input
                              type="search"
                              inputMode="search"
                              enterKeyHint="search"
                              autoComplete="off"
                              autoCorrect="off"
                              autoCapitalize="none"
                              spellCheck={false}
                              data-form-type="other"
                              data-lpignore="true"
                              data-1p-ignore="true"
                              placeholder="Search server videos..."
                              value={serverSearchQuery}
                              onChange={(e) => setServerSearchQuery(e.target.value)}
                              className="input-field"
                              style={{ padding: '8px 36px 8px 36px', fontSize: '13px' }}
                            />
                            {serverSearchQuery && (
                              <button
                                type="button"
                                onClick={() => setServerSearchQuery('')}
                                style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                              >
                                <X size={14} />
                              </button>
                            )}
                          </div>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={fetchServerVideos}>
                            <RefreshCw size={14} className={serverLoading ? 'animate-spin' : ''} />
                            <span>Refresh</span>
                          </button>
                        </div>

                        {serverError && (
                          <div style={{ padding: '12px 16px', borderRadius: 'var(--radius-md)', background: 'rgba(229, 72, 77, 0.12)', border: '1px solid rgba(229, 72, 77, 0.3)', color: 'var(--accent-rose)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <AlertCircle size={16} />
                            <span>{serverError}</span>
                          </div>
                        )}

                        {serverLoading ? (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 20px', gap: '12px', color: 'var(--text-secondary)' }}>
                            <Loader2 size={28} className="animate-spin" style={{ color: 'var(--primary-light)' }} />
                            <span style={{ fontSize: '13px' }}>Scanning server video folder...</span>
                          </div>
                        ) : filteredServerVideos.length === 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 20px', border: '1px dashed var(--glass-border-strong)', borderRadius: 'var(--radius-md)', textAlign: 'center', background: 'var(--bg-primary)' }}>
                            <Film size={28} style={{ color: 'var(--text-muted)', marginBottom: '12px' }} />
                            <h4 style={{ margin: '0 0 6px 0', fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>No video files found</h4>
                            <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '340px' }}>
                              {serverSearchQuery ? 'No videos match your search.' : 'Upload a video or place files inside /backend/uploads/external/ on the server.'}
                            </p>
                            {canUpload && (
                              <button type="button" className="btn btn-primary btn-sm" onClick={() => setServerSubTab('upload')}>
                                <Upload size={14} />
                                <span>Upload Video</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '12px' }}>
                            {filteredServerVideos.map((vid) => (
                              <div
                                key={vid.filename}
                                style={{
                                  padding: '14px',
                                  borderRadius: 'var(--radius-md)',
                                  background: 'var(--bg-tertiary)',
                                  border: '1px solid var(--glass-border)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'space-between',
                                  gap: '12px'
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                                  <div style={{ width: '36px', height: '36px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-primary)', border: '1px solid var(--glass-border)', color: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <Film size={18} />
                                  </div>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <h4 style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={vid.title}>
                                      {vid.title}
                                    </h4>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px', fontSize: '11px', color: 'var(--text-muted)' }}>
                                      <User size={11} />
                                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{vid.uploadedByName || 'Server Admin'}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                                      <span style={{ padding: '2px 6px', fontSize: '10px', fontWeight: 600, textTransform: 'uppercase', borderRadius: '4px', background: 'var(--bg-primary)', color: 'var(--text-secondary)', border: '1px solid var(--glass-border)' }}>
                                        {vid.filename.split('.').pop()}
                                      </span>
                                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{vid.formattedSize}</span>
                                      {formatDurationBadge(vid.durationSec) && (
                                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                                          • {formatDurationBadge(vid.durationSec)}
                                        </span>
                                      )}
                                      {vid.isPrivate && (
                                        <span style={{ padding: '2px 6px', fontSize: '10px', fontWeight: 600, borderRadius: '4px', background: 'var(--bg-primary)', color: 'var(--primary-light)', border: '1px solid var(--glass-border)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                          <Lock size={9} /> Private
                                        </span>
                                      )}
                                      {vid.deletionRequested && (
                                        <span style={{ padding: '2px 6px', fontSize: '10px', fontWeight: 600, borderRadius: '4px', background: 'rgba(229, 72, 77, 0.14)', color: 'var(--accent-rose)' }}>
                                          Pending Delete
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={vid.deletionRequested || requestingDelete[vid.filename]}
                                    onClick={() => handleRequestDelete(vid)}
                                    title={vid.deletionRequested ? 'Deletion request pending' : 'Request video deletion'}
                                    className="icon-btn"
                                    style={{ width: '30px', height: '30px', flexShrink: 0, color: vid.deletionRequested ? 'var(--accent-rose)' : 'var(--text-muted)' }}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  style={{ width: '100%' }}
                                  onClick={() => {
                                    onSelectExternalVideo(vid.url, vid.title, vid.durationSec);
                                    onClose();
                                  }}
                                >
                                  <Play size={14} fill="currentColor" />
                                  <span>Play in SyncPLay</span>
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}

                    {serverSubTab === 'upload' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div style={{ border: '1px dashed var(--glass-border-strong)', borderRadius: 'var(--radius-md)', padding: '28px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', background: 'var(--bg-primary)' }}>
                          <Upload size={28} style={{ color: 'var(--primary-light)' }} />
                          <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>Select Video File</h4>
                          <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)', maxWidth: '380px' }}>
                            Uploaded videos are saved to the server folder and available to play in SyncPLay.
                          </p>
                          <input
                            type="file"
                            accept="video/*,.mp4,.mkv,.webm,.mov,.avi,.m4v"
                            onChange={handleFileChange}
                            disabled={uploading}
                            style={{ display: 'none' }}
                            id="unified-external-video-file-input"
                          />
                          <label htmlFor="unified-external-video-file-input" className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                            <FileVideo size={15} />
                            <span>Choose Video File</span>
                          </label>

                          {selectedFile && (
                            <div style={{ marginTop: '8px', padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', gap: '10px', textAlign: 'left', width: '100%', maxWidth: '380px' }}>
                              <Film size={18} style={{ color: 'var(--primary-light)', flexShrink: 0 }} />
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <p style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{selectedFile.name}</p>
                                <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: 'var(--text-muted)' }}>{formatBytes(selectedFile.size)}</p>
                              </div>
                            </div>
                          )}

                          <label style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '10px',
                            background: 'var(--bg-tertiary)',
                            padding: '12px 14px',
                            borderRadius: 'var(--radius-sm)',
                            border: isPrivateUpload ? '1px solid var(--primary)' : '1px solid var(--glass-border)',
                            width: '100%',
                            maxWidth: '380px',
                            textAlign: 'left',
                            cursor: 'pointer'
                          }}>
                            <input
                              type="checkbox"
                              checked={isPrivateUpload}
                              onChange={(e) => setIsPrivateUpload(e.target.checked)}
                              disabled={uploading}
                              style={{ width: '16px', height: '16px', marginTop: '2px', accentColor: 'var(--primary)' }}
                            />
                            <span style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Lock size={13} style={{ color: 'var(--primary-light)' }} /> Private Video (This Chat Only)
                              </span>
                              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                Only members of this chat can see and play this file.
                              </span>
                            </span>
                          </label>
                        </div>

                        {uploadError && (
                          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(229, 72, 77, 0.12)', border: '1px solid rgba(229, 72, 77, 0.3)', color: 'var(--accent-rose)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <AlertCircle size={15} />
                            <span>{uploadError}</span>
                          </div>
                        )}
                        {uploadSuccess && (
                          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(76, 195, 138, 0.12)', border: '1px solid rgba(76, 195, 138, 0.3)', color: 'var(--accent-emerald)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <CheckCircle2 size={15} />
                            <span>{uploadSuccess}</span>
                          </div>
                        )}

                        {uploading && (
                          <div style={{ padding: '14px', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)', border: '1px solid var(--glass-border-strong)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                              <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Loader2 size={15} className="animate-spin" style={{ color: 'var(--primary-light)' }} />
                                Uploading... {uploadProgress}%
                              </span>
                              <span style={{ color: 'var(--text-secondary)', fontFamily: 'monospace', fontSize: '12px' }}>{uploadedSizeStr} / {totalSizeStr}</span>
                            </div>
                            <div style={{ width: '100%', background: 'var(--bg-primary)', borderRadius: '999px', height: '8px', overflow: 'hidden' }}>
                              <div style={{ width: `${uploadProgress}%`, height: '100%', background: 'var(--primary)', transition: 'width 0.2s' }} />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-secondary)' }}>
                              <span>Speed: {uploadSpeed}</span>
                              <span>ETA: {uploadEta}</span>
                              <button type="button" onClick={cancelUpload} style={{ background: 'none', border: 'none', color: 'var(--accent-rose)', fontWeight: 600, cursor: 'pointer' }}>
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}

                        {!uploading && (
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setServerSubTab('library')}>
                              Cancel
                            </button>
                            <button type="button" className="btn btn-primary btn-sm" disabled={!selectedFile} onClick={handleUploadSubmit}>
                              <Upload size={14} />
                              <span>Upload to Server</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}

            {/* 3. JELLYFIN SOURCE */}
            {activeSource === 'jellyfin' && (
              !canUseJellyfin ? (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', textAlign: 'center', gap: '12px' }}>
                  <Lock size={36} style={{ color: 'var(--text-muted)' }} />
                  <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Jellyfin Unavailable
                  </h4>
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '380px', lineHeight: '1.5' }}>
                    {!jellyfinStatus?.configured
                      ? 'Jellyfin server address is not configured yet in Alaap Control Center.'
                      : !jellyfinStatus?.globalEnabled
                        ? 'Jellyfin integration is currently disabled by the system administrator.'
                        : 'Jellyfin access is not enabled for your account. Contact an administrator.'}
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                  {/* Search / Breadcrumb bar */}
                  <div style={{ padding: '14px 24px', borderBottom: '1px solid var(--glass-border)', background: 'var(--bg-primary)', flexShrink: 0 }}>
                    {jfFolderStack.length > 0 ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={handleBackFolder}>
                          <ArrowLeft size={14} />
                          <span>Back</span>
                        </button>
                        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {jfFolderStack[jfFolderStack.length - 1].name}
                        </span>
                      </div>
                    ) : jfCurrentSeason ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={handleBackToSeasons}>
                          <ArrowLeft size={14} />
                          <span>Back to Seasons</span>
                        </button>
                        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {jfCurrentSeries?.name} / <span style={{ color: 'var(--primary-light)' }}>{jfCurrentSeason.name}</span>
                        </span>
                      </div>
                    ) : jfCurrentSeries ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={handleBackToSeriesList}>
                          <ArrowLeft size={14} />
                          <span>Back to Series</span>
                        </button>
                        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {jfCurrentSeries.name}
                        </span>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <div style={{ position: 'relative', flex: 1, minWidth: '180px' }}>
                          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                          <input
                            type="text"
                            placeholder="Search movies, series, or episodes..."
                            value={jfSearchTerm}
                            onChange={(e) => setJfSearchTerm(e.target.value)}
                            className="input-field"
                            style={{ padding: '8px 34px 8px 36px', fontSize: '13px' }}
                          />
                          {jfSearchTerm && (
                            <button
                              type="button"
                              onClick={() => setJfSearchTerm('')}
                              style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                        <select
                          value={jfSelectedType}
                          onChange={(e) => {
                            setJfSelectedType(e.target.value);
                            setJfCurrentSeries(null);
                          }}
                          style={{
                            background: 'var(--bg-tertiary)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--glass-border-strong)',
                            borderRadius: 'var(--radius-sm)',
                            padding: '8px 12px',
                            fontSize: '13px',
                            fontWeight: 500,
                            outline: 'none',
                            cursor: 'pointer'
                          }}
                        >
                          <option value="All">All Media</option>
                          <option value="Movie">Movies</option>
                          <option value="Series">Series</option>
                          {jfLibraries
                            .filter(lib => {
                              const name = (lib.name || '').toLowerCase().trim();
                              return !['movie', 'movies', 'series', 'tvshows', 'tv series', 'tv show', 'tv shows', 'shows', 'tv'].includes(name);
                            })
                            .map(lib => (
                              <option key={lib.id} value={lib.id}>{lib.name}</option>
                            ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Media Grid */}
                  <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
                    {jfNotConfigured ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 20px', textAlign: 'center', color: 'var(--text-secondary)', gap: '10px' }}>
                        <AlertCircle size={36} style={{ color: 'var(--accent-amber)' }} />
                        <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '15px' }}>Jellyfin Not Configured</h4>
                        <p style={{ margin: 0, fontSize: '13px', maxWidth: '380px' }}>Configure your Jellyfin Server URL and credentials inside Alaap Control Center.</p>
                      </div>
                    ) : jfLoading ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 20px', gap: '12px', color: 'var(--text-secondary)' }}>
                        <Loader2 size={28} className="animate-spin" style={{ color: 'var(--primary-light)' }} />
                        <span style={{ fontSize: '13px' }}>Fetching Jellyfin media...</span>
                      </div>
                    ) : jfError ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 20px', textAlign: 'center', color: 'var(--accent-rose)', gap: '10px' }}>
                        <AlertCircle size={32} />
                        <h4 style={{ margin: 0, fontSize: '15px' }}>Error Loading Jellyfin Library</h4>
                        <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>{jfError}</p>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => fetchJellyfinItems(jfSearchTerm, jfSelectedType, jfCurrentSeries?.id)}>
                          Try Again
                        </button>
                      </div>
                    ) : jfItems.length === 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 20px', textAlign: 'center', color: 'var(--text-muted)', gap: '10px' }}>
                        <Film size={32} style={{ opacity: 0.4 }} />
                        <span style={{ fontSize: '13px' }}>{jfSearchTerm ? `No items matching "${jfSearchTerm}"` : 'No media items found.'}</span>
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))', gap: '16px' }}>
                        {jfItems.map(item => {
                          const isSeries = item.type === 'Series';
                          const isSeason = item.type === 'Season';
                          const isFolder = item.isFolder || item.type === 'Folder' || item.type === 'CollectionFolder' || item.type === 'UserView';

                          return (
                            <div
                              key={item.id}
                              onClick={() => {
                                if (isFolder) handleFolderClick(item);
                                else if (isSeries) handleSeriesClick(item);
                                else if (isSeason) handleSeasonClick(item);
                                else {
                                  const streamUrl = item.streamUrl || `/api/jellyfin/stream/${item.id}`;
                                  onSelectJellyfinVideo(streamUrl, item.name, item.durationSec);
                                  onClose();
                                }
                              }}
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                borderRadius: 'var(--radius-md)',
                                overflow: 'hidden',
                                background: 'var(--bg-tertiary)',
                                border: '1px solid var(--glass-border)',
                                cursor: 'pointer',
                                transition: 'border-color var(--transition-fast), background-color var(--transition-fast)'
                              }}
                              onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--primary)'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--glass-border)'; }}
                            >
                              <div style={{ position: 'relative', width: '100%', aspectRatio: '2/3', background: 'var(--bg-primary)', overflow: 'hidden' }}>
                                {item.imageUrl ? (
                                  <img
                                    src={item.imageUrl.startsWith('http') ? item.imageUrl : `${API_BASE_URL.replace(/\/api\/?$/, '')}${item.imageUrl}`}
                                    alt={item.name}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                  />
                                ) : (
                                  <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', gap: '8px', padding: '8px', textAlign: 'center' }}>
                                    {isSeason ? <Tv size={28} /> : isSeries ? <Clapperboard size={28} /> : <Film size={28} />}
                                    <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-secondary)' }}>{item.name}</span>
                                  </div>
                                )}
                                <span style={{
                                  position: 'absolute',
                                  top: '6px',
                                  right: '6px',
                                  background: 'rgba(15, 15, 16, 0.85)',
                                  border: '1px solid var(--glass-border-strong)',
                                  color: 'var(--text-primary)',
                                  fontSize: '10px',
                                  fontWeight: 600,
                                  padding: '2px 6px',
                                  borderRadius: '4px'
                                }}>
                                  {isSeason ? 'Season' : item.type}
                                </span>
                              </div>
                              <div style={{ padding: '10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={item.name}>
                                  {item.name}
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: 'var(--text-muted)' }}>
                                  <span>{item.year || ''}</span>
                                  <span style={{ color: 'var(--primary-light)', fontWeight: 500 }}>
                                    {isSeries ? 'Seasons' : isSeason ? 'Episodes' : isFolder ? 'Open' : 'Play'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default VideoSourceModal;
