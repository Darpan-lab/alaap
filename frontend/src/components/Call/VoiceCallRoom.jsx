import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  LiveKitRoom, 
  RoomAudioRenderer, 
  useParticipants, 
  useLocalParticipant,
  useIsSpeaking,
  useMediaDeviceSelect
} from '@livekit/components-react';
import { Mic, MicOff, Phone, Minimize2, Maximize2, Users, Volume2, AlertCircle, AlertTriangle, ChevronUp, Check } from 'lucide-react';

function CallControls({ onLeave, isMinimized, setIsMinimized, micError, setMicError, isMini, isMobileCompact = false, disabledMic = false }) {
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant();
  const { devices, activeDeviceId, setActiveMediaDevice } = useMediaDeviceSelect({ kind: 'audioinput' });
  const [showDeviceMenu, setShowDeviceMenu] = useState(false);
  const deviceMenuRef = React.useRef(null);

  // Close menu on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (deviceMenuRef.current && !deviceMenuRef.current.contains(event.target)) {
        setShowDeviceMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleMic = async () => {
    if (localParticipant) {
      try {
        await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
        setMicError(false);
      } catch (err) {
        console.error('Failed to toggle mic:', err);
        setMicError(true);
      }
    }
  };

  const btnSize = isMobileCompact ? '36px' : isMinimized ? '36px' : '48px';
  const iconSize = isMobileCompact ? 16 : isMinimized ? 18 : 22;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: isMobileCompact ? '4px' : '12px'
    }}>
      {micError && !isMobileCompact && !disabledMic && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          backgroundColor: 'rgba(239, 68, 68, 0.2)',
          color: '#f87171',
          padding: '6px 12px',
          borderRadius: '8px',
          fontSize: '12px',
          fontWeight: '500'
        }}>
          <AlertCircle size={14} />
          <span>Microphone access blocked. Click mic to retry.</span>
        </div>
      )}

      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: isMobileCompact ? '10px' : '16px',
        marginTop: isMinimized ? '0' : '8px'
      }}>
        <div ref={deviceMenuRef} style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: disabledMic ? '#232325' : isMicrophoneEnabled ? '#0d9488' : '#e11d48',
            border: disabledMic ? '1px solid rgba(237, 237, 237, 0.12)' : isMicrophoneEnabled ? '1px solid #0d9488' : '1px solid #e11d48',
            borderRadius: '24px',
            opacity: disabledMic ? 0.55 : 1,
            transition: 'all 0.2s',
            boxShadow: 'none'
          }}>
            <button
              type="button"
              onClick={disabledMic ? undefined : toggleMic}
              disabled={disabledMic}
              style={{
                width: btnSize,
                height: btnSize,
                borderRadius: '50%',
                backgroundColor: 'transparent',
                border: 'none',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: disabledMic ? 'not-allowed' : 'pointer',
              }}
              title={disabledMic ? 'Voice room unavailable' : isMicrophoneEnabled ? 'Mute Microphone' : 'Unmute Microphone'}
            >
              {!disabledMic && isMicrophoneEnabled ? <Mic size={iconSize} /> : <MicOff size={iconSize} />}
            </button>
            {!isMinimized && !disabledMic && (
              <>
                <div style={{ width: '1px', height: '24px', backgroundColor: 'rgba(45, 212, 191, 0.25)' }} />
                <button
                  type="button"
                  onClick={() => setShowDeviceMenu(!showDeviceMenu)}
                  style={{
                    width: '32px',
                    height: btnSize,
                    borderTopRightRadius: '24px',
                    borderBottomRightRadius: '24px',
                    backgroundColor: 'transparent',
                    border: 'none',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                  title="Select Microphone"
                >
                  <ChevronUp size={16} />
                </button>
              </>
            )}
          </div>

          {showDeviceMenu && (
            <div className="animate-fade-in" style={{
              position: 'absolute',
              bottom: '100%',
              left: '50%',
              transform: 'translateX(-50%)',
              marginBottom: '12px',
              backgroundColor: '#141415',
              border: '1px solid rgba(237, 237, 237, 0.08)',
              borderRadius: '14px',
              padding: '8px',
              width: 'max-content',
              maxWidth: '280px',
              boxShadow: 'none',
              zIndex: 100,
              display: 'flex',
              flexDirection: 'column',
              gap: '4px'
            }}>
              <div style={{ padding: '4px 8px', fontSize: '11px', fontWeight: '600', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Microphones
              </div>
              {devices.length === 0 ? (
                <div style={{ padding: '8px', fontSize: '13px', color: '#94a3b8' }}>No microphones found</div>
              ) : (
                devices.map(device => (
                  <button
                    type="button"
                    key={device.deviceId}
                    onClick={() => {
                      setActiveMediaDevice(device.deviceId);
                      setShowDeviceMenu(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      backgroundColor: 'transparent',
                      border: 'none',
                      color: '#ffffff',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '13px',
                      textAlign: 'left',
                      width: '100%'
                    }}
                    onMouseEnter={(e) => e.target.style.backgroundColor = '#232325'}
                    onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                  >
                    <div style={{ width: '16px', flexShrink: 0, display: 'flex', justifyContent: 'center' }}>
                      {activeDeviceId === device.deviceId && <Check size={14} color="#2dd4bf" />}
                    </div>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {device.label || 'Default Microphone'}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {!isMini && (
          <>
            <button
              type="button"
              onClick={onLeave}
              style={{
                width: btnSize,
                height: btnSize,
                borderRadius: '50%',
                backgroundColor: '#e11d48',
                border: '1px solid #e11d48',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: 'none',
                transition: 'all 0.2s'
              }}
              title="Leave Voice Call"
            >
              <Phone size={iconSize} style={{ transform: 'rotate(135deg)' }} />
            </button>

            <button
              type="button"
              onClick={() => setIsMinimized(!isMinimized)}
              style={{
                width: btnSize,
                height: btnSize,
                borderRadius: '50%',
                backgroundColor: '#19191b',
                border: '1px solid rgba(237, 237, 237, 0.08)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              title={isMinimized ? "Expand Controls" : "Minimize"}
            >
              {isMinimized ? <Maximize2 size={iconSize} /> : <Minimize2 size={iconSize} />}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function ParticipantCard({ participant, isLocal = false }) {
  const isSpeaking = useIsSpeaking(participant);
  let metadata = {};
  try {
    if (participant.metadata) metadata = JSON.parse(participant.metadata);
  } catch (e) {}

  const displayName = participant.name || metadata.username || participant.identity;
  const avatar = metadata.avatar;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '8px',
      position: 'relative'
    }}>
      <div style={{
        position: 'relative',
        width: '72px',
        height: '72px',
        borderRadius: '50%',
        background: '#232325',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: isSpeaking ? '3px solid #22c55e' : '2px solid rgba(237, 237, 237, 0.14)',
        boxShadow: 'none',
        transition: 'all 0.25s ease'
      }}>
        {avatar ? (
          <img
            src={avatar}
            alt={displayName}
            style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
          />
        ) : (
          <span style={{ fontSize: '24px', fontWeight: 'bold', color: '#e4e4e7' }}>
            {displayName ? displayName.charAt(0).toUpperCase() : '?'}
          </span>
        )}
        {isSpeaking && (
          <div style={{
            position: 'absolute',
            bottom: '-2px',
            right: '-2px',
            backgroundColor: '#22c55e',
            borderRadius: '50%',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Volume2 size={12} color="#ffffff" />
          </div>
        )}
      </div>

      <span style={{
        fontSize: '13px',
        fontWeight: '500',
        color: isSpeaking ? '#22c55e' : '#e4e4e7',
        maxWidth: '90px',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap'
      }}>
        {displayName} {isLocal && '(You)'}
      </span>
    </div>
  );
}

function CallCardSurface({
  chatName,
  participantCount,
  participants = [],
  durationFormatted,
  hasError,
  errorMessage,
  isMinimized,
  setIsMinimized,
  isMini,
  isMobile,
  portalTarget,
  controlsElement
}) {
  const statusIndicator = hasError ? (
    <AlertTriangle
      size={isMobile ? 17 : 16}
      color="#f43f5e"
      style={{ flexShrink: 0 }}
      title={errorMessage || 'Voice connection error'}
    />
  ) : (
    <div
      style={{
        width: '10px',
        height: '10px',
        borderRadius: '50%',
        backgroundColor: '#22c55e',
        animation: 'pulse 1.5s infinite',
        flexShrink: 0
      }}
    />
  );

  if (isMinimized) {
    if (!portalTarget) return null;

    if (isMobile) {
      return createPortal(
        <div className="mobile-voice-call-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden', flex: 1, minWidth: 0 }}>
            {statusIndicator}
            <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                <span style={{ fontSize: '13.5px', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--text-primary)' }}>
                  {chatName || 'Voice Call'}
                </span>
                {!hasError && (
                  <span style={{ fontSize: '11px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--glass-border-strong)', padding: '1px 7px', borderRadius: '10px', display: 'inline-flex', alignItems: 'center', gap: '3px', color: 'var(--text-secondary)', flexShrink: 0 }}>
                    <Users size={10} />
                    {participantCount}
                  </span>
                )}
              </div>
              <span
                style={{
                  fontSize: '11.5px',
                  color: hasError ? '#f87171' : 'var(--text-muted)',
                  fontVariantNumeric: 'tabular-nums',
                  marginTop: '1px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
                title={hasError ? (errorMessage || 'LiveKit error') : undefined}
              >
                {durationFormatted}{hasError ? ' • LiveKit Error' : ''}
              </span>
            </div>
          </div>
          <div style={{ flexShrink: 0 }}>
            {controlsElement}
          </div>
        </div>,
        portalTarget
      );
    }

    if (isMini) {
      return createPortal(
        <div style={{
          height: '68px',
          minHeight: '68px',
          boxSizing: 'border-box',
          background: 'var(--bg-secondary)',
          borderTop: '1px solid var(--glass-border)',
          padding: '0 8px',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          position: 'relative',
          flexShrink: 0
        }}>
          <div
            style={{
              position: 'absolute',
              top: '7px',
              right: '7px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            title={hasError ? (errorMessage || 'Connection Error') : 'Voice Call Active'}
          >
            {hasError ? (
              <AlertTriangle size={13} color="#f43f5e" />
            ) : (
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: '#22c55e',
                animation: 'pulse 1.5s infinite',
              }} />
            )}
          </div>
          {controlsElement}
        </div>,
        portalTarget
      );
    }

    return createPortal(
      <div style={{
        height: '68px',
        minHeight: '68px',
        boxSizing: 'border-box',
        background: 'var(--bg-secondary)',
        borderTop: '1px solid var(--glass-border)',
        color: 'var(--text-primary)',
        padding: '0 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden', flex: 1 }}>
          {statusIndicator}
          <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '13px', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {chatName || 'Voice Call'}
              </span>
              {!hasError && (
                <span style={{ fontSize: '11px', backgroundColor: '#1f1f22', border: '1px solid rgba(237, 237, 237, 0.14)', padding: '2px 6px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '3px', color: '#e2e8f0' }}>
                  <Users size={10} />
                  {participantCount}
                </span>
              )}
            </div>
            <span
              style={{
                fontSize: '11px',
                color: hasError ? '#f87171' : '#94a3b8',
                fontVariantNumeric: 'tabular-nums',
                marginTop: '2px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
              title={hasError ? (errorMessage || 'LiveKit error') : undefined}
            >
              {durationFormatted}{hasError ? ' • Error' : ''}
            </span>
          </div>
        </div>
        <div style={{ flexShrink: 0 }}>
          {controlsElement}
        </div>
      </div>,
      portalTarget
    );
  }

  return createPortal(
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(3, 7, 18, 0.8)',
      zIndex: 99999,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px'
    }}>
      <div style={{
        backgroundColor: '#141415',
        color: '#ffffff',
        borderRadius: '24px',
        padding: isMobile ? '22px 18px' : '28px 32px',
        width: '100%',
        maxWidth: '480px',
        border: '1px solid rgba(237, 237, 237, 0.08)',
        boxShadow: 'none',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
      }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', color: hasError ? '#f43f5e' : '#22c55e', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>
            {hasError ? <AlertTriangle size={16} /> : <Users size={16} />}
            <span>{hasError ? 'Connection Error' : `Connected (${participantCount})`}</span>
          </div>
          <h3 style={{ margin: 0, fontSize: isMobile ? '18px' : '20px', fontWeight: '700' }}>
            {chatName || 'Voice Call'}
          </h3>
          <span style={{ fontSize: '13px', color: hasError ? '#f87171' : '#94a3b8' }}>
            {hasError ? (errorMessage || 'Unable to connect to LiveKit voice server.') : durationFormatted}
          </span>
        </div>

        {/* Participants Grid */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isMobile ? '16px' : '24px',
          minHeight: '120px',
          maxHeight: '50dvh',
          overflowY: 'auto',
          width: '100%',
          padding: '16px',
          backgroundColor: '#0f0f10',
          border: '1px solid rgba(237, 237, 237, 0.08)',
          boxShadow: 'none',
          borderRadius: '16px',
          marginBottom: '16px'
        }}>
          {hasError && participants.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', color: '#94a3b8', fontSize: '13px', textAlign: 'center' }}>
              <AlertTriangle size={28} color="#f43f5e" />
              <span>Voice server unreachable right now.</span>
            </div>
          ) : (
            participants.map(p => (
              <ParticipantCard key={p.sid} participant={p} isLocal={p.isLocal} />
            ))
          )}
        </div>

        <div style={{ marginTop: '12px' }}>
          {controlsElement}
        </div>
      </div>
    </div>,
    document.body
  );
}

function DisconnectedErrorCallCard({ chatName, errorMessage, onLeave, isMini, isMobile, portalTarget }) {
  const [isMinimized, setIsMinimized] = useState(true);
  const [localMuted, setLocalMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  const btnSize = isMobile && isMinimized ? '36px' : isMinimized ? '36px' : '48px';
  const iconSize = isMobile && isMinimized ? 16 : isMinimized ? 18 : 22;

  useEffect(() => {
    const timer = setInterval(() => setDuration(prev => prev + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDuration = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  const fallbackControls = (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: isMobile && isMinimized ? '10px' : '16px', marginTop: isMinimized ? '0' : '8px' }}>
      <button
        type="button"
        onClick={() => setLocalMuted(prev => !prev)}
        title={localMuted ? 'Unmute Microphone' : 'Mute Microphone'}
        style={{
          width: btnSize,
          height: btnSize,
          borderRadius: '50%',
          backgroundColor: !localMuted ? '#0d9488' : '#e11d48',
          border: !localMuted ? '1px solid #0d9488' : '1px solid #e11d48',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer'
        }}
      >
        {!localMuted ? <Mic size={iconSize} /> : <MicOff size={iconSize} />}
      </button>

      {(!isMini || !isMinimized) && (
        <>
          <button
            type="button"
            onClick={onLeave}
            style={{
              width: btnSize,
              height: btnSize,
              borderRadius: '50%',
              backgroundColor: '#e11d48',
              border: '1px solid #e11d48',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
            title="Leave Voice Call"
          >
            <Phone size={iconSize} style={{ transform: 'rotate(135deg)' }} />
          </button>

          <button
            type="button"
            onClick={() => setIsMinimized(!isMinimized)}
            style={{
              width: btnSize,
              height: btnSize,
              borderRadius: '50%',
              backgroundColor: '#19191b',
              border: '1px solid rgba(237, 237, 237, 0.08)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
            title={isMinimized ? 'Expand Controls' : 'Minimize'}
          >
            {isMinimized ? <Maximize2 size={iconSize} /> : <Minimize2 size={iconSize} />}
          </button>
        </>
      )}
    </div>
  );

  return (
    <CallCardSurface
      chatName={chatName}
      participantCount={1}
      participants={[]}
      durationFormatted={formatDuration(duration)}
      hasError={true}
      errorMessage={errorMessage}
      isMinimized={isMinimized}
      setIsMinimized={setIsMinimized}
      isMini={isMini}
      isMobile={isMobile}
      portalTarget={portalTarget}
      controlsElement={fallbackControls}
    />
  );
}

function RoomContent({ onLeave, chatName, isMini, isMobile, portalTarget, callError }) {
  const participants = useParticipants();
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant();
  const [isMinimized, setIsMinimized] = useState(true);
  const [duration, setDuration] = useState(0);
  const [micError, setMicError] = useState(false);
  const hasAutoEnabled = React.useRef(false);

  useEffect(() => {
    if (localParticipant && !hasAutoEnabled.current) {
      hasAutoEnabled.current = true;
      localParticipant.setMicrophoneEnabled(true).catch(err => {
        console.warn('[LiveKit] Mic activation error:', err);
        setMicError(true);
      });
    }
  }, [localParticipant]);

  // Global event system for SyncPlay integration
  useEffect(() => {
    const handleToggleMic = () => {
      if (localParticipant) {
        localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled).catch(e => console.error(e));
      }
    };
    window.addEventListener('toggle-mic', handleToggleMic);
    return () => window.removeEventListener('toggle-mic', handleToggleMic);
  }, [localParticipant, isMicrophoneEnabled]);

  // Push-to-talk logic ("M" key)
  useEffect(() => {
    if (!localParticipant) return;

    const handleKeyDown = (e) => {
      // Ignore if user is typing in an input field
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;
      
      if (e.key.toLowerCase() === 'm' && !e.repeat) {
        localParticipant.setMicrophoneEnabled(true).catch(err => console.error(err));
      }
    };

    const handleKeyUp = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;

      if (e.key.toLowerCase() === 'm') {
        localParticipant.setMicrophoneEnabled(false).catch(err => console.error(err));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [localParticipant]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('mic-state-changed', { detail: isMicrophoneEnabled }));
  }, [isMicrophoneEnabled]);

  useEffect(() => {
    const timer = setInterval(() => setDuration(prev => prev + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDuration = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  const hasError = Boolean(callError);
  const controls = (
    <CallControls
      onLeave={onLeave}
      isMinimized={isMinimized}
      isMini={isMinimized ? isMini : false}
      isMobileCompact={Boolean(isMobile && isMinimized)}
      disabledMic={false}
      setIsMinimized={setIsMinimized}
      micError={micError}
      setMicError={setMicError}
    />
  );

  return (
    <CallCardSurface
      chatName={chatName}
      participantCount={Math.max(1, participants.length)}
      participants={participants}
      durationFormatted={formatDuration(duration)}
      hasError={hasError}
      errorMessage={callError}
      isMinimized={isMinimized}
      setIsMinimized={setIsMinimized}
      isMini={isMini}
      isMobile={isMobile}
      portalTarget={portalTarget}
      controlsElement={controls}
    />
  );
}

export function VoiceCallRoom({ activeCall, onLeave, isMini, isMobile = false, portalTarget = null }) {
  const [runtimeError, setRuntimeError] = useState('');
  const isLeavingRef = React.useRef(false);

  useEffect(() => {
    const initialErr = activeCall?.error || '';
    setRuntimeError(initialErr);
    isLeavingRef.current = false;
  }, [activeCall?.chatId, activeCall?.token, activeCall?.url, activeCall?.error]);

  const handleExplicitLeave = () => {
    isLeavingRef.current = true;
    onLeave();
  };

  if (!activeCall) return null;

  if (!activeCall.token || !activeCall.url || activeCall.error) {
    return (
      <DisconnectedErrorCallCard
        chatName={activeCall.chatName}
        errorMessage={activeCall.error || 'Voice connection error'}
        onLeave={handleExplicitLeave}
        isMini={isMini}
        isMobile={isMobile}
        portalTarget={portalTarget}
      />
    );
  }

  return (
    <LiveKitRoom
      serverUrl={activeCall.url}
      token={activeCall.token}
      connect={true}
      audio={false}
      video={false}
      onConnected={() => {
        setRuntimeError('');
      }}
      onDisconnected={(reason) => {
        console.log('[LiveKitRoom] Disconnected from room. Reason:', reason);
        // Never auto-close the voice call card on LiveKit disconnect/failure;
        // keep the call card open and show the error indicator until the user clicks Leave.
        if (!isLeavingRef.current) {
          setRuntimeError(prev => prev || 'LiveKit connection lost');
        }
      }}
      onError={(error) => {
        console.error('[LiveKitRoom] Room Error:', error);
        const errMsg = error?.message || String(error) || 'Voice connection error';
        setRuntimeError(errMsg);
      }}
      data-lk-theme="default"
      style={{ display: 'contents' }}
    >
      <RoomAudioRenderer />
      <RoomContent
        onLeave={handleExplicitLeave}
        chatName={activeCall.chatName}
        isMini={isMini}
        isMobile={isMobile}
        portalTarget={portalTarget}
        callError={runtimeError}
      />
    </LiveKitRoom>
  );
}
