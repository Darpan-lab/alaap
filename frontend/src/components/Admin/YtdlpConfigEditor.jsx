import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { FileCode, Save, Loader2, Check, AlertCircle, AlignLeft } from 'lucide-react';
import { API_BASE_URL } from '../../config';
import { formatBDMessageTime } from '../../utils/dateUtils';

export function YtdlpConfigEditor({ token, socket }) {
  const [content, setContent] = useState('');
  const [savedContent, setSavedContent] = useState('');
  const [filename, setFilename] = useState('ytdlp-config.json');
  const [lastModified, setLastModified] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [saveError, setSaveError] = useState('');
  const [externalNotice, setExternalNotice] = useState(false);

  const textareaRef = useRef(null);
  const gutterRef = useRef(null);
  const isDirtyRef = useRef(false);

  const isDirty = content !== savedContent;
  isDirtyRef.current = isDirty;

  const jsonValidation = useMemo(() => {
    if (!content.trim()) {
      return { valid: false, error: 'Configuration cannot be empty.' };
    }
    try {
      const parsed = JSON.parse(content);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { valid: false, error: 'Root value must be a JSON object.' };
      }
      return { valid: true, error: null };
    } catch (err) {
      return { valid: false, error: err.message };
    }
  }, [content]);

  const lineCount = useMemo(() => {
    return Math.max(1, content.split('\n').length);
  }, [content]);

  const fetchConfig = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setSaveError('');
    setExternalNotice(false);
    try {
      const response = await fetch(`${API_BASE_URL}/admin/ytdlp-config`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setContent(data.content || '');
        setSavedContent(data.content || '');
        if (data.filename) setFilename(data.filename);
        setLastModified(data.lastModified || null);
      } else {
        setSaveError(data.error || 'Failed to load ytdlp-config.json.');
      }
    } catch (err) {
      console.error('Load yt-dlp config error:', err);
      setSaveError('Network error while loading ytdlp-config.json.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
      return '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    if (!socket) return;
    const handleRemoteUpdate = () => {
      if (!isDirtyRef.current) {
        fetchConfig(true);
      } else {
        setExternalNotice(true);
      }
    };
    socket.on('ytdlp_config_updated', handleRemoteUpdate);
    return () => socket.off('ytdlp_config_updated', handleRemoteUpdate);
  }, [socket, fetchConfig]);

  const handleSave = useCallback(async () => {
    if (saving || !jsonValidation.valid) return;
    setSaving(true);
    setSaveError('');
    setSaveSuccess('');
    try {
      const response = await fetch(`${API_BASE_URL}/admin/ytdlp-config`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ content })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setContent(data.content);
        setSavedContent(data.content);
        setLastModified(data.lastModified || null);
        setExternalNotice(false);
        setSaveSuccess(data.message || 'ytdlp-config.json saved successfully.');
        setTimeout(() => setSaveSuccess(''), 4000);
      } else {
        setSaveError(data.error || 'Failed to save ytdlp-config.json.');
      }
    } catch (err) {
      console.error('Save yt-dlp config error:', err);
      setSaveError('Network error while saving ytdlp-config.json.');
    } finally {
      setSaving(false);
    }
  }, [saving, jsonValidation.valid, token, content]);

  const handleFormatJson = () => {
    setSaveError('');
    try {
      const parsed = JSON.parse(content);
      setContent(JSON.stringify(parsed, null, 2) + '\n');
    } catch (err) {
      setSaveError(`Cannot format invalid JSON: ${err.message}`);
    }
  };

  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (isDirty && jsonValidation.valid && !saving) {
        handleSave();
      }
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const el = textareaRef.current;
      if (!el) return;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const updated = content.substring(0, start) + '  ' + content.substring(end);
      setContent(updated);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  };

  const handleScrollSync = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  return (
    <div className="admin-ytdlp-config-view animate-fade-in">
      <div className="admin-card glass-panel ytdlp-config-card">
        <div className="ytdlp-config-header">
          <div className="ytdlp-config-title-block">
            <h3>
              <FileCode size={20} style={{ color: 'var(--primary-light)' }} />
              <span>{filename}</span>
              <span
                className={`ytdlp-status-pill ${
                  !jsonValidation.valid ? 'invalid' : isDirty ? 'dirty' : 'saved'
                }`}
              >
                {!jsonValidation.valid ? 'Invalid JSON' : isDirty ? 'Unsaved Changes' : 'Saved'}
              </span>
            </h3>
            <p className="ytdlp-config-subtitle">
              Edit backend yt-dlp binary, default download flags, and per-domain rules. Use <code>{'{cookies}'}</code> with <code>--cookies</code> to inject the active user's cookies (falling back to Root cookies).
              {lastModified && (
                <span className="ytdlp-last-modified">
                  {' '}Last saved: {formatBDMessageTime(lastModified)}
                </span>
              )}
            </p>
          </div>

          <div className="ytdlp-config-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleFormatJson}
              disabled={loading || !jsonValidation.valid}
              title="Pretty-print JSON with 2-space indentation"
            >
              <AlignLeft size={14} />
              <span>Format</span>
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSave}
              disabled={loading || saving || !isDirty || !jsonValidation.valid}
              title="Save (Ctrl+S / Cmd+S)"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </button>
          </div>
        </div>

        {externalNotice && (
          <div className="admin-alert error ytdlp-alert-row">
            <span>This file was updated in another session while you had unsaved changes.</span>
          </div>
        )}

        {saveSuccess && (
          <div className="admin-alert success ytdlp-alert-row">
            <Check size={15} />
            <span>{saveSuccess}</span>
          </div>
        )}

        {saveError && (
          <div className="admin-alert error ytdlp-alert-row">
            <AlertCircle size={15} />
            <span>{saveError}</span>
          </div>
        )}

        {loading ? (
          <div className="ytdlp-config-loading">
            <Loader2 className="animate-spin" size={20} />
            <span>Loading {filename}...</span>
          </div>
        ) : (
          <div className="ytdlp-editor-shell">
            <div className="ytdlp-editor-body">
              <div className="ytdlp-line-gutter" ref={gutterRef} aria-hidden="true">
                {Array.from({ length: lineCount }, (_, idx) => (
                  <div key={idx} className="ytdlp-line-num">
                    {idx + 1}
                  </div>
                ))}
              </div>
              <textarea
                ref={textareaRef}
                className="ytdlp-code-textarea"
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  if (saveError) setSaveError('');
                }}
                onKeyDown={handleKeyDown}
                onScroll={handleScrollSync}
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                aria-label="ytdlp-config.json editor"
              />
            </div>

            <div className="ytdlp-editor-statusbar">
              <div className="ytdlp-statusbar-left">
                {jsonValidation.valid ? (
                  <span className="ytdlp-syntax-ok">
                    <Check size={13} />
                    <span>Valid JSON</span>
                  </span>
                ) : (
                  <span className="ytdlp-syntax-err">
                    <AlertCircle size={13} />
                    <span>{jsonValidation.error}</span>
                  </span>
                )}
              </div>
              <div className="ytdlp-statusbar-right">
                <span>{lineCount} lines</span>
                <span>{content.length} chars</span>
                <span>Tab: 2 spaces · Ctrl/⌘+S: Save</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default YtdlpConfigEditor;
