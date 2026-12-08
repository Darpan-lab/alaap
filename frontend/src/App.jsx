import React, { useState, useEffect, useLayoutEffect, useRef, useMemo } from 'react';
import io from 'socket.io-client';
import { 
  MessageSquare, Send, Image, Video, User, Plus, Search, LogOut, 
  Settings, Shield, Trash2, Key, FileText, Download, Users, X, 
  Loader2, Upload, UploadCloud, Check, CheckCheck, Lock, ToggleLeft, ToggleRight, Sparkles, ChevronRight, Edit, ArrowLeft, ArrowRight, ArrowLeftRight,
  Smile, Mic, MicOff, Play, Pause, CornerUpLeft, Ban, Unlock, MoreVertical, Tv, Eye, EyeOff, UserMinus, PanelLeftClose, PanelLeftOpen, Info,
  Volume2, Volume1, VolumeX, Maximize, Minimize, RefreshCw, History, ScreenShare, Bell, BellOff, Phone, Menu, Folder, Film, FileCode, Copy, Camera
} from 'lucide-react';
import { API_BASE_URL, SOCKET_URL } from './config';
import { formatBDMessageTime, formatBDTimeOnly } from './utils/dateUtils';
import AudioMessagePlayer from './components/Media/AudioMessagePlayer';
import { JellyfinLogo } from './components/SyncPlay/JellyfinModal';
import { VideoSourceModal } from './components/SyncPlay/VideoSourceModal';
import { SyncPlayProgressDashboard } from './components/SyncPlay/SyncPlayProgressDashboard';
import { VoiceCallRoom } from './components/Call/VoiceCallRoom';
import { YtdlpConfigEditor } from './components/Admin/YtdlpConfigEditor';
import { AlaapLogo } from './components/Brand/AlaapLogo';
import './App.css';

const APP_VERSION = '1.1.111';

const EMOJI_CATEGORIES = [
  {
    name: 'Smileys & Emotion',
    emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🥸', '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🫣', '🤭', '🫢', '🫡', '🤫', '🫠', '👽', '💀', '👻', '💩', '🔥', '✨', '🎈', '🎉']
  },
  {
    name: 'Gestures & Body',
    emojis: ['👍', '👎', '👊', '✊', '🤛', '🤜', '🤞', '✌️', '🤟', '🤘', '👌', '🤌', '🤏', '👈', '👉', '👆', '👇', '☝️', '✋', '🤚', '🖐', '🖖', '👋', '🤙', '💪', '🦾', '🖕', '✍️', '🙏', '🤝', '👏', '🙌', '👐', '🤲', '💅', '🤳', '👂', '👃', '🧠', '👀', '👁', '👅', '👄']
  },
  {
    name: 'Hearts & Symbols',
    emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❤️‍🔥', '❤️‍🩹', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '☮️', '✝️', '☪️', '🕉', '☸️', '✡️', '☯️', '💯', '❌', '⭕️', '🚫', '⚠️', '🛡', '🔒', '🔑', '💎', '💡', '🔔']
  },
  {
    name: 'Animals & Nature',
    emojis: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🐤', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐜', '🕷', '🐢', '🐍', '🦎', '🐙', '🦑', '🦞', '🦀', '🐠', '🦈', '🐊', '🐆', '🐈', '🐕', '🐩', '🐑', '🐐', '🐪', '🐘', '🦒', '🐾', '🌲', '🌳', '🌴', '🌵', '🌱', '🌿', '☘️', '🍀', '🍁', '🍂', '🍃', '🌸', '🌹', '🌺', '🌻', '🌼', '🌷', '🌾']
  },
  {
    name: 'Food & Drink',
    emojis: ['🍏', '🍎', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🥔', '🥕', '🌽', '🌶', '🫑', '🧅', '🧄', '🍄', '🥜', '🌰', '🍞', '🥐', '🧀', '🍖', '🍗', '🥩', '🥓', '🍔', '🍟', '🍕', '🌭', '🥪', '🌮', '🌯', '🍳', '🥘', '🍲', '🥣', '🥗', '🍿', '🧈', '🍣', '🍤', '🍜', '🍝', '🍦', '🍧', '🍩', '🍪', '🎂', '🍰', '🧁', '🍫', '🍬', '🍭', '🍮', '🍯', '🥛', '☕️', '🍵', '🍺', '🍻', '🥂', '🍷', '🥃', '🥤']
  },
  {
    name: 'Travel & Activities',
    emojis: ['🚗', '🚕', '🚙', '🏎', '🚓', '🚑', '🚒', '🚐', '🚚', '🚜', '🛵', '🏍', '🚨', '🚲', '🛴', '✈️', '🛫', '🛬', '🚀', '🛸', '🚁', '⛵️', '🚤', '🚢', '⚓️', '🗺', '🗽', '🗼', '🏰', '🏟', '🎡', '🏔', '🌋', '🏖', '🏕', '🏜', '🏝', '⚽️', '🏀', '🏈', '⚾️', '🎾', '🏐', '🏉', '🎱', '🏓', '🏸', '🏒', '⛳️', '🏹', '🎣', '🥊', '🥋', '🛹', '⛷', '🏋️‍♀️', '🏋️‍♂️', '🧘‍♀️', '🧘‍♂️', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖', '🎫', '🎟', '🎭', '🎨', '🎬', '🎤', '🎧', '🎼', '🎹', '🥁', '🎸', '🎻', '🎲', '🧩', '🎳', '🎯']
  }
];

const EMOJI_KEYWORDS = {
  '😀': 'smile happy grin face', '😃': 'smile happy grin face', '😄': 'smile happy grin face', '😁': 'smile happy grin face',
  '😆': 'smile happy grin face laugh', '😅': 'smile happy sweat', '😂': 'laugh cry lol tear face', '🤣': 'laugh lol roll floor',
  '😊': 'smile happy blush face', '😇': 'angel halo innocent', '🙂': 'smile face', '🙃': 'upside down face',
  '😉': 'wink face', '😌': 'relieved face', '😍': 'heart eyes love like', '🥰': 'hearts love happy blush',
  '😘': 'kiss blow heart', '😗': 'kiss face', '😙': 'kiss face', '😚': 'kiss closed eyes',
  '😋': 'yum tongue delicious food', '😛': 'tongue face', '😝': 'tongue squint eyes', '😜': 'tongue wink',
  '🤪': 'crazy wild goofy', '🤨': 'raise eyebrow', '🧐': 'monocle look spy', '🤓': 'nerd glasses',
  '😎': 'cool sunglasses glasses', '🥸': 'disguise mask', '🤩': 'star eyes wow', '🥳': 'party celebrate hat',
  '😏': 'smirk face', '😒': 'unamused meh', '😞': 'sad disappointed face', '😔': 'sad pensive',
  '😟': 'worried face', '😕': 'confused face', '🙁': 'frown sad face', '☹️': 'frown sad face',
  '😣': 'persevere face', '😖': 'confounded face', '😫': 'tired weary face', '😩': 'weary tired face',
  '🥺': 'pleading beg eyes', '😢': 'cry tear sad', '😭': 'cry tear sob sad', '😤': 'triumph steam angry',
  '😠': 'angry mad face', '😡': 'rage angry mad', '🤬': 'swear curse red face', '🤯': 'explode mind head',
  '😳': 'blush flushed surprise', '🥵': 'hot sweat red', '🥶': 'cold blue ice', '😱': 'scream fear wow',
  '😨': 'fear scared face', '😰': 'fear sweat face', '😥': 'sad sweat relief', '😓': 'sweat cold',
  '🤗': 'hug face', '🤔': 'think ponder question', '🫣': 'peeking eye', '🤭': 'giggle hand mouth',
  '🫢': 'gasp open mouth', '🫡': 'salute military', '🤫': 'shh quiet silence', '🫠': 'melt hot',
  '👽': 'alien space', '💀': 'skull death skeleton', '👻': 'ghost scary', '💩': 'poop turd',
  '🔥': 'fire hot burn flame', '✨': 'sparkles shine magic', '🎈': 'balloon party celebrate', '🎉': 'popper party celebrate',
  '👍': 'thumbs up ok good yes', '👎': 'thumbs down bad no', '👊': 'fist punch', '✊': 'fist raise',
  '🤛': 'fist left', '🤜': 'fist right', '🤞': 'fingers crossed luck', '✌️': 'peace sign victory',
  '🤟': 'love sign finger', '🤘': 'rock on horn sign', '👌': 'ok okay correct', '🤌': 'pinched fingers italian',
  '🤏': 'pinched hand small', '👈': 'point left', '👉': 'point right', '👆': 'point up',
  '👇': 'point down', '☝️': 'point up index', '✋': 'hand stop raise', '🤚': 'backhand raise',
  '🖐': 'hand splayed fingers', '🖖': 'vulcan salute spock', '👋': 'wave hello goodbye', '🤙': 'call me phone',
  '💪': 'muscle bicep strong', '🦾': 'mechanical arm robot', '🖕': 'middle finger', '✍️': 'write pen hand',
  '🙏': 'pray please thank highfive', '🤝': 'handshake deal agree', '👏': 'clap applaud', '🙌': 'hooray hands raise',
  '👐': 'open hands', '🤲': 'palms together', '💅': 'nail polish care', '🤳': 'selfie phone camera',
  '👂': 'ear hear listen', '👃': 'nose smell', '🧠': 'brain mind think', '👀': 'eyes look see',
  '👁': 'eye look see', '👅': 'tongue mouth', '👄': 'lips mouth kiss',
  '❤️': 'heart love red', '🧡': 'heart orange', '💛': 'heart yellow', '💚': 'heart green',
  '💙': 'heart blue', '💜': 'heart purple', '🖤': 'heart black', '🤍': 'heart white',
  '🤎': 'heart brown', '💔': 'broken heart sad', '❤️‍🔥': 'heart fire love', '❤️‍🩹': 'mending heart heal',
  '❣️': 'heart exclamation mark', '💕': 'two hearts love', '💞': 'revolving hearts love', '💓': 'beating heart love',
  '💗': 'growing heart love', '💖': 'sparkle heart love', '💘': 'arrow heart love', '💝': 'gift heart ribbon',
  '💟': 'heart decoration', '☮️': 'peace sign symbol', '✝️': 'cross religion christian', '☪️': 'crescent moon islam',
  '🕉': 'om symbol hinduism', '☸️': 'wheel dharma buddhism', '✡️': 'star david jewish', '☯️': 'yin yang chinese',
  '💯': '100 points perfect', '❌': 'cross mark wrong no', '⭕️': 'circle heavy red', '🚫': 'prohibited sign ban',
  '⚠️': 'warning danger sign', '🛡': 'shield protect defense', '🔒': 'lock secure privacy', '🔑': 'key unlock open',
  '💎': 'gem stone diamond', '💡': 'light bulb idea electricity', '🔔': 'bell notification ring'
};

const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

const VideoPlayerModal = ({ video, onClose }) => {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isHoveringVolume, setIsHoveringVolume] = useState(false);
  
  const controlsTimeoutRef = useRef(null);
  
  const resetControlsTimeout = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    }
  };

  useEffect(() => {
    resetControlsTimeout();
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, [isPlaying]);

  useEffect(() => {
    const handleMouseMove = () => {
      resetControlsTimeout();
    };
    const container = containerRef.current;
    if (container) {
      container.addEventListener('mousemove', handleMouseMove);
    }
    return () => {
      if (container) {
        container.removeEventListener('mousemove', handleMouseMove);
      }
    };
  }, [isPlaying]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekForward();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBackward();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPlaying, currentTime, duration]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(err => console.error(err));
    }
  };

  const seekForward = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.min(videoRef.current.currentTime + 5, duration);
  };

  const seekBackward = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.max(videoRef.current.currentTime - 5, 0);
  };

  const updateBuffered = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    if (video.duration > 0 && video.buffered.length > 0) {
      let currentBuffered = 0;
      const curr = video.currentTime;
      for (let i = 0; i < video.buffered.length; i++) {
        if (video.buffered.start(i) <= curr && video.buffered.end(i) >= curr) {
          currentBuffered = video.buffered.end(i);
          break;
        }
      }
      if (currentBuffered === 0 && video.buffered.length > 0) {
        currentBuffered = video.buffered.end(video.buffered.length - 1);
      }
      setBufferedPercent((currentBuffered / video.duration) * 100);
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime);
    updateBuffered();
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
    videoRef.current.playbackRate = playbackRate;
  };

  const handleSliderChange = (e) => {
    if (!videoRef.current) return;
    const time = parseFloat(e.target.value);
    videoRef.current.currentTime = time;
    setCurrentTime(time);
  };

  const handleVolumeChange = (e) => {
    const vol = parseFloat(e.target.value);
    setVolume(vol);
    if (videoRef.current) {
      videoRef.current.volume = vol;
      videoRef.current.muted = vol === 0;
    }
    setIsMuted(vol === 0);
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const nextMute = !isMuted;
    videoRef.current.muted = nextMute;
    setIsMuted(nextMute);
    if (!nextMute && volume === 0) {
      setVolume(0.5);
      videoRef.current.volume = 0.5;
    }
  };

  const handlePlaybackRateChange = (rate) => {
    if (!videoRef.current) return;
    videoRef.current.playbackRate = rate;
    setPlaybackRate(rate);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch(err => console.error(err));
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      }).catch(err => console.error(err));
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const formatTime = (secs) => {
    if (isNaN(secs) || !isFinite(secs)) return '00:00';
    const mins = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${mins < 10 ? '0' : ''}${mins}:${s < 10 ? '0' : ''}${s}`;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const volumePercent = isMuted ? 0 : volume * 100;

  return (
    <div 
      className="modal-overlay lightbox-overlay video-player-overlay animate-fade-in" 
      onClick={onClose}
      style={{ 
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0, 0, 0, 0.92)',
        backdropFilter: 'blur(15px)',
        WebkitBackdropFilter: 'blur(15px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 15000, 
        padding: '20px 40px'
      }}
    >
      <div 
        className="video-player-top-bar"
        style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          right: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          zIndex: 15002,
          pointerEvents: 'none'
        }}
      >
        <span 
          style={{ 
            color: '#fff', 
            fontSize: '1rem', 
            fontWeight: '500', 
            textShadow: '0 2px 4px rgba(0,0,0,0.8)',
            maxWidth: '70%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          {video.name || 'Video Attachment'}
        </span>
        <button 
          className="icon-btn lightbox-close-btn" 
          onClick={onClose}
          style={{
            color: '#fff',
            background: 'rgba(255, 255, 255, 0.1)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: '50%',
            padding: '10px',
            cursor: 'pointer',
            pointerEvents: 'auto',
            transition: 'all var(--transition-fast)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
            e.currentTarget.style.transform = 'scale(1.1)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
            e.currentTarget.style.transform = 'scale(1)';
          }}
        >
          <X size={24} />
        </button>
      </div>

      <div 
        ref={containerRef}
        className="video-player-container" 
        onClick={(e) => e.stopPropagation()} 
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          maxWidth: '1000px',
          maxHeight: '75vh',
          aspectRatio: '16/9',
          background: '#000',
          borderRadius: '12px',
          overflow: 'hidden',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.85)',
          border: '1px solid rgba(255, 255, 255, 0.08)'
        }}
      >
        <video 
          ref={videoRef}
          src={video.url}
          className="video-element"
          onClick={togglePlay}
          onDoubleClick={toggleFullscreen}
          onTimeUpdate={handleTimeUpdate}
          onProgress={updateBuffered}
          onLoadedMetadata={handleLoadedMetadata}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            cursor: 'pointer'
          }}
        />

        {!isPlaying && (
          <div 
            onClick={togglePlay}
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              background: '#0d9488',
              border: '1px solid #0d9488',
              borderRadius: '50%',
              width: '72px',
              height: '72px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: 'none',
              transition: 'all 0.2s ease',
              color: '#fff',
              zIndex: 5
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translate(-50%, -50%) scale(1.1)';
              e.currentTarget.style.background = '#0f766e';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translate(-50%, -50%) scale(1)';
              e.currentTarget.style.background = '#0d9488';
            }}
          >
            <Play size={36} fill="#fff" style={{ display: 'block', marginLeft: '3px' }} />
          </div>
        )}

        <div 
          className={`video-controls-bar ${showControls ? 'visible' : 'hidden'}`}
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            background: 'linear-gradient(to top, rgba(0, 0, 0, 0.9) 0%, rgba(0, 0, 0, 0.4) 70%, transparent 100%)',
            padding: '24px 20px 16px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            transition: 'opacity 0.3s ease, transform 0.3s ease',
            transform: showControls ? 'translateY(0)' : 'translateY(10px)',
            opacity: showControls ? 1 : 0,
            pointerEvents: showControls ? 'auto' : 'none',
            zIndex: 10
          }}
        >
          <div 
            className="video-progress-container"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              position: 'relative'
            }}
          >
            <input 
              type="range" 
              min="0" 
              max={duration || 100} 
              value={currentTime} 
              onChange={handleSliderChange}
              className="video-progress-slider"
              style={{
                width: '100%',
                height: '4px',
                WebkitAppearance: 'none',
                appearance: 'none',
                background: `linear-gradient(to right, var(--primary, #0d9488) ${progressPercent}%, rgba(255, 255, 255, 0.6) ${progressPercent}%, rgba(255, 255, 255, 0.6) ${Math.max(progressPercent, bufferedPercent)}%, rgba(255, 255, 255, 0.2) ${Math.max(progressPercent, bufferedPercent)}%)`,
                borderRadius: '2px',
                outline: 'none',
                cursor: 'pointer',
                transition: 'height 0.1s ease'
              }}
            />
          </div>

          <div 
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <button 
                type="button" 
                onClick={togglePlay}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '4px',
                  borderRadius: '4px',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
              >
                {isPlaying ? <Pause size={20} fill="#fff" /> : <Play size={20} fill="#fff" />}
              </button>

              <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.85rem', fontFamily: 'monospace' }}>
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>

              <div 
                style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                onMouseEnter={() => setIsHoveringVolume(true)}
                onMouseLeave={() => setIsHoveringVolume(false)}
              >
                <button 
                  type="button" 
                  onClick={toggleMute}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#fff',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '4px',
                    borderRadius: '4px',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                >
                  {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                </button>

                <div 
                  style={{
                    width: isHoveringVolume ? '70px' : '0px',
                    opacity: isHoveringVolume ? 1 : 0,
                    overflow: 'hidden',
                    transition: 'width 0.2s ease, opacity 0.2s ease',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  <input 
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    style={{
                      width: '60px',
                      height: '4px',
                      WebkitAppearance: 'none',
                      appearance: 'none',
                      background: `linear-gradient(to right, #fff ${volumePercent}%, rgba(255,255,255,0.2) ${volumePercent}%)`,
                      borderRadius: '2px',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <select
                  value={playbackRate}
                  onChange={(e) => handlePlaybackRateChange(parseFloat(e.target.value))}
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#fff',
                    borderRadius: '4px',
                    padding: '2px 6px',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    outline: 'none'
                  }}
                >
                  <option value="0.5" style={{ background: '#131520', color: '#fff' }}>0.5x</option>
                  <option value="0.75" style={{ background: '#131520', color: '#fff' }}>0.75x</option>
                  <option value="1" style={{ background: '#131520', color: '#fff' }}>1.0x (Normal)</option>
                  <option value="1.25" style={{ background: '#131520', color: '#fff' }}>1.25x</option>
                  <option value="1.5" style={{ background: '#131520', color: '#fff' }}>1.5x</option>
                  <option value="1.75" style={{ background: '#131520', color: '#fff' }}>1.75x</option>
                  <option value="2" style={{ background: '#131520', color: '#fff' }}>2.0x</option>
                </select>
              </div>

              <button 
                type="button" 
                onClick={toggleFullscreen}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '4px',
                  borderRadius: '4px',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
              >
                {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <a 
        href={video.url} 
        download={video.name}
        style={{
          marginTop: '15px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          color: 'rgba(255, 255, 255, 0.7)',
          background: 'rgba(255,255,255,0.06)',
          border: '1px solid rgba(255,255,255,0.1)',
          padding: '8px 16px',
          borderRadius: '20px',
          fontSize: '0.85rem',
          textDecoration: 'none',
          transition: 'all 0.2s'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
          e.currentTarget.style.color = '#fff';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
          e.currentTarget.style.color = 'rgba(255, 255, 255, 0.7)';
        }}
      >
        <Download size={16} />
        Download Video
      </a>
    </div>
  );
};

function App() {
  // Authentication State
  const [token, setToken] = useState(localStorage.getItem('alaap_token') || '');
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(!!localStorage.getItem('alaap_token'));

  // Voice Call States
  const [activeCall, setActiveCall] = useState(null);
  const [activeVoiceRooms, setActiveVoiceRooms] = useState({}); // { chatId: { isActive: boolean, count: number } }
  const [callMicEnabled, setCallMicEnabled] = useState(false);

  useEffect(() => {
    const handleMicChange = (e) => {
      const isEnabled = e.detail;
      setCallMicEnabled(isEnabled);
      // Auto-pause sync play if local mic is unmuted while actively watching
      if (isEnabled && syncPlayActiveRef.current && !showSyncPlayHistoryTabRef.current && syncPlayIsPlayingRef.current) {
         if (videoPlayerRef.current && !videoPlayerRef.current.paused) {
             const currentTime = videoPlayerRef.current.currentTime;
             const chatId = activeChatRef.current?._id;
             if (chatId) {
               suppressLocalSync(700);
               videoPlayerRef.current.pause();
               setSyncPlayIsPlaying(false);
               if (authoritativeSyncRef.current && authoritativeSyncRef.current.chatId === chatId) {
                 authoritativeSyncRef.current = {
                   ...authoritativeSyncRef.current,
                   anchorTime: currentTime,
                   anchorLocalMs: Date.now(),
                   isPlaying: false
                 };
               }
               socketRef.current?.emit('sync_play_update', {
                 chatId,
                 videoId: syncPlayVideoIdRef.current,
                 action: 'pause',
                 currentTime,
                 isPlaying: false
               });
             }
         }
      }
    };
    window.addEventListener('mic-state-changed', handleMicChange);
    return () => window.removeEventListener('mic-state-changed', handleMicChange);
  }, []);

  const activeCallRef = useRef(activeCall);
  useEffect(() => { activeCallRef.current = activeCall; }, [activeCall]);

  // Width Resizing & Responsive Viewport States
  const sidebarWidth = 320; // Fixed sidebar width
  const [syncPlayWidth, setSyncPlayWidth] = useState(600); // Default sync play width
  const [infoPanelWidth, setInfoPanelWidth] = useState(320); // Default info panel width
  const [infoPanelClosing, setInfoPanelClosing] = useState(false);
  const infoPanelCloseTimerRef = useRef(null);
  const [mobileChatClosing, setMobileChatClosing] = useState(false);
  const mobileChatCloseTimerRef = useRef(null);
  const chatPaneRef = useRef(null);
  const messagesFeedRef = useRef(null);
  const messageCursorRef = useRef({ start: null, end: null });
  const chatSwipeRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    startTime: 0,
    lockedAxis: null,
    targetMode: 'chat'
  });
  const [desktopCallSlot, setDesktopCallSlot] = useState(null);
  const [mobileCallSlot, setMobileCallSlot] = useState(null);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );

  // Globally tell mobile/desktop browsers that text boxes in Alaap are plain app inputs (never password manager, address/location, or payment autofill fields)
  useEffect(() => {
    const applyPlainTextSemantics = (el) => {
      if (!el || !el.tagName) return;
      if (el.tagName === 'FORM') {
        el.setAttribute('autocomplete', 'off');
        return;
      }
      if (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') return;
      const type = (el.getAttribute('type') || 'text').toLowerCase();
      if (['file', 'checkbox', 'radio', 'range', 'hidden', 'button', 'submit'].includes(type)) return;

      el.setAttribute('data-form-type', 'other');
      el.setAttribute('data-lpignore', 'true');
      el.setAttribute('data-1p-ignore', 'true');

      if (type === 'password') {
        el.setAttribute('autocomplete', 'new-password');
        return;
      }

      el.setAttribute('autocomplete', 'off');
      if (el.tagName === 'INPUT' && type === 'text') {
        // Switching generic type="text" to type="search" + inputMode="text" disables Android/iOS Password, Location & Payment autofill bars while preserving normal text keyboard & selection APIs
        el.setAttribute('type', 'search');
        if (!el.getAttribute('inputmode')) {
          el.setAttribute('inputmode', 'text');
        }
      }
    };

    const scanAll = (root = document) => {
      root.querySelectorAll?.('form, input, textarea').forEach(applyPlainTextSemantics);
    };

    const handleFocusIn = (e) => {
      if (e.target) {
        applyPlainTextSemantics(e.target);
        if (e.target.form) applyPlainTextSemantics(e.target.form);
      }
    };

    scanAll();
    document.addEventListener('focusin', handleFocusIn, true);
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((node) => {
          if (node.nodeType === 1) {
            applyPlainTextSemantics(node);
            scanAll(node);
          }
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      document.removeEventListener('focusin', handleFocusIn, true);
      observer.disconnect();
    };
  }, []);

  const handleChatPaneTouchStart = (e) => {
    if (!isMobileViewport || !activeChat || mobileChatClosing) return;
    if (e.touches.length !== 1) return;
    const target = e.target;
    if (
      target.closest(
        'input[type="range"], .custom-timeline-container, .sync-play-toolbar, .emoji-picker-popover, .emoji-categories-nav, .table-wrapper, .voice-record-bar'
      )
    ) {
      return;
    }
    const inInfoPanel = Boolean(isInfoPanelOpen && !infoPanelClosing && target.closest('.info-panel'));
    const touch = e.touches[0];
    chatSwipeRef.current = {
      active: true,
      triggered: false,
      startX: touch.clientX,
      startY: touch.clientY,
      lastX: touch.clientX,
      lastY: touch.clientY,
      startTime: Date.now(),
      targetMode: inInfoPanel ? 'info' : 'chat'
    };
  };

  const triggerInstantSwipeBack = (targetMode) => {
    if (targetMode === 'info') {
      closeInfoPanel();
    } else {
      handleMobileBackToChats();
    }
  };

  const handleChatPaneTouchMove = (e) => {
    const state = chatSwipeRef.current;
    if (!state.active || state.triggered || !isMobileViewport || e.touches.length !== 1) return;
    if (state.targetMode === 'chat' && isInfoPanelOpen && !infoPanelClosing) {
      state.active = false;
      return;
    }

    const touch = e.touches[0];
    const dx = touch.clientX - state.startX;
    const dy = touch.clientY - state.startY;
    state.lastX = touch.clientX;
    state.lastY = touch.clientY;

    // Abort if user is scrolling vertically or swiping right-to-left
    if (dx < -14 || (Math.abs(dy) > 22 && Math.abs(dy) > Math.abs(dx))) {
      state.active = false;
      return;
    }

    // Instant smooth swipe-back as soon as a clear left-to-right horizontal swipe is detected (no dragging)
    if (dx >= 52 && dx > Math.abs(dy) * 1.5) {
      state.active = false;
      state.triggered = true;
      triggerInstantSwipeBack(state.targetMode);
    }
  };

  const handleChatPaneTouchEnd = () => {
    const state = chatSwipeRef.current;
    if (!state.active) return;
    state.active = false;
    if (state.triggered) return;

    const dx = state.lastX - state.startX;
    const dy = Math.abs((state.lastY ?? state.startY) - state.startY);
    const elapsed = Math.max(1, Date.now() - state.startTime);

    // Also catch fast short flick gestures on touchend
    if (dx >= 36 && dx > dy * 1.5 && elapsed < 280) {
      state.triggered = true;
      triggerInstantSwipeBack(state.targetMode);
    }
  };

  const handleMobileBackToChats = () => {
    if (!isMobileViewport) {
      setActiveChat(null);
      return;
    }
    if (mobileChatCloseTimerRef.current) {
      clearTimeout(mobileChatCloseTimerRef.current);
    }
    setMobileChatClosing(true);
    mobileChatCloseTimerRef.current = setTimeout(() => {
      mobileChatCloseTimerRef.current = null;
      setMobileChatClosing(false);
      setActiveChat(null);
    }, 240);
  };

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const handleViewportChange = (e) => setIsMobileViewport(e.matches);
    setIsMobileViewport(mq.matches);
    mq.addEventListener('change', handleViewportChange);
    return () => mq.removeEventListener('change', handleViewportChange);
  }, []);

  const handleSyncPlayResizeMouseDown = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = syncPlayWidth;
    
    const handleMouseMove = (moveEvent) => {
      const container = document.querySelector('.chat-body-container');
      const containerWidth = container ? container.getBoundingClientRect().width : window.innerWidth;
      const deltaX = syncPlayLayoutReversed ? (moveEvent.clientX - startX) : (startX - moveEvent.clientX);
      const newWidth = startWidth + deltaX;
      
      // Stop sliding when chatting inbox hits its minimum width of 460px (plus 15px safety buffer)
      const minInboxWidth = window.innerWidth > 768 ? 475 : 100;
      const maxSyncPlayWidth = Math.max(350, containerWidth - minInboxWidth);
      setSyncPlayWidth(Math.max(350, Math.min(maxSyncPlayWidth, newWidth)));
    };
    
    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = 'col-resize';
  };

  const handleInfoPanelResizeMouseDown = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = infoPanelWidth;
    
    const handleMouseMove = (moveEvent) => {
      const deltaX = startX - moveEvent.clientX;
      setInfoPanelWidth(Math.max(280, Math.min(500, startWidth + deltaX)));
    };
    
    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = 'col-resize';
  };
  
  // App UI State
  const [activeTab, setActiveTab] = useState('chats'); // 'chats' or 'admin'
  const [isAdminOpen, setIsAdminOpen] = useState(() => localStorage.getItem('alaap_isAdminOpen') === 'true');
  const [activeChat, setActiveChat] = useState(null);
  const initialActiveChatRef = useRef(false);
  const activeChatIdToRestore = useRef(localStorage.getItem('alaap_activeChatId'));
  const [chats, setChats] = useState([]);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const messageInputRef = useRef(null);
  const [mentionDropdownVisible, setMentionDropdownVisible] = useState(false);
  const [mentionSearchQuery, setMentionSearchQuery] = useState('');
  const [editingMessage, setEditingMessage] = useState(null);
  const [activeDropdownMessageId, setActiveDropdownMessageId] = useState(null);
  
  // Search & Modals
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [selectedGroupMembers, setSelectedGroupMembers] = useState([]);
  const [groupMembersCache, setGroupMembersCache] = useState({});
  
  // File Upload State
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [pendingAttachment, setPendingAttachment] = useState(null);
  const [isSharingFrame, setIsSharingFrame] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const dragCounterRef = useRef(0);
  
  // Emoji Picker State
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [emojiSearch, setEmojiSearch] = useState('');
  const [selectedEmojiCategory, setSelectedEmojiCategory] = useState('All');
  const emojiPickerRef = useRef(null);
  
  // Voice Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [isRecordingPaused, setIsRecordingPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef(null);
  
  // Reaction & Reply States
  const [replyingToMessage, setReplyingToMessage] = useState(null);
  const [activeReactionMessageId, setActiveReactionMessageId] = useState(null);
  const [messageContextMenu, setMessageContextMenu] = useState(null); // { msg, isOwn, x, y, origin }
  const [chatCardContextMenu, setChatCardContextMenu] = useState(null); // { chat, x, y, origin }

  useEffect(() => {
    if (!messageContextMenu && !chatCardContextMenu) return;
    const closeMenu = () => {
      setMessageContextMenu(null);
      setChatCardContextMenu(null);
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') closeMenu();
    };
    window.addEventListener('click', closeMenu);
    window.addEventListener('resize', closeMenu);
    window.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', closeMenu, true);
    return () => {
      window.removeEventListener('click', closeMenu);
      window.removeEventListener('resize', closeMenu);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', closeMenu, true);
    };
  }, [messageContextMenu, chatCardContextMenu]);

  const handleChatCardContextMenu = (e, chat) => {
    e.preventDefault();
    e.stopPropagation();
    const menuWidth = 180;
    const menuHeight = 56;
    const flipX = e.clientX + menuWidth + 12 > window.innerWidth;
    const flipY = e.clientY + menuHeight + 12 > window.innerHeight;
    const x = Math.max(12, flipX ? e.clientX - menuWidth : e.clientX);
    const y = Math.max(12, flipY ? e.clientY - menuHeight : e.clientY);
    const origin = `${flipY ? 'bottom' : 'top'} ${flipX ? 'right' : 'left'}`;
    setCardMenuOpenId(null);
    setMessageContextMenu(null);
    setChatCardContextMenu({ chat, x, y, origin });
  };

  const handleMessageContextMenu = (e, msg, isOwn, fromTouch = false) => {
    e.preventDefault();
    e.stopPropagation();
    const lp = messageLongPressRef.current;
    const now = Date.now();

    if (!fromTouch) {
      // If our touch long-press handler already opened the menu, suppress the duplicate native contextmenu event
      if (now - lp.lastOpenedAt < 1000) return;
      // If native contextmenu fired first (e.g. shorter OS long-press delay), cancel the pending touch timer so it won't fire a second time
      if (lp.timer) {
        clearTimeout(lp.timer);
        lp.timer = null;
        lp.fired = true;
      }
    }

    lp.lastOpenedAt = now;
    const menuWidth = 236;
    const menuHeight = 200;
    const flipX = e.clientX + menuWidth + 12 > window.innerWidth;
    const flipY = e.clientY + menuHeight + 12 > window.innerHeight;
    const x = Math.round(Math.max(12, flipX ? e.clientX - menuWidth : e.clientX));
    const y = Math.round(Math.max(12, flipY ? e.clientY - menuHeight : e.clientY));
    const origin = `${flipY ? 'bottom' : 'top'} ${flipX ? 'right' : 'left'}`;
    setActiveReactionMessageId(null);
    setActiveDropdownMessageId(null);
    setChatCardContextMenu(null);
    setMessageContextMenu({ msg, isOwn, x, y, origin });
  };

  // Touch long-press opens the message menu (iOS Safari never fires `contextmenu`)
  const messageLongPressRef = useRef({ timer: null, fired: false, x: 0, y: 0, lastOpenedAt: 0 });
  const handleMessageTouchStart = (e, msg, isOwn) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    const lp = messageLongPressRef.current;
    clearTimeout(lp.timer);
    lp.fired = false;
    lp.x = t.clientX;
    lp.y = t.clientY;
    lp.timer = setTimeout(() => {
      lp.timer = null;
      lp.fired = true;
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (err) {} }
      handleMessageContextMenu(
        { clientX: lp.x, clientY: lp.y, preventDefault() {}, stopPropagation() {} },
        msg,
        isOwn,
        true
      );
    }, 480);
  };
  const handleMessageTouchMove = (e) => {
    const lp = messageLongPressRef.current;
    if (!lp.timer) return;
    const t = e.touches[0];
    if (Math.abs(t.clientX - lp.x) > 10 || Math.abs(t.clientY - lp.y) > 10) {
      clearTimeout(lp.timer);
      lp.timer = null;
    }
  };
  const handleMessageTouchEnd = (e) => {
    const lp = messageLongPressRef.current;
    clearTimeout(lp.timer);
    lp.timer = null;
    if (lp.fired) {
      lp.fired = false;
      if (e.cancelable) e.preventDefault(); // stop the synthetic click from closing the menu
    }
  };
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const recordingTimeRef = useRef(0);
  const isRecordingCancelledRef = useRef(false);
  const pendingVoiceUploadsRef = useRef(new Map());
  
  // Socket & Scroll Refs
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  
  // Typing indicators state
  const [typingUsers, setTypingUsers] = useState({}); // { chatId: { userId: username } }
  
  // System-wide Settings (for Auth signup status checks)
  const [systemSignupSettings, setSystemSignupSettings] = useState({
    signupEnabled: true,
    inviteOnlyEnabled: false
  });

  // Settings Pane State
  const [isSettingsOpen, setIsSettingsOpen] = useState(() => localStorage.getItem('alaap_isSettingsOpen') === 'true');

  // Theme Color Palette State
  const [themePalette, setThemePalette] = useState(() => {
    try {
      const saved = localStorage.getItem('alaap_theme_palette');
      return (saved === 'forest-moss' || saved === 'midnight-ink') ? saved : 'forest-moss';
    } catch {
      return 'forest-moss';
    }
  });

  useEffect(() => {
    const themeBgMap = {
      'forest-moss': '#0e100f',
      'midnight-ink': '#07080d'
    };
    document.documentElement.setAttribute('data-theme', themePalette);
    try {
      localStorage.setItem('alaap_theme_palette', themePalette);
    } catch {}
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', themeBgMap[themePalette] || '#0e100f');
    }
  }, [themePalette]);

  // Notification system states
  const [notificationSettings, setNotificationSettings] = useState(() => {
    const defaults = {
      userChats: { soundEnabled: true, inAppBannerEnabled: true, desktopEnabled: true },
      groupChats: { soundEnabled: true, inAppBannerEnabled: true, desktopEnabled: true }
    };
    try {
      const stored = localStorage.getItem('alaap_notification_settings');
      if (!stored) return defaults;
      const parsed = JSON.parse(stored);
      return {
        userChats: { ...defaults.userChats, ...(parsed?.userChats || {}) },
        groupChats: { ...defaults.groupChats, ...(parsed?.groupChats || {}) }
      };
    } catch (e) {
      return defaults;
    }
  });

  const [notifications, setNotifications] = useState(() => {
    try {
      const stored = localStorage.getItem('alaap_notifications');
      if (!stored) return [];
      const parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  });

  const [showNotificationCenter, setShowNotificationCenter] = useState(() => localStorage.getItem('alaap_showNotificationCenter') === 'true');
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    localStorage.setItem('alaap_notification_settings', JSON.stringify(notificationSettings));
  }, [notificationSettings]);

  useEffect(() => {
    localStorage.setItem('alaap_notifications', JSON.stringify(notifications));
  }, [notifications]);

  // Request browser desktop notification permission
  const requestNotificationPermission = async (chatType) => {
    if (!('Notification' in window)) {
      alert('This browser does not support desktop notifications.');
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      setNotificationSettings(prev => ({
        ...prev,
        [chatType]: {
          ...prev[chatType],
          desktopEnabled: true
        }
      }));
    } else {
      alert('Permission for desktop notifications was denied. You may need to enable them in your browser settings.');
      setNotificationSettings(prev => ({
        ...prev,
        [chatType]: {
          ...prev[chatType],
          desktopEnabled: false
        }
      }));
    }
  };

  // Web Audio API Synthesised Chime Sound
  const playNotificationSound = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, ctx.currentTime);
      gain1.gain.setValueAtTime(0.08, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(ctx.currentTime);
      osc1.stop(ctx.currentTime + 0.15);
      
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880.00, ctx.currentTime + 0.08);
      gain2.gain.setValueAtTime(0.08, ctx.currentTime + 0.08);
      gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08 + 0.2);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(ctx.currentTime + 0.08);
      osc2.stop(ctx.currentTime + 0.08 + 0.2);
    } catch (e) {
      console.warn('Sound playback blocked or unsupported', e);
    }
  };

  const playCallStartSound = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(440, ctx.currentTime);
      osc1.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
      gain1.gain.setValueAtTime(0.8, ctx.currentTime); // Increased volume further
      gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(ctx.currentTime);
      osc1.stop(ctx.currentTime + 0.25);
    } catch (e) {
      console.warn('Could not play call start sound', e);
    }
  };

  const addToast = (toast) => {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const addNotificationToHistory = (notification) => {
    const newNotification = {
      id: Date.now() + Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      read: false,
      ...notification
    };
    setNotifications(prev => [newNotification, ...prev].slice(0, 50));
  };

  const isChatMuted = (chat) => {
    if (!chat || !chat.mutedBy) return false;
    const currentId = (user?.id || user?._id)?.toString();
    return chat.mutedBy.some(id => (id._id || id).toString() === currentId);
  };

  const handleToggleMuteChat = async (chatId) => {
    if (!token) return;
    const chat = (chatsRef.current || chats).find(c => c._id === chatId) || (activeChat?._id === chatId ? activeChat : null);
    if (!chat) return;

    const isMuted = isChatMuted(chat);
    const endpoint = isMuted ? 'unmute' : 'mute';

    try {
      const response = await fetch(`${API_BASE_URL}/chats/${chatId}/${endpoint}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        if (data.chat) {
          setChats(prev => prev.map(c => c._id === chatId ? data.chat : c));
          setActiveChat(prev => (prev && prev._id === chatId ? data.chat : prev));
        }
      } else {
        const errorData = await response.json();
        showAlert(errorData.error || `Failed to modify mute settings.`, 'Error');
      }
    } catch (err) {
      console.error(`Error toggling mute status:`, err);
      showAlert(`Network error while modifying mute settings.`, 'Error');
    }
  };

  const triggerNotificationAlert = (chat, message) => {
    if (chat && isChatMuted(chat)) {
      console.log('Chat is muted, skipping notifications.');
      return;
    }

    const isGroup = chat ? chat.isGroup : false;
    const chatType = isGroup ? 'groupChats' : 'userChats';
    const config = notificationSettings[chatType];

    if (config.soundEnabled) {
      playNotificationSound();
    }

    const senderUsername = message.sender?.username || 'Someone';
    const chatName = chat ? (chat.isGroup ? chat.name : senderUsername) : senderUsername;
    const title = chat?.isGroup ? `${chatName} (${senderUsername})` : senderUsername;
    const contentText = message.content || (message.fileUrl ? '📁 Attachment' : 'New message');
    const isMention = user && message.content && new RegExp(`@${user.username}\\b`, 'i').test(message.content);
    
    addNotificationToHistory({
      type: 'message',
      title: chatName,
      message: `${senderUsername}: ${contentText}`,
      chatId: message.chat,
      isMention: isMention
    });

    if (config.inAppBannerEnabled) {
      addToast({
        title: chatName,
        message: `${senderUsername}: ${contentText}`,
        avatar: message.sender?.profilePic || '',
        isMention: isMention,
        onClick: () => {
          const targetChat = chatsRef.current.find(c => c._id === message.chat);
          if (targetChat) setActiveChat(targetChat);
        }
      });
    }

    if (config.desktopEnabled && Notification.permission === 'granted') {
      const notification = new Notification(title, {
        body: contentText,
        icon: '/pwa-192x192.png',
        tag: message.chat
      });
      notification.onclick = () => {
        window.focus();
        const targetChat = chatsRef.current.find(c => c._id === message.chat);
        if (targetChat) setActiveChat(targetChat);
        notification.close();
      };
    }
  };

  const markAllNotificationsAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const clearNotificationHistory = () => {
    setNotifications([]);
  };

  // PWA installation state
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  // Handle PWA automatic update detection and force reload
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      let refreshing = false;
      const handleControllerChange = () => {
        if (!refreshing) {
          refreshing = true;
          window.location.reload();
        }
      };
      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
      return () => {
        navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      };
    }
  }, []);

  // Track if SyncPlay video canvas fullscreen mode is active
  const [isFullscreenActive, setIsFullscreenActive] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      const isSyncPlayFs = Boolean(fsEl && videoPlayerRef.current && fsEl.contains(videoPlayerRef.current));
      setIsFullscreenActive(isSyncPlayFs);
      if (!isSyncPlayFs) {
        setShowFloatingChat(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Handle automatic cache reset on client version update
  useEffect(() => {
    const checkVersionAndResetCache = async () => {
      const APP_VERSION = '1.0.3'; // Increment this value on code updates
      window.APP_VERSION = APP_VERSION; // Expose globally for console access
      const storedVersion = localStorage.getItem('alaap_app_version');
      
      if (storedVersion && storedVersion !== APP_VERSION) {
        console.log(`[Version Check] Mismatch: Local=${storedVersion}, Build=${APP_VERSION}. Wiping cache...`);
        
        try {
          // 1. Unregister all active service workers
          if ('serviceWorker' in navigator) {
            const registrations = await navigator.serviceWorker.getRegistrations();
            for (let registration of registrations) {
              await registration.unregister();
              console.log('[Version Check] Service worker unregistered.');
            }
          }
          
          // 2. Clear all cache namespaces in Cache Storage
          if ('caches' in window) {
            const cacheNames = await caches.keys();
            for (let name of cacheNames) {
              await caches.delete(name);
              console.log(`[Version Check] Cache storage namespace deleted: ${name}`);
            }
          }
          
          // Update version token
          localStorage.setItem('alaap_app_version', APP_VERSION);
          
          // 3. Force clean page reload
          window.location.reload();
        } catch (error) {
          console.error('[Version Check] Cache reset error:', error);
        }
      } else if (!storedVersion) {
        // Fresh client load: set current build version
        localStorage.setItem('alaap_app_version', APP_VERSION);
      }
    };

    checkVersionAndResetCache();
  }, []);

  // Automatically request desktop notification permissions on startup
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      const timer = setTimeout(async () => {
        try {
          const permission = await Notification.requestPermission();
          if (permission === 'granted') {
            console.log('[Notification] Permission granted automatically on startup.');
            setNotificationSettings(prev => {
              const updated = {
                ...prev,
                userChats: { ...prev.userChats, desktopEnabled: true },
                groupChats: { ...prev.groupChats, desktopEnabled: true }
              };
              localStorage.setItem('alaap_notification_settings', JSON.stringify(updated));
              return updated;
            });
          } else {
            console.log('[Notification] Permission denied/dismissed.');
            setNotificationSettings(prev => {
              const updated = {
                ...prev,
                userChats: { ...prev.userChats, desktopEnabled: false },
                groupChats: { ...prev.groupChats, desktopEnabled: false }
              };
              localStorage.setItem('alaap_notification_settings', JSON.stringify(updated));
              return updated;
            });
          }
        } catch (error) {
          console.error('[Notification] Error requesting permission on startup:', error);
        }
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  // Group creation search states
  const [groupMemberSearchQuery, setGroupMemberSearchQuery] = useState('');
  const [groupMemberSearchResults, setGroupMemberSearchResults] = useState([]);

  // Manage Group Members states (for existing groups)
  const [addMemberSearchQuery, setAddMemberSearchQuery] = useState('');
  const [addMemberSearchResults, setAddMemberSearchResults] = useState([]);
  const [sidebarState, setSidebarState] = useState(() => localStorage.getItem('alaap_sidebarState') || 'full');

  // Persist UI states
  useEffect(() => {
    localStorage.setItem('alaap_isAdminOpen', isAdminOpen);
  }, [isAdminOpen]);

  useEffect(() => {
    localStorage.setItem('alaap_isSettingsOpen', isSettingsOpen);
  }, [isSettingsOpen]);

  useEffect(() => {
    localStorage.setItem('alaap_showNotificationCenter', showNotificationCenter);
  }, [showNotificationCenter]);

  useEffect(() => {
    localStorage.setItem('alaap_sidebarState', sidebarState);
  }, [sidebarState]);

  useEffect(() => {
    if (!initialActiveChatRef.current) {
      initialActiveChatRef.current = true;
      return;
    }
    if (activeChat) {
      localStorage.setItem('alaap_activeChatId', activeChat._id);
    } else {
      localStorage.removeItem('alaap_activeChatId');
    }
  }, [activeChat]);

  useEffect(() => {
    if (chats.length > 0 && activeChatIdToRestore.current && !activeChat) {
      const chatToRestore = chats.find(c => c._id === activeChatIdToRestore.current);
      if (chatToRestore) {
        setActiveChat(chatToRestore);
      }
      activeChatIdToRestore.current = null;
    }
  }, [chats, activeChat]);
  const [isInfoPanelOpen, setIsInfoPanelOpen] = useState(false);

  // Group Settings states
  const [groupSettingsName, setGroupSettingsName] = useState('');
  const [groupSettingsPicUrl, setGroupSettingsPicUrl] = useState('');
  const [uploadingGroupPic, setUploadingGroupPic] = useState(false);
  const [groupSettingsError, setGroupSettingsError] = useState('');
  const [groupSettingsSuccess, setGroupSettingsSuccess] = useState('');
  const groupPicFileInputRef = useRef(null);
  
  // Image Lightbox and Annotation states
  const [previewImageUrl, setPreviewImageUrl] = useState(null);
  const [previewImageMsg, setPreviewImageMsg] = useState(null);
  const [isAnnotating, setIsAnnotating] = useState(false);
  const [toolbarPos, setToolbarPos] = useState({ x: 50, y: 120 });
  const [isDrawing, setIsDrawing] = useState(false);
  const [brushColor, setBrushColor] = useState('#ff4d4d');
  const [brushSize, setBrushSize] = useState(5);
  const [tool, setTool] = useState('draw'); // 'draw', 'erase'
  const [history, setHistory] = useState([]);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDraggingToolbar, setIsDraggingToolbar] = useState(false);

  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const lastPos = useRef({ x: 0, y: 0 });
  const dragStart = useRef({ x: 0, y: 0 });

  const closeLightbox = () => {
    setPreviewImageUrl(null);
    setPreviewImageMsg(null);
    setIsAnnotating(false);
    setHistory([]);
  };

  const overlayMouseDownRef = useRef(false);

  const handleOverlayMouseDown = (e) => {
    overlayMouseDownRef.current = (e.target === e.currentTarget);
  };

  const handleOverlayMouseUp = (e) => {
    if (overlayMouseDownRef.current && e.target === e.currentTarget) {
      closeLightbox();
    }
    overlayMouseDownRef.current = false;
  };

  const handleMouseDown = (e) => {
    setIsDraggingToolbar(true);
    dragStart.current = {
      x: e.clientX - toolbarPos.x,
      y: e.clientY - toolbarPos.y
    };
  };

  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length > 0) {
      setIsDraggingToolbar(true);
      dragStart.current = {
        x: e.touches[0].clientX - toolbarPos.x,
        y: e.touches[0].clientY - toolbarPos.y
      };
    }
  };

  useEffect(() => {
    const handleMove = (e) => {
      if (!isDraggingToolbar) return;

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;

      const x = Math.max(10, Math.min(window.innerWidth - 220, clientX - dragStart.current.x));
      const y = Math.max(10, Math.min(window.innerHeight - 280, clientY - dragStart.current.y));

      setToolbarPos({ x, y });
    };

    const handleUp = () => {
      setIsDraggingToolbar(false);
    };

    if (isDraggingToolbar) {
      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleUp);
      window.addEventListener('touchmove', handleMove);
      window.addEventListener('touchend', handleUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleUp);
    };
  }, [isDraggingToolbar]);

  const handleImageLoad = () => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;

    // Clear canvas when a new image is loaded
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHistory([]);
  };

  const getCanvasCursor = () => {
    if (tool === 'erase') {
      const canvas = canvasRef.current;
      if (!canvas) return 'cell';
      const rect = canvas.getBoundingClientRect();
      const scale = rect.width / canvas.width;
      const screenBrushSize = Math.max(6, brushSize * scale);
      
      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="${screenBrushSize + 4}" height="${screenBrushSize + 4}" viewBox="0 0 ${screenBrushSize + 4} ${screenBrushSize + 4}">
          <circle cx="${(screenBrushSize + 4) / 2}" cy="${(screenBrushSize + 4) / 2}" r="${screenBrushSize / 2}" fill="none" stroke="white" stroke-width="1.5"/>
          <circle cx="${(screenBrushSize + 4) / 2}" cy="${(screenBrushSize + 4) / 2}" r="${screenBrushSize / 2}" fill="none" stroke="black" stroke-width="1" stroke-dasharray="2 2"/>
        </svg>
      `;
      const encoded = btoa(svg);
      const center = (screenBrushSize + 4) / 2;
      return `url("data:image/svg+xml;base64,${encoded}") ${center} ${center}, auto`;
    } else {
      // Pen tool cursor: a pencil SVG pointing to bottom-left tip (2, 22)
      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" fill="rgba(0, 0, 0, 0.5)"/>
          <path d="m15 5 4 4" stroke="white" stroke-width="2"/>
        </svg>
      `;
      const encoded = btoa(svg);
      return `url("data:image/svg+xml;base64,${encoded}") 2 22, auto`;
    }
  };

  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    let clientX, clientY;
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    return { x, y };
  };

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Save current canvas state to history for undo
    const currentState = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setHistory(prev => [...prev, currentState]);

    const { x, y } = getCoordinates(e);
    lastPos.current = { x, y };
    setIsDrawing(true);

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y);
    ctx.strokeStyle = tool === 'erase' ? 'rgba(0,0,0,1)' : brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = tool === 'erase' ? 'destination-out' : 'source-over';
    ctx.stroke();
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoordinates(e);

    ctx.beginPath();
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(x, y);
    ctx.strokeStyle = tool === 'erase' ? 'rgba(0,0,0,1)' : brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = tool === 'erase' ? 'destination-out' : 'source-over';
    ctx.stroke();

    lastPos.current = { x, y };
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const undo = () => {
    if (history.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const previousState = history[history.length - 1];
    ctx.putImageData(previousState, 0, 0);
    setHistory(prev => prev.slice(0, -1));
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const currentState = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setHistory(prev => [...prev, currentState]);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleUpdateImage = async () => {
    if (!previewImageMsg || !canvasRef.current || !imgRef.current) return;
    setIsUpdating(true);

    try {
      const canvas = canvasRef.current;
      const img = imgRef.current;

      const mergeCanvas = document.createElement('canvas');
      mergeCanvas.width = img.naturalWidth;
      mergeCanvas.height = img.naturalHeight;
      const mergeCtx = mergeCanvas.getContext('2d');

      mergeCtx.drawImage(img, 0, 0);
      mergeCtx.drawImage(canvas, 0, 0);

      mergeCanvas.toBlob(async (blob) => {
        if (!blob) {
          setIsUpdating(false);
          showAlert('Failed to generate image data.', 'Error');
          return;
        }

        const formData = new FormData();
        const origName = previewImageMsg.fileName || 'annotated_image.png';
        const dotIdx = origName.lastIndexOf('.');
        const nameWithoutExt = dotIdx > -1 ? origName.substring(0, dotIdx) : origName;
        const finalName = `${nameWithoutExt}_annotated.png`;

        formData.append('file', blob, finalName);

        try {
          const response = await fetch(`${API_BASE_URL}/upload`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`
            },
            body: formData
          });

          if (response.ok) {
            const uploadData = await response.json();

            socketRef.current.emit('edit_message', {
              messageId: previewImageMsg._id,
              fileUrl: uploadData.fileUrl,
              fileName: uploadData.fileName,
              fileType: uploadData.fileType,
              fileSize: uploadData.fileSize
            });

            setPreviewImageUrl(uploadData.fileUrl);
            setPreviewImageMsg(prev => ({
              ...prev,
              fileUrl: uploadData.fileUrl,
              fileName: uploadData.fileName,
              fileType: uploadData.fileType,
              fileSize: uploadData.fileSize
            }));

            setIsAnnotating(false);
            setHistory([]);

            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
          } else {
            const errData = await response.json();
            showAlert(errData.error || 'Failed to upload annotated image.', 'Error');
          }
        } catch (uploadErr) {
          console.error('Error uploading annotated image:', uploadErr);
          showAlert('Failed to send annotated image to server.', 'Error');
        } finally {
          setIsUpdating(false);
        }
      }, 'image/png');

    } catch (err) {
      console.error('Error merging images:', err);
      showAlert('An error occurred while merging annotations.', 'Error');
      setIsUpdating(false);
    }
  };

  // Video Popup Player state
  const [popupVideo, setPopupVideo] = useState(null);

  // YouTube Dropdown state
  const [ytDropdown, setYtDropdown] = useState({
    isOpen: false,
    url: '',
    x: 0,
    y: 0
  });
  const [syncPlayActive, setSyncPlayActive] = useState(false);
  const [syncPlayClosing, setSyncPlayClosing] = useState(false);
  const syncPlayCloseTimerRef = useRef(null);
  const syncPlayActiveRef = useRef(syncPlayActive);
  useEffect(() => { syncPlayActiveRef.current = syncPlayActive; }, [syncPlayActive]);

  const userRef = useRef(user);
  useEffect(() => { userRef.current = user; }, [user]);

  const [syncPlayLayoutReversed, setSyncPlayLayoutReversed] = useState(() => {
    try {
      return localStorage.getItem('alaap_sync_play_layout_reversed') === 'true';
    } catch (e) {
      return false;
    }
  });

  useEffect(() => {
    localStorage.setItem('alaap_sync_play_layout_reversed', syncPlayLayoutReversed);
  }, [syncPlayLayoutReversed]);
  const [syncPlayVideoId, setSyncPlayVideoId] = useState('');
  const syncPlayVideoIdRef = useRef(syncPlayVideoId);
  useEffect(() => { syncPlayVideoIdRef.current = syncPlayVideoId; }, [syncPlayVideoId]);
  
  const [syncPlayVideoUrl, setSyncPlayVideoUrl] = useState('');
  const syncPlayVideoUrlRef = useRef(syncPlayVideoUrl);
  useEffect(() => { syncPlayVideoUrlRef.current = syncPlayVideoUrl; }, [syncPlayVideoUrl]);

  const [syncPlayDownloadStatus, setSyncPlayDownloadStatus] = useState('idle');
  const syncPlayDownloadStatusRef = useRef(syncPlayDownloadStatus);
  useEffect(() => { syncPlayDownloadStatusRef.current = syncPlayDownloadStatus; }, [syncPlayDownloadStatus]);

  const [syncPlayDownloadProgress, setSyncPlayDownloadProgress] = useState(0);
  const [syncPlayDownloadError, setSyncPlayDownloadError] = useState('');
  const [syncPlayDownloadDetails, setSyncPlayDownloadDetails] = useState({
    stage: 'metadata',
    stageName: 'Extracting Video Metadata',
    speed: '',
    eta: '',
    downloadedSize: '',
    totalSize: ''
  });
  const videoPlayerRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const ytPlayerReadyRef = useRef(false);
  const suppressLocalSyncUntilRef = useRef(0);
  const suppressLocalSync = (durationMs = 600) => {
    const until = Date.now() + durationMs;
    if (until > suppressLocalSyncUntilRef.current) {
      suppressLocalSyncUntilRef.current = until;
    }
  };
  const isLocalSyncSuppressed = () => Date.now() < suppressLocalSyncUntilRef.current;

  const serverClockOffsetRef = useRef(null); // serverTime - clientDateNow (ms)
  const clockSyncRef = useRef({ bestRttMs: Infinity, measuredAtMs: 0 });
  const bufferingReportedRef = useRef(false); // true while the server has been told this player is stalled
  const stalledTicksRef = useRef(0);
  const bufferReportGraceUntilRef = useRef(0); // after a self-initiated resync, catch up alone before holding the group
  const driftCorrectingRef = useRef(false);
  const [syncPlayWaitingFor, setSyncPlayWaitingFor] = useState([]); // usernames the group is waiting on while they buffer

  // NTP-style offset: a probe's error is bounded by its round trip, so the lowest-RTT sample wins.
  // Measurements age out after a minute so the estimate follows clock drift and network changes.
  const applyServerClockSample = (serverTime, sentAtMs, receivedAtMs) => {
    if (!serverTime) return;
    const rttMs = Math.max(0, receivedAtMs - sentAtMs);
    const best = clockSyncRef.current;
    const isStale = (receivedAtMs - best.measuredAtMs) > 60000;
    if (serverClockOffsetRef.current === null || isStale || rttMs <= best.bestRttMs) {
      serverClockOffsetRef.current = serverTime + (rttMs / 2) - receivedAtMs;
      clockSyncRef.current = { bestRttMs: rttMs, measuredAtMs: receivedAtMs };
    }
  };

  const measureServerClockOffset = (samples = 4) => {
    const sock = socketRef.current;
    if (!sock || !sock.connected) return;
    let remaining = samples;
    const probe = () => {
      const sentAtMs = Date.now();
      sock.emit('sync_play_time', {}, (reply) => {
        applyServerClockSample(reply?.serverTime, sentAtMs, Date.now());
        remaining -= 1;
        if (remaining > 0 && sock.connected) setTimeout(probe, 150);
      });
    };
    probe();
  };

  // Seconds a server-stamped message spent in transit, using the measured clock offset
  const getServerTransitSec = (serverTime, nowMs, fallbackSec = 0) => {
    if (!serverTime || serverClockOffsetRef.current === null) return fallbackSec;
    return Math.max(0, Math.min(2, ((nowMs + serverClockOffsetRef.current) - serverTime) / 1000));
  };

  const setSyncPlayBufferingReported = (buffering) => {
    if (bufferingReportedRef.current === buffering) return;
    bufferingReportedRef.current = buffering;
    if (!buffering) stalledTicksRef.current = 0;
    const chatId = activeChatRef.current?._id;
    if (chatId && socketRef.current?.connected) {
      socketRef.current.emit('sync_play_buffering', { chatId, buffering });
    }
  };

  // Adopt the group's shared playback speed locally
  const applySharedPlaybackRate = (rate) => {
    const nextRate = Number(rate);
    if (!isFinite(nextRate) || nextRate <= 0) return videoPlaybackRateRef.current || 1;
    if (Math.abs((videoPlaybackRateRef.current || 1) - nextRate) > 0.001) {
      videoPlaybackRateRef.current = nextRate;
      setVideoPlaybackRate(nextRate);
      if (videoPlayerRef.current) {
        videoPlayerRef.current.playbackRate = nextRate;
      }
    }
    return nextRate;
  };
  const authoritativeSyncRef = useRef(null); // { chatId, videoId, anchorTime, anchorLocalMs, isPlaying, durationSec, version, activeViewerCount }
  const pendingSyncApplyRef = useRef(null); // { chatId, videoId, anchorTime, anchorLocalMs, isPlaying, durationSec }
  const lastAppliedVersionRef = useRef({});
  const lastAutoSeekMsRef = useRef(0);
  const [syncPlayAutoplayBlocked, setSyncPlayAutoplayBlocked] = useState(false);

  const [syncPlayIsPlaying, setSyncPlayIsPlaying] = useState(false);
  const syncPlayIsPlayingRef = useRef(syncPlayIsPlaying);
  useEffect(() => { syncPlayIsPlayingRef.current = syncPlayIsPlaying; }, [syncPlayIsPlaying]);
  const [syncPlayInputUrl, setSyncPlayInputUrl] = useState('');
  const [isVideoSourceModalOpen, setIsVideoSourceModalOpen] = useState(false);

  const [cardMenuOpenId, setCardMenuOpenId] = useState(null);

  useEffect(() => {
    const handleClickOutside = () => {
      if (cardMenuOpenId !== null) {
        setCardMenuOpenId(null);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [cardMenuOpenId]);

  // Custom Video Player States
  const [videoCurrentTime, setVideoCurrentTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [videoBufferedRanges, setVideoBufferedRanges] = useState([]);
  const [videoVolume, setVideoVolume] = useState(1);
  const [videoMuted, setVideoMuted] = useState(false);
  const [showCustomControls, setShowCustomControls] = useState(true);
  const controlsTimeoutRef = useRef(null);
  const lastVideoTouchAtRef = useRef(0);
  const isDraggingTimelineRef = useRef(false);
  const timelineContainerRef = useRef(null);
  const [isDraggingTimeline, setIsDraggingTimeline] = useState(false);
  const [isHoveringTimeline, setIsHoveringTimeline] = useState(false);
  const [videoPlaybackRate, setVideoPlaybackRate] = useState(1);
  const videoPlaybackRateRef = useRef(videoPlaybackRate);
  useEffect(() => { videoPlaybackRateRef.current = videoPlaybackRate; }, [videoPlaybackRate]);
  const [isHoveringCustomVolume, setIsHoveringCustomVolume] = useState(false);
  const clickTimeoutRef = useRef(null);
  const jellyfinDurationRef = useRef(null);
  const [skipIndicator, setSkipIndicator] = useState(null);
  const [syncLagSec, setSyncLagSec] = useState(0);
  const peerProgressMapRef = useRef({});
  const lastSeekTimeRef = useRef(0);
  const timelineProgressBarRef = useRef(null);
  const lastDisplayedSecRef = useRef(-1);
  const lastBufferedPctRef = useRef(-1);
  const lastSyncLagRef = useRef(0);
  const [isVideoBuffering, setIsVideoBuffering] = useState(false);

  const [jellyfinStatus, setJellyfinStatus] = useState({ configured: false, globalEnabled: false, userEnabled: false, canUseJellyfin: false });
  const [externalVideosStatus, setExternalVideosStatus] = useState({ configured: true, globalEnabled: true, canUseExternalVideos: false, ytDownloadEnabled: true });

  const fetchJellyfinStatus = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/jellyfin/status`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setJellyfinStatus(data);
      }
    } catch (e) {
      console.error('Failed to fetch Jellyfin status:', e);
    }
  };

  const fetchExternalVideosStatus = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/external-videos/status`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setExternalVideosStatus(data);
      }
    } catch (e) {
      console.error('Failed to fetch External Videos status:', e);
    }
  };

  useEffect(() => {
    fetchJellyfinStatus();
    fetchExternalVideosStatus();
  }, [token]);

  // Floating Chat States & Refs
  const getDefaultFloatingChatHeight = () => typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.6) : 400;

  const [showFloatingChat, setShowFloatingChat] = useState(false);
  const [floatingChatInput, setFloatingChatInput] = useState('');
  const [isHoveringFloatingChat, setIsHoveringFloatingChat] = useState(false);
  const floatingChatFeedRef = useRef(null);
  const [floatingChatPos, setFloatingChatPos] = useState({ left: null, top: null });
  const [isDraggingFloatingChat, setIsDraggingFloatingChat] = useState(false);
  const dragStartOffset = useRef({ x: 0, y: 0 });
  const floatingChatContainerRef = useRef(null);
  const [floatingChatSize, setFloatingChatSize] = useState(() => ({ 
    width: 340, 
    height: getDefaultFloatingChatHeight() 
  }));
  const [isResizing, setIsResizing] = useState(false);
  const resizeStartData = useRef({ startX: 0, startY: 0, startWidth: 0, startHeight: 0, startLeft: 0, startTop: 0, handleType: '' });

  const floatingChatInputRef = useRef(null);

  // Floating Chat Emoji & Upload States
  const [floatingEmojiPickerOpen, setFloatingEmojiPickerOpen] = useState(false);
  const [floatingEmojiSearch, setFloatingEmojiSearch] = useState('');
  const [floatingEmojiCategory, setFloatingEmojiCategory] = useState('All');
  const floatingEmojiPickerRef = useRef(null);

  useEffect(() => {
    function handleClickOutsideFloatingEmoji(event) {
      if (floatingEmojiPickerRef.current && !floatingEmojiPickerRef.current.contains(event.target)) {
        setFloatingEmojiPickerOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutsideFloatingEmoji);
    return () => {
      document.removeEventListener('mousedown', handleClickOutsideFloatingEmoji);
    };
  }, []);

  const handleFloatingEmojiClick = (emoji, e) => {
    e?.preventDefault();
    const input = floatingChatInputRef.current;
    const wasFocused = Boolean(input && document.activeElement === input);
    setFloatingChatInput(prev => prev + emoji);
    if (!isMobileViewport || wasFocused) {
      setTimeout(() => {
        if (floatingChatInputRef.current) {
          floatingChatInputRef.current.focus();
        }
      }, 0);
    }
  };

  const getFloatingFilteredEmojis = () => {
    if (!floatingEmojiSearch) {
      if (floatingEmojiCategory === 'All') return EMOJI_CATEGORIES;
      return EMOJI_CATEGORIES.filter(cat => cat.name === floatingEmojiCategory);
    }
    const q = floatingEmojiSearch.toLowerCase();
    const result = [];
    EMOJI_CATEGORIES.forEach(cat => {
      const matched = cat.emojis.filter(emoji => {
        const keywords = EMOJI_KEYWORDS[emoji] || '';
        return keywords.includes(q) || emoji.includes(q);
      });
      if (matched.length > 0) {
        result.push({ name: cat.name, emojis: matched });
      }
    });
    return result;
  };


  // SyncPlay History States
  const [syncPlayHistory, setSyncPlayHistory] = useState([]);
  const [showSyncPlayHistoryTab, setShowSyncPlayHistoryTab] = useState(false);
  const showSyncPlayHistoryTabRef = useRef(showSyncPlayHistoryTab);
  useEffect(() => { showSyncPlayHistoryTabRef.current = showSyncPlayHistoryTab; }, [showSyncPlayHistoryTab]);

  useEffect(() => {
    if (!syncPlayActive) {
      setIsVideoSourceModalOpen(false);
      setShowFloatingChat(false);
      setIsHoveringFloatingChat(false);
      setFloatingChatPos({ left: null, top: null });
      setFloatingChatSize({ width: 340, height: getDefaultFloatingChatHeight() });
    }
  }, [syncPlayActive]);

  useEffect(() => {
    if (isHoveringFloatingChat) {
      setShowCustomControls(true);
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
    } else if (showFloatingChat) {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
      controlsTimeoutRef.current = setTimeout(() => {
        setShowCustomControls(false);
      }, 3000);
    }
  }, [isHoveringFloatingChat, showFloatingChat]);

  useEffect(() => {
    if (showFloatingChat && floatingChatFeedRef.current) {
      floatingChatFeedRef.current.scrollTop = floatingChatFeedRef.current.scrollHeight;
    }
  }, [messages, showFloatingChat]);

  const [customDialog, setCustomDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'alert',
    inputValue: '',
    onConfirm: null,
    onCancel: null
  });

  const showAlert = (message, title = 'Notification') => {
    return new Promise((resolve) => {
      setCustomDialog({
        isOpen: true,
        title,
        message,
        type: 'alert',
        inputValue: '',
        onConfirm: () => {
          setCustomDialog(prev => ({ ...prev, isOpen: false }));
          resolve();
        },
        onCancel: null
      });
    });
  };

  const showConfirm = (message, title = 'Confirm Action') => {
    return new Promise((resolve) => {
      setCustomDialog({
        isOpen: true,
        title,
        message,
        type: 'confirm',
        inputValue: '',
        onConfirm: () => {
          setCustomDialog(prev => ({ ...prev, isOpen: false }));
          resolve(true);
        },
        onCancel: () => {
          setCustomDialog(prev => ({ ...prev, isOpen: false }));
          resolve(false);
        }
      });
    });
  };

  const showPrompt = (message, defaultValue = '', title = 'Input Required') => {
    return new Promise((resolve) => {
      setCustomDialog({
        isOpen: true,
        title,
        message,
        type: 'prompt',
        inputValue: defaultValue,
        onConfirm: (val) => {
          setCustomDialog(prev => ({ ...prev, isOpen: false }));
          resolve(val);
        },
        onCancel: () => {
          setCustomDialog(prev => ({ ...prev, isOpen: false }));
          resolve(null);
        }
      });
    });
  };

  const alert = (message) => {
    showAlert(message);
  };




  const handleGroupMemberSearch = async (e) => {
    const val = e.target.value;
    setGroupMemberSearchQuery(val);
    if (val.trim().length < 2) {
      setGroupMemberSearchResults([]);
      return;
    }
    try {
      const response = await fetch(`${API_BASE_URL}/users/search?username=${val}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setGroupMemberSearchResults(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddMemberSearch = async (e) => {
    const val = e.target.value;
    setAddMemberSearchQuery(val);
    const targetChat = activeChatRef.current || activeChat;
    const targetChatId = targetChat?._id;
    const currentUserId = (user?.id || user?._id)?.toString();
    const isGroupAdmin = Boolean(
      targetChat?.isGroup &&
      currentUserId &&
      (
        (targetChat.creator?._id || targetChat.creator)?.toString() === currentUserId ||
        (targetChat.adminMembers || []).some(id => (id?._id || id)?.toString() === currentUserId)
      )
    );

    if (!isGroupAdmin || val.trim().length < 2) {
      setAddMemberSearchResults([]);
      return;
    }
    try {
      const response = await fetch(`${API_BASE_URL}/users/search?username=${encodeURIComponent(val.trim())}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        if (activeChatRef.current?._id !== targetChatId) return;
        const latestMembers = activeChatRef.current?.members || targetChat.members || [];
        const filtered = data.filter(
          u => !latestMembers.some(m => (m?._id || m)?.toString() === u._id?.toString())
        );
        setAddMemberSearchResults(filtered);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddMemberToGroup = async (targetUserId) => {
    if (!activeChat) return;
    try {
      const response = await fetch(`${API_BASE_URL}/chats/${activeChat._id}/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ userId: targetUserId })
      });
      
      const updatedChat = await response.json();
      if (response.ok) {
        setActiveChat(updatedChat);
        setChats(prev => prev.map(c => c._id === updatedChat._id ? updatedChat : c));
        setAddMemberSearchResults(prev => prev.filter(u => u._id !== targetUserId));
      } else {
        alert(updatedChat.error || 'Failed to add user.');
      }
    } catch (err) {
      console.error(err);
      alert('Error adding member to group.');
    }
  };

  const handleRemoveMemberFromGroup = async (targetUserId) => {
    if (!activeChat) return;
    const confirmed = await showConfirm('Are you sure you want to remove this member from the group?');
    if (!confirmed) return;
    try {
      const response = await fetch(`${API_BASE_URL}/chats/${activeChat._id}/remove`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ userId: targetUserId })
      });
      
      const updatedChat = await response.json();
      if (response.ok) {
        setActiveChat(updatedChat);
        setChats(prev => prev.map(c => c._id === updatedChat._id ? updatedChat : c));
        showAlert('User removed from group successfully!');
      } else {
        showAlert(updatedChat.error || 'Failed to remove user.');
      }
    } catch (err) {
      console.error(err);
      showAlert('Error removing member from group.');
    }
  };

  useEffect(() => {
    if (activeChat) {
      setGroupSettingsName(activeChat.name || '');
      setGroupSettingsPicUrl(activeChat.groupPic || '');
    }
  }, [activeChat]);

  useEffect(() => {
    setGroupSettingsError('');
    setGroupSettingsSuccess('');
    setUploadingGroupPic(false);
    setAddMemberSearchQuery('');
    setAddMemberSearchResults([]);
    setSyncPlayInputUrl('');
    setIsVideoSourceModalOpen(false);
    setShowFloatingChat(false);
    setFloatingChatInput('');
    setFloatingEmojiPickerOpen(false);
    setFloatingEmojiSearch('');
    setSkipIndicator(null);
  }, [activeChat?._id]);

  const handleUpdateGroupSettings = async (e) => {
    if (e) e.preventDefault();
    if (!activeChat) return;
    if (!groupSettingsName.trim()) {
      setGroupSettingsError('Group name cannot be empty.');
      return;
    }

    setGroupSettingsError('');
    setGroupSettingsSuccess('');

    try {
      const response = await fetch(`${API_BASE_URL}/chats/${activeChat._id}/update`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: groupSettingsName.trim(),
          groupPic: groupSettingsPicUrl
        })
      });

      const updatedChat = await response.json();
      if (response.ok) {
        setActiveChat(updatedChat);
        setChats(prev => prev.map(c => c._id === updatedChat._id ? updatedChat : c));
        setGroupSettingsSuccess('Group settings updated successfully!');
        setTimeout(() => {
          setGroupSettingsSuccess('');
        }, 3000);
      } else {
        setGroupSettingsError(updatedChat.error || 'Failed to update group settings.');
      }
    } catch (err) {
      console.error(err);
      setGroupSettingsError('Error updating group settings.');
    }
  };

  const handleGroupPicUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingGroupPic(true);
    setGroupSettingsError('');
    setGroupSettingsSuccess('');
    
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        setGroupSettingsPicUrl(data.fileUrl);
        
        // Auto-save the new group photo
        try {
          const updateResponse = await fetch(`${API_BASE_URL}/chats/${activeChat._id}/update`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              name: groupSettingsName.trim(),
              groupPic: data.fileUrl
            })
          });
          const updatedChat = await updateResponse.json();
          if (updateResponse.ok) {
            setActiveChat(updatedChat);
            setChats(prev => prev.map(c => c._id === updatedChat._id ? updatedChat : c));
            setGroupSettingsSuccess('Group photo updated successfully!');
            setTimeout(() => {
              setGroupSettingsSuccess('');
            }, 3000);
          } else {
            setGroupSettingsError(updatedChat.error || 'Failed to update group photo.');
          }
        } catch (updateErr) {
          console.error(updateErr);
          setGroupSettingsError('Error updating group photo.');
        }

      } else {
        setGroupSettingsError('Failed to upload group photo.');
      }
    } catch (err) {
      console.error(err);
      setGroupSettingsError('Error uploading group photo.');
    } finally {
      setUploadingGroupPic(false);
    }
  };

  const handleYoutubeLinkClick = (e, url) => {
    e.preventDefault();
    if (!activeChat) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }

    // Check if block relationship exists
    const isBlockedOrBlocker = (() => {
      if (!activeChat.isGroup) {
        const otherMember = activeChat.members.find(m => m._id !== user?.id);
        if (otherMember) {
          const amBlocked = otherMember.blockedUsers?.includes(user?.id);
          const iBlocked = (user?.blockedUsers || []).includes(otherMember._id);
          return !!(amBlocked || iBlocked);
        }
      }
      return false;
    })();

    if (isBlockedOrBlocker) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    let x = rect.left;
    if (x + 180 > window.innerWidth) {
      x = rect.right - 180;
    }
    let y = rect.bottom;
    if (y + 100 > window.innerHeight) {
      y = rect.top - 85;
    }
    setYtDropdown({
      isOpen: true,
      url: url,
      x: x,
      y: y
    });
  };

  const renderMessageContent = (msg) => {
    const text = msg.content || '';
    if (!text) return null;

    // Regular expression to extract URLs
    const urlRegex = /(https?:\/\/[^\s]+)/gi;
    
    // Split the text by URLs
    const parts = text.split(urlRegex);
    
    return parts.map((part, i) => {
      if (part.match(urlRegex)) {
        const isYT = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/i.test(part);
        if (isYT) {
          return (
            <a 
              key={i} 
              href={part} 
              onClick={(e) => handleYoutubeLinkClick(e, part)}
              style={{
                color: 'var(--secondary)',
                textDecoration: 'underline',
                cursor: 'pointer',
                fontWeight: '600'
              }}
            >
              {part}
            </a>
          );
        } else {
          return (
            <a 
              key={i} 
              href={part} 
              target="_blank" 
              rel="noopener noreferrer"
              style={{
                color: 'var(--secondary)',
                textDecoration: 'underline',
                fontWeight: '600'
              }}
            >
              {part}
            </a>
          );
        }
      }
      
      const mentionRegex = /(@[a-zA-Z0-9_]+)/g;
      const textParts = part.split(mentionRegex);
      return textParts.map((tPart, j) => {
        if (tPart.match(mentionRegex)) {
          const uname = tPart.substring(1);
          const isValidMention = activeChat?.members?.some(m => m.username.toLowerCase() === uname.toLowerCase());
          if (!isValidMention) return tPart;
          
          const senderUname = msg.sender?.username || (typeof msg.sender === 'string' ? '' : msg.sender?.username);
          const isSelfMention = senderUname && senderUname.toLowerCase() === uname.toLowerCase();
          if (isSelfMention) return tPart;
          
          const isMe = user?.username?.toLowerCase() === uname.toLowerCase();
          return (
            <span 
              key={`${i}-${j}`} 
              style={{
                color: isMe ? '#eab308' : '#38bdf8',
                fontWeight: '600',
                background: isMe ? 'rgba(234, 179, 8, 0.15)' : 'rgba(56, 189, 248, 0.15)',
                padding: '0 4px',
                borderRadius: '4px',
                marginLeft: '1px',
                marginRight: '1px'
              }}
            >
              {tPart}
            </span>
          );
        }
        return tPart;
      });
    });
  };



  // Emoji helper functions (avoids mobile virtual keyboard on/off flicker when tapping emojis)
  const handleEmojiClick = (emoji, e) => {
    e?.preventDefault();
    const input = messageInputRef.current || document.querySelector('.chat-text-input-inside, .chat-text-input');
    const wasFocused = Boolean(input && document.activeElement === input);

    const text = messageInput;
    const rawStart = wasFocused
      ? (input.selectionStart ?? text.length)
      : (messageCursorRef.current.start ?? text.length);
    const rawEnd = wasFocused
      ? (input.selectionEnd ?? rawStart)
      : (messageCursorRef.current.end ?? rawStart);
    const start = Math.max(0, Math.min(text.length, rawStart));
    const end = Math.max(start, Math.min(text.length, rawEnd));

    const before = text.substring(0, start);
    const after = text.substring(end);
    const nextPos = start + emoji.length;

    messageCursorRef.current = { start: nextPos, end: nextPos };
    setMessageInput(before + emoji + after);

    // Only keep/restore focus on desktop OR if the input was already actively focused
    if (input && (!isMobileViewport || wasFocused)) {
      requestAnimationFrame(() => {
        if (document.activeElement !== input) {
          input.focus({ preventScroll: true });
        }
        try {
          input.setSelectionRange(nextPos, nextPos);
        } catch {}
      });
    }
  };

  const getFilteredEmojis = () => {
    if (!emojiSearch) {
      if (selectedEmojiCategory !== 'All') {
        return EMOJI_CATEGORIES.filter(cat => cat.name === selectedEmojiCategory);
      }
      return EMOJI_CATEGORIES;
    }
    
    const query = emojiSearch.toLowerCase();
    return EMOJI_CATEGORIES.map(category => {
      const matchingEmojis = category.emojis.filter(emoji => {
        const keywords = EMOJI_KEYWORDS[emoji] || '';
        return keywords.toLowerCase().includes(query) || category.name.toLowerCase().includes(query);
      });
      
      if (matchingEmojis.length > 0) {
        return {
          ...category,
          emojis: matchingEmojis
        };
      }
      return null;
    }).filter(Boolean);
  };

  // Voice recording functions
  const startRecording = async () => {
    if (isRecording) return;

    // Show the recording bar immediately on tap (zero wait for mobile PWA getUserMedia warm-up)
    audioChunksRef.current = [];
    isRecordingCancelledRef.current = false;
    recordingTimeRef.current = 0;
    setIsRecording(true);
    setIsRecordingPaused(false);
    setRecordingTime(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true
        }
      });

      // If user tapped cancel while the microphone was still initializing, release immediately
      if (isRecordingCancelledRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      const options = typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.('audio/webm')
        ? { mimeType: 'audio/webm' }
        : undefined;
      
      let recorder;
      try {
        recorder = options ? new MediaRecorder(stream, options) : new MediaRecorder(stream);
      } catch (e) {
        recorder = new MediaRecorder(stream);
      }
      
      mediaRecorderRef.current = recorder;
      
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      recorder.onstop = async () => {
        const recordedDuration = Math.max(1, recordingTimeRef.current);
        stream.getTracks().forEach(track => track.stop());
        
        if (isRecordingCancelledRef.current) {
          return;
        }
        
        if (audioChunksRef.current.length === 0) return;
        
        const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (audioBlob.size < 1000) {
          return;
        }
        
        await sendVoiceBlob(audioBlob, recordedDuration);
      };
      
      recorder.start(250);
      
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      recordingTimerRef.current = setInterval(() => {
        recordingTimeRef.current += 1;
        setRecordingTime(recordingTimeRef.current);
      }, 1000);
      
    } catch (err) {
      console.error('Failed to start recording:', err);
      cleanupRecordingState();
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const cancelRecording = () => {
    isRecordingCancelledRef.current = true;
    audioChunksRef.current = [];
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {}
    }
    mediaRecorderRef.current = null;
    cleanupRecordingState();
  };
  
  const stopAndSendRecording = () => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
      isRecordingCancelledRef.current = true;
      cleanupRecordingState();
      return;
    }
    mediaRecorderRef.current.stop();
    cleanupRecordingState();
  };
  
  const pauseRecording = () => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== 'recording') return;
    mediaRecorderRef.current.pause();
    setIsRecordingPaused(true);
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  const resumeRecording = () => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== 'paused') return;
    mediaRecorderRef.current.resume();
    setIsRecordingPaused(false);
    recordingTimerRef.current = setInterval(() => {
      recordingTimeRef.current += 1;
      setRecordingTime(recordingTimeRef.current);
    }, 1000);
  };
  
  const cleanupRecordingState = () => {
    setIsRecording(false);
    setIsRecordingPaused(false);
    setRecordingTime(0);
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  const sendVoiceBlob = async (audioBlob, recordedDuration = 0) => {
    const targetChat = activeChatRef.current || activeChat;
    if (!targetChat?._id) return;
    const targetChatId = String(targetChat._id);
    const replySnapshot = replyingToMessage;
    const tempId = `temp-voice-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const blobUrl = URL.createObjectURL(audioBlob);

    // Immediately show the voice message bubble in chat with an uploading wheel in the play button
    const optimisticMsg = {
      _id: tempId,
      chat: targetChatId,
      sender: {
        _id: user?.id || user?._id,
        username: user?.username,
        profilePic: user?.profilePic
      },
      content: '',
      fileUrl: blobUrl,
      fileName: 'Voice Message.webm',
      fileType: audioBlob.type || 'audio/webm',
      fileSize: audioBlob.size,
      replyTo: replySnapshot || null,
      createdAt: new Date().toISOString(),
      isUploading: true,
      localDuration: recordedDuration
    };

    setReplyingToMessage(null);
    if (activeChatRef.current && String(activeChatRef.current._id) === targetChatId) {
      setMessages(prev => {
        const next = [...prev, optimisticMsg];
        messagesCacheRef.current[targetChatId] = next;
        return next;
      });
      scrollToBottom(true);
    }

    const file = new File([audioBlob], `voice-msg-${Date.now()}.webm`, {
      type: audioBlob.type || 'audio/webm'
    });
    
    const formData = new FormData();
    formData.append('file', file);

    const removeOptimisticVoice = () => {
      setMessages(prev => prev.filter(m => m._id !== tempId));
      if (Array.isArray(messagesCacheRef.current[targetChatId])) {
        messagesCacheRef.current[targetChatId] = messagesCacheRef.current[targetChatId].filter(m => m._id !== tempId);
      }
      URL.revokeObjectURL(blobUrl);
    };
    
    try {
      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });
      
      if (response.ok) {
        const uploadData = await response.json();
        pendingVoiceUploadsRef.current.set(uploadData.fileUrl, { tempId, blobUrl });
        
        const messageData = {
          chatId: targetChatId,
          content: '',
          fileUrl: uploadData.fileUrl,
          fileName: 'Voice Message.webm',
          fileType: uploadData.fileType || 'audio/webm',
          fileSize: uploadData.fileSize,
          replyTo: replySnapshot ? replySnapshot._id : null
        };
        
        socketRef.current.emit('send_message', messageData, (ack) => {
          if (ack?.ok && ack.message) {
            applyConfirmedMessage(ack.message, tempId);
          } else if (ack && !ack.ok) {
            pendingVoiceUploadsRef.current.delete(uploadData.fileUrl);
            removeOptimisticVoice();
            alert(ack.error || 'Failed to send voice message.');
          }
        });
      } else {
        removeOptimisticVoice();
        alert('Failed to upload voice message.');
      }
    } catch (err) {
      console.error('Error uploading voice message:', err);
      removeOptimisticVoice();
      alert('Error sending voice message.');
    }
  };

  const handleReactToMessage = (messageId, emoji) => {
    if (!socketRef.current) return;
    socketRef.current.emit('react_message', { messageId, emoji });
    setActiveReactionMessageId(null);
  };

  const getAggregatedReactions = (reactionsList) => {
    if (!reactionsList || !activeChat) return [];
    const agg = {};
    reactionsList.forEach(r => {
      if (!r) return;
      const targetUserId = r.user?._id || r.user;
      if (!targetUserId) return;
      const targetUserStr = targetUserId.toString();
      
      const userObj = activeChat.members.find(m => {
        if (!m) return false;
        const memberId = m._id || m;
        return memberId.toString() === targetUserStr;
      });
      const username = userObj ? userObj.username : 'Someone';
      
      if (!agg[r.emoji]) {
        agg[r.emoji] = {
          emoji: r.emoji,
          count: 0,
          hasReacted: false,
          usernames: []
        };
      }
      agg[r.emoji].count += 1;
      agg[r.emoji].usernames.push(username);
      
      const currentUserId = user?.id || user?._id;
      if (currentUserId && targetUserStr === currentUserId.toString()) {
        agg[r.emoji].hasReacted = true;
      }
    });
    return Object.values(agg);
  };

  const scrollToMessage = (messageId) => {
    const element = document.getElementById(`msg-${messageId}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.classList.add('highlighted-message');
      setTimeout(() => {
        element.classList.remove('highlighted-message');
      }, 2000);
    }
  };

  const formatRecordTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Click outside listener for emoji picker and reaction selectors
  useEffect(() => {
    function handleClickOutside(event) {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target)) {
        setEmojiPickerOpen(false);
      }
      if (!event.target.closest('.message-hover-actions')) {
        setActiveReactionMessageId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    };
  }, []);

  // Load User Data & Fetch system signup settings on startup
  useEffect(() => {
    fetchSystemSignupSettings();
    if (token) {
      fetchCurrentUser();
    }
  }, [token]);

  // Removed useEffect that closed admin/settings on activeChat change to fix reload bug

  // Track activeChat and chats synchronously in Refs so socket/async callbacks never read stale values
  const activeChatRef = useRef(activeChat);
  activeChatRef.current = activeChat;
  const chatsRef = useRef(chats);
  chatsRef.current = chats;
  const prevActiveChatIdRef = useRef(null);
  const joinedChatIdRef = useRef(null);
  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  // Per-chat message cache + pre-paint swap so opening a chat never flashes the previous chat's
  // messages or re-renders/scrolls the feed mid slide-in animation (mobile inbox open glitch)
  const messagesCacheRef = useRef({});
  const chatOpenedAtRef = useRef(0);
  const pendingOpenScrollRef = useRef(false);
  const messagesHasMoreRef = useRef({}); // chatId -> older messages still on the server
  const loadingOlderMessagesRef = useRef(false);
  const prependScrollRestoreRef = useRef(null); // feed scroll metrics captured before older messages are prepended
  const activeChatIdForLayout = activeChat?._id || null;
  useLayoutEffect(() => {
    if (!activeChatIdForLayout) return;
    chatOpenedAtRef.current = performance.now();
    pendingOpenScrollRef.current = true;
    setMessages(messagesCacheRef.current[activeChatIdForLayout] || []);
  }, [activeChatIdForLayout]);
  useLayoutEffect(() => {
    if (!pendingOpenScrollRef.current) return;
    const feed = messagesFeedRef.current;
    if (feed) feed.scrollTop = feed.scrollHeight;
    if (messages.length > 0) pendingOpenScrollRef.current = false;
  }, [messages, activeChatIdForLayout]);
  // Keep the viewport anchored on the same message after older history is prepended above it
  useLayoutEffect(() => {
    const restore = prependScrollRestoreRef.current;
    if (!restore) return;
    prependScrollRestoreRef.current = null;
    const feed = messagesFeedRef.current;
    if (feed) feed.scrollTop = restore.top + (feed.scrollHeight - restore.height);
  }, [messages]);

  useEffect(() => {
    chatsRef.current = chats;
  }, [chats]);

  const getLiveAuthoritativeTime = (auth = authoritativeSyncRef.current) => {
    if (!auth) return 0;
    let t = Number(auth.anchorTime) || 0;
    if (auth.isPlaying && auth.anchorLocalMs) {
      t += Math.max(0, (Date.now() - auth.anchorLocalMs) / 1000) * (auth.playbackRate || 1);
    }
    if (auth.durationSec > 0 && t > auth.durationSec) {
      t = auth.durationSec;
    }
    return Math.max(0, t);
  };

  const applySyncToActivePlayer = (targetTime, isPlaying, { forceSeek = false, action = 'sync', videoId = null } = {}) => {
    const safeTarget = isFinite(targetTime) && !isNaN(targetTime) ? Math.max(0, targetTime) : 0;

    if (videoPlayerRef.current && syncPlayDownloadStatusRef.current === 'completed') {
      const video = videoPlayerRef.current;
      // If media metadata is not ready yet, pendingSyncApplyRef will apply it immediately on loadedmetadata
      if (video.readyState < 1) {
        return false;
      }

      suppressLocalSync(650);
      video.playbackRate = videoPlaybackRateRef.current || 1;

      const dur = isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      const clampedTarget = dur > 0 ? Math.min(safeTarget, Math.max(0, dur - 0.05)) : safeTarget;
      const drift = Math.abs((video.currentTime || 0) - clampedTarget);

      if (
        forceSeek ||
        action === 'seek' ||
        action === 'change_video' ||
        (isPlaying && drift > 0.35) ||
        (!isPlaying && drift > 0.05)
      ) {
        lastSeekTimeRef.current = Date.now();
        video.currentTime = clampedTarget;
        setVideoCurrentTime(clampedTarget);
      }

      if (isPlaying) {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              setSyncPlayAutoplayBlocked(false);
            })
            .catch((err) => {
              if (err && err.name === 'NotAllowedError') {
                setSyncPlayAutoplayBlocked(true);
              } else {
                console.warn('[SyncPlay] Video play error:', err);
              }
            });
        }
      } else {
        if (!video.paused) {
          video.pause();
        }
        setSyncPlayAutoplayBlocked(false);
      }

      setSyncPlayIsPlaying(Boolean(isPlaying));
      setSyncLagSec(0);
      pendingSyncApplyRef.current = null;
      return true;
    }

    if (ytPlayerRef.current && ytPlayerReadyRef.current) {
      suppressLocalSync(650);
      let currentLoadedId = '';
      try {
        if (ytPlayerRef.current.getVideoData) {
          currentLoadedId = ytPlayerRef.current.getVideoData().video_id || '';
        }
      } catch (e) {}

      const playerTime = typeof ytPlayerRef.current.getCurrentTime === 'function' ? ytPlayerRef.current.getCurrentTime() : 0;
      const drift = Math.abs(playerTime - safeTarget);

      if (videoId && currentLoadedId !== videoId) {
        ytPlayerRef.current.loadVideoById(videoId, safeTarget);
        if (!isPlaying) {
          ytPlayerRef.current.pauseVideo();
        }
      } else {
        if (forceSeek || action === 'seek' || (isPlaying && drift > 0.4) || (!isPlaying && drift > 0.3)) {
          lastSeekTimeRef.current = Date.now();
          ytPlayerRef.current.seekTo(safeTarget, true);
        }
        if (isPlaying) {
          ytPlayerRef.current.playVideo();
        } else {
          ytPlayerRef.current.pauseVideo();
        }
      }

      setSyncPlayIsPlaying(Boolean(isPlaying));
      setSyncLagSec(0);
      pendingSyncApplyRef.current = null;
      return true;
    }

    return false;
  };

  const resetLocalSyncPlayVideoState = ({ preserveHistory = true } = {}) => {
    suppressLocalSync(800);
    if (videoPlayerRef.current && !videoPlayerRef.current.paused) {
      videoPlayerRef.current.pause();
    }
    setSyncPlayVideoId('');
    setSyncPlayVideoUrl('');
    setSyncPlayDownloadStatus('idle');
    setSyncPlayDownloadProgress(0);
    setSyncPlayDownloadError('');
    setSyncPlayIsPlaying(false);
    setVideoCurrentTime(0);
    setVideoDuration(0);
    setVideoBufferedRanges([]);
    setSyncLagSec(0);
    setIsVideoBuffering(false);
    lastDisplayedSecRef.current = -1;
    lastBufferedPctRef.current = -1;
    lastSyncLagRef.current = 0;
    setSyncPlayAutoplayBlocked(false);
    jellyfinDurationRef.current = null;
    peerProgressMapRef.current = {};
    authoritativeSyncRef.current = null;
    pendingSyncApplyRef.current = null;
    bufferingReportedRef.current = false;
    stalledTicksRef.current = 0;
    driftCorrectingRef.current = false;
    setSyncPlayWaitingFor([]);
    if (!preserveHistory) {
      setSyncPlayHistory([]);
    }
  };

  const requestAndApplySyncState = (targetChatId = null, { join = false, forceSeek = true } = {}) => {
    const chatId = targetChatId || activeChatRef.current?._id;
    const sock = socketRef.current;
    if (!chatId || !sock || !sock.connected) return;

    const reqStartMs = Date.now();
    const eventName = join ? 'sync_play_join' : 'sync_play_request_state';

    sock.emit(eventName, { chatId }, (state) => {
      if (!state || !state.success) return;
      if (activeChatRef.current?._id !== chatId) return;

      const nowMs = Date.now();
      const rttMs = Math.max(0, nowMs - reqStartMs);
      applyServerClockSample(state.serverTime, reqStartMs, nowMs);
      // This viewer chose to (re)sync: let them catch up alone for a moment before their buffering can hold the group
      bufferReportGraceUntilRef.current = nowMs + 6000;

      if (Array.isArray(state.history)) {
        setSyncPlayHistory(state.history);
      }

      const syncSnapshot = {
        active: Boolean(state.active),
        videoId: state.videoId || '',
        videoTitle: state.videoTitle || '',
        videoUrl: state.videoUrl || '',
        downloadStatus: state.downloadStatus || 'idle',
        downloadProgress: state.downloadProgress || 0,
        downloadError: state.downloadError || '',
        currentTime: state.currentTime || 0,
        durationSec: state.durationSec || 0,
        isPlaying: Boolean(state.isPlaying),
        lastUpdatedBy: state.lastUpdatedBy || null,
        lastUpdatedAt: state.lastUpdatedAt,
        history: state.history
      };

      setActiveChat(prev => {
        if (prev && prev._id === chatId) {
          return {
            ...prev,
            syncPlay: {
              ...prev.syncPlay,
              ...syncSnapshot,
              history: state.history || prev.syncPlay?.history || []
            }
          };
        }
        return prev;
      });
      setChats(prev => prev.map(c => {
        if (c._id === chatId) {
          return {
            ...c,
            syncPlay: {
              ...c.syncPlay,
              ...syncSnapshot,
              history: state.history || c.syncPlay?.history || []
            }
          };
        }
        return c;
      }));

      if (state.blocked) {
        setSyncPlayActive(false);
        resetLocalSyncPlayVideoState({ preserveHistory: false });
        return;
      }

      if (!state.active || (!state.videoId && state.downloadStatus !== 'downloading')) {
        resetLocalSyncPlayVideoState({ preserveHistory: true });
        return;
      }

      const sharedRate = applySharedPlaybackRate(state.playbackRate);
      const waitingNames = Array.isArray(state.waitingFor) ? state.waitingFor : [];
      setSyncPlayWaitingFor(waitingNames);

      let targetTime = Number(state.currentTime) || 0;
      if (state.isPlaying) {
        targetTime += getServerTransitSec(state.serverTime, nowMs, rttMs / 2000) * sharedRate;
      }
      if (state.durationSec > 0) {
        targetTime = Math.min(targetTime, state.durationSec);
        jellyfinDurationRef.current = state.durationSec;
        setVideoDuration(state.durationSec);
      }

      const authRecord = {
        chatId,
        videoId: state.videoId,
        anchorTime: targetTime,
        anchorLocalMs: nowMs,
        isPlaying: Boolean(state.isPlaying),
        playbackRate: sharedRate,
        heldForBuffering: waitingNames.length > 0,
        durationSec: state.durationSec || 0,
        version: state.version || 0,
        activeViewerCount: state.activeViewerCount || 1
      };
      authoritativeSyncRef.current = authRecord;
      if (state.version) {
        lastAppliedVersionRef.current[chatId] = Math.max(lastAppliedVersionRef.current[chatId] || 0, state.version);
      }

      const urlChanged = syncPlayVideoUrlRef.current !== (state.videoUrl || '');
      setSyncPlayVideoId(state.videoId || '');
      setSyncPlayVideoUrl(state.videoUrl || '');
      setSyncPlayDownloadStatus(state.downloadStatus || 'idle');
      setSyncPlayDownloadProgress(state.downloadProgress || 0);
      setSyncPlayDownloadError(state.downloadError || '');
      setSyncPlayIsPlaying(Boolean(state.isPlaying));

      if (state.downloadStatus === 'completed' && syncPlayActiveRef.current && !showSyncPlayHistoryTabRef.current) {
        pendingSyncApplyRef.current = { ...authRecord };
        if (!urlChanged) {
          applySyncToActivePlayer(targetTime, Boolean(state.isPlaying), {
            forceSeek,
            action: 'sync',
            videoId: state.videoId
          });
        }
      }
    });
  };

  const closeLocalSyncPlayView = (targetChatId = null, { immediate = false } = {}) => {
    const chatId = targetChatId || activeChatRef.current?._id;
    suppressLocalSync(1000);
    if (videoPlayerRef.current && !videoPlayerRef.current.paused) {
      videoPlayerRef.current.pause(); // Local-only stop: never broadcasts pause to the room
    }
    if (ytPlayerRef.current && ytPlayerReadyRef.current) {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch (e) {}
    }
    if (chatId && socketRef.current?.connected) {
      socketRef.current.emit('sync_play_leave_view', { chatId });
    }
    setSyncPlayAutoplayBlocked(false);

    if (syncPlayCloseTimerRef.current) {
      clearTimeout(syncPlayCloseTimerRef.current);
      syncPlayCloseTimerRef.current = null;
    }

    if (immediate || !syncPlayActiveRef.current) {
      syncPlayActiveRef.current = false;
      showSyncPlayHistoryTabRef.current = false;
      setSyncPlayClosing(false);
      setShowSyncPlayHistoryTab(false);
      setSyncPlayActive(false);
      return;
    }

    // Play smooth side-slide close animation before unmounting
    syncPlayActiveRef.current = false;
    setSyncPlayClosing(true);
    syncPlayCloseTimerRef.current = setTimeout(() => {
      syncPlayCloseTimerRef.current = null;
      showSyncPlayHistoryTabRef.current = false;
      setShowSyncPlayHistoryTab(false);
      setSyncPlayClosing(false);
      setSyncPlayActive(false);
    }, 290);
  };

  const closeInfoPanel = ({ immediate = false } = {}) => {
    if (infoPanelCloseTimerRef.current) {
      clearTimeout(infoPanelCloseTimerRef.current);
      infoPanelCloseTimerRef.current = null;
    }
    if (immediate) {
      setInfoPanelClosing(false);
      setIsInfoPanelOpen(false);
      return;
    }
    setInfoPanelClosing(true);
    infoPanelCloseTimerRef.current = setTimeout(() => {
      infoPanelCloseTimerRef.current = null;
      setInfoPanelClosing(false);
      setIsInfoPanelOpen(false);
    }, 280);
  };

  const openInfoPanel = () => {
    if (infoPanelCloseTimerRef.current) {
      clearTimeout(infoPanelCloseTimerRef.current);
      infoPanelCloseTimerRef.current = null;
    }
    if (syncPlayActiveRef.current || syncPlayClosing) {
      closeLocalSyncPlayView(null, { immediate: true });
    }
    setInfoPanelClosing(false);
    setIsInfoPanelOpen(true);
  };

  const openLocalSyncPlayView = (targetChatId = null, { skipInitialSync = false } = {}) => {
    const chatId = targetChatId || activeChatRef.current?._id;
    if (!chatId) return;
    if (syncPlayCloseTimerRef.current) {
      clearTimeout(syncPlayCloseTimerRef.current);
      syncPlayCloseTimerRef.current = null;
    }
    closeInfoPanel({ immediate: true });
    setSyncPlayClosing(false);
    setShowSyncPlayHistoryTab(false);
    setSyncPlayAutoplayBlocked(false);
    syncPlayActiveRef.current = true;
    showSyncPlayHistoryTabRef.current = false;
    setSyncPlayActive(true);
    if (!skipInitialSync) {
      requestAndApplySyncState(chatId, { join: true, forceSeek: true });
    }
  };

  const openSyncPlayHistoryView = () => {
    const chatId = activeChatRef.current?._id;
    suppressLocalSync(1000);
    if (videoPlayerRef.current && !videoPlayerRef.current.paused) {
      videoPlayerRef.current.pause(); // Local-only stop while browsing history
    }
    if (ytPlayerRef.current && ytPlayerReadyRef.current) {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch (e) {}
    }
    if (chatId && socketRef.current?.connected) {
      socketRef.current.emit('sync_play_leave_view', { chatId });
    }
    showSyncPlayHistoryTabRef.current = true;
    setShowSyncPlayHistoryTab(true);
  };

  const returnToSyncPlayPlayerView = () => {
    const chatId = activeChatRef.current?._id;
    showSyncPlayHistoryTabRef.current = false;
    setShowSyncPlayHistoryTab(false);
    if (chatId) {
      requestAndApplySyncState(chatId, { join: true, forceSeek: true });
    }
  };

  const applyConfirmedMessage = (message, explicitTempId = null) => {
    if (!message || !message._id) return;
    const msgChatId = String(message.chat?._id || message.chat || '');
    if (!msgChatId) return;

    const pendingVoice = message.fileUrl ? pendingVoiceUploadsRef.current.get(message.fileUrl) : null;
    const replaceTempId = explicitTempId || pendingVoice?.tempId || null;
    if (pendingVoice) {
      pendingVoiceUploadsRef.current.delete(message.fileUrl);
      if (pendingVoice.blobUrl) {
        setTimeout(() => URL.revokeObjectURL(pendingVoice.blobUrl), 1000);
      }
    }

    const mergeIntoList = (prev) => {
      if (!Array.isArray(prev)) return [message];
      const hasReal = prev.some(m => String(m._id) === String(message._id));
      if (replaceTempId) {
        const idx = prev.findIndex(m => m._id === replaceTempId);
        if (idx !== -1) {
          if (hasReal) return prev.filter(m => m._id !== replaceTempId);
          const next = [...prev];
          next[idx] = message;
          return next;
        }
      }
      if (hasReal) return prev;
      return [...prev, message];
    };

    if (Array.isArray(messagesCacheRef.current[msgChatId])) {
      messagesCacheRef.current[msgChatId] = mergeIntoList(messagesCacheRef.current[msgChatId]);
    }

    if (activeChatRef.current && String(activeChatRef.current._id) === msgChatId) {
      setMessages(prev => mergeIntoList(prev));
      if (!replaceTempId) {
        scrollToBottom();
      }
    }

    setChats(prevChats => {
      const chatExists = prevChats.some(c => String(c._id) === msgChatId);
      if (!chatExists) {
        setTimeout(() => {
          fetchChats();
        }, 0);
        return prevChats;
      }
      return prevChats.map(c => {
        if (String(c._id) === msgChatId) {
          return { ...c, latestMessage: message, updatedAt: message.createdAt };
        }
        return c;
      }).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    });
  };

  // Handle Socket connections
  const hasAuthenticatedUser = Boolean(user);
  useEffect(() => {
    if (!token || !hasAuthenticatedUser) return;

    // Connect to Socket server (allow both WebSocket and polling fallback)
    const socket = io(SOCKET_URL, {
      auth: { token }
    });
    socketRef.current = socket;

    // Event listeners
    socket.on('connect', () => {
      console.log('Connected to socket server');
      measureServerClockOffset();
      // If we already have an active chat loaded on connect/reconnect, join its room immediately
      if (activeChatRef.current) {
        joinedChatIdRef.current = activeChatRef.current._id;
        socket.emit('join_chat', activeChatRef.current._id);
        // If SyncPlay video player is open when reconnecting after going offline, instantly sync to live position
        if (syncPlayActiveRef.current && !showSyncPlayHistoryTabRef.current) {
          requestAndApplySyncState(activeChatRef.current._id, { join: true, forceSeek: true });
        }
      }
      
      // Fetch active voice rooms upon connection to ensure late-joiners get the correct initial state
      socket.emit('call:get_active_rooms', (activeRooms) => {
        if (activeRooms) {
          setActiveVoiceRooms(activeRooms);
        }
      });
    });

    socket.on('receive_message', (message) => {
      applyConfirmedMessage(message);

      const msgChatId = String(message?.chat?._id || message?.chat || '');
      if (activeChatRef.current && String(activeChatRef.current._id) === msgChatId) {
        const currentUser = userRef.current;
        const currentUserId = (currentUser?.id || currentUser?._id)?.toString();
        const senderId = (message.sender?._id || message.sender)?.toString();
        const isSelf = Boolean(currentUserId && senderId && senderId === currentUserId);
        const currentUsername = currentUser?.username || '';
        const isMention = currentUsername && message.content && new RegExp(`@${currentUsername}\\b`, 'i').test(message.content);
        
        if ((document.hidden || isMention) && !isSelf) {
          triggerNotificationAlert(activeChatRef.current, message);
        }
      }
    });

    socket.on('message_notification', (data) => {
      // If the message belongs to active chat, don't double trigger notifications
      if (activeChatRef.current && String(data.chatId) === String(activeChatRef.current._id) && !document.hidden) {
        return;
      }
      
      const currentUser = userRef.current;
      const currentId = (currentUser?.id || currentUser?._id)?.toString();
      const senderId = (data.message?.sender?._id || data.message?.sender)?.toString();
      const isSelf = Boolean(currentId && senderId && senderId === currentId);
      if (isSelf) return;

      const targetChat = chatsRef.current.find(c => c._id === data.chatId);
      triggerNotificationAlert(targetChat, data.message);

      setChats(prevChats => {
        const chatExists = prevChats.some(c => c._id === data.chatId);
        if (!chatExists) {
          setTimeout(() => {
            fetchChats();
          }, 0);
          return prevChats;
        }
        return prevChats.map(c => {
          if (c._id === data.chatId) {
            return { 
              ...c, 
              latestMessage: data.message, 
              updatedAt: data.message.createdAt,
              unreadCount: (c.unreadCount || 0) + 1
            };
          }
          return c;
        }).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      });
    });

    socket.on('user_status_change', ({ userId, status }) => {
      setChats(prevChats => {
        return prevChats.map(c => {
          const updatedMembers = c.members.map(m => {
            if (m._id === userId) return { ...m, status };
            return m;
          });
          return { ...c, members: updatedMembers };
        });
      });

      if (activeChatRef.current) {
        setActiveChat(prev => {
          if (!prev) return null;
          const updatedMembers = prev.members.map(m => {
            if (m._id === userId) return { ...m, status };
            return m;
          });
          return { ...prev, members: updatedMembers };
        });
      }
    });

    socket.on('typing', ({ chatId, userId, username }) => {
      setTypingUsers(prev => {
        const chatTypers = prev[chatId] || {};
        return {
          ...prev,
          [chatId]: { ...chatTypers, [userId]: username }
        };
      });
    });

    socket.on('stop_typing', ({ chatId, userId }) => {
      setTypingUsers(prev => {
        const chatTypers = { ...(prev[chatId] || {}) };
        delete chatTypers[userId];
        return {
          ...prev,
          [chatId]: chatTypers
        };
      });
    });

    socket.on('new_chat', (newChat) => {
      const creatorId = typeof newChat.creator === 'object' ? newChat.creator._id : newChat.creator;
      const currentId = user?.id || user?._id;
      const isStealthSelf = Boolean(
        currentId &&
        (newChat.stealthRootAdmins || []).some(id => (id?._id || id).toString() === currentId.toString())
      );
      
      if (!isStealthSelf && creatorId && creatorId.toString() !== currentId?.toString()) {
        const title = newChat.isGroup ? 'Added to Group' : 'New Chat';
        const otherMember = newChat.members.find(m => (m._id || m).toString() !== currentId?.toString());
        const messageText = newChat.isGroup 
          ? `You were added to group "${newChat.name}"` 
          : `New conversation started with ${otherMember?.username || 'someone'}`;

        addNotificationToHistory({
          type: 'chat',
          title,
          message: messageText,
          chatId: newChat._id
        });

        // Trigger toast/desktop alert depending on settings
        const config = newChat.isGroup ? notificationSettings.groupChats : notificationSettings.userChats;
        
        if (config.soundEnabled) {
          playNotificationSound();
        }

        if (config.inAppBannerEnabled) {
          addToast({
            title,
            message: messageText,
            avatar: newChat.isGroup ? newChat.groupPic : (otherMember?.profilePic || ''),
            onClick: () => setActiveChat(newChat)
          });
        }
        if (config.desktopEnabled && Notification.permission === 'granted') {
          const notification = new Notification(title, {
            body: messageText,
            icon: '/pwa-192x192.png'
          });
          notification.onclick = () => {
            window.focus();
            setActiveChat(newChat);
            notification.close();
          };
        }
      }

      setChats(prev => {
        if (prev.some(c => c._id === newChat._id)) {
          return prev.map(c => c._id === newChat._id ? newChat : c);
        }
        return [newChat, ...prev];
      });
    });

    socket.on('chat_members_updated', (updatedChat) => {
      setActiveChat(prev => {
        if (prev && prev._id === updatedChat._id) {
          return updatedChat;
        }
        return prev;
      });
      setChats(prev => prev.map(c => c._id === updatedChat._id ? updatedChat : c));
    });

    socket.on('chat_deleted', ({ chatId }) => {
      if (activeChatRef.current && activeChatRef.current._id === chatId) {
        closeLocalSyncPlayView(chatId, { immediate: true });
        setIsInfoPanelOpen(false);
      }
      setChats(prev => prev.filter(c => c._id !== chatId));
      setActiveChat(prev => {
        if (prev && prev._id === chatId) {
          return null;
        }
        return prev;
      });
    });

    socket.on('force_logout', (data) => {
      alert(data.message || 'Your account has been deleted.');
      logout();
    });

    socket.on('message_reaction_update', ({ messageId, reactions }) => {
      setMessages(prev => prev.map(msg => {
        if (msg._id === messageId) {
          return { ...msg, reactions };
        }
        return msg;
      }));
    });

    socket.on('messages_delivered_update', ({ chatId, userId }) => {
      if (activeChatRef.current && activeChatRef.current._id === chatId) {
        setMessages(prev => prev.map(msg => {
          const list = msg.deliveredTo || [];
          if (!list.some(d => (d._id || d).toString() === userId)) {
            return { ...msg, deliveredTo: [...list, userId] };
          }
          return msg;
        }));
      }
    });

    socket.on('messages_read_update', ({ chatId, userId }) => {
      if (activeChatRef.current && activeChatRef.current._id === chatId) {
        setMessages(prev => prev.map(msg => {
          const reads = msg.readBy || [];
          const delivers = msg.deliveredTo || [];
          const updatedReads = reads.some(r => (r._id || r).toString() === userId) ? reads : [...reads, userId];
          const updatedDelivers = delivers.some(d => (d._id || d).toString() === userId) ? delivers : [...delivers, userId];
          return { ...msg, readBy: updatedReads, deliveredTo: updatedDelivers };
        }));
      }
    });

    socket.on('message_updated', (updatedMessage) => {
      setMessages(prev => prev.map(msg => msg._id === updatedMessage._id ? updatedMessage : msg));
      
      // Update latest message in chats list if needed
      setChats(prevChats => {
        return prevChats.map(c => {
          if (c._id === updatedMessage.chat && c.latestMessage && c.latestMessage._id === updatedMessage._id) {
            return { ...c, latestMessage: updatedMessage };
          }
          return c;
        });
      });
    });

    socket.on('message_deleted', ({ messageId, chatId, latestMessage }) => {
      setMessages(prev => prev.filter(msg => msg._id !== messageId));
      setConversationHistory(prev => prev.filter(msg => msg._id !== messageId));
      
      // Update latest message in chats list if needed
      setChats(prevChats => {
        return prevChats.map(c => {
          if (c._id === chatId) {
            return { 
              ...c, 
              latestMessage: latestMessage,
              updatedAt: latestMessage ? latestMessage.createdAt : c.updatedAt
            };
          }
          return c;
        }).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      });
    });

    socket.on('chat_history_cleared', ({ chatId }) => {
      delete messagesCacheRef.current[chatId];
      if (activeChatRef.current && activeChatRef.current._id === chatId) {
        setMessages([]);
      }
      setChats(prevChats => {
        return prevChats.map(c => {
          if (c._id === chatId) {
            return {
              ...c,
              latestMessage: null
            };
          }
          return c;
        });
      });
    });

    socket.on('sync_play_broadcast', ({ chatId, videoId, videoTitle, videoUrl, downloadStatus, downloadProgress, downloadError, action, currentTime, isPlaying, senderId, history, durationSec, serverTime, lastUpdatedAt, version, activeViewerCount, playbackRate, waitingFor }) => {
      const nowMs = Date.now();
      if (serverTime && serverClockOffsetRef.current === null) {
        // Rough seed only (includes network delay); the dedicated clock probe replaces it with a proper estimate
        serverClockOffsetRef.current = serverTime - nowMs;
      }

      // Drop out-of-order stale updates for the same chat
      if (version && lastAppliedVersionRef.current[chatId] && version < lastAppliedVersionRef.current[chatId]) {
        return;
      }
      if (version) {
        lastAppliedVersionRef.current[chatId] = version;
      }

      const broadcastRate = (isFinite(Number(playbackRate)) && Number(playbackRate) > 0)
        ? Number(playbackRate)
        : (authoritativeSyncRef.current?.playbackRate || videoPlaybackRateRef.current || 1);
      let projectedTime = Number(currentTime) || 0;
      if (isPlaying) {
        projectedTime += getServerTransitSec(serverTime, nowMs) * broadcastRate;
      }
      if (durationSec > 0 && projectedTime > durationSec) {
        projectedTime = durationSec;
      }

      if (activeChatRef.current && activeChatRef.current._id === chatId) {
        // Block check
        const currentUser = userRef.current;
        let blockActive = false;
        if (!activeChatRef.current.isGroup) {
          const otherMember = activeChatRef.current.members.find(m => m._id !== currentUser?.id);
          if (otherMember) {
            const amBlocked = otherMember.blockedUsers?.includes(currentUser?.id);
            const iBlocked = (currentUser?.blockedUsers || []).includes(otherMember._id);
            blockActive = !!(amBlocked || iBlocked);
          }
        }
        if (blockActive) return;

        // IMPORTANT: NEVER force-open SyncPlay (setSyncPlayActive(true)) for other users!
        // Only update background metadata and apply playback commands if this user already has SyncPlay open.
        const urlChanged = syncPlayVideoUrlRef.current !== (videoUrl || '');
        setSyncPlayVideoId(videoId || '');
        setSyncPlayVideoUrl(videoUrl || '');
        setSyncPlayDownloadStatus(downloadStatus || 'idle');
        setSyncPlayDownloadProgress(downloadProgress || 0);
        setSyncPlayDownloadError(downloadError || '');
        setSyncPlayIsPlaying(Boolean(isPlaying));
        if (durationSec && durationSec > 0) {
          jellyfinDurationRef.current = durationSec;
          setVideoDuration(durationSec);
        }
        if (history) {
          setSyncPlayHistory(history);
        }
        applySharedPlaybackRate(broadcastRate);
        const waitingNames = Array.isArray(waitingFor) ? waitingFor : [];
        setSyncPlayWaitingFor(waitingNames);
        if (action === 'change_video') {
          bufferingReportedRef.current = false;
          stalledTicksRef.current = 0;
        }

        const authRecord = {
          chatId,
          videoId: videoId || '',
          anchorTime: projectedTime,
          anchorLocalMs: nowMs,
          isPlaying: Boolean(isPlaying),
          playbackRate: broadcastRate,
          heldForBuffering: waitingNames.length > 0,
          durationSec: durationSec || authoritativeSyncRef.current?.durationSec || 0,
          version: version || 0,
          activeViewerCount: activeViewerCount || authoritativeSyncRef.current?.activeViewerCount || 1
        };
        authoritativeSyncRef.current = authRecord;

        if (action === 'seek' || action === 'change_video') {
          lastSeekTimeRef.current = nowMs;
          peerProgressMapRef.current = {};
          setSyncLagSec(0);
        }

        const isSelfSender = senderId && (senderId === currentUser?.id || senderId === currentUser?._id);
        const isViewingPlayer = syncPlayActiveRef.current && !showSyncPlayHistoryTabRef.current;

        if (isViewingPlayer && !isSelfSender) {
          if (downloadStatus === 'completed') {
            pendingSyncApplyRef.current = { ...authRecord };
            if (!urlChanged) {
              applySyncToActivePlayer(projectedTime, Boolean(isPlaying), {
                forceSeek: action === 'seek' || action === 'change_video',
                action,
                videoId
              });
            }
          } else if (ytPlayerRef.current && ytPlayerReadyRef.current) {
            applySyncToActivePlayer(projectedTime, Boolean(isPlaying), {
              forceSeek: action === 'seek' || action === 'change_video',
              action,
              videoId
            });
          }
        }
      }

      setActiveChat(prev => {
        if (prev && prev._id === chatId) {
          return {
            ...prev,
            syncPlay: {
              ...prev.syncPlay,
              active: true,
              videoId,
              videoTitle: videoTitle || prev.syncPlay?.videoTitle || '',
              videoUrl,
              downloadStatus,
              downloadProgress,
              downloadError,
              currentTime: projectedTime,
              durationSec: durationSec !== undefined ? durationSec : (prev.syncPlay?.durationSec || 0),
              isPlaying,
              lastUpdatedBy: senderId,
              lastUpdatedAt: lastUpdatedAt || new Date(nowMs).toISOString(),
              history: history || prev.syncPlay?.history || []
            }
          };
        }
        return prev;
      });

      setChats(prev => prev.map(c => {
        if (c._id === chatId) {
          return {
            ...c,
            syncPlay: {
              ...c.syncPlay,
              active: true,
              videoId,
              videoTitle: videoTitle || c.syncPlay?.videoTitle || '',
              videoUrl,
              downloadStatus,
              downloadProgress,
              downloadError,
              currentTime: projectedTime,
              durationSec: durationSec !== undefined ? durationSec : (c.syncPlay?.durationSec || 0),
              isPlaying,
              lastUpdatedBy: senderId,
              lastUpdatedAt: lastUpdatedAt || new Date(nowMs).toISOString(),
              history: history || c.syncPlay?.history || []
            }
          };
        }
        return c;
      }));
    });

    socket.on('sync_play_download_progress', ({ chatId, status, progress, stage, stageName, speed, eta, downloadedSize, totalSize, error }) => {
      // Never auto-open SyncPlay on download progress; just keep state updated if user opens SyncPlay
      if (activeChatRef.current && activeChatRef.current._id === chatId) {
        setSyncPlayDownloadStatus(status);
        setSyncPlayDownloadProgress(progress);
        if (error) setSyncPlayDownloadError(error);
        
        setSyncPlayDownloadDetails(prev => ({
          stage: stage || prev.stage || 'metadata',
          stageName: stageName || prev.stageName || 'Extracting Metadata & Options',
          speed: speed !== undefined ? speed : prev.speed,
          eta: eta !== undefined ? eta : prev.eta,
          downloadedSize: downloadedSize !== undefined ? downloadedSize : prev.downloadedSize,
          totalSize: totalSize !== undefined ? totalSize : prev.totalSize
        }));
      }
      
      const updateDownloadState = (prev) => {
        if (!prev) return null;
        const syncDetails = { 
          ...prev.syncPlay, 
          downloadStatus: status, 
          downloadProgress: progress,
          downloadError: error || ''
        };
        if (prev._id === chatId) {
          return { ...prev, syncPlay: syncDetails };
        }
        return prev;
      };
      
      setActiveChat(updateDownloadState);
      setChats(prev => prev.map(c => {
        if (c._id === chatId) {
          return {
            ...c,
            syncPlay: {
              ...c.syncPlay,
              downloadStatus: status,
              downloadProgress: progress,
              downloadError: error || ''
            }
          };
        }
        return c;
      }));
    });

    socket.on('sync_play_ping_broadcast', ({ chatId, userId, currentTime, isPlaying, serverTime, activeViewerCount }) => {
      if (activeChatRef.current && activeChatRef.current._id === chatId && userId) {
        const nowMs = Date.now();
        if (serverTime && serverClockOffsetRef.current === null) {
          serverClockOffsetRef.current = serverTime - nowMs;
        }
        peerProgressMapRef.current[userId] = {
          currentTime: currentTime || 0,
          isPlaying: !!isPlaying,
          receivedAtMs: nowMs
        };
        if (authoritativeSyncRef.current && authoritativeSyncRef.current.chatId === chatId && activeViewerCount) {
          authoritativeSyncRef.current.activeViewerCount = activeViewerCount;
        }
      }
    });

    const handleSyncPlaySessionReset = ({ chatId, reason, syncPlay, version }) => {
      if (version) {
        lastAppliedVersionRef.current[chatId] = Math.max(lastAppliedVersionRef.current[chatId] || 0, version);
      }

      if (activeChatRef.current && activeChatRef.current._id === chatId) {
        // Return player back to the "Choose Video Source" black screen (preserving history)
        resetLocalSyncPlayVideoState({ preserveHistory: reason !== 'blocked' });
        if (syncPlay?.history) {
          setSyncPlayHistory(syncPlay.history);
        }
        if (reason === 'blocked') {
          setSyncPlayActive(false);
          setShowSyncPlayHistoryTab(false);
        }
      }

      const fallbackSyncPlay = syncPlay || {
        active: false,
        videoId: '',
        videoTitle: '',
        videoUrl: '',
        downloadStatus: 'idle',
        downloadProgress: 0,
        downloadError: '',
        currentTime: 0,
        durationSec: 0,
        isPlaying: false
      };

      setActiveChat(prev => {
        if (prev && prev._id === chatId) {
          return {
            ...prev,
            syncPlay: {
              ...fallbackSyncPlay,
              history: syncPlay?.history || prev.syncPlay?.history || []
            }
          };
        }
        return prev;
      });

      setChats(prev => prev.map(c => {
        if (c._id === chatId) {
          return {
            ...c,
            syncPlay: {
              ...fallbackSyncPlay,
              history: syncPlay?.history || c.syncPlay?.history || []
            }
          };
        }
        return c;
      }));
    };

    socket.on('sync_play_session_ended', handleSyncPlaySessionReset);

    socket.on('sync_play_toggled', ({ chatId, active, reason, syncPlay, version }) => {
      if (!active) {
        handleSyncPlaySessionReset({ chatId, reason, syncPlay, version });
        return;
      }

      // If active === true, NEVER force-open SyncPlay on other users — only refresh background metadata
      setActiveChat(prev => {
        if (prev && prev._id === chatId) {
          return { ...prev, syncPlay };
        }
        return prev;
      });
      setChats(prev => prev.map(c => (c._id === chatId ? { ...c, syncPlay } : c)));
    });

    socket.on('block_status_changed', ({ blockerId, blockedId, isBlocked }) => {
      // Update own blockedUsers list if we are the blocker
      if (blockerId === user?.id) {
        setUser(prev => {
          if (!prev) return prev;
          const blockedList = prev.blockedUsers || [];
          const newBlockedList = isBlocked 
            ? [...blockedList.filter(id => id !== blockedId), blockedId]
            : blockedList.filter(id => id !== blockedId);
          return { ...prev, blockedUsers: newBlockedList };
        });
      }
      
      // Update chats list to reflect the block status on the member objects
      setChats(prevChats => {
        return prevChats.map(c => {
          if (c.isGroup) return c;
          
          const hasBlocker = c.members.some(m => m._id === blockerId);
          const hasBlocked = c.members.some(m => m._id === blockedId);
          
          if (hasBlocker && hasBlocked) {
            const updatedMembers = c.members.map(m => {
              if (m._id === blockerId) {
                const mBlockedList = m.blockedUsers || [];
                const newBlockedList = isBlocked 
                  ? [...mBlockedList.filter(id => id !== blockedId), blockedId]
                  : mBlockedList.filter(id => id !== blockedId);
                return { ...m, blockedUsers: newBlockedList };
              }
              return m;
            });
            
            const updatedChat = { ...c, members: updatedMembers };
            
            // If this is the active chat, we also update activeChat state
            if (activeChatRef.current && activeChatRef.current._id === c._id) {
              setActiveChat(updatedChat);
              
              // If blocked, also turn off Sync Play immediately!
              if (isBlocked) {
                closeLocalSyncPlayView(c._id);
              }
            }
            return updatedChat;
          }
          return c;
        });
      });
    });

    socket.on('user_updated', (updatedUser) => {
      // 1. Update current logged-in user profile if it is us
      const curId = (userRef.current?.id || userRef.current?._id)?.toString();
      if (curId && curId === String(updatedUser._id)) {
        setUser(prev => prev ? { ...prev, username: updatedUser.username, profilePic: updatedUser.profilePic, role: updatedUser.role, isAdmin: updatedUser.isAdmin } : null);
      }

      // 2. Update users list in admin registry if present
      setUsers(prev => prev.map(u => u._id === updatedUser._id ? { ...u, ...updatedUser } : u));

      // 3. Update chats list (update member objects in DMs/Groups)
      setChats(prevChats => {
        return prevChats.map(c => {
          const membersUpdated = c.members.map(m => m._id === updatedUser._id ? { ...m, ...updatedUser } : m);
          const updatedChat = { ...c, members: membersUpdated };
          
          // If this DM/Group is the active chat, update activeChat
          if (activeChatRef.current && activeChatRef.current._id === c._id) {
            setActiveChat(updatedChat);
          }
          return updatedChat;
        });
      });

      // 4. Update messages in current active chat if they were sent by this user
      setMessages(prevMsgs => {
        return prevMsgs.map(msg => {
          if (msg.sender && msg.sender._id === updatedUser._id) {
            return {
              ...msg,
              sender: {
                ...msg.sender,
                username: updatedUser.username,
                profilePic: updatedUser.profilePic
              }
            };
          }
          return msg;
        });
      });
    });

    socket.on('jellyfin_status_updated', () => {
      fetchJellyfinStatus();
    });

    socket.on('external_videos_status_updated', () => {
      fetchExternalVideosStatus();
    });

    socket.on('admin_settings_updated', () => {
      fetchExternalVideosStatus();
      fetchJellyfinStatus();
      fetchSystemSignupSettings();
    });

    // Voice Call Room Real-time Status Handler
    socket.on('call:room_status_changed', ({ chatId, isActive, count }) => {
      setActiveVoiceRooms(prev => ({
        ...prev,
        [chatId]: { isActive, count }
      }));
    });


    // Fetch initial chat list
    fetchChats();

    return () => {
      socket.disconnect();
    };
  }, [token, hasAuthenticatedUser]);

  // Re-sync instantly whenever the user returns to this browser tab / window while watching SyncPlay
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Suppress any browser-initiated background pause so it never pauses for other users
        suppressLocalSync(1500);
        // A backgrounded tab must never keep the group waiting on its buffering
        setSyncPlayBufferingReported(false);
        return;
      }
      if (activeChatRef.current?._id && syncPlayActiveRef.current && !showSyncPlayHistoryTabRef.current) {
        requestAndApplySyncState(activeChatRef.current._id, { join: true, forceSeek: true });
      }
    };

    const handleWindowOnline = () => {
      if (activeChatRef.current?._id && syncPlayActiveRef.current && !showSyncPlayHistoryTabRef.current) {
        requestAndApplySyncState(activeChatRef.current._id, { join: true, forceSeek: true });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleWindowOnline);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleWindowOnline);
    };
  }, []);

  const handleStartCall = async (chatId, isVideo = false) => {
    if (!token || !chatId) return;
    const chat = (chatsRef.current && chatsRef.current.find(c => c._id === chatId)) || activeChatRef.current;
    const chatDetails = chat && typeof getChatDetails === 'function' ? getChatDetails(chat) : { name: 'Voice Room' };
    const chatName = chatDetails.name || 'Voice Room';

    try {
      // Play a feedback sound immediately when button is clicked
      playCallStartSound();

      const res = await fetch(`${API_BASE_URL}/calls/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ chatId })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setActiveCall({
          chatId,
          token: '',
          url: '',
          roomName: '',
          isVideo,
          chatName,
          error: errData.error || 'Failed to join voice room'
        });
        socketRef.current?.emit('call:join_room', { chatId });
        return;
      }
      const data = await res.json();

      setActiveCall({
        chatId,
        token: data.token,
        url: data.url,
        roomName: data.roomName,
        isVideo,
        chatName,
        error: (!data.token || !data.url) ? 'LiveKit voice server is not configured.' : ''
      });

      // Notify socket server that we joined the voice room
      socketRef.current?.emit('call:join_room', { chatId });
    } catch (err) {
      console.error('[Voice Room] Error joining room:', err);
      setActiveCall({
        chatId,
        token: '',
        url: '',
        roomName: '',
        isVideo,
        chatName,
        error: err?.message || 'Voice room connection error'
      });
      socketRef.current?.emit('call:join_room', { chatId });
    }
  };

  const handleEndCall = () => {
    if (activeCallRef.current?.chatId) {
      socketRef.current?.emit('call:leave_room', { chatId: activeCallRef.current.chatId });
    }
    setActiveCall(null);
  };

  // Join/leave active chat rooms reactively
  useEffect(() => {
    const prevChatId = prevActiveChatIdRef.current;
    const currentChatId = activeChat?._id || null;
    prevActiveChatIdRef.current = currentChatId;

    // Compute blocked status
    let blockActive = false;
    if (activeChat && !activeChat.isGroup) {
      const otherMember = activeChat.members.find(m => m._id !== user?.id);
      if (otherMember) {
        const amBlocked = otherMember.blockedUsers?.includes(user?.id);
        const iBlocked = (user?.blockedUsers || []).includes(otherMember._id);
        blockActive = !!(amBlocked || iBlocked);
      }
    }

    // Only run initialization and fetch if we transitioned to a different chat room
    if (prevChatId !== currentChatId) {
      if (mobileChatCloseTimerRef.current) {
        clearTimeout(mobileChatCloseTimerRef.current);
        mobileChatCloseTimerRef.current = null;
      }
      setMobileChatClosing(false);
      if (infoPanelCloseTimerRef.current) {
        clearTimeout(infoPanelCloseTimerRef.current);
        infoPanelCloseTimerRef.current = null;
      }
      setInfoPanelClosing(false);
      setIsInfoPanelOpen(false);
      // Cleanly leave previous SyncPlay view without pausing playback for anyone else
      if (prevChatId && syncPlayActiveRef.current) {
        suppressLocalSync(1000);
        if (videoPlayerRef.current && !videoPlayerRef.current.paused) {
          videoPlayerRef.current.pause();
        }
        if (ytPlayerRef.current && ytPlayerReadyRef.current) {
          try {
            ytPlayerRef.current.pauseVideo();
          } catch (e) {}
        }
        if (socketRef.current?.connected) {
          socketRef.current.emit('sync_play_leave_view', { chatId: prevChatId });
        }
      }

      // By default, SyncPlay window is ALWAYS off when entering/switching chats
      if (syncPlayCloseTimerRef.current) {
        clearTimeout(syncPlayCloseTimerRef.current);
        syncPlayCloseTimerRef.current = null;
      }
      syncPlayActiveRef.current = false;
      showSyncPlayHistoryTabRef.current = false;
      setSyncPlayClosing(false);
      setSyncPlayActive(false);
      setShowSyncPlayHistoryTab(false);
      setSyncPlayAutoplayBlocked(false);
      setSyncLagSec(0);
      setVideoCurrentTime(0);
      setVideoBufferedRanges([]);
      setSyncPlayDownloadDetails({
        stage: 'metadata',
        stageName: 'Extracting Video Metadata',
        speed: '',
        eta: '',
        downloadedSize: '',
        totalSize: ''
      });
      peerProgressMapRef.current = {};
      authoritativeSyncRef.current = null;
      pendingSyncApplyRef.current = null;

      if (activeChat && activeChat.syncPlay && activeChat.syncPlay.active && !blockActive) {
        setSyncPlayVideoId(activeChat.syncPlay.videoId || '');
        setSyncPlayVideoUrl(activeChat.syncPlay.videoUrl || '');
        setSyncPlayDownloadStatus(activeChat.syncPlay.downloadStatus || 'idle');
        setSyncPlayDownloadProgress(activeChat.syncPlay.downloadProgress || 0);
        setSyncPlayDownloadError(activeChat.syncPlay.downloadError || '');
        setSyncPlayIsPlaying(Boolean(activeChat.syncPlay.isPlaying));
        setSyncPlayHistory(activeChat.syncPlay.history || []);
        
        if (activeChat.syncPlay.durationSec && activeChat.syncPlay.durationSec > 0) {
          jellyfinDurationRef.current = activeChat.syncPlay.durationSec;
          setVideoDuration(activeChat.syncPlay.durationSec);
        } else {
          jellyfinDurationRef.current = null;
          setVideoDuration(0);
        }
      } else {
        setSyncPlayVideoId('');
        setSyncPlayVideoUrl('');
        setSyncPlayDownloadStatus('idle');
        setSyncPlayDownloadProgress(0);
        setSyncPlayDownloadError('');
        setSyncPlayIsPlaying(false);
        setSyncPlayHistory(activeChat?.syncPlay?.history || []);
        jellyfinDurationRef.current = null;
        setVideoDuration(0);
      }

      // Handle socket join/leave rooms based on actual room change
      if (joinedChatIdRef.current !== currentChatId) {
        if (joinedChatIdRef.current && socketRef.current) {
          socketRef.current.emit('leave_chat', joinedChatIdRef.current);
        }
        if (currentChatId && socketRef.current) {
          socketRef.current.emit('join_chat', currentChatId);
        }
        joinedChatIdRef.current = currentChatId;
      }

      if (!activeChat) return;

      // Always load messages history
      fetchMessages(activeChat._id);

      // Reset unread count for this chat in local state
      setChats(prevChats => {
        return prevChats.map(c => {
          if (c._id === activeChat._id) {
            return { ...c, unreadCount: 0 };
          }
          return c;
        });
      });
    }
  }, [activeChat]);

  // Scroll messages feed vertically without calling scrollIntoView (prevents horizontal parent snap during mobile slide-in)
  const scrollToBottom = (instant = false) => {
    const scrollFeed = (smooth) => {
      const feed = messagesFeedRef.current;
      if (!feed) return;
      if (smooth) {
        feed.scrollTo({ top: feed.scrollHeight, behavior: 'smooth' });
      } else {
        feed.scrollTop = feed.scrollHeight;
      }
    };
    if (instant) {
      requestAnimationFrame(() => scrollFeed(false));
    } else {
      setTimeout(() => scrollFeed(true), 60);
    }
  };

  // -------------------------------------------------------------
  // API Fetch Functions
  // -------------------------------------------------------------

  const fetchSystemSignupSettings = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/signup-settings`);
      if (response.ok) {
        const data = await response.json();
        setSystemSignupSettings({
          signupEnabled: data.signupEnabled,
          inviteOnlyEnabled: data.inviteOnlyEnabled
        });
      }
    } catch (err) {
      console.error('Could not fetch signup settings:', err);
    }
  };

  const fetchCurrentUser = async () => {
    try {
      setLoadingUser(true);
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setUser(data);
      } else if (response.status === 401 || response.status === 403) {
        logout();
      }
    } catch (err) {
      console.error('Error fetching user:', err);
    } finally {
      setLoadingUser(false);
    }
  };

  async function fetchChats() {
    try {
      const response = await fetch(`${API_BASE_URL}/chats`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setChats(data);
      }
    } catch (err) {
      console.error('Error fetching chats:', err);
    }
  }

  async function fetchMessages(chatId) {
    try {
      const response = await fetch(`${API_BASE_URL}/chats/${chatId}/messages`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        messagesCacheRef.current[chatId] = data;
        messagesHasMoreRef.current[chatId] = response.headers.get('X-Has-More') === '1';
        // On mobile, wait for the slide-in animation to finish before the heavy feed re-render
        if (window.innerWidth <= 768) {
          const remaining = 300 - (performance.now() - chatOpenedAtRef.current);
          if (remaining > 0) await new Promise(r => setTimeout(r, remaining));
        }
        if (String(activeChatRef.current?._id || '') !== String(chatId)) return;
        setMessages(data);
        scrollToBottom(true);
      }
    } catch (err) {
      console.error('Error fetching messages:', err);
    }
  };

  // Loads the previous page of history when the user scrolls near the top of the feed
  async function loadOlderMessages() {
    const chatId = activeChatRef.current?._id;
    if (!chatId || loadingOlderMessagesRef.current || !messagesHasMoreRef.current[chatId]) return;
    const cached = messagesCacheRef.current[chatId] || [];
    const oldest = cached.find(m => m && m.createdAt && m._id);
    if (!oldest) return;

    loadingOlderMessagesRef.current = true;
    try {
      const response = await fetch(
        `${API_BASE_URL}/chats/${chatId}/messages?before=${encodeURIComponent(oldest.createdAt)}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
      if (!response.ok) return;
      const older = await response.json();
      messagesHasMoreRef.current[chatId] = response.headers.get('X-Has-More') === '1';
      if (!Array.isArray(older) || older.length === 0) return;

      const prependOlder = (list) => {
        const known = new Set(list.map(m => m._id));
        return [...older.filter(m => !known.has(m._id)), ...list];
      };
      messagesCacheRef.current[chatId] = prependOlder(messagesCacheRef.current[chatId] || []);
      if (String(activeChatRef.current?._id || '') !== String(chatId)) return;

      const feed = messagesFeedRef.current;
      if (feed) {
        prependScrollRestoreRef.current = { height: feed.scrollHeight, top: feed.scrollTop };
      }
      setMessages(prev => prependOlder(prev));
    } catch (err) {
      console.error('Error loading older messages:', err);
    } finally {
      loadingOlderMessagesRef.current = false;
    }
  }

  const handleSearchUsers = async (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (val.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/users/search?username=${encodeURIComponent(val.trim())}&includeGroups=true`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setSearchResults(data);
      }
    } catch (err) {
      console.error('Search users error:', err);
    }
  };

  const openGroupFromSearch = async (groupChat) => {
    try {
      const response = await fetch(`${API_BASE_URL}/chats/${groupChat._id}/unhide`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const restoredChat = response.ok ? await response.json() : groupChat;
      setChats(prev => {
        if (prev.some(c => c._id === restoredChat._id)) {
          return prev.map(c => c._id === restoredChat._id ? restoredChat : c);
        }
        return [restoredChat, ...prev];
      });
      setActiveChat(restoredChat);
      setIsAdminOpen(false);
      setIsSettingsOpen(false);
      setSearchQuery('');
      setSearchResults([]);
    } catch (err) {
      console.error('Open group from search failed:', err);
    }
  };

  const startDirectMessage = async (targetUser) => {
    try {
      const response = await fetch(`${API_BASE_URL}/chats`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ userId: targetUser._id, isGroup: false })
      });

      if (response.ok) {
        const newChat = await response.json();
        setActiveChat(newChat);
        setIsAdminOpen(false);
        setIsSettingsOpen(false);
        setSearchQuery('');
        setSearchResults([]);
      }
    } catch (err) {
      console.error('Start Direct Message failed:', err);
    }
  };

  const createGroupChat = async () => {
    if (!newGroupName.trim() || selectedGroupMembers.length === 0) return;

    try {
      const response = await fetch(`${API_BASE_URL}/chats`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newGroupName,
          isGroup: true,
          members: selectedGroupMembers
        })
      });

      if (response.ok) {
        const newGroup = await response.json();
        setActiveChat(newGroup);
        setIsAdminOpen(false);
        setIsSettingsOpen(false);
        setIsGroupModalOpen(false);
        setNewGroupName('');
        setSelectedGroupMembers([]);
      }
    } catch (err) {
      console.error('Create Group Chat error:', err);
    }
  };

  const messageReadReceipts = useMemo(() => {
    if (!activeChat || !activeChat.isGroup) return {};
    
    const receipts = {};
    const foundUsers = new Set();
    const currentId = user?.id || user?._id;
    if (currentId) foundUsers.add(currentId.toString());
    
    for (let i = messages.length - 1; i >= 0; i--) {
      const msg = messages[i];
      if (!msg.readBy) continue;
      
      const readers = [];
      msg.readBy.forEach(r => {
        const rId = (r._id || r).toString();
        if (!foundUsers.has(rId)) {
          const member = activeChat.members?.find(m => m._id.toString() === rId);
          if (member) {
            readers.push(member);
            foundUsers.add(rId);
          }
        }
      });
      
      if (readers.length > 0) {
        receipts[msg._id] = readers;
      }
      
      if (activeChat.members && foundUsers.size >= activeChat.members.length) break;
    }
    return receipts;
  }, [messages, activeChat, user]);

  const handleMessageInputChange = (e) => {
    const val = e.target.value;
    setMessageInput(val);
    handleTyping();
    
    const cursorPosition = e.target.selectionStart;
    const textBeforeCursor = val.slice(0, cursorPosition);
    const match = textBeforeCursor.match(/@([a-zA-Z0-9_]*)$/);
    
    if (match) {
      setMentionDropdownVisible(true);
      setMentionSearchQuery(match[1]);
    } else {
      setMentionDropdownVisible(false);
    }
  };

  const handleMentionSelect = (username) => {
    const cursorPosition = messageInputRef.current?.selectionStart || messageInput.length;
    const textBeforeCursor = messageInput.slice(0, cursorPosition);
    const textAfterCursor = messageInput.slice(cursorPosition);
    
    const textBeforeMention = textBeforeCursor.replace(/@[a-zA-Z0-9_]*$/, '');
    const newText = `${textBeforeMention}@${username} ${textAfterCursor}`;
    
    setMessageInput(newText);
    setMentionDropdownVisible(false);
    
    setTimeout(() => {
      if (messageInputRef.current) {
        messageInputRef.current.focus();
        const newCursorPos = textBeforeMention.length + username.length + 2;
        messageInputRef.current.setSelectionRange(newCursorPos, newCursorPos);
      }
    }, 0);
  };

  const handleSendMessage = (e) => {
    if (mentionDropdownVisible) setMentionDropdownVisible(false);
    e?.preventDefault();
    if ((!messageInput.trim() && !pendingAttachment) || !activeChat) return;

    setEmojiPickerOpen(false);

    if (editingMessage) {
      socketRef.current.emit('edit_message', {
        messageId: editingMessage._id,
        content: messageInput
      });
      setEditingMessage(null);
      setMessageInput('');
      return;
    }

    const messageData = {
      chatId: activeChat._id,
      content: messageInput,
      replyTo: replyingToMessage ? replyingToMessage._id : null
    };

    if (pendingAttachment) {
      messageData.fileUrl = pendingAttachment.fileUrl;
      messageData.fileName = pendingAttachment.fileName;
      messageData.fileType = pendingAttachment.fileType;
      messageData.fileSize = pendingAttachment.fileSize;
      
      if (!messageData.content) {
        messageData.content = pendingAttachment.fileType?.startsWith('image/') ? '' : `Sent a file: ${pendingAttachment.fileName}`;
      }
    }

    socketRef.current?.emit('send_message', messageData, (ack) => {
      if (ack?.ok && ack.message) {
        applyConfirmedMessage(ack.message);
      }
    });
    setMessageInput('');
    setReplyingToMessage(null);
    setPendingAttachment(null);
    
    // Stop typing immediately on send
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      socketRef.current?.emit('stop_typing', { chatId: activeChat._id });
    }
  };

  const handleSendFloatingChatMessage = (e) => {
    e?.preventDefault();
    if (!floatingChatInput.trim() || !activeChat) return;

    const messageData = {
      chatId: activeChat._id,
      content: floatingChatInput.trim(),
      replyTo: null
    };

    socketRef.current?.emit('send_message', messageData, (ack) => {
      if (ack?.ok && ack.message) {
        applyConfirmedMessage(ack.message);
      }
    });
    setFloatingChatInput('');
    setFloatingEmojiPickerOpen(false);
  };

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;

    const chatContainer = floatingChatContainerRef.current;
    if (!chatContainer) return;
    const parentContainer = chatContainer.parentElement;
    if (!parentContainer) return;

    const chatRect = chatContainer.getBoundingClientRect();

    setIsDraggingFloatingChat(true);
    dragStartOffset.current = {
      x: e.clientX - chatRect.left,
      y: e.clientY - chatRect.top
    };

    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!isDraggingFloatingChat) return;

    const chatContainer = floatingChatContainerRef.current;
    const parentContainer = chatContainer?.parentElement;
    if (!chatContainer || !parentContainer) return;

    const parentRect = parentContainer.getBoundingClientRect();
    
    let newLeft = e.clientX - parentRect.left - dragStartOffset.current.x;
    let newTop = e.clientY - parentRect.top - dragStartOffset.current.y;

    const maxLeft = parentRect.width - chatContainer.offsetWidth;
    const maxTop = parentRect.height - chatContainer.offsetHeight;

    newLeft = Math.max(0, Math.min(newLeft, maxLeft));
    newTop = Math.max(0, Math.min(newTop, maxTop));

    setFloatingChatPos({ left: newLeft, top: newTop });
  };

  const handlePointerUp = (e) => {
    setIsDraggingFloatingChat(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const handleResizePointerDown = (e, handleType) => {
    e.stopPropagation();
    e.preventDefault();

    const chatContainer = floatingChatContainerRef.current;
    if (!chatContainer) return;
    const parentContainer = chatContainer.parentElement;
    if (!parentContainer) return;

    const chatRect = chatContainer.getBoundingClientRect();
    const parentRect = parentContainer.getBoundingClientRect();

    setIsResizing(true);
    
    const startLeft = floatingChatPos.left !== null 
      ? floatingChatPos.left 
      : (parentRect.width - chatRect.width - 20);

    const startTop = floatingChatPos.top !== null
      ? floatingChatPos.top
      : 20;

    resizeStartData.current = {
      startX: e.clientX,
      startY: e.clientY,
      startWidth: chatContainer.offsetWidth,
      startHeight: chatContainer.offsetHeight,
      startLeft,
      startTop,
      handleType
    };

    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleResizePointerMove = (e) => {
    if (!isResizing) return;

    const chatContainer = floatingChatContainerRef.current;
    const parentContainer = chatContainer?.parentElement;
    if (!chatContainer || !parentContainer) return;

    const parentRect = parentContainer.getBoundingClientRect();
    const { startX, startY, startWidth, startHeight, startLeft, startTop, handleType } = resizeStartData.current;

    let deltaX = e.clientX - startX;
    let deltaY = e.clientY - startY;

    let newWidth = startWidth;
    let newHeight = startHeight;
    let newLeft = floatingChatPos.left;
    let newTop = floatingChatPos.top;

    if (handleType === 'bottom-left') {
      newWidth = startWidth - deltaX;
      newHeight = startHeight + deltaY;
      newLeft = startLeft + deltaX;
    } else if (handleType === 'bottom-right') {
      newWidth = startWidth + deltaX;
      newHeight = startHeight + deltaY;
    } else if (handleType === 'bottom') {
      newHeight = startHeight + deltaY;
    } else if (handleType === 'right') {
      newWidth = startWidth + deltaX;
    }

    const minW = 240;
    const maxW = Math.min(600, parentRect.width - 20);
    const minH = 150;
    const maxH = Math.min(window.innerHeight * 0.85, parentRect.height - 20);

    if (newWidth < minW) {
      if (handleType === 'bottom-left') {
        newLeft = startLeft + (startWidth - minW);
      }
      newWidth = minW;
    } else if (newWidth > maxW) {
      if (handleType === 'bottom-left') {
        newLeft = startLeft - (maxW - startWidth);
      }
      newWidth = maxW;
    }

    if (handleType === 'bottom-left') {
      if (newLeft < 0) {
        newWidth = startLeft + startWidth;
        newLeft = 0;
      }
    } else {
      if (startLeft + newWidth > parentRect.width) {
        newWidth = parentRect.width - startLeft;
      }
    }

    newHeight = Math.max(minH, Math.min(newHeight, maxH));
    
    if (startTop + newHeight > parentRect.height) {
      newHeight = parentRect.height - startTop;
    }

    setFloatingChatSize({ width: newWidth, height: newHeight });
    setFloatingChatPos({ 
      left: newLeft, 
      top: startTop 
    });
  };

  const handleResizePointerUp = (e) => {
    setIsResizing(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const startEditingMessage = (msg) => {
    setEditingMessage(msg);
    setReplyingToMessage(null); // Clear reply status if editing
    setMessageInput(msg.content);
  };

  const handleDeleteMessage = async (messageId) => {
    if (!await showConfirm('Are you sure you want to delete this message?')) return;
    socketRef.current.emit('delete_message', { messageId });
  };

  const handleTyping = () => {
    if (!socketRef.current || !activeChat) return;

    // Send typing status
    socketRef.current.emit('typing', { chatId: activeChat._id });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current.emit('stop_typing', { chatId: activeChat._id });
    }, 2000);
  };

  const uploadFile = async (file) => {
    if (!file || !activeChat) return;

    setUploading(true);
    setUploadProgress(10);

    const formData = new FormData();
    formData.append('file', file);

    try {
      // Simulate progress updates for premium UX
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (response.ok) {
        const uploadData = await response.json();

        // Send the uploaded file details via the socket as a message
        const messageData = {
          chatId: activeChat._id,
          content: file.type?.startsWith('image/') ? '' : `Sent a file: ${uploadData.fileName}`,
          fileUrl: uploadData.fileUrl,
          fileName: uploadData.fileName,
          fileType: uploadData.fileType,
          fileSize: uploadData.fileSize,
          replyTo: replyingToMessage ? replyingToMessage._id : null
        };

        socketRef.current?.emit('send_message', messageData, (ack) => {
          if (ack?.ok && ack.message) {
            applyConfirmedMessage(ack.message);
          }
        });
        setReplyingToMessage(null);
      } else {
        alert('File upload failed.');
      }
    } catch (err) {
      console.error('Upload error:', err);
      alert('Error uploading file.');
    } finally {
      setTimeout(() => {
        setUploading(false);
        setUploadProgress(0);
      }, 500);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      await uploadFile(file);
    }
  };

  const uploadPendingFile = async (file) => {
    if (!file || !activeChat) return;

    setUploading(true);
    setUploadProgress(10);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (response.ok) {
        const uploadData = await response.json();
        
        setPendingAttachment({
          fileUrl: uploadData.fileUrl,
          fileName: uploadData.fileName,
          fileType: uploadData.fileType,
          fileSize: uploadData.fileSize
        });
      } else {
        alert('File upload failed.');
      }
    } catch (err) {
      console.error('Upload error:', err);
      alert('Error uploading file.');
    } finally {
      setTimeout(() => {
        setUploading(false);
        setUploadProgress(0);
      }, 500);
    }
  };

  const handlePaste = async (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          await uploadPendingFile(file);
          break;
        }
      }
    }
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounterRef.current = 0;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      await uploadFile(file);
      e.dataTransfer.clearData();
    }
  };

  const handleLeaveGroup = async (chatId) => {
    if (!await showConfirm('Are you sure you want to leave this group chat?')) return;
    try {
      const response = await fetch(`${API_BASE_URL}/chats/${chatId}/leave`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setChats(prev => prev.filter(c => c._id !== chatId));
        if (activeChatRef.current?._id === chatId) {
          closeLocalSyncPlayView(chatId, { immediate: true });
          setIsInfoPanelOpen(false);
          setActiveChat(null);
        }
      } else {
        const err = await response.json();
        showAlert(err.error || 'Failed to leave group.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearChatHistory = async (chatId) => {
    if (!await showConfirm('Are you sure you want to clear all chat history? This cannot be undone.')) return;
    try {
      const response = await fetch(`${API_BASE_URL}/chats/${chatId}/history`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        delete messagesCacheRef.current[chatId];
        if (activeChatRef.current?._id === chatId) {
          setMessages([]);
        }
        setActiveChat(prev => (prev && prev._id === chatId ? { ...prev, latestMessage: null } : prev));
        setChats(prevChats => {
          return prevChats.map(c => {
            if (c._id === chatId) {
              return { ...c, latestMessage: null, unreadCount: 0 };
            }
            return c;
          });
        });
      } else {
        const err = await response.json();
        alert(err.error || 'Failed to clear chat history');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteChat = async (chatId) => {
    const targetChat = (chatsRef.current || chats).find(c => c._id === chatId) || (activeChat?._id === chatId ? activeChat : null);
    if (targetChat?.isGroup) return;
    const confirmMsg = 'Are you sure you want to delete this chat box? All messages will be permanently deleted.';
    if (!await showConfirm(confirmMsg)) return;
    try {
      const response = await fetch(`${API_BASE_URL}/chats/${chatId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setChats(prev => prev.filter(c => c._id !== chatId));
        if (activeChatRef.current?._id === chatId) {
          closeLocalSyncPlayView(chatId, { immediate: true });
          setIsInfoPanelOpen(false);
          setActiveChat(null);
        }
      } else {
        const err = await response.json();
        alert(err.error || 'Failed to delete chat');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Helper: extract youtube id
  const extractYouTubeId = (url) => {
    if (!url) return '';
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : url.trim();
  };

  // YouTube API Player initialization hook
  useEffect(() => {
    if (!activeChat || !syncPlayActive || showSyncPlayHistoryTab || !syncPlayVideoId || syncPlayDownloadStatus === 'downloading' || syncPlayDownloadStatus === 'failed' || (syncPlayDownloadStatus === 'completed' && syncPlayVideoUrl)) {
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch (e) {
          console.error(e);
        }
        ytPlayerRef.current = null;
        ytPlayerReadyRef.current = false;
      }
      return;
    }

    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      if (firstScriptTag && firstScriptTag.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      } else {
        document.head.appendChild(tag);
      }
    }

    let checkYTInterval;
    const initPlayer = () => {
      if (window.YT && window.YT.Player) {
        clearInterval(checkYTInterval);
        
        if (ytPlayerRef.current) {
          try {
            ytPlayerRef.current.destroy();
          } catch (e) {}
          ytPlayerRef.current = null;
          ytPlayerReadyRef.current = false;
        }

        try {
          ytPlayerRef.current = new window.YT.Player('sync-play-yt-player', {
            videoId: syncPlayVideoId,
            playerVars: {
              autoplay: 0,
              controls: 1,
              modestbranding: 1,
              rel: 0,
              iv_load_policy: 3 // Turn off video annotations and pop-up promo cards
            },
            events: {
              onReady: (event) => {
                ytPlayerReadyRef.current = true;
                const pending = pendingSyncApplyRef.current;
                const auth = authoritativeSyncRef.current;
                const currentActiveChat = activeChatRef.current;
                if (pending && pending.chatId === currentActiveChat?._id) {
                  const targetTime = getLiveAuthoritativeTime(pending);
                  applySyncToActivePlayer(targetTime, pending.isPlaying, { forceSeek: true, action: 'sync' });
                } else if (auth && auth.chatId === currentActiveChat?._id) {
                  const targetTime = getLiveAuthoritativeTime(auth);
                  applySyncToActivePlayer(targetTime, auth.isPlaying, { forceSeek: true, action: 'sync' });
                } else if (currentActiveChat && currentActiveChat.syncPlay) {
                  const { currentTime, isPlaying, lastUpdatedAt } = currentActiveChat.syncPlay;
                  let targetTime = currentTime || 0;
                  if (isPlaying && lastUpdatedAt) {
                    const offset = serverClockOffsetRef.current || 0;
                    const elapsed = Math.max(0, ((Date.now() + offset) - new Date(lastUpdatedAt).getTime()) / 1000);
                    targetTime += elapsed;
                  }
                  applySyncToActivePlayer(targetTime, Boolean(isPlaying), { forceSeek: true, action: 'sync' });
                }
              },
              onStateChange: (event) => {
                if (isLocalSyncSuppressed() || document.hidden || !syncPlayActiveRef.current || showSyncPlayHistoryTabRef.current || !socketRef.current?.connected) return;

                const state = event.data;
                const currentTime = event.target.getCurrentTime();
                const currentActiveChat = activeChatRef.current;
                if (!currentActiveChat) return;

                if (state === 1) { // PLAYING
                  authoritativeSyncRef.current = {
                    ...(authoritativeSyncRef.current || {}),
                    chatId: currentActiveChat._id,
                    videoId: syncPlayVideoIdRef.current,
                    anchorTime: currentTime,
                    anchorLocalMs: Date.now(),
                    isPlaying: true
                  };
                  setSyncPlayIsPlaying(true);
                  socketRef.current?.emit('sync_play_update', {
                    chatId: currentActiveChat._id,
                    videoId: syncPlayVideoIdRef.current,
                    action: 'play',
                    currentTime,
                    isPlaying: true
                  });
                } else if (state === 2) { // PAUSED
                  authoritativeSyncRef.current = {
                    ...(authoritativeSyncRef.current || {}),
                    chatId: currentActiveChat._id,
                    videoId: syncPlayVideoIdRef.current,
                    anchorTime: currentTime,
                    anchorLocalMs: Date.now(),
                    isPlaying: false
                  };
                  setSyncPlayIsPlaying(false);
                  socketRef.current?.emit('sync_play_update', {
                    chatId: currentActiveChat._id,
                    videoId: syncPlayVideoIdRef.current,
                    action: 'pause',
                    currentTime,
                    isPlaying: false
                  });
                }
              }
            }
          });
        } catch (err) {
          console.error('Failed to initialize YouTube Player iframe:', err);
        }
      }
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      checkYTInterval = setInterval(() => {
        if (window.YT && window.YT.Player) {
          initPlayer();
        }
      }, 200);
    }

    return () => {
      clearInterval(checkYTInterval);
    };
  }, [syncPlayActive, showSyncPlayHistoryTab, activeChat?._id, syncPlayVideoId, syncPlayDownloadStatus, syncPlayVideoUrl]);

  // Fetch duration for Jellyfin streamed videos only if not already known
  useEffect(() => {
    if (!syncPlayVideoId) return;
    if (jellyfinDurationRef.current && jellyfinDurationRef.current > 0) return;
    const isJf = syncPlayVideoId.startsWith('jellyfin:') || syncPlayVideoId.includes('/jellyfin/stream/');
    if (!isJf) return;
    const itemId = syncPlayVideoId.replace(/^jellyfin:/, '').replace(/.*\/jellyfin\/stream\//, '').split('?')[0].trim();
    if (!itemId) return;

    fetch(`${API_BASE_URL}/jellyfin/info/${encodeURIComponent(itemId)}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data && data.duration && data.duration > 0) {
          jellyfinDurationRef.current = data.duration;
          setVideoDuration(data.duration);
        }
      })
      .catch(err => console.error('Failed to fetch Jellyfin item info:', err));
  }, [syncPlayVideoId, token]);

  // Continuous drift monitor, smooth playback-rate catchup, and periodic room ping
  useEffect(() => {
    let interval;
    let tickCounter = 0;
    let clockProbeCounter = 0;

    if (syncPlayActive && !showSyncPlayHistoryTab && activeChat?._id && syncPlayVideoId) {
      interval = setInterval(() => {
        try {
          if (document.hidden) return;

          const now = Date.now();
          const isRecentlySeeked = (now - lastSeekTimeRef.current) < 2500;
          const video = videoPlayerRef.current;
          const isElementSeeking = Boolean(video && video.seeking);

          let localTime = 0;
          let isPlayingLocal = false;
          let localDuration = 0;

          if (syncPlayDownloadStatusRef.current === 'completed' && video) {
            localTime = video.currentTime || 0;
            isPlayingLocal = !video.paused;
            localDuration = (jellyfinDurationRef.current && jellyfinDurationRef.current > 0)
              ? jellyfinDurationRef.current
              : (isFinite(video.duration) && video.duration > 0 ? video.duration : 0);
          } else if (ytPlayerRef.current && ytPlayerReadyRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
            localTime = ytPlayerRef.current.getCurrentTime() || 0;
            try {
              isPlayingLocal = ytPlayerRef.current.getPlayerState() === 1;
              localDuration = ytPlayerRef.current.getDuration?.() || 0;
            } catch (e) {}
          } else {
            return;
          }

          // Re-measure the server clock offset every ~30s
          clockProbeCounter++;
          if (clockProbeCounter >= 60) {
            clockProbeCounter = 0;
            measureServerClockOffset(2);
          }

          // Tell the group when this player is stalled so everyone waits instead of running ahead
          if (syncPlayDownloadStatusRef.current === 'completed' && video) {
            const liveAuth = authoritativeSyncRef.current;
            const wantsPlayback = Boolean(liveAuth && liveAuth.chatId === activeChat._id && (liveAuth.isPlaying || liveAuth.heldForBuffering));
            const isStalled = wantsPlayback && video.readyState < 3 && !video.ended && !video.error && !isDraggingTimelineRef.current;
            if (isStalled) {
              stalledTicksRef.current += 1;
              if (stalledTicksRef.current >= 2 && now >= bufferReportGraceUntilRef.current) {
                setSyncPlayBufferingReported(true);
              }
            } else {
              stalledTicksRef.current = 0;
              setSyncPlayBufferingReported(false);
            }
          }

          // Emit heartbeat ping every ~2s (4 * 500ms)
          tickCounter++;
          if (tickCounter >= 4) {
            tickCounter = 0;
            if (socketRef.current?.connected) {
              socketRef.current.emit('sync_play_ping', {
                chatId: activeChat._id,
                currentTime: localTime,
                isPlaying: isPlayingLocal,
                durationSec: localDuration > 0 ? localDuration : undefined
              });
            }
          }

          if (isDraggingTimelineRef.current || isLocalSyncSuppressed() || isRecentlySeeked || isElementSeeking) {
            if (lastSyncLagRef.current !== 0) {
              lastSyncLagRef.current = 0;
              setSyncLagSec(0);
            }
            return;
          }

          const auth = authoritativeSyncRef.current;
          if (!auth || auth.chatId !== activeChat._id) {
            if (lastSyncLagRef.current !== 0) {
              lastSyncLagRef.current = 0;
              setSyncLagSec(0);
            }
            return;
          }

          const expectedTime = getLiveAuthoritativeTime(auth);
          const signedDrift = expectedTime - localTime; // > 0 means local player is behind, < 0 means ahead
          const absDrift = Math.abs(signedDrift);

          // Deduplicated lag/drift indicator for Force Sync button (0.1s granularity prevents redundant App re-renders)
          const nextLag = (isFinite(signedDrift) && !isNaN(signedDrift) && absDrift > 0.4)
            ? Math.round(signedDrift * 10) / 10
            : 0;
          if (nextLag !== lastSyncLagRef.current) {
            lastSyncLagRef.current = nextLag;
            setSyncLagSec(nextLag);
          }

          // Smooth continuous drift correction when playing with other viewers (or after slight stall)
          const hasOtherViewers = (auth.activeViewerCount || 1) > 1 ||
            Object.values(peerProgressMapRef.current || {}).some(p => p && (now - p.receivedAtMs) < 10000);

          if (
            syncPlayDownloadStatusRef.current === 'completed' &&
            video &&
            auth.isPlaying &&
            isPlayingLocal &&
            video.readyState >= 3 &&
            hasOtherViewers
          ) {
            const baseRate = videoPlaybackRateRef.current || 1;
            if (absDrift > 1.5 && (now - lastAutoSeekMsRef.current) > 5000) {
              // Crisp single seek when drifted far behind/ahead (with 5s cooldown to avoid thrashing)
              lastAutoSeekMsRef.current = now;
              lastSeekTimeRef.current = now;
              suppressLocalSync(650);
              driftCorrectingRef.current = false;
              video.playbackRate = baseRate;
              const target = localDuration > 0 ? Math.min(expectedTime, Math.max(0, localDuration - 0.05)) : expectedTime;
              video.currentTime = target;
              setVideoCurrentTime(target);
              setSyncLagSec(0);
            } else if (absDrift < (driftCorrectingRef.current ? 0.04 : 0.12)) {
              // Inside the dead band (hysteresis: start correcting above 120 ms, stop once within 40 ms)
              driftCorrectingRef.current = false;
              if (Math.abs(video.playbackRate - baseRate) > 0.001) {
                video.playbackRate = baseRate;
              }
            } else {
              // Proportional, inaudible speed correction at any shared speed: up to +/-10%, at least 2%
              driftCorrectingRef.current = true;
              let adjust = Math.max(-0.1, Math.min(0.1, signedDrift * 0.5));
              if (Math.abs(adjust) < 0.02) adjust = signedDrift > 0 ? 0.02 : -0.02;
              const correctedRate = baseRate * (1 + adjust);
              if (Math.abs(video.playbackRate - correctedRate) > 0.004) {
                video.playbackRate = correctedRate;
              }
            }
          } else if (video && Math.abs(video.playbackRate - (videoPlaybackRateRef.current || 1)) > 0.001) {
            driftCorrectingRef.current = false;
            video.playbackRate = videoPlaybackRateRef.current || 1;
          }
        } catch (e) {
          console.warn('Sync drift loop error:', e);
        }
      }, 500);
    } else {
      setSyncLagSec(0);
    }
    return () => {
      clearInterval(interval);
      driftCorrectingRef.current = false;
      stalledTicksRef.current = 0;
      setSyncPlayBufferingReported(false);
      if (videoPlayerRef.current) {
        videoPlayerRef.current.playbackRate = videoPlaybackRateRef.current || 1;
      }
    };
  }, [syncPlayActive, showSyncPlayHistoryTab, activeChat?._id, syncPlayVideoId, syncPlayDownloadStatus]);

  const scheduleHideCustomControls = () => {
    setShowCustomControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      setShowCustomControls(false);
    }, 3000);
  };

  const handleMouseMoveControls = () => {
    // Ignore synthetic mousemove fired right after a touch tap so first touch can cleanly reveal controls without triggering play/pause
    if (Date.now() - lastVideoTouchAtRef.current < 700) return;
    scheduleHideCustomControls();
  };

  const handleCustomPlayerPlayPauseToggle = (e) => {
    if (e) e.stopPropagation();
    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;
    }
    handlePlayerPlayPause();
    scheduleHideCustomControls();
  };

  const handleVideoAreaClick = (e) => {
    if (e) e.stopPropagation();

    const isTouchTap = isMobileViewport || (Date.now() - lastVideoTouchAtRef.current < 700);
    if (isTouchTap && !showCustomControls) {
      // First touch on video canvas: reveal player controls without toggling play/pause
      scheduleHideCustomControls();
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;

    if (clickTimeoutRef.current) {
      // Double click detected! Cancel single click timer so play/pause does NOT toggle
      clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;

      if (!videoPlayerRef.current || !videoDuration) return;

      if (clickX < width / 2) {
        // Left side double click -> backward 10s
        handleSkipTime(-10);
        setSkipIndicator({ side: 'left', text: '10s ⏪' });
      } else {
        // Right side double click -> forward 10s
        handleSkipTime(10);
        setSkipIndicator({ side: 'right', text: '10s ⏩' });
      }

      setTimeout(() => {
        setSkipIndicator(null);
      }, 650);
    } else {
      // Single click / second touch while controls are visible: wait 220ms for double-tap skip, else play/pause
      clickTimeoutRef.current = setTimeout(() => {
        clickTimeoutRef.current = null;
        handlePlayerPlayPause();
        if (isTouchTap) {
          scheduleHideCustomControls();
        }
      }, 220);
    }
  };

  useEffect(() => {
    if (!syncPlayActive || syncPlayDownloadStatus !== 'completed') return;

    const handleKeyDown = (e) => {
      // Safeguard: ignore keyboard shortcuts if user is typing in a text field
      if (document.activeElement && (
        document.activeElement.tagName === 'INPUT' || 
        document.activeElement.tagName === 'TEXTAREA' ||
        document.activeElement.isContentEditable
      )) {
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSkipTime(10); // Forward 10s
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleSkipTime(-10); // Backward 10s
      } else if (e.key === ' ') {
        e.preventDefault();
        handleCustomPlayerPlayPauseToggle(); // Space to play/pause
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [syncPlayActive, syncPlayDownloadStatus, syncPlayVideoId, syncPlayIsPlaying, activeChat?._id, handleSkipTime]);



  const handleCustomTimelineMouseDown = (e) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    if (!videoPlayerRef.current || !videoDuration || !timelineContainerRef.current) return;
    if (e.button !== undefined && e.button !== 0) return; // Only left click

    const getTargetTime = (clientX) => {
      if (!timelineContainerRef.current || !videoDuration) return 0;
      const rect = timelineContainerRef.current.getBoundingClientRect();
      const clickX = clientX - rect.left;
      const pct = Math.max(0, Math.min(1, clickX / rect.width));
      return pct * videoDuration;
    };

    const targetTime = getTargetTime(e.clientX);

    setIsDraggingTimeline(true);
    isDraggingTimelineRef.current = true;
    suppressLocalSync(1500);

    setVideoCurrentTime(targetTime);

    const handleMouseMove = (moveEvent) => {
      if (!videoPlayerRef.current || !videoDuration) return;
      const t = getTargetTime(moveEvent.clientX);
      suppressLocalSync(1000);
      setVideoCurrentTime(t);
    };

    const handleMouseUp = (upEvent) => {
      if (upEvent) upEvent.stopPropagation();
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);

      const finalTime = getTargetTime(upEvent ? upEvent.clientX : e.clientX);
      const isCurrentlyPlaying = videoPlayerRef.current ? !videoPlayerRef.current.paused : syncPlayIsPlayingRef.current;
      lastSeekTimeRef.current = Date.now();
      suppressLocalSync(700);
      if (videoPlayerRef.current) {
        videoPlayerRef.current.playbackRate = videoPlaybackRateRef.current || 1;
        videoPlayerRef.current.currentTime = finalTime;
      }
      setVideoCurrentTime(finalTime);
      setSyncLagSec(0);

      if (activeChatRef.current?._id) {
        authoritativeSyncRef.current = {
          ...(authoritativeSyncRef.current || {}),
          chatId: activeChatRef.current._id,
          videoId: syncPlayVideoIdRef.current,
          anchorTime: finalTime,
          anchorLocalMs: Date.now(),
          isPlaying: isCurrentlyPlaying,
          durationSec: videoDuration || authoritativeSyncRef.current?.durationSec || 0
        };
        socketRef.current?.emit('sync_play_update', {
          chatId: activeChatRef.current._id,
          videoId: syncPlayVideoIdRef.current,
          action: 'seek',
          currentTime: finalTime,
          isPlaying: isCurrentlyPlaying,
          durationSec: videoDuration || undefined
        });
      }

      setIsDraggingTimeline(false);
      isDraggingTimelineRef.current = false;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleCustomTimelineTouchStart = (e) => {
    if (e) e.stopPropagation();
    if (!videoPlayerRef.current || !videoDuration || !timelineContainerRef.current) return;

    const getTouchTargetTime = (touchEvent) => {
      if (!timelineContainerRef.current || !videoDuration) return 0;
      const touch = touchEvent.touches?.[0] || touchEvent.changedTouches?.[0];
      if (!touch) return videoCurrentTime;
      const rect = timelineContainerRef.current.getBoundingClientRect();
      const clickX = touch.clientX - rect.left;
      const pct = Math.max(0, Math.min(1, clickX / rect.width));
      return pct * videoDuration;
    };

    const targetTime = getTouchTargetTime(e);

    setIsDraggingTimeline(true);
    isDraggingTimelineRef.current = true;
    suppressLocalSync(1500);

    setVideoCurrentTime(targetTime);

    const handleTouchMove = (moveEvent) => {
      if (moveEvent.cancelable) moveEvent.preventDefault();
      if (!videoPlayerRef.current || !videoDuration) return;
      const t = getTouchTargetTime(moveEvent);
      suppressLocalSync(1000);
      setVideoCurrentTime(t);
    };

    const handleTouchEnd = (endEvent) => {
      if (endEvent) endEvent.stopPropagation();
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);

      const finalTime = getTouchTargetTime(endEvent);
      const isCurrentlyPlaying = videoPlayerRef.current ? !videoPlayerRef.current.paused : syncPlayIsPlayingRef.current;
      lastSeekTimeRef.current = Date.now();
      suppressLocalSync(700);
      if (videoPlayerRef.current) {
        videoPlayerRef.current.playbackRate = videoPlaybackRateRef.current || 1;
        videoPlayerRef.current.currentTime = finalTime;
      }
      setVideoCurrentTime(finalTime);
      setSyncLagSec(0);

      if (activeChatRef.current?._id) {
        authoritativeSyncRef.current = {
          ...(authoritativeSyncRef.current || {}),
          chatId: activeChatRef.current._id,
          videoId: syncPlayVideoIdRef.current,
          anchorTime: finalTime,
          anchorLocalMs: Date.now(),
          isPlaying: isCurrentlyPlaying,
          durationSec: videoDuration || authoritativeSyncRef.current?.durationSec || 0
        };
        socketRef.current?.emit('sync_play_update', {
          chatId: activeChatRef.current._id,
          videoId: syncPlayVideoIdRef.current,
          action: 'seek',
          currentTime: finalTime,
          isPlaying: isCurrentlyPlaying,
          durationSec: videoDuration || undefined
        });
      }

      setIsDraggingTimeline(false);
      isDraggingTimelineRef.current = false;
    };

    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);
  };

  const handleVideoPlaybackRateChange = (rate) => {
    const video = videoPlayerRef.current;
    if (video) {
      video.playbackRate = rate;
    }
    videoPlaybackRateRef.current = rate;
    setVideoPlaybackRate(rate);

    // Speed is shared: re-anchor the group timeline at the current position and broadcast the new rate
    const chat = activeChatRef.current;
    if (!chat || !syncPlayActiveRef.current || !syncPlayVideoIdRef.current || !socketRef.current?.connected) return;
    const prevAuth = authoritativeSyncRef.current;
    const hasAuth = Boolean(prevAuth && prevAuth.chatId === chat._id);
    const currentTime = hasAuth ? getLiveAuthoritativeTime(prevAuth) : (video?.currentTime || 0);
    const isPlaying = hasAuth ? Boolean(prevAuth.isPlaying) : Boolean(video && !video.paused);
    authoritativeSyncRef.current = {
      ...(prevAuth || {}),
      chatId: chat._id,
      videoId: syncPlayVideoIdRef.current,
      anchorTime: currentTime,
      anchorLocalMs: Date.now(),
      isPlaying,
      playbackRate: rate
    };
    socketRef.current.emit('sync_play_update', {
      chatId: chat._id,
      videoId: syncPlayVideoIdRef.current,
      action: 'rate',
      currentTime,
      isPlaying,
      playbackRate: rate
    });
  };

  const handleVolumeChange = (e) => {
    const vol = parseFloat(e.target.value);
    setVideoVolume(vol);
    setVideoMuted(vol === 0);
    if (videoPlayerRef.current) {
      videoPlayerRef.current.volume = vol;
      videoPlayerRef.current.muted = vol === 0;
    }
  };

  const handleVolumeMuteToggle = () => {
    const newMuted = !videoMuted;
    setVideoMuted(newMuted);
    if (videoPlayerRef.current) {
      videoPlayerRef.current.muted = newMuted;
      videoPlayerRef.current.volume = newMuted ? 0 : videoVolume;
    }
  };

  const handleFullscreenToggle = () => {
    if (!videoPlayerRef.current) return;
    const video = videoPlayerRef.current;
    if (!document.fullscreenElement) {
      const wrapper = video.parentElement;
      if (wrapper.requestFullscreen) {
        wrapper.requestFullscreen();
      } else if (wrapper.webkitRequestFullscreen) {
        wrapper.webkitRequestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const formatTimeMMSS = (timeInSecs) => {
    if (!timeInSecs || isNaN(timeInSecs) || !isFinite(timeInSecs) || timeInSecs < 0) return '0:00';
    const hrs = Math.floor(timeInSecs / 3600);
    const mins = Math.floor((timeInSecs % 3600) / 60);
    const secs = Math.floor(timeInSecs % 60);
    if (hrs > 0) {
      return `${hrs}:${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleVideoPlay = () => {
    setSyncPlayAutoplayBlocked(false);
    // Only broadcast native play events (e.g. hardware media keys) when visibly watching and not suppressed
    if (isLocalSyncSuppressed() || document.hidden || !syncPlayActiveRef.current || showSyncPlayHistoryTabRef.current || !socketRef.current?.connected) return;
    const chat = activeChatRef.current;
    const video = videoPlayerRef.current;
    if (!chat || !video) return;

    const currentTime = video.currentTime || 0;
    setSyncPlayIsPlaying(true);
    authoritativeSyncRef.current = {
      ...(authoritativeSyncRef.current || {}),
      chatId: chat._id,
      videoId: syncPlayVideoIdRef.current,
      anchorTime: currentTime,
      anchorLocalMs: Date.now(),
      isPlaying: true
    };
    socketRef.current.emit('sync_play_update', {
      chatId: chat._id,
      videoId: syncPlayVideoIdRef.current,
      action: 'play',
      currentTime,
      isPlaying: true
    });
  };

  const handleVideoPause = () => {
    // CRITICAL: NEVER broadcast pause when tab is hidden, panel is closing, switching to History, offline, ended, or suppressed!
    const video = videoPlayerRef.current;
    if (
      isLocalSyncSuppressed() ||
      document.hidden ||
      !syncPlayActiveRef.current ||
      showSyncPlayHistoryTabRef.current ||
      !socketRef.current?.connected ||
      !video ||
      video.ended
    ) {
      return;
    }
    const chat = activeChatRef.current;
    if (!chat) return;

    const currentTime = video.currentTime || 0;
    setSyncPlayIsPlaying(false);
    authoritativeSyncRef.current = {
      ...(authoritativeSyncRef.current || {}),
      chatId: chat._id,
      videoId: syncPlayVideoIdRef.current,
      anchorTime: currentTime,
      anchorLocalMs: Date.now(),
      isPlaying: false
    };
    socketRef.current.emit('sync_play_update', {
      chatId: chat._id,
      videoId: syncPlayVideoIdRef.current,
      action: 'pause',
      currentTime,
      isPlaying: false
    });
  };

  const handleVideoLoadedMetadata = (e) => {
    const video = e.target;
    video.playbackRate = videoPlaybackRateRef.current || 1;
    const chat = activeChatRef.current;
    const pending = pendingSyncApplyRef.current;
    const auth = authoritativeSyncRef.current;

    if (pending && chat && pending.chatId === chat._id) {
      const targetTime = getLiveAuthoritativeTime(pending);
      applySyncToActivePlayer(targetTime, pending.isPlaying, { forceSeek: true, action: 'sync' });
      return;
    }

    if (auth && chat && auth.chatId === chat._id) {
      const targetTime = getLiveAuthoritativeTime(auth);
      applySyncToActivePlayer(targetTime, auth.isPlaying, { forceSeek: true, action: 'sync' });
      return;
    }

    if (chat && chat.syncPlay && chat.syncPlay.active) {
      const { currentTime, isPlaying, lastUpdatedAt } = chat.syncPlay;
      let targetTime = currentTime || 0;
      if (isPlaying && lastUpdatedAt) {
        const offset = serverClockOffsetRef.current || 0;
        const elapsed = Math.max(0, ((Date.now() + offset) - new Date(lastUpdatedAt).getTime()) / 1000);
        targetTime += elapsed;
      }
      applySyncToActivePlayer(targetTime, Boolean(isPlaying), { forceSeek: true, action: 'sync' });
    }
  };

  const updateBufferedRanges = (video) => {
    if (!video || !video.buffered || video.buffered.length === 0) {
      if (lastBufferedPctRef.current !== 0) {
        lastBufferedPctRef.current = 0;
        setVideoBufferedRanges([]);
      }
      return;
    }

    let effDur = 0;
    if (jellyfinDurationRef.current && isFinite(jellyfinDurationRef.current) && jellyfinDurationRef.current > 0) {
      effDur = jellyfinDurationRef.current;
    } else if (videoDuration && isFinite(videoDuration) && videoDuration > 0) {
      effDur = videoDuration;
    } else if (video && video.duration && isFinite(video.duration) && video.duration > 0) {
      effDur = video.duration;
    }

    if (!effDur || effDur <= 0) {
      if (lastBufferedPctRef.current !== 0) {
        lastBufferedPctRef.current = 0;
        setVideoBufferedRanges([]);
      }
      return;
    }

    const curTime = isFinite(video.currentTime) && video.currentTime >= 0 ? video.currentTime : 0;
    let bufferedEnd = curTime;
    for (let i = 0; i < video.buffered.length; i++) {
      const bStart = video.buffered.start(i);
      const bEnd = video.buffered.end(i);
      // Only show the contiguous buffered range covering the current playhead (prevents floating white segments after a gap on seek)
      if (isFinite(bStart) && isFinite(bEnd) && bStart <= curTime + 0.5 && bEnd >= curTime) {
        bufferedEnd = Math.max(bufferedEnd, bEnd);
      }
    }

    const endPct = Math.round(Math.max(0, Math.min(100, (bufferedEnd / effDur) * 100)) * 2) / 2;
    if (endPct === lastBufferedPctRef.current) return;
    lastBufferedPctRef.current = endPct;
    setVideoBufferedRanges(endPct > 0 ? [{ start: 0, end: endPct }] : []);
  };

  const resolveDirectSyncPlaySource = (rawInput) => {
    const trimmed = String(rawInput || '').trim();
    if (trimmed.startsWith('jellyfin:') || trimmed.includes('/api/jellyfin/stream/')) {
      const itemId = trimmed
        .replace(/^jellyfin:/, '')
        .replace(/.*\/api\/jellyfin\/stream\//, '')
        .split('?')[0]
        .trim();
      return {
        isDirectStream: true,
        canonicalId: `jellyfin:${itemId}`,
        streamUrl: `/api/jellyfin/stream/${encodeURIComponent(itemId)}`
      };
    }
    if (trimmed.startsWith('external:') || trimmed.includes('/api/external-videos/stream/')) {
      const rawFilename = trimmed
        .replace(/^external:/, '')
        .replace(/.*\/api\/external-videos\/stream\//, '')
        .split('?')[0]
        .trim();
      const decodedFilename = decodeURIComponent(rawFilename);
      return {
        isDirectStream: true,
        canonicalId: `external:${decodedFilename}`,
        streamUrl: `/api/external-videos/stream/${encodeURIComponent(decodedFilename)}`
      };
    }
    return {
      isDirectStream: false,
      canonicalId: trimmed,
      streamUrl: ''
    };
  };

  const handleChangeVideo = (url, durationOverride = null) => {
    if (!url || !activeChatRef.current?._id) return;
    const chatId = activeChatRef.current._id;
    const { isDirectStream, canonicalId: targetVideoId, streamUrl } = resolveDirectSyncPlaySource(url);

    if (durationOverride && durationOverride > 0) {
      jellyfinDurationRef.current = durationOverride;
      setVideoDuration(durationOverride);
    } else {
      jellyfinDurationRef.current = null;
      setVideoDuration(0);
    }

    suppressLocalSync(800);
    setSyncPlayAutoplayBlocked(false);
    setSyncLagSec(0);
    peerProgressMapRef.current = {};

    socketRef.current?.emit('sync_play_update', {
      chatId,
      videoId: targetVideoId,
      action: 'change_video',
      currentTime: 0,
      isPlaying: false,
      durationSec: durationOverride
    });

    authoritativeSyncRef.current = {
      chatId,
      videoId: targetVideoId,
      anchorTime: 0,
      anchorLocalMs: Date.now(),
      isPlaying: false,
      durationSec: durationOverride || 0,
      version: authoritativeSyncRef.current?.version || 0,
      activeViewerCount: authoritativeSyncRef.current?.activeViewerCount || 1
    };
    pendingSyncApplyRef.current = { ...authoritativeSyncRef.current };

    setSyncPlayVideoId(targetVideoId);
    setSyncPlayVideoUrl(isDirectStream ? streamUrl : '');
    setSyncPlayDownloadStatus(isDirectStream ? 'completed' : 'downloading');
    setSyncPlayDownloadProgress(isDirectStream ? 100 : 0);
    setSyncPlayDownloadError('');
    setSyncPlayIsPlaying(false);
    setVideoCurrentTime(0);
    setVideoBufferedRanges([]);
    lastDisplayedSecRef.current = -1;
    lastBufferedPctRef.current = -1;
    setIsVideoBuffering(isDirectStream);
    setSyncPlayInputUrl('');
  };

  function handlePlayerPlayPause() {
    const chatId = activeChatRef.current?._id;
    if (!chatId) return;

    if (syncPlayDownloadStatusRef.current === 'completed' && videoPlayerRef.current) {
      const video = videoPlayerRef.current;
      const wasPlaying = !video.paused;
      const nextIsPlaying = !wasPlaying;
      const currentTime = video.currentTime || 0;
      const dur = (jellyfinDurationRef.current && jellyfinDurationRef.current > 0)
        ? jellyfinDurationRef.current
        : (isFinite(video.duration) && video.duration > 0 ? video.duration : 0);

      suppressLocalSync(700);
      video.playbackRate = videoPlaybackRateRef.current || 1;

      if (wasPlaying) {
        video.pause();
        setSyncPlayIsPlaying(false);
        setSyncPlayAutoplayBlocked(false);
      } else {
        setSyncPlayIsPlaying(true);
        setSyncPlayAutoplayBlocked(false);
        video.play().catch(e => {
          console.error(e);
          setSyncPlayIsPlaying(false);
        });
      }

      authoritativeSyncRef.current = {
        ...(authoritativeSyncRef.current || {}),
        chatId,
        videoId: syncPlayVideoIdRef.current,
        anchorTime: currentTime,
        anchorLocalMs: Date.now(),
        isPlaying: nextIsPlaying,
        durationSec: dur || authoritativeSyncRef.current?.durationSec || 0
      };
      setSyncLagSec(0);

      socketRef.current?.emit('sync_play_update', {
        chatId,
        videoId: syncPlayVideoIdRef.current,
        action: nextIsPlaying ? 'play' : 'pause',
        currentTime,
        isPlaying: nextIsPlaying,
        durationSec: dur > 0 ? dur : undefined
      });
      return;
    }

    if (ytPlayerRef.current && ytPlayerReadyRef.current) {
      const wasPlaying = ytPlayerRef.current.getPlayerState() === 1;
      const nextIsPlaying = !wasPlaying;
      const currentTime = ytPlayerRef.current.getCurrentTime() || 0;

      suppressLocalSync(700);
      if (wasPlaying) {
        ytPlayerRef.current.pauseVideo();
        setSyncPlayIsPlaying(false);
      } else {
        ytPlayerRef.current.playVideo();
        setSyncPlayIsPlaying(true);
      }

      authoritativeSyncRef.current = {
        ...(authoritativeSyncRef.current || {}),
        chatId,
        videoId: syncPlayVideoIdRef.current,
        anchorTime: currentTime,
        anchorLocalMs: Date.now(),
        isPlaying: nextIsPlaying
      };
      setSyncLagSec(0);

      socketRef.current?.emit('sync_play_update', {
        chatId,
        videoId: syncPlayVideoIdRef.current,
        action: nextIsPlaying ? 'play' : 'pause',
        currentTime,
        isPlaying: nextIsPlaying
      });
    }
  };

  const handleSyncPlayScreenshot = async () => {
    console.log('[SyncPlay Snapshot] Clicked Share Frame');
    let videoId = syncPlayVideoId || (activeChat?.syncPlay?.videoId);
    
    if (!activeChat) return;

    setIsSharingFrame(true);

    const formatTime = (timeInSecs) => {
      const mins = Math.floor(timeInSecs / 60);
      const secs = Math.floor(timeInSecs % 60);
      return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    const sendFallbackMessage = (videoUrl, formattedTime) => {
      console.warn('[SyncPlay Snapshot] Invoking text watch-link fallback.');
      const messageData = {
        chatId: activeChat._id,
        content: `📺 SyncPlay link at ${formattedTime}\n🔗 Watch here: ${videoUrl}`,
        replyTo: replyingToMessage ? replyingToMessage._id : null
      };
      socketRef.current?.emit('send_message', messageData);
      setIsSharingFrame(false);
    };

    if (syncPlayDownloadStatus === 'completed' && videoPlayerRef.current) {
      try {
        const video = videoPlayerRef.current;
        const currentTime = video.currentTime;
        const duration = video.duration || 0;
        const formattedTime = formatTime(currentTime);
        const formattedDuration = duration ? formatTime(duration) : '';
        const timestampString = formattedDuration ? `${formattedTime} / ${formattedDuration}` : formattedTime;

        const watchUrl = `${API_BASE_URL.replace('/api', '')}${syncPlayVideoUrl}#t=${Math.floor(currentTime)}`;

        const videoWidth = video.videoWidth || 640;
        const videoHeight = video.videoHeight || 360;
        
        const canvas = document.createElement('canvas');
        const maxDimension = 1920;
        let canvasWidth = videoWidth;
        let canvasHeight = videoHeight;
        
        if (videoWidth > videoHeight) {
          if (videoWidth > maxDimension) {
            canvasWidth = maxDimension;
            canvasHeight = Math.round((videoHeight * maxDimension) / videoWidth);
          }
        } else {
          if (videoHeight > maxDimension) {
            canvasHeight = maxDimension;
            canvasWidth = Math.round((videoWidth * maxDimension) / videoHeight);
          }
        }
        
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
        const ctx = canvas.getContext('2d');

        try {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        } catch (e) {
          console.warn('[SyncPlay Snapshot] Canvas tainted or capture failed:', e);
          sendFallbackMessage(watchUrl, formattedTime);
          return;
        }

        // Draw a clean timestamp badge in the bottom-left corner
        const scaleFactor = canvasWidth / 640;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
        const badgeX = 15 * scaleFactor;
        const badgeY = canvas.height - (35 * scaleFactor);
        const fontSize = Math.max(12, Math.round(12 * scaleFactor));
        ctx.font = `500 ${fontSize}px system-ui, -apple-system, sans-serif`;
        const badgeWidth = ctx.measureText(timestampString).width + (20 * scaleFactor);
        const badgeHeight = 24 * scaleFactor;
        const radius = 4 * scaleFactor;
        
        ctx.beginPath();
        ctx.moveTo(badgeX + radius, badgeY);
        ctx.lineTo(badgeX + badgeWidth - radius, badgeY);
        ctx.quadraticCurveTo(badgeX + badgeWidth, badgeY, badgeX + badgeWidth, badgeY + radius);
        ctx.lineTo(badgeX + badgeWidth, badgeY + badgeHeight - radius);
        ctx.quadraticCurveTo(badgeX + badgeWidth, badgeY + badgeHeight, badgeX + badgeWidth - radius, badgeY + badgeHeight);
        ctx.lineTo(badgeX + radius, badgeY + badgeHeight);
        ctx.quadraticCurveTo(badgeX, badgeY + badgeHeight, badgeX, badgeY + badgeHeight - radius);
        ctx.lineTo(badgeX, badgeY + radius);
        ctx.quadraticCurveTo(badgeX, badgeY, badgeX + radius, badgeY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.fillText(timestampString, badgeX + (10 * scaleFactor), badgeY + (16 * scaleFactor));

        canvas.toBlob(async (blob) => {
          try {
            if (!blob) {
              sendFallbackMessage(watchUrl, formattedTime);
              return;
            }

            const file = new File([blob], `syncplay-snapshot-local-${Math.floor(currentTime)}.jpg`, {
              type: 'image/jpeg'
            });

            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch(`${API_BASE_URL}/upload`, {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${token}` },
              body: formData
            });

            if (response.ok) {
              const uploadData = await response.json();
              const messageData = {
                chatId: activeChat._id,
                content: `Snapshot at ${formattedTime}`,
                fileUrl: uploadData.fileUrl,
                fileName: `snapshot-${formattedTime}.jpg`,
                fileType: 'image/jpeg',
                fileSize: uploadData.fileSize,
                replyTo: replyingToMessage ? replyingToMessage._id : null
              };

              socketRef.current?.emit('send_message', messageData);
              setReplyingToMessage(null);
            } else {
              sendFallbackMessage(watchUrl, formattedTime);
            }
          } catch (err) {
            console.error(err);
            sendFallbackMessage(watchUrl, formattedTime);
          } finally {
            setIsSharingFrame(false);
          }
        }, 'image/jpeg', 0.85);

      } catch (err) {
        console.error(err);
        setIsSharingFrame(false);
      }
      return;
    }

    if (!videoId && ytPlayerRef.current) {
      try {
        if (typeof ytPlayerRef.current.getVideoData === 'function') {
          const videoData = ytPlayerRef.current.getVideoData();
          if (videoData && videoData.video_id) {
            videoId = videoData.video_id;
          }
        }
      } catch (e) {
        console.warn(e);
      }
    }

    if (!videoId && ytPlayerRef.current) {
      try {
        if (typeof ytPlayerRef.current.getVideoUrl === 'function') {
          const videoUrl = ytPlayerRef.current.getVideoUrl();
          if (videoUrl) {
            videoId = extractYouTubeId(videoUrl);
          }
        }
      } catch (e) {
        console.warn(e);
      }
    }

    if (!videoId) {
      setIsSharingFrame(false);
      return;
    }

    try {
      const player = ytPlayerRef.current;
      let currentTime = 0;
      let duration = 0;

      try {
        if (player && typeof player.getCurrentTime === 'function') {
          currentTime = player.getCurrentTime();
        }
      } catch (e) {
        console.warn(e);
      }

      try {
        if (player && typeof player.getDuration === 'function') {
          duration = player.getDuration();
        }
      } catch (e) {
        console.warn(e);
      }

      const formattedTime = formatTime(currentTime);
      const formattedDuration = duration ? formatTime(duration) : '';
      const timestampString = formattedDuration ? `${formattedTime} / ${formattedDuration}` : formattedTime;

      const videoUrl = `https://youtu.be/${videoId}?t=${Math.floor(currentTime)}`;

      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      const proxyUrl = `${API_BASE_URL}/upload/proxy-thumb?videoId=${videoId}`;
      img.src = proxyUrl;

      const sendYtFallbackMessage = () => {
        sendFallbackMessage(videoUrl, formattedTime);
      };

      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 1920;
          canvas.height = 1080;
          const ctx = canvas.getContext('2d');

          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          // Draw a clean timestamp badge in the bottom-left corner
          const scaleFactor = canvas.width / 640;
          ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
          const badgeX = 15 * scaleFactor;
          const badgeY = canvas.height - (35 * scaleFactor);
          const fontSize = Math.max(12, Math.round(12 * scaleFactor));
          ctx.font = `500 ${fontSize}px system-ui, -apple-system, sans-serif`;
          const badgeWidth = ctx.measureText(timestampString).width + (20 * scaleFactor);
          const badgeHeight = 24 * scaleFactor;
          const radius = 4 * scaleFactor;
          
          ctx.beginPath();
          ctx.moveTo(badgeX + radius, badgeY);
          ctx.lineTo(badgeX + badgeWidth - radius, badgeY);
          ctx.quadraticCurveTo(badgeX + badgeWidth, badgeY, badgeX + badgeWidth, badgeY + radius);
          ctx.lineTo(badgeX + badgeWidth, badgeY + badgeHeight - radius);
          ctx.quadraticCurveTo(badgeX + badgeWidth, badgeY + badgeHeight, badgeX + badgeWidth - radius, badgeY + badgeHeight);
          ctx.lineTo(badgeX + radius, badgeY + badgeHeight);
          ctx.quadraticCurveTo(badgeX, badgeY + badgeHeight, badgeX, badgeY + badgeHeight - radius);
          ctx.lineTo(badgeX, badgeY + radius);
          ctx.quadraticCurveTo(badgeX, badgeY, badgeX + radius, badgeY);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.fillText(timestampString, badgeX + (10 * scaleFactor), badgeY + (16 * scaleFactor));

          canvas.toBlob(async (blob) => {
            try {
              if (!blob) {
                sendYtFallbackMessage();
                return;
              }

              const file = new File([blob], `syncplay-snapshot-${videoId}-${Math.floor(currentTime)}.jpg`, {
                type: 'image/jpeg'
              });

              const formData = new FormData();
              formData.append('file', file);

              const response = await fetch(`${API_BASE_URL}/upload`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
              });

              if (response.ok) {
                const uploadData = await response.json();
                const messageData = {
                  chatId: activeChat._id,
                  content: `Snapshot at ${formattedTime}`,
                  fileUrl: uploadData.fileUrl,
                  fileName: `snapshot-${formattedTime}.jpg`,
                  fileType: 'image/jpeg',
                  fileSize: uploadData.fileSize,
                  replyTo: replyingToMessage ? replyingToMessage._id : null
                };

                socketRef.current?.emit('send_message', messageData, (ack) => {
                  if (ack?.ok && ack.message) {
                    applyConfirmedMessage(ack.message);
                  }
                });
                setReplyingToMessage(null);
              } else {
                sendYtFallbackMessage();
              }
            } catch (err) {
              console.error(err);
              sendYtFallbackMessage();
            } finally {
              setIsSharingFrame(false);
            }
          }, 'image/jpeg', 0.85);

        } catch (err) {
          console.error(err);
          sendYtFallbackMessage();
          setIsSharingFrame(false);
        }
      };

      img.onerror = () => {
        sendYtFallbackMessage();
      };

    } catch (err) {
      console.error(err);
      alert(`Error taking snapshot: ${err.message}`);
      setIsSharingFrame(false);
    }
  };

  function handleSkipTime(amount) {
    const chatId = activeChatRef.current?._id;
    if (!chatId) return;
    lastSeekTimeRef.current = Date.now();

    if (syncPlayDownloadStatusRef.current === 'completed' && videoPlayerRef.current) {
      const video = videoPlayerRef.current;
      const dur = (jellyfinDurationRef.current && jellyfinDurationRef.current > 0)
        ? jellyfinDurationRef.current
        : (isFinite(video.duration) && video.duration > 0 ? video.duration : 0);
      let nextTime = Math.max(0, (video.currentTime || 0) + amount);
      if (dur > 0) nextTime = Math.min(nextTime, Math.max(0, dur - 0.1));
      const isCurrentlyPlaying = !video.paused;

      suppressLocalSync(700);
      video.playbackRate = videoPlaybackRateRef.current || 1;
      video.currentTime = nextTime;
      setVideoCurrentTime(nextTime);
      setSyncLagSec(0);

      authoritativeSyncRef.current = {
        ...(authoritativeSyncRef.current || {}),
        chatId,
        videoId: syncPlayVideoIdRef.current,
        anchorTime: nextTime,
        anchorLocalMs: Date.now(),
        isPlaying: isCurrentlyPlaying,
        durationSec: dur || authoritativeSyncRef.current?.durationSec || 0
      };

      socketRef.current?.emit('sync_play_update', {
        chatId,
        videoId: syncPlayVideoIdRef.current,
        action: 'seek',
        currentTime: nextTime,
        isPlaying: isCurrentlyPlaying,
        durationSec: dur > 0 ? dur : undefined
      });
      return;
    }

    if (ytPlayerRef.current && ytPlayerReadyRef.current) {
      const nextTime = Math.max(0, (ytPlayerRef.current.getCurrentTime() || 0) + amount);
      const isCurrentlyPlaying = ytPlayerRef.current.getPlayerState() === 1;

      suppressLocalSync(700);
      ytPlayerRef.current.seekTo(nextTime, true);
      setSyncLagSec(0);

      authoritativeSyncRef.current = {
        ...(authoritativeSyncRef.current || {}),
        chatId,
        videoId: syncPlayVideoIdRef.current,
        anchorTime: nextTime,
        anchorLocalMs: Date.now(),
        isPlaying: isCurrentlyPlaying
      };

      socketRef.current?.emit('sync_play_update', {
        chatId,
        videoId: syncPlayVideoIdRef.current,
        action: 'seek',
        currentTime: nextTime,
        isPlaying: isCurrentlyPlaying
      });
    }
  };

  const handleForceSync = () => {
    const chatId = activeChatRef.current?._id;
    if (!chatId) return;
    lastSeekTimeRef.current = Date.now();
    setSyncLagSec(0);
    // Single RTT-compensated WebSocket RPC straight to authoritative server state (handles both ahead & behind, playing & paused)
    requestAndApplySyncState(chatId, { join: true, forceSeek: true });
  };



  const handleBlockUser = async (targetUserId) => {
    if (!await showConfirm('Are you sure you want to block this user? They will not be able to message you.')) return;
    try {
      const response = await fetch(`${API_BASE_URL}/users/block`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ userId: targetUserId })
      });
      if (response.ok) {
        setUser(prev => ({
          ...prev,
          blockedUsers: [...(prev.blockedUsers || []), targetUserId]
        }));
      } else {
        const err = await response.json();
        alert(err.error || 'Failed to block user');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUnblockUser = async (targetUserId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/users/unblock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ userId: targetUserId })
      });
      if (response.ok) {
        setUser(prev => ({
          ...prev,
          blockedUsers: (prev.blockedUsers || []).filter(id => id !== targetUserId)
        }));
      } else {
        const err = await response.json();
        alert(err.error || 'Failed to unblock user');
      }
    } catch (err) {
      console.error(err);
    }
  };

  function logout() {
    // Drop the httpOnly media cookie so uploads and streams stop loading on this device
    fetch(`${API_BASE_URL}/auth/logout`, { method: 'POST' }).catch(() => {});
    localStorage.removeItem('alaap_token');
    setToken('');
    setUser(null);
    setActiveChat(null);
    setChats([]);
    setMessages([]);
    setIsAdminOpen(false);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Get other participant metadata in DMs
  const getChatDetails = (chat) => {
    if (!chat) return { name: '', avatar: '', status: 'offline', isSelf: false };
    if (chat.isGroup) {
      const stealthSet = new Set((chat.stealthRootAdmins || []).map(id => (id?._id || id).toString()));
      const visibleCount = (chat.members || []).filter(m => !stealthSet.has((m?._id || m).toString())).length;
      return { 
        name: chat.name, 
        avatar: chat.name.substring(0, 2).toUpperCase(), 
        status: 'group',
        membersCount: visibleCount,
        isSelf: false
      };
    }
    const currentId = user?._id || user?.id;
    const isSelf = !chat.isGroup && (
      chat.members?.length === 1 || 
      (chat.members?.length > 0 && chat.members.every(m => (m._id || m).toString() === currentId?.toString()))
    );

    if (isSelf) {
      const myUser = chat.members?.find(m => (m._id || m).toString() === currentId?.toString()) || user;
      const displayUsername = myUser?.username || user?.username || 'You';
      return {
        name: `${displayUsername} (You)`,
        avatar: myUser?.profilePic || displayUsername.substring(0, 2).toUpperCase(),
        status: 'online',
        isAdmin: myUser?.isAdmin,
        isSelf: true
      };
    }

    const otherUser = chat.members?.find(m => (m._id || m).toString() !== currentId?.toString());
    return {
      name: otherUser ? otherUser.username : 'Unknown User',
      avatar: otherUser?.profilePic || (otherUser ? otherUser.username.substring(0, 2).toUpperCase() : '??'),
      status: otherUser?.status || 'offline',
      isAdmin: otherUser?.isAdmin,
      isSelf: false
    };
  };

  if (token && loadingUser) {
    return (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '14px', background: 'var(--bg-primary)', color: '#f8fafc' }}>
        <AlaapLogo size={64} />
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Loader2 className="animate-spin" size={18} style={{ color: 'var(--primary-light, #2dd4bf)' }} />
          <h3 style={{ fontSize: '1.05rem', fontWeight: 600, margin: 0 }}>Loading Alaap...</h3>
        </div>
      </div>
    );
  }

  return (
    <>
      {token && (
        <VoiceCallRoom
          activeCall={activeCall}
          onLeave={handleEndCall}
          isMini={!isMobileViewport && sidebarState !== 'full'}
          isMobile={isMobileViewport}
          portalTarget={isMobileViewport ? mobileCallSlot : desktopCallSlot}
        />
      )}
      {!token ? (
        <AuthScreen 
          setToken={setToken} 
          setUser={setUser} 
          systemSettings={systemSignupSettings}
          fetchSystemSignupSettings={fetchSystemSignupSettings}
          showAlert={showAlert}
        />
      ) : (
        <div className={`main-workspace ${activeChat ? 'active-chat-selected' : ''} ${isAdminOpen ? 'admin-selected' : ''} ${isSettingsOpen ? 'settings-selected' : ''}`}>
          {/* Sidebar */}
          <div className={`sidebar border-r ${sidebarState === 'hidden' ? 'hidden' : ''} ${sidebarState === 'mini' ? 'mini' : ''}`} style={{ width: sidebarState === 'hidden' ? '0px' : sidebarState === 'mini' ? '80px' : `${sidebarWidth}px` }}>
              <div className="sidebar-header border-b">
                {sidebarState === 'full' && (
                  <div
                    className="user-profile"
                    onClick={() => {
                      setActiveChat(null);
                      setIsAdminOpen(false);
                      setIsSettingsOpen(false);
                      setShowNotificationCenter(false);
                    }}
                    title="Home"
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="avatar">
                      {user?.profilePic ? (
                        <img src={user.profilePic} alt={user?.username || 'User'} />
                      ) : (
                        user?.username?.substring(0, 2).toUpperCase() || 'AL'
                      )}
                      <div className="status-dot online"></div>
                    </div>
                    <div className="user-info">
                      <h3 className="username">{user?.username || 'Loading...'}</h3>
                      {(user?.role === 'Root' || (user?.isAdmin && user?.role !== 'Regular')) && (
                        <span className="admin-badge">
                          <Shield size={10} /> Root
                        </span>
                      )}
                    </div>
                  </div>
                )}
                <div className="header-actions">
                  {(user?.role === 'Root' || (user?.isAdmin && user?.role !== 'Regular')) && sidebarState === 'full' && (
                    <button 
                      className={`icon-btn ${isAdminOpen ? 'active' : ''}`} 
                      title="Root Dashboard"
                      onClick={() => {
                        setIsAdminOpen(!isAdminOpen);
                        setIsSettingsOpen(false);
                      }}
                    >
                      <Shield size={20} />
                    </button>
                  )}
                  
                  {/* Notification Bell */}
                  {sidebarState === 'full' && (
                    <button 
                      className={`icon-btn ${showNotificationCenter ? 'active' : ''}`} 
                      title="Notifications"
                  onClick={() => {
                    if (!showNotificationCenter) {
                      markAllNotificationsAsRead();
                    }
                    setShowNotificationCenter(!showNotificationCenter);
                  }}
                  style={{ position: 'relative' }}
                >
                  <Bell size={20} />
                  {!showNotificationCenter && notifications.some(n => !n.read) && (
                    <span className="bell-badge-dot" style={{
                      position: 'absolute',
                      top: '4px',
                      right: '4px',
                      width: '8px',
                      height: '8px',
                      backgroundColor: 'var(--accent-rose, #e5484d)',
                      borderRadius: '50%',
                      border: '1.5px solid var(--bg-primary)'
                    }}></span>
                    )}
                  </button>
                  )}

                  <button 
                  className={`icon-btn ${isSettingsOpen ? 'active' : ''}`} 
                  title="Settings"
                  onClick={() => {
                    setIsSettingsOpen(!isSettingsOpen);
                    setIsAdminOpen(false);
                  }}
                >
                  <Settings size={20} />
                </button>
              </div>
            </div>

            {/* Notification Center Inline Panel */}
            {showNotificationCenter && (
              <div className="inline-notification-center" style={{
                display: 'flex',
                flexDirection: 'column',
                flexGrow: 1,
                overflow: 'hidden'
              }}>
                <div className="notification-center-header border-b" style={{
                  padding: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'rgba(0, 0, 0, 0.1)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button 
                      className="icon-btn" 
                      onClick={() => setShowNotificationCenter(false)}
                      title="Back to Chats"
                      style={{ padding: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
                      onMouseEnter={(e) => e.currentTarget.style.color = 'var(--text-primary)'}
                      onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}
                    >
                      <ArrowLeft size={16} />
                    </button>
                    <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>Notifications</h4>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button className="text-btn btn-sm" onClick={markAllNotificationsAsRead} style={{ fontSize: '0.75rem', background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer' }}>Mark read</button>
                    <button className="text-btn btn-sm text-danger" onClick={clearNotificationHistory} style={{ fontSize: '0.75rem', background: 'none', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer' }}>Clear all</button>
                  </div>
                </div>
                <div className="notification-center-list scroll-container" style={{
                  overflowY: 'auto',
                  flexGrow: 1,
                  padding: '12px'
                }}>
                  {notifications.length === 0 ? (
                    <div className="empty-notifications" style={{
                      padding: '40px 20px',
                      textAlign: 'center',
                      color: 'var(--text-muted)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '8px'
                    }}>
                      <BellOff size={28} style={{ color: 'var(--text-muted)' }} />
                      <span style={{ fontSize: '0.85rem' }}>No notification history</span>
                    </div>
                  ) : (
                    notifications.map(n => (
                      <div 
                        key={n.id} 
                        className={`notification-item ${n.read ? 'read' : 'unread'}`}
                        style={{
                          padding: '12px 14px',
                          borderRadius: 'var(--radius-sm)',
                          cursor: 'pointer',
                          marginBottom: '8px',
                          background: n.isMention 
                            ? 'rgba(234, 179, 8, 0.15)' 
                            : (n.read ? 'rgba(20, 20, 21, 0.45)' : 'rgba(25, 25, 27, 0.78)'),
                          border: n.isMention 
                            ? '1px solid rgba(234, 179, 8, 0.3)' 
                            : (n.read ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid rgba(20, 184, 166, 0.25)'),
                          transition: 'all 0.2s'
                        }}
                        onClick={() => {
                          setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, read: true } : item));
                          const targetChat = chats.find(c => c._id === n.chatId);
                          if (targetChat) {
                            setActiveChat(targetChat);
                            setIsAdminOpen(false);
                            setIsSettingsOpen(false);
                          }
                          setShowNotificationCenter(false);
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <span className="notification-title" style={{ fontSize: '0.85rem', fontWeight: n.read ? 500 : 700, color: 'var(--text-primary)' }}>{n.title}</span>
                          <span className="notification-time" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="notification-msg" style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {!showNotificationCenter && (
              <>

            {/* User Search & Create Group */}
            <div className="sidebar-search">
              <div className="search-input-wrapper">
                <Search size={18} className="search-icon" />
                <input 
                  type="search"
                  inputMode="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Search users or groups..." 
                  className="search-input" 
                  value={searchQuery}
                  onChange={handleSearchUsers}
                />
                {searchQuery && (
                  <button className="clear-search" onClick={() => { setSearchQuery(''); setSearchResults([]); }}>
                    <X size={16} />
                  </button>
                )}
              </div>
              
              <button
                type="button"
                className="new-group-btn"
                onClick={() => setIsGroupModalOpen(true)}
                title="Create Group"
                aria-label="Create Group"
              >
                <Plus size={18} />
              </button>
            </div>

            {/* Search Results or Conversations List */}
            {searchResults.length > 0 ? (
              <div className="search-results-list animate-fade-in">
                <div className="section-title">Search Results ({searchResults.length})</div>
                {searchResults.map(resultItem => {
                  const isGroupResult = Boolean(resultItem.isGroup || resultItem.resultType === 'group');
                  if (isGroupResult) {
                    return (
                      <div
                        key={`group-${resultItem._id}`}
                        className="search-user-item hover-item"
                        onClick={() => openGroupFromSearch(resultItem)}
                      >
                        <div className="avatar">
                          {resultItem.groupPic ? (
                            <img src={resultItem.groupPic} alt={resultItem.name} />
                          ) : (
                            <Users size={20} />
                          )}
                        </div>
                        <div className="search-user-info" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '2px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span className="search-username">{resultItem.name}</span>
                            <span className="badge-admin subadmin">Group</span>
                          </div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {resultItem.members?.length || 0} members
                          </span>
                        </div>
                        <ChevronRight size={16} className="chevron" />
                      </div>
                    );
                  }

                  return (
                    <div 
                      key={`user-${resultItem._id}`} 
                      className="search-user-item hover-item"
                      onClick={() => startDirectMessage(resultItem)}
                    >
                      <div className="avatar">
                        {resultItem.profilePic ? (
                          <img src={resultItem.profilePic} alt={resultItem.username} />
                        ) : (
                          resultItem.username.substring(0, 2).toUpperCase()
                        )}
                        <div className={`status-dot ${resultItem.status}`}></div>
                      </div>
                      <div className="search-user-info">
                        <span className="search-username">
                          {resultItem.username}
                          {(resultItem._id === user?.id || resultItem._id === user?._id) && (
                            <span style={{ marginLeft: '6px', fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 600 }}>(You)</span>
                          )}
                        </span>
                        {(() => {
                          const isRoot = resultItem.role === 'Root';
                          if (!isRoot) return null;

                          return (
                            <span className="badge-admin root">
                              Root
                            </span>
                          );
                        })()}
                      </div>
                      <ChevronRight size={16} className="chevron" />
                    </div>
                  );
                })}
              </div>
            ) : (
            <div className="conversations-list">
              {chats.length === 0 ? (
                <div className="empty-chats">
                  <MessageSquare size={32} className="muted-icon" />
                  <p>No active chats. Search for a user or start a group to begin alaap!</p>
                </div>
              ) : (
                chats.map(chat => {
                  const details = getChatDetails(chat);
                  // No persistent "selected" highlight on mobile (list is a separate screen there)
                  const isActive = !isMobileViewport && activeChat?._id === chat._id;
                  const chatTypers = typingUsers[chat._id] || {};
                  const typerNames = Object.values(chatTypers);
                  
                  return (
                    <div 
                      key={chat._id} 
                      className={`chat-item hover-item ${isActive ? 'active' : ''}`}
                      onClick={() => {
                        setActiveChat(chat);
                        setIsAdminOpen(false);
                        setIsSettingsOpen(false);
                      }}
                      onContextMenu={(e) => handleChatCardContextMenu(e, chat)}
                    >
                      <div className="avatar">
                        {chat.isGroup ? (
                          chat.groupPic ? (
                            <img src={chat.groupPic} alt={chat.name} />
                          ) : (
                            <Users size={20} />
                          )
                        ) : details.avatar.length > 2 ? (
                          <img src={details.avatar} alt={details.name} />
                        ) : (
                          details.avatar
                        )}
                        {!chat.isGroup && <div className={`status-dot ${details.status}`}></div>}
                      </div>
                      <div className="chat-item-info">
                        <div className="chat-item-header">
                          <span className="chat-name" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <span>{details.name}</span>
                            {isChatMuted(chat) && <BellOff size={12} style={{ opacity: 0.5, color: 'var(--text-secondary)' }} />}
                          </span>
                        </div>
                        <div className="chat-item-preview">
                          {typerNames.length > 0 ? (
                            <span className="typing-preview">{typerNames.join(', ')} typing...</span>
                          ) : chat.latestMessage ? (
                            <span className="last-msg-text" style={{ display: 'flex', alignItems: 'center' }}>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {chat.latestMessage.sender && typeof chat.latestMessage.sender === 'object' ? (
                                  (chat.latestMessage.sender._id === user?.id || chat.latestMessage.sender._id === user?._id) ? 'You: ' : `${chat.latestMessage.sender.username}: `
                                ) : (
                                  chat.latestMessage.sender === null ? 'Deleted User: ' : ''
                                )}
                                {chat.latestMessage.fileUrl ? (
                                  chat.latestMessage.fileType?.startsWith('audio/')
                                    ? 'Voice Message'
                                    : chat.latestMessage.fileType?.startsWith('image/')
                                      ? 'Photo'
                                      : chat.latestMessage.fileType?.startsWith('video/')
                                        ? 'Video'
                                        : (chat.latestMessage.fileName || 'File')
                                ) : (
                                  (chat.latestMessage.content || '')
                                    .replace(/^🎤\s*Voice Message$/i, 'Voice Message')
                                    .replace(/^📷\s*Photo$/i, 'Photo')
                                    .replace(/^🎥\s*Video$/i, 'Video')
                                    .replace(/^📎\s*/, '')
                                )}
                              </span>
                              {user && chat.latestMessage.content && new RegExp(`@${user.username}\\b`, 'i').test(chat.latestMessage.content) && (
                                <span style={{ fontSize: '0.65rem', color: '#eab308', marginLeft: '6px', border: '1px solid #eab308', padding: '1px 4px', borderRadius: '4px', flexShrink: 0 }}>
                                  {(chat.latestMessage.sender?.username || 'Someone')} mentioned you
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="no-msgs">No messages yet</span>
                          )}
                        </div>
                      </div>
                      {chat.unreadCount > 0 && (
                        <div className={`unread-badge ${isChatMuted(chat) ? 'muted' : ''}`} style={isChatMuted(chat) ? {
                          background: 'rgba(255, 255, 255, 0.15)',
                          color: 'var(--text-secondary)',
                          boxShadow: 'none'
                        } : {}}>{chat.unreadCount}</div>
                      )}
                      <div className="chat-item-right-meta">
                        {chat.latestMessage && (
                          <span className="chat-time">
                            {formatBDTimeOnly(chat.latestMessage.createdAt)}
                          </span>
                        )}
                        <button 
                          type="button"
                          className="chat-card-menu-btn"
                          title="Chat Options"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCardMenuOpenId(cardMenuOpenId === chat._id ? null : chat._id);
                          }}
                        >
                          <MoreVertical size={20} />
                        </button>

                        {cardMenuOpenId === chat._id && (
                          <div 
                            className="chat-card-dropdown"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              className="dropdown-item"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCardMenuOpenId(null);
                                handleToggleMuteChat(chat._id);
                              }}
                            >
                              {isChatMuted(chat) ? <Bell size={14} /> : <BellOff size={14} />}
                              <span>{isChatMuted(chat) ? 'Unmute' : 'Mute'}</span>
                            </button>
                            <button
                              type="button"
                              className="dropdown-item"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCardMenuOpenId(null);
                                handleClearChatHistory(chat._id);
                              }}
                            >
                              <Trash2 size={14} />
                              <span>Clear Chat History</span>
                            </button>
                            <div style={{ height: '1px', background: 'var(--glass-border)', margin: '4px 0' }} />
                            {chat.isGroup ? (
                              <button
                                type="button"
                                className="dropdown-item danger"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCardMenuOpenId(null);
                                  handleLeaveGroup(chat._id);
                                }}
                              >
                                <LogOut size={14} />
                                <span>Leave Group</span>
                              </button>
                            ) : (
                              <button 
                                type="button" 
                                className="dropdown-item danger"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCardMenuOpenId(null);
                                  handleDeleteChat(chat._id);
                                }}
                              >
                                <Trash2 size={14} />
                                <span>Delete Chat Box</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            )}
          </>
        )}
        <div ref={setDesktopCallSlot} className="desktop-voice-call-slot" />
      </div>

          {/* Sidebar Border Toggle Button */}
          <div className="sidebar-border-toggle-container desktop-only-btn">
            <button 
              type="button" 
              className={`sidebar-border-toggle-btn ${sidebarState !== 'full' ? 'active' : ''} ${sidebarState === 'hidden' ? 'is-hidden-state' : ''}`}
              title={sidebarState === 'full' ? 'Minimize Sidebar' : sidebarState === 'mini' ? 'Hide Sidebar' : 'Show Sidebar'}
              onClick={() => {
                if (sidebarState === 'full') setSidebarState('mini');
                else if (sidebarState === 'mini') setSidebarState('hidden');
                else setSidebarState('full');
              }}
            >
              {sidebarState === 'full' ? <PanelLeftClose size={16} /> : sidebarState === 'mini' ? <Menu size={16} /> : <PanelLeftOpen size={16} />}
            </button>
          </div>

          {/* Active Chat Area or Admin Dashboard or Settings */}
          {isAdminOpen ? (
            <AdminDashboard 
              token={token} 
              user={user}
              onUpdateJellyfinStatus={fetchJellyfinStatus}
              onUpdateExternalVideosStatus={fetchExternalVideosStatus}
              onClose={() => {
                setIsAdminOpen(false);
                fetchSystemSignupSettings();
              }} 
              showConfirm={showConfirm}
              showAlert={showAlert}
              onOpenChat={async (chat) => {
                try {
                  const res = await fetch(`${API_BASE_URL}/chats/${chat._id}`, {
                    headers: {
                      'Authorization': `Bearer ${token}`
                    }
                  });
                  if (!res.ok) {
                    const errData = await res.json().catch(() => ({}));
                    showAlert(errData.error || 'Join this group first before opening it.');
                    return;
                  }
                  const targetChat = await res.json();
                  setActiveChat(targetChat);
                  setChats(prev => {
                    const exists = prev.some(c => c._id === targetChat._id);
                    if (exists) {
                      return prev.map(c => c._id === targetChat._id ? targetChat : c);
                    }
                    return [targetChat, ...prev];
                  });
                  if (socketRef.current) {
                    socketRef.current.emit('join_chat', targetChat._id);
                  }
                  setIsAdminOpen(false);
                } catch (err) {
                  console.error('Error opening group chat:', err);
                  showAlert('Failed to open group chat.');
                }
              }}
              socket={socketRef.current}
            />
          ) : isSettingsOpen ? (
            <SettingsCenter 
              token={token}
              user={user}
              setUser={setUser}
              onClose={() => setIsSettingsOpen(false)}
              logout={logout}
              deferredPrompt={deferredPrompt}
              setDeferredPrompt={setDeferredPrompt}
              notificationSettings={notificationSettings}
              setNotificationSettings={setNotificationSettings}
              requestNotificationPermission={requestNotificationPermission}
              sidebarState={sidebarState}
              setSidebarState={setSidebarState}
              themePalette={themePalette}
              setThemePalette={setThemePalette}
            />
          ) : activeChat ? (
            <div 
              ref={chatPaneRef}
              key={`chat-pane-${activeChat._id}`}
              className={`chat-pane ${syncPlayActive ? 'sync-play-active' : ''} ${mobileChatClosing ? 'is-mobile-closing' : ''}`}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onTouchStart={handleChatPaneTouchStart}
              onTouchMove={handleChatPaneTouchMove}
              onTouchEnd={handleChatPaneTouchEnd}
              onTouchCancel={handleChatPaneTouchEnd}
              style={{ position: 'relative' }}
            >
              {isDragging && (
                <div className="drag-drop-overlay">
                  <div className="drag-drop-zone">
                    <UploadCloud size={48} className="drag-drop-icon" />
                    <h3>Drop your files here</h3>
                    <p>Send photos, videos, or documents directly to this chat</p>
                  </div>
                </div>
              )}
              {/* Chat Pane Header */}
              <div className="chat-header border-b">
                <div className="chat-header-info">
                  <button className="icon-btn mobile-back-btn" onClick={handleMobileBackToChats} title="Back to Chats">
                    <ArrowLeft size={20} />
                  </button>
                  <div className="avatar">
                    {activeChat.isGroup ? (
                      activeChat.groupPic ? (
                        <img src={activeChat.groupPic} alt={activeChat.name} />
                      ) : (
                        <Users size={20} />
                      )
                    ) : getChatDetails(activeChat).avatar.length > 2 ? (
                      <img src={getChatDetails(activeChat).avatar} alt={getChatDetails(activeChat).name} />
                    ) : (
                      getChatDetails(activeChat).avatar
                    )}
                    {!activeChat.isGroup && <div className={`status-dot ${getChatDetails(activeChat).status}`}></div>}
                  </div>
                  <div>
                    <h3 className="active-chat-name">{getChatDetails(activeChat).name}</h3>
                    <p className="active-chat-status">
                      {activeChat.isGroup 
                        ? `${getChatDetails(activeChat).membersCount} members` 
                        : getChatDetails(activeChat).status === 'online' ? 'Online' : 'Offline'
                      }
                    </p>
                  </div>
                </div>
                <div className="chat-header-actions">

                  {(() => {
                    const roomStatus = activeVoiceRooms[activeChat?._id];
                    const isRoomActive = roomStatus?.isActive || activeCall?.chatId === activeChat?._id;
                    const participantCount = roomStatus?.count || (activeCall?.chatId === activeChat?._id ? 1 : 0);
                    const isSelfChat = activeChat && getChatDetails(activeChat).isSelf;

                    if (!activeChat || isSelfChat) return null;

                    return (
                      <button 
                        type="button"
                        className={`icon-btn ${isRoomActive ? 'call-header-btn-active' : ''}`}
                        title={isRoomActive ? `Voice Call Ongoing (${participantCount} active) - Click to Join` : "Start Voice Call"}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (activeChat?._id) {
                            handleStartCall(activeChat._id, false);
                          } else {
                            alert('No active chat selected.');
                          }
                        }}
                      >
                        {isRoomActive && <div className="call-pulse-ring" />}
                        <Phone size={20} color={isRoomActive ? "#22c55e" : "currentColor"} />
                      </button>
                    );
                  })()}

                  {activeChat && (() => {
                    const isBlockedOrBlocker = (() => {
                      if (!activeChat.isGroup) {
                        const otherMember = activeChat.members.find(m => m._id !== user?.id);
                        if (otherMember) {
                          const amBlocked = otherMember.blockedUsers?.includes(user?.id);
                          const iBlocked = (user?.blockedUsers || []).includes(otherMember._id);
                          return !!(amBlocked || iBlocked);
                        }
                      }
                      return false;
                    })();

                    if (isBlockedOrBlocker) return null;

                    const hasActiveSession = Boolean(activeChat.syncPlay?.active && (activeChat.syncPlay?.videoId || activeChat.syncPlay?.downloadStatus === 'downloading'));

                    return (
                      <button 
                        type="button" 
                        className={`icon-btn sync-play-header-trigger ${syncPlayActive && !syncPlayClosing ? 'active' : ''}`}
                        title={syncPlayActive && !syncPlayClosing ? 'Close SyncPLay View' : hasActiveSession ? 'SyncPLay session active - Click to Join & Sync' : 'Open SyncPLay'}
                        onClick={() => {
                          if (syncPlayActive && !syncPlayClosing) {
                            closeLocalSyncPlayView();
                          } else {
                            openLocalSyncPlayView();
                          }
                        }}
                      >
                        <Tv size={18} />
                        <span className="sync-play-header-label">SyncPLay</span>
                        {!(syncPlayActive && !syncPlayClosing) && hasActiveSession && (
                          <span className="sync-play-live-dot" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })()}

                  <button 
                    type="button"
                    className={`icon-btn ${isInfoPanelOpen && !infoPanelClosing ? 'active' : ''}`}
                    title={isInfoPanelOpen && !infoPanelClosing ? 'Hide Chat Details' : 'Show Chat Details'}
                    onClick={() => {
                      if (isInfoPanelOpen && !infoPanelClosing) {
                        closeInfoPanel();
                      } else {
                        openInfoPanel();
                      }
                    }}
                  >
                    <Info size={20} />
                  </button>
                </div>
              </div>

              <div className="chat-body-container" style={syncPlayActive && syncPlayLayoutReversed && !isMobileViewport ? { flexDirection: 'row-reverse' } : {}}>
                <div 
                  className="chat-left-side" 
                  style={
                    syncPlayActive 
                      ? { 
                          width: 'auto', 
                          minWidth: !isMobileViewport ? '460px' : 'none',
                          flexGrow: 1, 
                          flexShrink: 1 
                        } 
                      : {}
                  }
                >
                  <div ref={setMobileCallSlot} className="mobile-voice-call-slot" />
                  {/* Message History Feed */}
                  <div
                    ref={messagesFeedRef}
                    className="messages-feed"
                    onScroll={(e) => {
                      if (e.currentTarget.scrollTop < 240) loadOlderMessages();
                    }}
                  >
                {messages.map((msg, index) => {
                  const currentUserId = (user?.id || user?._id)?.toString();
                  const isOwn = Boolean(msg.sender && (msg.sender._id || msg.sender)?.toString() === currentUserId);
                  
                  return (
                    <div id={`msg-${msg._id}`} key={msg._id || index} className={`message-wrapper ${isOwn ? 'own' : 'other'} ${msg.reactions && msg.reactions.length > 0 ? 'has-reactions' : ''}`}>
                      {!isOwn && activeChat?.isGroup && (
                        <div className="message-avatar">
                          {msg.sender?.profilePic ? (
                            <img src={msg.sender.profilePic} alt={msg.sender.username || 'Deleted User'} />
                          ) : (
                            (msg.sender?.username || 'Deleted User').substring(0, 2).toUpperCase()
                          )}
                        </div>
                      )}
                      <div className="message-bubble-wrapper">
                        {!isOwn && activeChat?.isGroup && <span className="message-sender-name">{msg.sender?.username || 'Deleted User'}</span>}
                        <div
                          className="message-bubble"
                          onContextMenu={(e) => handleMessageContextMenu(e, msg, isOwn)}
                          onTouchStart={(e) => handleMessageTouchStart(e, msg, isOwn)}
                          onTouchMove={handleMessageTouchMove}
                          onTouchEnd={handleMessageTouchEnd}
                          onTouchCancel={handleMessageTouchEnd}
                        >
                          {/* Render reply quote */}
                          {msg.replyTo && (
                            <div 
                              className="message-reply-quote" 
                              onClick={() => scrollToMessage(msg.replyTo._id)}
                            >
                              <span className="quote-sender">
                                {msg.replyTo.sender?.username || 'User'}
                              </span>
                              <p className="quote-text">
                                {msg.replyTo.content ? msg.replyTo.content : msg.replyTo.fileUrl ? '📎 File attachment' : ''}
                              </p>
                            </div>
                          )}

                          {/* Render files */}
                          {msg.fileUrl && (
                            msg.fileType.startsWith('audio/') ? (
                              <AudioMessagePlayer
                                src={msg.fileUrl}
                                isUploading={Boolean(msg.isUploading)}
                                initialDuration={msg.localDuration || 0}
                              />
                            ) : msg.fileType.startsWith('image/') ? (
                              <div className="file-attachment image-only-attachment">
                                <div className="attachment-image-wrapper" onClick={() => {
                                  setPreviewImageUrl(msg.fileUrl);
                                  setPreviewImageMsg(msg);
                                }}>
                                  <img 
                                    src={msg.fileUrl} 
                                    alt={msg.fileName || 'Photo'} 
                                    className="attachment-preview-img"
                                  />
                                </div>
                              </div>
                            ) : (
                              <div className="file-attachment">
                                {msg.fileType.startsWith('video/') ? (
                                  <div 
                                    className="attachment-video-preview-wrapper"
                                    onClick={() => setPopupVideo({ url: msg.fileUrl, name: msg.fileName })}
                                  >
                                    <video 
                                      src={msg.fileUrl} 
                                      preload="metadata"
                                      className="attachment-preview-video-thumbnail"
                                    />
                                    <div className="video-play-overlay">
                                      <div className="play-button-circle">
                                        <Play size={22} fill="currentColor" />
                                      </div>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="file-generic-preview">
                                    <FileText size={32} />
                                    <span className="file-meta-name">{msg.fileName}</span>
                                  </div>
                                )}
                                <div className="file-meta border-t">
                                  <div className="file-meta-details">
                                    <span className="file-size">{formatFileSize(msg.fileSize)}</span>
                                  </div>
                                  <a 
                                    href={msg.fileUrl} 
                                    download={msg.fileName} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="download-btn-attachment"
                                    title="Download"
                                  >
                                    <Download size={18} />
                                  </a>
                                </div>
                              </div>
                            )
                          )}

                          {/* Render text content */}
                          {msg.content && (!msg.fileUrl || (!msg.content.startsWith('Sent a file:') && msg.content !== '📷 Photo' && msg.content !== '🎤 Voice Message' && !msg.content.startsWith('📎 '))) && (
                            <p className="message-text">
                              {renderMessageContent(msg)}
                            </p>
                          )}

                          {/* Reactions Display Pill */}
                          {msg.reactions && msg.reactions.length > 0 && (
                            <div className="message-reactions-pill">
                              {getAggregatedReactions(msg.reactions).map(react => (
                                <span 
                                  key={react.emoji} 
                                  className={`reaction-badge ${react.hasReacted ? 'self-reacted' : ''}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleReactToMessage(msg._id, react.emoji);
                                  }}
                                  title={react.usernames.join(', ')}
                                >
                                  {react.emoji} {react.count > 1 && <span className="reaction-count">{react.count}</span>}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <span className="message-time">
                          {formatBDMessageTime(msg.createdAt)}
                          {msg.isEdited && (
                            <span className="edited-indicator"> (edited)</span>
                          )}
                          {isOwn && (() => {
                            const otherRead = msg.readBy && msg.readBy.some(r => {
                              const rId = r._id || r;
                              const currentId = user?.id || user?._id;
                              return rId && currentId && rId.toString() !== currentId.toString();
                            });
                            const otherDelivered = msg.deliveredTo && msg.deliveredTo.some(d => {
                              const dId = d._id || d;
                              const currentId = user?.id || user?._id;
                              return dId && currentId && dId.toString() !== currentId.toString();
                            });

                            if (otherRead) {
                              return (
                                <span className="receipt-ticks read">
                                  <CheckCheck size={14} className="ticks" />
                                </span>
                              );
                            } else if (otherDelivered) {
                              return (
                                <span className="receipt-ticks delivered">
                                  <CheckCheck size={14} className="ticks" />
                                </span>
                              );
                            } else {
                              return (
                                <span className="receipt-ticks sent">
                                  <Check size={14} className="ticks" />
                                </span>
                              );
                            }
                          })()}
                        </span>

                        {activeChat?.isGroup && messageReadReceipts[msg._id] && (
                          <div className="message-read-receipts" style={{
                            display: 'flex', 
                            justifyContent: isOwn ? 'flex-end' : 'flex-start',
                            marginTop: '2px',
                            gap: '2px'
                          }}>
                            {messageReadReceipts[msg._id].map(member => (
                              <div key={member._id} title={`Read by ${member.username}`} style={{ position: 'relative' }}>
                                {member.profilePic ? (
                                  <img src={member.profilePic} alt={member.username} style={{ width: '14px', height: '14px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--background)' }} />
                                ) : (
                                  <div style={{ width: '14px', height: '14px', borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '7px', fontWeight: 'bold', border: '1px solid var(--background)' }}>
                                    {member.username.substring(0,2).toUpperCase()}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                {/* Typing status display */}
                {activeChat && Object.values(typingUsers[activeChat._id] || {}).length > 0 && (
                  <div className="typing-indicator-chat">
                    <div className="typing-bubbles">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                    <span className="typing-text">
                      {Object.values(typingUsers[activeChat._id]).join(', ')} is typing...
                    </span>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Uploading progress overlay */}
              {uploading && (
                <div className="upload-progress-overlay">
                  <div className="progress-card glass-panel">
                    <Loader2 className="animate-spin" size={24} />
                    <div className="progress-details">
                      <span>Sending media...</span>
                      <div className="progress-bar-container">
                        <div className="progress-bar-fill" style={{ width: `${uploadProgress}%` }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Replying Preview Bar */}
              {replyingToMessage && (
                <div className="reply-preview-bar">
                  <div className="reply-preview-content">
                    <span className="reply-preview-title">Replying to {replyingToMessage.sender?.username || 'Deleted User'}</span>
                    <p className="reply-preview-subtitle">
                      {replyingToMessage.content ? replyingToMessage.content : replyingToMessage.fileUrl ? '📎 File attachment' : ''}
                    </p>
                  </div>
                  <button 
                    type="button" 
                    className="reply-preview-close" 
                    onClick={() => setReplyingToMessage(null)}
                  >
                    <X size={18} />
                  </button>
                </div>
              )}

              {/* Pending Attachment Preview Bar */}
              {pendingAttachment && (
                <div className="reply-preview-bar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid rgba(255,255,255,0.05)', backgroundColor: 'rgba(0,0,0,0.2)' }}>
                  <div className="reply-preview-content" style={{ display: 'flex', alignItems: 'center' }}>
                    {pendingAttachment.fileUrl && pendingAttachment.fileType?.startsWith('image/') && (
                      <img src={pendingAttachment.fileUrl} alt="Preview" style={{ height: '40px', borderRadius: '4px', marginRight: '10px', objectFit: 'cover' }} />
                    )}
                    <div>
                      <span className="reply-preview-title" style={{ fontSize: '12px', color: '#a0a0a0' }}>Attachment Preview</span>
                      <p className="reply-preview-subtitle" style={{ fontSize: '13px', margin: 0 }}>
                        {pendingAttachment.fileName}
                      </p>
                    </div>
                  </div>
                  <button 
                    type="button" 
                    className="reply-preview-close" 
                    onClick={() => setPendingAttachment(null)}
                  >
                    <X size={18} />
                  </button>
                </div>
              )}

              {/* Editing Preview Bar */}
              {editingMessage && (
                <div className="reply-preview-bar editing">
                  <div className="reply-preview-content">
                    <span className="reply-preview-title">Editing message</span>
                    <p className="reply-preview-subtitle">{editingMessage.content}</p>
                  </div>
                  <button 
                    type="button" 
                    className="reply-preview-close" 
                    onClick={() => {
                      setEditingMessage(null);
                      setMessageInput('');
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
              )}

              {/* Chat Input Bar */}
              {(() => {
                if (activeChat && !activeChat.isGroup) {
                  const otherMember = activeChat.members.find(m => m._id !== user?.id);
                  if (otherMember) {
                    const amBlocked = otherMember.blockedUsers?.includes(user?.id);
                    const iBlocked = (user?.blockedUsers || []).includes(otherMember._id);

                    if (iBlocked) {
                      return (
                        <div className="chat-input-blocked border-t">
                          <Ban size={18} />
                          <span>You have blocked this user. Unblock them to send messages.</span>
                        </div>
                      );
                    }
                    if (amBlocked) {
                      return (
                        <div className="chat-input-blocked border-t">
                          <Ban size={18} />
                          <span>This user has blocked you.</span>
                        </div>
                      );
                    }
                  }
                }
                return (
                  <form onSubmit={handleSendMessage} autoComplete="off" className="chat-input-form border-t">
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      style={{ display: 'none' }} 
                      onChange={handleFileUpload} 
                      accept="image/*,video/*"
                    />
                    
                    {isRecording ? (
                      <div className="voice-record-bar">
                        <div className="record-status">
                          <span className={`record-dot ${isRecordingPaused ? 'paused' : 'animate-pulse'}`}></span>
                          <span className="record-timer">
                            {isRecordingPaused ? 'Paused' : 'Recording'} {formatRecordTime(recordingTime)}
                          </span>
                        </div>
                        <div className={`record-waveform ${isRecordingPaused ? 'paused' : ''}`}>
                          <div className="wave-bar bar-1"></div>
                          <div className="wave-bar bar-2"></div>
                          <div className="wave-bar bar-3"></div>
                          <div className="wave-bar bar-4"></div>
                          <div className="wave-bar bar-5"></div>
                        </div>
                        <div className="record-actions">
                          <button 
                            type="button" 
                            className="record-btn cancel" 
                            onClick={cancelRecording} 
                            title="Discard Recording"
                          >
                            <Trash2 size={18} />
                          </button>
                          <button 
                            type="button" 
                            className={`record-btn pause-resume ${isRecordingPaused ? 'paused' : ''}`} 
                            onClick={isRecordingPaused ? resumeRecording : pauseRecording} 
                            title={isRecordingPaused ? "Resume Recording" : "Pause Recording"}
                          >
                            {isRecordingPaused ? <Mic size={18} /> : <Pause size={18} />}
                          </button>
                          <button 
                            type="button" 
                            className="record-btn stop-send" 
                            onClick={stopAndSendRecording} 
                            title="Stop & Send"
                          >
                            <Send size={18} />
                          </button>
                        </div>
                      </div>
                    ) : (() => {
                      const hasSendableContent = Boolean(messageInput.trim() || pendingAttachment || editingMessage);
                      return (
                      <>
                        <button 
                          type="button" 
                          className="input-action-btn desktop-upload-btn" 
                          title="Send photo/video"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <UploadCloud size={22} />
                        </button>

                        <div className="chat-input-wrapper">
                          <div className="emoji-picker-container" ref={emojiPickerRef}>
                            <button 
                              type="button" 
                              className="emoji-inside-btn" 
                              title="Emojis"
                              onMouseDown={(e) => {
                                if (!isMobileViewport) e.preventDefault();
                              }}
                              onClick={() => {
                                if (!emojiPickerOpen && messageInputRef.current) {
                                  messageCursorRef.current = {
                                    start: messageInputRef.current.selectionStart ?? messageInput.length,
                                    end: messageInputRef.current.selectionEnd ?? messageInput.length
                                  };
                                  if (isMobileViewport) {
                                    messageInputRef.current.blur();
                                  }
                                }
                                setEmojiPickerOpen(!emojiPickerOpen);
                              }}
                            >
                              <Smile size={20} />
                            </button>

                            {emojiPickerOpen && (
                              <div className="emoji-picker-popover glass-panel">
                                <div className="emoji-picker-header">
                                  <input 
                                    type="search"
                                    inputMode="search"
                                    enterKeyHint="search"
                                    autoComplete="off"
                                    placeholder="Search emojis..." 
                                    className="emoji-search-input"
                                    value={emojiSearch}
                                    onChange={(e) => setEmojiSearch(e.target.value)}
                                  />
                                  <div className="emoji-categories-nav">
                                    <button 
                                      type="button" 
                                      className={`emoji-category-btn ${selectedEmojiCategory === 'All' ? 'active' : ''}`}
                                      onPointerDown={(e) => {
                                        if (document.activeElement === messageInputRef.current) e.preventDefault();
                                      }}
                                      onMouseDown={(e) => e.preventDefault()}
                                      onClick={() => { setSelectedEmojiCategory('All'); setEmojiSearch(''); }}
                                    >
                                      All
                                    </button>
                                    {EMOJI_CATEGORIES.map(cat => (
                                      <button 
                                        key={cat.name}
                                        type="button" 
                                        className={`emoji-category-btn ${selectedEmojiCategory === cat.name ? 'active' : ''}`}
                                        onPointerDown={(e) => {
                                          if (document.activeElement === messageInputRef.current) e.preventDefault();
                                        }}
                                        onMouseDown={(e) => e.preventDefault()}
                                        onClick={() => { setSelectedEmojiCategory(cat.name); setEmojiSearch(''); }}
                                      >
                                        {cat.name.split(' ')[0]}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                <div className="emoji-picker-body">
                                  {getFilteredEmojis().map(category => (
                                    <div key={category.name} className="emoji-category-section">
                                      <span className="emoji-category-title">{category.name}</span>
                                      <div className="emoji-grid">
                                        {category.emojis.map(emoji => (
                                          <button 
                                            key={emoji} 
                                            type="button" 
                                            className="emoji-item"
                                            onPointerDown={(e) => {
                                              if (document.activeElement === messageInputRef.current) e.preventDefault();
                                            }}
                                            onMouseDown={(e) => e.preventDefault()}
                                            onClick={(e) => handleEmojiClick(emoji, e)}
                                          >
                                            {emoji}
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                  {getFilteredEmojis().length === 0 && (
                                    <span className="text-center text-xs text-muted py-4">No emojis found</span>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                          
                          {mentionDropdownVisible && activeChat?.members && (
                            <div className="mention-dropdown popup-glass animate-fade-in" style={{
                              position: 'absolute',
                              bottom: 'calc(100% + 10px)',
                              left: '20px',
                              maxHeight: '200px',
                              overflowY: 'auto',
                              width: '250px',
                              maxWidth: 'calc(100vw - 40px)',
                              zIndex: 50,
                              background: 'var(--glass-bg)',
                              border: '1px solid var(--glass-border)',
                              borderRadius: 'var(--radius-md)',
                              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.4)',
                              backdropFilter: 'blur(10px)',
                              display: 'flex',
                              flexDirection: 'column'
                            }}>
                              {activeChat.members
                                .filter(m => (m._id !== user?.id && m._id !== user?._id) && m.username.toLowerCase().includes(mentionSearchQuery.toLowerCase()))
                                .map((m, idx, arr) => (
                                  <div 
                                    key={m._id} 
                                    className="hover-item"
                                    style={{
                                      padding: '8px 12px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                      cursor: 'pointer',
                                      borderBottom: idx !== arr.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none'
                                    }}
                                    onClick={() => handleMentionSelect(m.username)}
                                  >
                                    {m.profilePic ? (
                                      <img src={m.profilePic} alt={m.username} style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }} />
                                    ) : (
                                      <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 'bold' }}>
                                        {m.username.substring(0,2).toUpperCase()}
                                      </div>
                                    )}
                                    <span style={{ fontSize: '0.9rem' }}>{m.username}</span>
                                  </div>
                              ))}
                              {activeChat.members.filter(m => (m._id !== user?.id && m._id !== user?._id) && m.username.toLowerCase().includes(mentionSearchQuery.toLowerCase())).length === 0 && (
                                <div style={{ padding: '12px', fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center' }}>No users found</div>
                              )}
                            </div>
                          )}

                          <input 
                            ref={messageInputRef}
                            type="search"
                            inputMode="text"
                            enterKeyHint="send"
                            autoComplete="off"
                            autoCorrect="on"
                            autoCapitalize="sentences"
                            name="alaap-chat-message"
                            placeholder="Say something to Alaap..." 
                            className="chat-text-input-inside" 
                            value={messageInput}
                            onChange={(e) => {
                              messageCursorRef.current = {
                                start: e.target.selectionStart,
                                end: e.target.selectionEnd
                              };
                              handleMessageInputChange(e);
                            }}
                            onSelect={(e) => {
                              messageCursorRef.current = {
                                start: e.target.selectionStart,
                                end: e.target.selectionEnd
                              };
                            }}
                            onClick={(e) => {
                              messageCursorRef.current = {
                                start: e.target.selectionStart,
                                end: e.target.selectionEnd
                              };
                            }}
                            onKeyUp={(e) => {
                              messageCursorRef.current = {
                                start: e.target.selectionStart,
                                end: e.target.selectionEnd
                              };
                            }}
                            onPaste={handlePaste}
                          />

                          <button
                            type="button"
                            className="mobile-upload-inside-btn"
                            title="Send photo/video"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <UploadCloud size={20} />
                          </button>

                          <button 
                            type="button" 
                            className="voice-inside-btn desktop-voice-btn" 
                            onClick={startRecording} 
                            title="Record voice message"
                          >
                            <Mic size={20} />
                          </button>
                        </div>

                        <button type="submit" className="send-msg-btn desktop-send-btn" disabled={!hasSendableContent}>
                          <Send size={18} />
                        </button>

                        {hasSendableContent ? (
                          <button
                            type="submit"
                            className="send-msg-btn mobile-send-voice-btn"
                            onMouseDown={(e) => e.preventDefault()}
                            title="Send message"
                          >
                            <Send size={19} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="send-msg-btn mobile-send-voice-btn"
                            onClick={startRecording}
                            title="Record voice message"
                          >
                            <Mic size={20} />
                          </button>
                        )}
                      </>
                      );
                    })()}
                  </form>
                );
              })()}
            </div>

            {syncPlayActive && (
              <>
                <div 
                  className={`resize-handle ${syncPlayClosing ? 'is-closing' : ''}`}
                  onMouseDown={handleSyncPlayResizeMouseDown}
                >
                  <button 
                    type="button"
                    className="sync-play-switch-side-btn desktop-only-btn"
                    title="Switch Layout Side"
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSyncPlayLayoutReversed(prev => !prev);
                    }}
                  >
                    <ArrowLeftRight size={14} />
                  </button>
                </div>
                <div 
                  key={`sync-play-panel-${activeChat._id}`}
                  className={`chat-right-side sync-play-panel ${syncPlayLayoutReversed && !isMobileViewport ? 'border-r is-reversed' : 'border-l'} ${syncPlayClosing ? 'is-closing' : ''}`}
                  style={{ 
                    width: `${syncPlayWidth}px`,
                    '--sp-width': `${syncPlayWidth}px`,
                    maxWidth: !isMobileViewport ? 'calc(100% - 475px)' : 'none',
                    flexGrow: 0,
                    flexShrink: 0
                  }}
                >
              <div className="sync-play-content">
                {showSyncPlayHistoryTab ? (
                  <div className="sync-play-history-panel" style={{ display: 'flex', flexDirection: 'column', gap: '16px', height: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h4 style={{ margin: 0, fontSize: '15px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <History size={16} style={{ color: 'var(--primary-light)' }} />
                        <span>Playback History</span>
                      </h4>
                      <button 
                        type="button" 
                        className="btn btn-secondary btn-sm"
                        onClick={returnToSyncPlayPlayerView}
                      >
                        Back to Player
                      </button>
                    </div>

                    <div className="history-list" style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      overflowY: 'auto',
                      maxHeight: 'calc(100vh - 250px)',
                      paddingRight: '4px'
                    }}>
                      {syncPlayHistory && syncPlayHistory.length > 0 ? (
                        [...syncPlayHistory].reverse().map((item, idx) => {
                          const formattedBDDateTime = item.addedAt ? new Date(item.addedAt).toLocaleString('en-GB', {
                            timeZone: 'Asia/Dhaka',
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true
                          }) : '';
                          const isCurrentlyPlaying = syncPlayVideoId === item.videoId || Boolean(item.videoUrl && syncPlayVideoUrl === item.videoUrl);
                          
                          return (
                            <div 
                              key={item._id || idx}
                              className="history-item"
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '6px',
                                padding: '12px',
                                background: isCurrentlyPlaying ? 'var(--primary-soft)' : 'var(--bg-tertiary)',
                                border: isCurrentlyPlaying ? '1px solid var(--primary)' : '1px solid var(--glass-border)',
                                borderRadius: 'var(--radius-md)',
                                animationDelay: `${Math.min(idx, 5) * 40}ms`
                              }}
                            >
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                                  <div 
                                    style={{
                                      fontSize: '13px',
                                      fontWeight: '600',
                                      color: 'var(--text-primary)',
                                      maxHeight: '40px',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      display: '-webkit-box',
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: 'vertical',
                                      flexGrow: 1
                                    }}
                                    title={item.videoTitle || item.videoId}
                                  >
                                    {item.videoTitle || 'Video'}
                                  </div>
                                  {isCurrentlyPlaying && (
                                    <span style={{ fontSize: '10px', padding: '2px 8px', background: 'var(--primary)', color: '#fff', borderRadius: '10px', fontWeight: 600, flexShrink: 0 }}>
                                      Playing
                                    </span>
                                  )}
                                </div>
                                <div 
                                  style={{
                                    fontSize: '11px',
                                    color: 'rgba(255, 255, 255, 0.4)',
                                    wordBreak: 'break-all',
                                    maxHeight: '20px',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap'
                                  }}
                                  title={item.videoId}
                                >
                                  {item.videoId}
                                </div>
                              </div>
                              
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: 'rgba(255, 255, 255, 0.5)', gap: '8px', flexWrap: 'wrap' }}>
                                <span>Loaded by: <strong style={{ color: 'var(--primary)' }}>{item.addedByName || 'User'}</strong></span>
                                <span title={`${formattedBDDateTime} (BD Time)`} style={{ fontSize: '10.5px', opacity: 0.85, whiteSpace: 'nowrap' }}>{formattedBDDateTime}</span>
                              </div>
                              
                              {!isCurrentlyPlaying && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  style={{ marginTop: '5px', width: 'fit-content' }}
                                  onClick={() => {
                                    showSyncPlayHistoryTabRef.current = false;
                                    setShowSyncPlayHistoryTab(false);
                                    handleChangeVideo(item.videoUrl || item.videoId, item.durationSec || null);
                                  }}
                                >
                                  Replay Video
                                </button>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <div style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '40px 20px',
                          color: 'rgba(255, 255, 255, 0.4)',
                          textAlign: 'center',
                          gap: '10px'
                        }}>
                          <History size={32} style={{ opacity: 0.3 }} />
                          <span style={{ fontSize: '13px' }}>No played videos in this session yet.</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="sync-play-player-stage">
                    <div className="yt-player-container" style={{ position: 'relative', width: '100%', aspectRatio: '16/9', background: '#000', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div id="sync-play-yt-player" style={{ display: (syncPlayDownloadStatus !== 'completed' && !syncPlayVideoUrl) ? 'block' : 'none', width: '100%', height: '100%' }}></div>
                    
                    {syncPlayDownloadStatus === 'completed' && syncPlayVideoUrl && (
                      <div 
                        className="custom-video-player-container"
                        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 5 }}
                        onTouchStart={() => { lastVideoTouchAtRef.current = Date.now(); }}
                        onMouseMove={handleMouseMoveControls}
                        onMouseLeave={() => {
                          if (Date.now() - lastVideoTouchAtRef.current >= 700) {
                            setShowCustomControls(false);
                          }
                        }}
                      >
                        {/* Fullscreen Toasts Container */}
                        {isFullscreenActive && toasts.length > 0 && (
                          <div className="fullscreen-toast-container" style={{
                            position: 'absolute',
                            top: '24px',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            zIndex: 10000,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                            width: '100%',
                            maxWidth: '360px',
                            pointerEvents: 'none'
                          }}>
                            {toasts.map(toast => (
                              <div 
                                key={toast.id} 
                                className="toast-notification glass-panel animate-slide-in" 
                                style={{
                                  pointerEvents: 'auto',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '12px',
                                  padding: '10px 16px',
                                  background: '#141415',
                                  border: '1px solid rgba(237, 237, 237, 0.08)',
                                  borderRadius: 'var(--radius-md)',
                                  boxShadow: 'none',
                                  cursor: 'pointer'
                                }}
                                onClick={() => {
                                  if (document.exitFullscreen) {
                                    document.exitFullscreen().catch(err => console.error(err));
                                  }
                                  toast.onClick?.();
                                  removeToast(toast.id);
                                }}
                              >
                                {toast.avatar ? (
                                  <img 
                                    src={toast.avatar} 
                                    alt={toast.title} 
                                    style={{
                                      width: '32px',
                                      height: '32px',
                                      borderRadius: '50%',
                                      objectFit: 'cover'
                                    }} 
                                  />
                                ) : (
                                  <div 
                                    style={{
                                      width: '32px',
                                      height: '32px',
                                      borderRadius: '50%',
                                      background: 'var(--primary)',
                                      color: '#fff',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontWeight: '600',
                                      fontSize: '0.8rem'
                                    }}
                                  >
                                    {toast.title.substring(0, 2).toUpperCase()}
                                  </div>
                                )}
                                <div style={{ flexGrow: 1, overflow: 'hidden', textAlign: 'left' }}>
                                  <div style={{ fontWeight: '600', fontSize: '0.8rem', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {toast.title}
                                  </div>
                                  <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.7)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: '1px' }}>
                                    {toast.message}
                                  </div>
                                </div>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeToast(toast.id);
                                  }}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'rgba(255, 255, 255, 0.4)',
                                    cursor: 'pointer',
                                    padding: '4px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    borderRadius: '50%',
                                  }}
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        <video
                          key={syncPlayVideoUrl}
                          ref={videoPlayerRef}
                          src={`${API_BASE_URL.replace(/\/api\/?$/, '')}${syncPlayVideoUrl}`}
                          preload="auto"
                          playsInline
                          crossOrigin="anonymous"
                          style={{ width: '100%', height: '100%', objectFit: 'contain', cursor: 'pointer' }}
                          onLoadStart={() => setIsVideoBuffering(true)}
                          onLoadedData={() => setIsVideoBuffering(false)}
                          onCanPlay={() => { setIsVideoBuffering(false); setSyncPlayBufferingReported(false); }}
                          onPlaying={() => { setIsVideoBuffering(false); setSyncPlayBufferingReported(false); }}
                          onWaiting={() => setIsVideoBuffering(true)}
                          onError={() => setIsVideoBuffering(false)}
                          onPlay={handleVideoPlay}
                          onPause={handleVideoPause}
                          onSeeking={() => {
                            lastSeekTimeRef.current = Date.now();
                            setSyncLagSec(0);
                          }}
                          onSeeked={(e) => {
                            lastSeekTimeRef.current = Date.now();
                            setSyncLagSec(0);
                            setIsVideoBuffering(false);
                            updateBufferedRanges(e.target);
                          }}
                          onLoadedMetadata={(e) => {
                            if (jellyfinDurationRef.current && jellyfinDurationRef.current > 0) {
                              setVideoDuration(prev => prev === jellyfinDurationRef.current ? prev : jellyfinDurationRef.current);
                            } else {
                              const dur = e.target.duration;
                              if (dur && isFinite(dur) && dur > 0) {
                                setVideoDuration(prev => Math.abs(prev - dur) < 0.05 ? prev : dur);
                              }
                            }
                            handleVideoLoadedMetadata(e);
                            updateBufferedRanges(e.target);
                          }}
                          onDurationChange={(e) => {
                            if (jellyfinDurationRef.current && jellyfinDurationRef.current > 0) {
                              setVideoDuration(prev => prev === jellyfinDurationRef.current ? prev : jellyfinDurationRef.current);
                            } else {
                              const dur = e.target.duration;
                              if (dur && isFinite(dur) && dur > 0) {
                                setVideoDuration(prev => Math.abs(prev - dur) < 0.05 ? prev : dur);
                              }
                            }
                            updateBufferedRanges(e.target);
                          }}
                          onTimeUpdate={(e) => {
                            const cur = e.target.currentTime || 0;
                            const effDur = (jellyfinDurationRef.current && jellyfinDurationRef.current > 0)
                              ? jellyfinDurationRef.current
                              : (isFinite(e.target.duration) && e.target.duration > 0 ? e.target.duration : videoDuration);

                            if (!isDraggingTimelineRef.current && !e.target.seeking) {
                              // Smooth 60fps DOM progress bar update without triggering full App re-render on every tick
                              if (timelineProgressBarRef.current && effDur > 0) {
                                const pct = Math.max(0, Math.min(100, (cur / effDur) * 100));
                                timelineProgressBarRef.current.style.width = `${pct}%`;
                              }
                              const wholeSec = Math.floor(cur);
                              if (wholeSec !== lastDisplayedSecRef.current) {
                                lastDisplayedSecRef.current = wholeSec;
                                setVideoCurrentTime(cur);
                              }
                            }
                            if (effDur > 0 && Math.abs(videoDuration - effDur) > 0.25) {
                              setVideoDuration(effDur);
                            }
                            updateBufferedRanges(e.target);
                          }}
                          onProgress={(e) => {
                            updateBufferedRanges(e.target);
                          }}
                          onClick={handleVideoAreaClick}
                        />

                        {(isVideoBuffering || syncPlayWaitingFor.length > 0) && !syncPlayAutoplayBlocked && (
                          <div
                            style={{
                              position: 'absolute',
                              top: '14px',
                              right: '14px',
                              padding: '5px 10px',
                              borderRadius: '999px',
                              background: 'rgba(14, 16, 15, 0.75)',
                              border: '1px solid rgba(255, 255, 255, 0.14)',
                              color: '#fff',
                              fontSize: '11px',
                              fontWeight: 500,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              pointerEvents: 'none',
                              zIndex: 12
                            }}
                          >
                            <Loader2 size={13} className="animate-spin" />
                            <span>
                              {syncPlayWaitingFor.length > 0
                                ? `Waiting for ${syncPlayWaitingFor.join(', ')} to buffer...`
                                : 'Buffering...'}
                            </span>
                          </div>
                        )}

                        {syncPlayAutoplayBlocked && (
                          <div
                            className="sync-play-autoplay-overlay"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSyncPlayAutoplayBlocked(false);
                              handleForceSync();
                            }}
                          >
                            <button type="button" className="btn btn-primary btn-sm">
                              <Play size={15} />
                              <span>Tap to Resume Synced Playback</span>
                            </button>
                          </div>
                        )}

                        {/* Animated Double-Click Skip Ripple Badge Overlay */}
                        {skipIndicator && (
                          <div 
                            style={{
                              position: 'absolute',
                              top: '50%',
                              left: skipIndicator.side === 'left' ? '25%' : 'auto',
                              right: skipIndicator.side === 'right' ? '25%' : 'auto',
                              transform: 'translate(-50%, -50%)',
                              background: 'rgba(0, 0, 0, 0.75)',
                              backdropFilter: 'blur(8px)',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              color: '#ffffff',
                              padding: '16px 22px',
                              borderRadius: '40px',
                              fontSize: '1.05rem',
                              fontWeight: 700,
                              pointerEvents: 'none',
                              zIndex: 15,
                              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '8px'
                            }}
                          >
                            {skipIndicator.text}
                          </div>
                        )}


                        {/* Centered Play/Pause Button Overlay */}
                        {!syncPlayAutoplayBlocked && (
                          <button
                            type="button"
                            className={`syncplay-center-play-btn ${showCustomControls ? 'is-visible' : ''}`}
                            onClick={handleCustomPlayerPlayPauseToggle}
                            aria-label={syncPlayIsPlaying ? 'Pause' : 'Play'}
                            title={syncPlayIsPlaying ? 'Pause' : 'Play'}
                          >
                            {syncPlayIsPlaying ? (
                              <Pause size={isMobileViewport ? 28 : 32} fill="#fff" />
                            ) : (
                              <Play size={isMobileViewport ? 28 : 32} fill="#fff" style={{ marginLeft: '3px' }} />
                            )}
                          </button>
                        )}

                        {/* Controls bar at the bottom */}
                        <div 
                          className="custom-player-controls-bar"
                          style={{
                            position: 'absolute',
                            bottom: 0,
                            left: 0,
                            right: 0,
                            background: 'linear-gradient(to top, rgba(0,0,0,0.9), rgba(0,0,0,0.4), transparent)',
                            padding: '15px 20px 10px 20px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            opacity: showCustomControls ? 1 : 0,
                            transition: 'opacity 0.3s ease',
                            pointerEvents: showCustomControls ? 'auto' : 'none',
                            zIndex: 9
                          }}
                        >
                          {/* Timeline Slider (blue color timeline with drag support) */}
                          <div 
                            ref={timelineContainerRef}
                            className="custom-timeline-container"
                            style={{
                              position: 'relative',
                              width: '100%',
                              height: (isHoveringTimeline || isDraggingTimeline) ? '8px' : '5px',
                              background: 'rgba(255,255,255,0.2)',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              transition: 'height 0.2s ease'
                            }}
                            onClick={(e) => e.stopPropagation()}
                            onMouseDown={handleCustomTimelineMouseDown}
                            onTouchStart={handleCustomTimelineTouchStart}
                            onMouseEnter={() => setIsHoveringTimeline(true)}
                            onMouseLeave={() => setIsHoveringTimeline(false)}
                          >
                            {videoBufferedRanges.map((range, idx) => (
                              <div 
                                key={`buffered-${idx}`}
                                className="custom-timeline-buffered"
                                style={{
                                  position: 'absolute',
                                  top: 0,
                                  left: `${range.start}%`,
                                  width: `${range.end - range.start}%`,
                                  height: '100%',
                                  background: 'rgba(255, 255, 255, 0.6)',
                                  borderRadius: '4px',
                                  zIndex: 0
                                }}
                              />
                            ))}
                            <div 
                              ref={timelineProgressBarRef}
                              className="custom-timeline-progress"
                              style={{
                                width: `${videoDuration ? (videoCurrentTime / videoDuration) * 100 : 0}%`,
                                height: '100%',
                                background: 'var(--primary)',
                                borderRadius: '4px',
                                position: 'relative',
                                zIndex: 1
                              }}
                            >
                              <div 
                                className="custom-timeline-handle"
                                style={{
                                  position: 'absolute',
                                  right: '-6px',
                                  top: '50%',
                                  transform: 'translateY(-50%)' + ((isHoveringTimeline || isDraggingTimeline) ? ' scale(1.2)' : ' scale(1)'),
                                  width: '12px',
                                  height: '12px',
                                  borderRadius: '50%',
                                  background: '#fff',
                                  boxShadow: '0 2px 6px rgba(0,0,0,0.6)',
                                  border: '2px solid var(--primary)',
                                  transition: 'transform 0.15s ease, opacity 0.15s ease',
                                  opacity: (isHoveringTimeline || isDraggingTimeline) ? 1 : 0.8
                                }}
                              />
                            </div>
                          </div>

                          {/* Control buttons & Sound/Fullscreen */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', color: '#fff' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              {/* Small Play/Pause */}
                              <button 
                                type="button" 
                                className="syncplay-control-btn"
                                onClick={handleCustomPlayerPlayPauseToggle}
                                title={syncPlayIsPlaying ? "Pause" : "Play"}
                              >
                                {syncPlayIsPlaying ? <Pause size={18} fill="#fff" /> : <Play size={18} fill="#fff" style={{ marginLeft: '2px' }} />}
                              </button>

                              {/* Time Indicator */}
                              <span style={{ fontSize: '12px', fontFamily: 'monospace', opacity: 0.9 }}>
                                {formatTimeMMSS(videoCurrentTime)} / {formatTimeMMSS(videoDuration)}
                              </span>

                              {/* Volume Controls (Beside video time on right side, expanding to right on hover without moving icon) */}
                              <div 
                                className="syncplay-volume-wrap"
                                onMouseEnter={() => setIsHoveringCustomVolume(true)}
                                onMouseLeave={() => setIsHoveringCustomVolume(false)}
                              >
                                <button 
                                  type="button" 
                                  className="syncplay-control-btn"
                                  onClick={handleVolumeMuteToggle}
                                  title={videoMuted || videoVolume === 0 ? "Unmute" : "Mute"}
                                >
                                  {videoMuted || videoVolume === 0 ? (
                                    <VolumeX size={18} style={{ color: '#ffffff' }} />
                                  ) : videoVolume < 0.5 ? (
                                    <Volume1 size={18} style={{ color: '#ffffff' }} />
                                  ) : (
                                    <Volume2 size={18} style={{ color: '#ffffff' }} />
                                  )}
                                </button>
                                <div 
                                  style={{
                                    width: isHoveringCustomVolume ? '70px' : '0px',
                                    opacity: isHoveringCustomVolume ? 1 : 0,
                                    overflow: 'hidden',
                                    transition: 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s ease',
                                    display: 'flex',
                                    alignItems: 'center'
                                  }}
                                >
                                  <input 
                                    type="range" 
                                    className="syncplay-volume-slider"
                                    min="0" 
                                    max="1" 
                                    step="0.05"
                                    value={videoMuted ? 0 : videoVolume}
                                    onChange={handleVolumeChange}
                                    style={{
                                      width: '60px',
                                      accentColor: '#ffffff',
                                      height: '4px',
                                      borderRadius: '2px',
                                      cursor: 'pointer'
                                    }}
                                  />
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>

                              {!isMobileViewport && (
                                <button 
                                  type="button" 
                                  className="syncplay-control-btn syncplay-canvas-desktop-only"
                                  disabled={!activeCall}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    window.dispatchEvent(new Event('toggle-mic'));
                                  }}
                                  title={!activeCall ? "Join voice call to use microphone" : callMicEnabled ? "Mute Microphone" : "Unmute Microphone"}
                                  style={{ 
                                    color: callMicEnabled ? '#ffffff' : '#ef4444',
                                    opacity: !activeCall ? 0.5 : 1,
                                    cursor: !activeCall ? 'not-allowed' : 'pointer'
                                  }}
                                >
                                  {callMicEnabled ? <Mic size={20} /> : <MicOff size={20} />}
                                </button>
                              )}

                              {/* Playback Speed Select */}
                              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                <select
                                  value={videoPlaybackRate}
                                  onChange={(e) => handleVideoPlaybackRateChange(parseFloat(e.target.value))}
                                  className="syncplay-speed-select"
                                  title="Playback Speed"
                                >
                                  <option value="0.5" style={{ background: '#131520', color: '#fff' }}>0.5x</option>
                                  <option value="0.75" style={{ background: '#131520', color: '#fff' }}>0.75x</option>
                                  <option value="1" style={{ background: '#131520', color: '#fff' }}>1x</option>
                                  <option value="1.25" style={{ background: '#131520', color: '#fff' }}>1.25x</option>
                                  <option value="1.5" style={{ background: '#131520', color: '#fff' }}>1.5x</option>
                                  <option value="1.75" style={{ background: '#131520', color: '#fff' }}>1.75x</option>
                                  <option value="2" style={{ background: '#131520', color: '#fff' }}>2x</option>
                                  <option value="2.5" style={{ background: '#131520', color: '#fff' }}>2.5x</option>
                                  <option value="2.75" style={{ background: '#131520', color: '#fff' }}>2.75x</option>
                                  <option value="3" style={{ background: '#131520', color: '#fff' }}>3x</option>
                                </select>
                              </div>

                              {/* Fullscreen-only Desktop Canvas Actions: Floating Chat & Screenshot */}
                              {isFullscreenActive && !isMobileViewport && (
                                <>
                                  <button 
                                    type="button" 
                                    className="syncplay-control-btn syncplay-canvas-desktop-fs-only"
                                    style={{ 
                                      color: showFloatingChat ? 'var(--primary)' : '#fff'
                                    }}
                                    onClick={() => setShowFloatingChat(prev => !prev)}
                                    title="Toggle Floating Chat"
                                  >
                                    <MessageSquare size={18} />
                                  </button>

                                  <button 
                                    type="button" 
                                    className="syncplay-control-btn syncplay-canvas-desktop-fs-only"
                                    style={{ 
                                      color: '#fff', 
                                      cursor: (uploading || isSharingFrame) ? 'not-allowed' : 'pointer',
                                      opacity: (uploading || isSharingFrame) ? 0.6 : 1
                                    }}
                                    onClick={handleSyncPlayScreenshot}
                                    title="Share Frame"
                                    disabled={uploading || isSharingFrame}
                                  >
                                    {isSharingFrame ? (
                                      <Loader2 className="animate-spin" size={18} />
                                    ) : (
                                      <ScreenShare size={18} />
                                    )}
                                  </button>
                                </>
                              )}

                              {/* Fullscreen Button */}
                              <button 
                                type="button" 
                                className="syncplay-control-btn"
                                onClick={handleFullscreenToggle}
                                title="Toggle Fullscreen"
                              >
                                <Maximize size={18} />
                              </button>
                            </div>
                          </div>
                        </div>

                        {showFloatingChat && isFullscreenActive && !isMobileViewport && (
                          <div 
                            ref={floatingChatContainerRef}
                            className="floating-chat-container glass-panel"
                            style={{
                              position: 'absolute',
                              left: floatingChatPos.left !== null ? `${floatingChatPos.left}px` : 'auto',
                              right: floatingChatPos.left !== null ? 'auto' : '20px',
                              top: floatingChatPos.top !== null ? `${floatingChatPos.top}px` : '20px',
                              bottom: floatingChatPos.top !== null ? 'auto' : '80px',
                              width: `${floatingChatSize.width}px`,
                              height: floatingChatSize.height !== null ? `${floatingChatSize.height}px` : '60vh',
                              maxHeight: 'calc(100% - 30px)',
                              display: 'flex',
                              flexDirection: 'column',
                              background: '#141415',
                              border: '1px solid rgba(237, 237, 237, 0.08)',
                              borderRadius: '14px',
                              zIndex: 10,
                              color: '#fff',
                              boxShadow: 'none',
                              overflow: 'hidden'
                            }}
                            onClick={(e) => e.stopPropagation()}
                            onMouseEnter={() => setIsHoveringFloatingChat(true)}
                            onMouseLeave={() => setIsHoveringFloatingChat(false)}
                          >
                            {/* Floating Chat Header (Drag Handle) */}
                            <div 
                              onPointerDown={handlePointerDown}
                              onPointerMove={handlePointerMove}
                              onPointerUp={handlePointerUp}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '12px 16px',
                                borderBottom: '1px solid rgba(237, 237, 237, 0.08)',
                                background: '#0f0f10',
                                cursor: isDraggingFloatingChat ? 'grabbing' : 'grab',
                                userSelect: 'none',
                                touchAction: 'none'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <MessageSquare size={16} style={{ color: 'var(--primary)' }} />
                                <span style={{ 
                                  fontWeight: '600', 
                                  fontSize: '13px', 
                                  overflow: 'hidden', 
                                  textOverflow: 'ellipsis', 
                                  whiteSpace: 'nowrap', 
                                  maxWidth: '180px' 
                                }}>
                                  {getChatDetails(activeChat)?.name || 'Chat'}
                                </span>
                              </div>
                              <button 
                                type="button" 
                                className="floating-chat-close-btn"
                                title="Close Floating Chat"
                                onClick={() => setShowFloatingChat(false)}
                              >
                                <X size={16} />
                              </button>
                            </div>

                            {/* Floating Chat Messages Feed */}
                            <div 
                              ref={floatingChatFeedRef}
                              style={{
                                flexGrow: 1,
                                overflowY: 'auto',
                                padding: '12px 16px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '10px'
                              }}
                            >
                              {messages.map((msg, index) => {
                                const currentUserId = (user?.id || user?._id)?.toString();
                                const isOwn = Boolean(msg.sender && (msg.sender._id || msg.sender)?.toString() === currentUserId);
                                const isImage = msg.fileUrl && (msg.fileType?.startsWith('image/') || (!msg.fileType && /\.(jpg|jpeg|png|gif|webp|svg)($|\?)/i.test(msg.fileUrl)));
                                const isAudio = msg.fileUrl && (msg.fileType?.startsWith('audio/') || (!msg.fileType?.startsWith('video/') && /\.(mp3|wav|ogg|m4a|webm)($|\?)/i.test(msg.fileUrl)));
                                const isVideo = msg.fileUrl && !isAudio && (msg.fileType?.startsWith('video/') || /\.(mp4|webm|ogg|mov)($|\?)/i.test(msg.fileUrl));
                                const hasDisplayText = Boolean(msg.content && (!msg.fileUrl || (!msg.content.startsWith('Sent a file:') && msg.content !== '📷 Photo' && msg.content !== '🎤 Voice Message' && !msg.content.startsWith('📎 '))));
                                const isAudioOnly = isAudio && !isImage && !isVideo && !hasDisplayText;

                                return (
                                  <div
                                    key={msg._id || index}
                                    className={`floating-chat-msg ${isOwn ? 'own' : 'other'}`}
                                    style={{
                                      display: 'flex',
                                      flexDirection: 'column',
                                      alignItems: isOwn ? 'flex-end' : 'flex-start',
                                      maxWidth: '92%',
                                      alignSelf: isOwn ? 'flex-end' : 'flex-start'
                                    }}
                                  >
                                    {!isOwn && (
                                      <span style={{ fontSize: '10px', color: 'var(--primary)', marginBottom: '2px', fontWeight: '500' }}>
                                        {msg.sender?.username || 'User'}
                                      </span>
                                    )}
                                    {isAudioOnly ? (
                                      <div className="floating-chat-audio-wrap">
                                        <AudioMessagePlayer src={msg.fileUrl} isUploading={Boolean(msg.isUploading)} initialDuration={msg.localDuration || 0} />
                                      </div>
                                    ) : (
                                    <div style={{
                                      background: isOwn ? '#1e2626' : '#19191b',
                                      border: isOwn ? '1px solid rgba(237, 237, 237, 0.14)' : '1px solid rgba(237, 237, 237, 0.08)',
                                      padding: '8px 12px',
                                      borderRadius: '8px',
                                      borderTopRightRadius: isOwn ? '2px' : '8px',
                                      borderTopLeftRadius: !isOwn ? '2px' : '8px',
                                      fontSize: '12px',
                                      lineHeight: '1.4',
                                      wordBreak: 'break-word',
                                      color: '#fff',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      gap: '6px'
                                    }}>
                                      {/* Picture (Image) Attachment */}
                                      {isImage && (
                                        <div 
                                          style={{
                                            borderRadius: '6px',
                                            overflow: 'hidden',
                                            maxHeight: '180px',
                                            cursor: 'pointer',
                                            border: '1px solid rgba(255, 255, 255, 0.15)',
                                            background: 'rgba(0, 0, 0, 0.2)'
                                          }}
                                          onClick={() => {
                                            if (document.fullscreenElement && document.exitFullscreen) {
                                              document.exitFullscreen().catch(err => console.error(err));
                                            }
                                            closeLocalSyncPlayView();
                                            setPreviewImageUrl(msg.fileUrl);
                                            setPreviewImageMsg(msg);
                                          }}
                                          title="Click to view image (closes video)"
                                        >
                                          <img 
                                            src={msg.fileUrl} 
                                            alt={msg.fileName || 'Picture'} 
                                            style={{ 
                                              width: '100%', 
                                              maxHeight: '180px',
                                              objectFit: 'cover',
                                              display: 'block'
                                            }} 
                                          />
                                        </div>
                                      )}

                                      {/* Audio Message (with caption) */}
                                      {isAudio && (
                                        <div className="floating-chat-audio-wrap">
                                          <AudioMessagePlayer src={msg.fileUrl} isUploading={Boolean(msg.isUploading)} initialDuration={msg.localDuration || 0} />
                                        </div>
                                      )}

                                      {/* Video Attachment */}
                                      {isVideo && (
                                        <div style={{ borderRadius: '6px', overflow: 'hidden', maxHeight: '160px' }}>
                                          <video src={msg.fileUrl} controls style={{ width: '100%', display: 'block' }} />
                                        </div>
                                      )}

                                      {/* Generic File Download Link */}
                                      {msg.fileUrl && !isImage && !isAudio && !isVideo && (
                                        <a 
                                          href={msg.fileUrl} 
                                          target="_blank" 
                                          rel="noopener noreferrer" 
                                          style={{ color: '#2dd4bf', textDecoration: 'underline', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
                                        >
                                          📎 {msg.fileName || 'Download attachment'}
                                        </a>
                                      )}

                                      {/* Message Content (Text & Emojis) */}
                                      {hasDisplayText && (
                                        <span style={{ fontSize: '13px', whiteSpace: 'pre-wrap' }}>
                                          {msg.content}
                                        </span>
                                      )}
                                    </div>
                                    )}
                                    <span style={{ fontSize: '9px', color: 'rgba(255,255,255,0.4)', marginTop: '2px' }}>
                                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Floating Chat Input form */}
                            <form 
                              onSubmit={handleSendFloatingChatMessage}
                              className="chat-input-form border-t"
                              style={{
                                minHeight: 'auto',
                                height: 'auto',
                                padding: '10px 12px',
                                gap: '8px',
                                background: '#0f0f10',
                                borderTop: '1px solid rgba(237, 237, 237, 0.08)',
                                position: 'relative'
                              }}
                            >


                              <div className="chat-input-wrapper" style={{ flexGrow: 1, minHeight: '38px', borderRadius: '24px' }}>
                                {/* Emoji Picker Button & Popover Container */}
                                <div style={{ position: 'relative' }} ref={floatingEmojiPickerRef}>
                                  <button
                                    type="button"
                                    className="emoji-inside-btn"
                                    onClick={() => setFloatingEmojiPickerOpen(!floatingEmojiPickerOpen)}
                                    title="Emojis"
                                    style={{ color: floatingEmojiPickerOpen ? 'var(--primary)' : 'var(--text-secondary)' }}
                                  >
                                    <Smile size={20} />
                                  </button>

                                  {/* Floating Chat Emoji Picker Popover */}
                                  {floatingEmojiPickerOpen && (
                                    <div 
                                      className="glass-panel"
                                      style={{
                                        position: 'absolute',
                                        bottom: '42px',
                                        left: '0',
                                        width: '260px',
                                        maxHeight: '280px',
                                        background: '#141415',
                                        border: '1px solid rgba(237, 237, 237, 0.08)',
                                        borderRadius: '14px',
                                        boxShadow: 'none',
                                        zIndex: 100,
                                        display: 'flex',
                                        flexDirection: 'column',
                                        overflow: 'hidden'
                                      }}
                                    >
                                      <div style={{ padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                        <input 
                                          type="text" 
                                          placeholder="Search emojis..." 
                                          value={floatingEmojiSearch}
                                          onChange={(e) => setFloatingEmojiSearch(e.target.value)}
                                          style={{
                                            width: '100%',
                                            background: 'rgba(255, 255, 255, 0.08)',
                                            border: '1px solid rgba(255, 255, 255, 0.15)',
                                            borderRadius: '6px',
                                            padding: '4px 8px',
                                            color: '#fff',
                                            fontSize: '11px',
                                            outline: 'none'
                                          }}
                                        />
                                      </div>
                                      <div 
                                        style={{
                                          flexGrow: 1,
                                          overflowY: 'auto',
                                          padding: '8px',
                                          maxHeight: '210px',
                                          display: 'flex',
                                          flexDirection: 'column',
                                          gap: '8px'
                                        }}
                                      >
                                        {getFloatingFilteredEmojis().map(category => (
                                          <div key={category.name}>
                                            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.5)', marginBottom: '4px', fontWeight: '600' }}>
                                              {category.name}
                                            </div>
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
                                              {category.emojis.map(emoji => (
                                                <button
                                                  key={emoji}
                                                  type="button"
                                                  tabIndex={-1}
                                                  onMouseDown={(e) => e.preventDefault()}
                                                  onClick={(e) => handleFloatingEmojiClick(emoji, e)}
                                                  style={{
                                                    background: 'none',
                                                    border: 'none',
                                                    fontSize: '16px',
                                                    cursor: 'pointer',
                                                    padding: '2px',
                                                    borderRadius: '4px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    transition: 'transform 0.1s'
                                                  }}
                                                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.2)'}
                                                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                                                >
                                                  {emoji}
                                                </button>
                                              ))}
                                            </div>
                                          </div>
                                        ))}
                                        {getFloatingFilteredEmojis().length === 0 && (
                                          <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', textAlign: 'center', padding: '12px 0' }}>
                                            No emojis found
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <input 
                                  ref={floatingChatInputRef}
                                  type="text"
                                  placeholder="Say something to Alaap..."
                                  className="chat-text-input-inside"
                                  value={floatingChatInput}
                                  onChange={(e) => setFloatingChatInput(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                      e.preventDefault();
                                      handleSendFloatingChatMessage(e);
                                    }
                                  }}
                                  style={{
                                    fontSize: '0.9rem',
                                    padding: '6px 10px 6px 4px'
                                  }}
                                />
                              </div>

                              <button 
                                type="submit"
                                className="send-msg-btn"
                                disabled={!floatingChatInput.trim()}
                                style={{
                                  width: '38px',
                                  height: '38px',
                                  flexShrink: 0
                                }}
                              >
                                <Send size={18} />
                              </button>
                            </form>

                            {/* Invisible Resize Handle (Bottom Edge) */}
                            <div 
                              onPointerDown={(e) => handleResizePointerDown(e, 'bottom')}
                              onPointerMove={handleResizePointerMove}
                              onPointerUp={handleResizePointerUp}
                              style={{
                                position: 'absolute',
                                left: '16px',
                                right: '16px',
                                bottom: '0',
                                height: '8px',
                                cursor: 'ns-resize',
                                zIndex: 11
                              }}
                            />

                            {/* Invisible Resize Handle (Right Edge) */}
                            <div 
                              onPointerDown={(e) => handleResizePointerDown(e, 'right')}
                              onPointerMove={handleResizePointerMove}
                              onPointerUp={handleResizePointerUp}
                              style={{
                                position: 'absolute',
                                top: '40px',
                                bottom: '16px',
                                right: '0',
                                width: '8px',
                                cursor: 'ew-resize',
                                zIndex: 11
                              }}
                            />

                            {/* Invisible Resize Handle (Bottom-Left) */}
                            <div 
                              onPointerDown={(e) => handleResizePointerDown(e, 'bottom-left')}
                              onPointerMove={handleResizePointerMove}
                              onPointerUp={handleResizePointerUp}
                              style={{
                                position: 'absolute',
                                left: '0',
                                bottom: '0',
                                width: '16px',
                                height: '16px',
                                cursor: 'nesw-resize',
                                zIndex: 12
                              }}
                            />

                            {/* Invisible Resize Handle (Bottom-Right) */}
                            <div 
                              onPointerDown={(e) => handleResizePointerDown(e, 'bottom-right')}
                              onPointerMove={handleResizePointerMove}
                              onPointerUp={handleResizePointerUp}
                              style={{
                                position: 'absolute',
                                right: '0',
                                bottom: '0',
                                width: '16px',
                                height: '16px',
                                cursor: 'nwse-resize',
                                zIndex: 12
                              }}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {!syncPlayVideoId && syncPlayDownloadStatus === 'idle' && (
                      <div className="download-status-overlay" style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: '#0f0f10',
                        color: '#fff',
                        padding: '20px',
                        textAlign: 'center',
                        zIndex: 10
                      }}>
                        <Tv size={44} style={{ color: 'var(--primary)', marginBottom: '12px', opacity: 0.85 }} />
                        <h4 style={{ margin: '0 0 8px 0', color: 'var(--text-primary)', fontSize: '16px', fontWeight: '600' }}>No Video Loaded</h4>
                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 16px 0', maxWidth: '85%' }}>
                          Open Video Sources to load from YouTube, Server Folder, or Jellyfin.
                        </p>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setIsVideoSourceModalOpen(true)}
                        >
                          <Film size={15} />
                          <span>Choose Video Source</span>
                        </button>
                      </div>
                    )}

                    {(syncPlayDownloadStatus === 'downloading' || syncPlayDownloadStatus === 'failed') && (
                      <SyncPlayProgressDashboard 
                        status={syncPlayDownloadStatus}
                        progress={syncPlayDownloadProgress}
                        stage={syncPlayDownloadDetails.stage}
                        stageName={syncPlayDownloadDetails.stageName}
                        speed={syncPlayDownloadDetails.speed}
                        eta={syncPlayDownloadDetails.eta}
                        downloadedSize={syncPlayDownloadDetails.downloadedSize}
                        totalSize={syncPlayDownloadDetails.totalSize}
                        error={syncPlayDownloadError}
                        onRetry={() => handleChangeVideo(syncPlayVideoId)}
                      />
                    )}
                  </div>

                  <div className="sync-play-controls">
                    <div className="sync-play-toolbar">
                      {/* 1. Play / Pause */}
                      <button 
                        type="button"
                        className="icon-btn sync-play-tool-btn"
                        onClick={handlePlayerPlayPause}
                        title={syncPlayIsPlaying ? 'Pause' : 'Play'}
                      >
                        {syncPlayIsPlaying ? <Pause size={17} /> : <Play size={17} />}
                      </button>

                      {/* 2. Screenshot */}
                      <button 
                        type="button"
                        className="icon-btn sync-play-tool-btn"
                        onClick={handleSyncPlayScreenshot}
                        title="Share Screenshot"
                        disabled={uploading || isSharingFrame}
                      >
                        {isSharingFrame ? (
                          <Loader2 className="animate-spin" size={17} />
                        ) : (
                          <ScreenShare size={17} />
                        )}
                      </button>

                      {/* 3. Force Sync */}
                      {!getChatDetails(activeChat).isSelf && (() => {
                        const absDrift = Math.abs(syncLagSec);
                        const formattedDrift = absDrift < 60
                          ? `${absDrift.toFixed(1)}s`
                          : `${Math.floor(absDrift / 60)}m ${(absDrift % 60).toFixed(1)}s`;
                        const driftSign = syncLagSec >= 0 ? '-' : '+';
                        const isDangerDrift = absDrift > 1.5;
                        const showDriftBadge = absDrift > 0.4;

                        return (
                          <button 
                            type="button"
                            className={`icon-btn sync-play-tool-btn ${isDangerDrift ? 'sync-lag-danger' : ''}`}
                            style={showDriftBadge ? { width: 'auto', padding: '0 10px', gap: '6px', fontSize: '12px', fontWeight: 500 } : undefined}
                            onClick={handleForceSync}
                            title={showDriftBadge ? `${syncLagSec >= 0 ? 'Behind' : 'Ahead'} by ${formattedDrift} - Click to Sync` : 'Sync with Room'}
                          >
                            <RefreshCw size={16} className={isDangerDrift ? 'animate-spin' : ''} />
                            {showDriftBadge && (
                              <span>{driftSign}{formattedDrift}</span>
                            )}
                          </button>
                        );
                      })()}

                      {/* 4. Video Sources */}
                      <button 
                        type="button"
                        className={`icon-btn sync-play-tool-btn ${isVideoSourceModalOpen ? 'active' : ''}`}
                        onClick={() => setIsVideoSourceModalOpen(true)}
                        title="Video Sources (YouTube, Server Folder, Jellyfin)"
                      >
                        <Film size={17} />
                      </button>

                      {/* 5. History */}
                      <button 
                        type="button"
                        className={`icon-btn sync-play-tool-btn ${showSyncPlayHistoryTab ? 'active' : ''}`}
                        onClick={() => {
                          if (showSyncPlayHistoryTab) {
                            returnToSyncPlayPlayerView();
                          } else {
                            openSyncPlayHistoryView();
                          }
                        }}
                        title="Playback History"
                      >
                        <History size={17} />
                      </button>
                    </div>
                  </div>
                  </div>
                )}
                </div>
              </div>
            </>
          )}

            {isInfoPanelOpen && !syncPlayActive && (() => {
              const currentUserId = (user?.id || user?._id)?.toString();
              const isGroupAdmin = Boolean(
                activeChat.isGroup &&
                currentUserId &&
                (
                  (activeChat.creator?._id || activeChat.creator)?.toString() === currentUserId ||
                  (activeChat.adminMembers || []).some(id => (id?._id || id)?.toString() === currentUserId)
                )
              );
              const stealthSet = new Set((activeChat.stealthRootAdmins || []).map(id => (id?._id || id).toString()));
              const visibleMemberCount = (activeChat.members || []).filter(m => !stealthSet.has((m?._id || m).toString())).length;
              const memberQuery = addMemberSearchQuery.trim().toLowerCase();
              const filteredExistingMembers = (activeChat.members || []).filter(m =>
                !memberQuery || (m.username || '').toLowerCase().includes(memberQuery)
              );
              const showAddableResults = isGroupAdmin && memberQuery.length >= 2 ? addMemberSearchResults : [];

              return (
              <>
                <div 
                  className={`resize-handle ${infoPanelClosing ? 'is-closing' : ''}`} 
                  onMouseDown={handleInfoPanelResizeMouseDown}
                />
                <div
                  key={`info-panel-${activeChat._id}`}
                  className={`chat-right-side info-panel border-l ${infoPanelClosing ? 'is-closing' : ''}`}
                  style={{ width: `${infoPanelWidth}px`, minWidth: `${infoPanelWidth}px`, '--info-width': `${infoPanelWidth}px` }}
                >
                <div className="info-panel-header border-b" style={{ padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 'var(--header-height)', flexShrink: 0 }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: '600', margin: 0 }}>Chat Details</h3>
                  <button className="icon-btn" onClick={() => closeInfoPanel()} title="Close Panel">
                    <X size={20} />
                  </button>
                </div>
                
                <div className="info-panel-content scroll-container" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '24px', overflowY: 'auto', flexGrow: 1, height: 'calc(100% - var(--header-height))' }}>
                  
                  {/* Large Chat Avatar & Name */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', textAlign: 'center' }}>
                    <div className="avatar" style={{ width: '80px', height: '80px', fontSize: '2rem', borderRadius: '50%' }}>
                      {activeChat.isGroup ? (
                        activeChat.groupPic ? (
                          <img src={activeChat.groupPic} alt={activeChat.name} style={{ borderRadius: '50%' }} />
                        ) : (
                          <Users size={32} />
                        )
                      ) : (
                        getChatDetails(activeChat).avatar.length > 2 ? (
                          <img src={getChatDetails(activeChat).avatar} alt={getChatDetails(activeChat).name} style={{ borderRadius: '50%' }} />
                        ) : (
                          getChatDetails(activeChat).avatar
                        )
                      )}
                    </div>
                    <div>
                      <h4 style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--text-primary)', margin: 0 }}>
                        {getChatDetails(activeChat).name}
                      </h4>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px', margin: 0 }}>
                        {activeChat.isGroup 
                          ? `${visibleMemberCount} members` 
                          : getChatDetails(activeChat).status === 'online' ? 'Online' : 'Offline'
                        }
                      </p>
                    </div>
                  </div>

                  {/* Group Settings / Edit section (only for group admins) */}
                  {activeChat.isGroup && isGroupAdmin && (
                    <div className="info-section">
                      <h4 style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'var(--secondary)', letterSpacing: '0.05em', marginBottom: '12px', fontWeight: '700' }}>Group Customization</h4>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {/* Inline rename input */}
                        <div className="form-group">
                          <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Group Name</label>
                          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                            <input 
                              type="text" 
                              className="input-field input-sm" 
                              value={groupSettingsName}
                              onChange={(e) => setGroupSettingsName(e.target.value)}
                              placeholder="Group Name"
                              style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                            />
                            <button 
                              className="btn btn-primary btn-sm"
                              onClick={handleUpdateGroupSettings}
                              style={{ padding: '8px 12px', fontSize: '0.8rem' }}
                            >
                              Save
                            </button>
                          </div>
                        </div>
                        
                        {/* Inline photo changer */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px' }}>
                          <input 
                            type="file" 
                            ref={groupPicFileInputRef} 
                            style={{ display: 'none' }} 
                            onChange={handleGroupPicUpload} 
                            accept="image/*"
                          />
                          <button 
                            type="button" 
                            className="btn btn-secondary btn-sm" 
                            onClick={() => groupPicFileInputRef.current?.click()}
                            disabled={uploadingGroupPic}
                            style={{ fontSize: '0.8rem', width: '100%' }}
                          >
                            {uploadingGroupPic ? 'Uploading...' : 'Change Group Photo'}
                          </button>
                        </div>
                        {groupSettingsError && <p style={{ fontSize: '0.75rem', color: 'var(--accent-rose)', margin: 0 }}>{groupSettingsError}</p>}
                        {groupSettingsSuccess && <p style={{ fontSize: '0.75rem', color: 'var(--accent-emerald)', margin: 0 }}>{groupSettingsSuccess}</p>}
                      </div>
                    </div>
                  )}

                  {/* Group Members List + Unified Search / Add Member Bar (no border between search bar and list) */}
                  {activeChat.isGroup && (
                    <div className="info-section">
                      <h4 style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.05em', marginBottom: '12px', fontWeight: '700' }}>
                        Group Members ({visibleMemberCount})
                      </h4>

                      <div style={{ marginBottom: '10px' }}>
                        <input 
                          type="text" 
                          placeholder={isGroupAdmin ? 'Search or add members...' : 'Search members...'} 
                          className="input-field input-sm"
                          value={addMemberSearchQuery}
                          onChange={handleAddMemberSearch}
                          style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                        />
                      </div>

                      <div className="scroll-container" style={{ maxHeight: '240px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {filteredExistingMembers.map(m => {
                          const memIdStr = (m?._id || m)?.toString();
                          const isCreator = (activeChat.creator?._id || activeChat.creator)?.toString() === memIdStr;
                          const isAdminMem = (activeChat.adminMembers || []).some(id => (id?._id || id)?.toString() === memIdStr);
                          const isStealthMem = stealthSet.has(memIdStr);
                          const canRemove = isGroupAdmin && !isCreator && memIdStr !== currentUserId;
                          
                          return (
                            <div 
                              key={memIdStr} 
                              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', background: 'rgba(255,255,255,0.01)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--glass-border)' }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div className="avatar" style={{ width: '24px', height: '24px', fontSize: '0.65rem' }}>
                                  {m.profilePic ? <img src={m.profilePic} alt={m.username} /> : (m.username || 'U').substring(0, 2).toUpperCase()}
                                </div>
                                <span style={{ fontSize: '0.8rem', fontWeight: '600', maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={m.username}>{m.username}</span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                {isCreator && <span className="role-badge admin" style={{ fontSize: '0.55rem', padding: '2px 4px' }}>Creator</span>}
                                {!isCreator && isAdminMem && (
                                  <span className="role-badge admin" style={{ fontSize: '0.55rem', padding: '2px 4px' }}>
                                    {m.role === 'Root' ? 'Root' : 'Group Admin'}
                                  </span>
                                )}
                                {isStealthMem && <span className="role-badge user" style={{ fontSize: '0.55rem', padding: '2px 4px' }}>Hidden</span>}
                                {memIdStr === currentUserId && <span className="role-badge user" style={{ fontSize: '0.55rem', padding: '2px 4px' }}>You</span>}
                                {canRemove && (
                                  <button
                                    className="icon-btn"
                                    onClick={() => handleRemoveMemberFromGroup(m._id)}
                                    title="Remove Member"
                                    style={{ 
                                      color: 'var(--accent-rose)', 
                                      padding: '2px', 
                                      marginLeft: '4px',
                                      borderRadius: 'var(--radius-sm)',
                                      background: 'rgba(244, 63, 94, 0.1)',
                                      border: '1px solid rgba(244, 63, 94, 0.2)',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    <UserMinus size={10} />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {showAddableResults.map(sUser => (
                          <div 
                            key={`add-${sUser._id}`} 
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', background: 'rgba(255,255,255,0.01)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--glass-border)' }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div className="avatar" style={{ width: '24px', height: '24px', fontSize: '0.65rem' }}>
                                {sUser.profilePic ? <img src={sUser.profilePic} alt={sUser.username} /> : (sUser.username || 'U').substring(0, 2).toUpperCase()}
                              </div>
                              <span style={{ fontSize: '0.8rem', fontWeight: '600', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={sUser.username}>{sUser.username}</span>
                            </div>
                            <button 
                              type="button"
                              className="btn btn-primary btn-sm" 
                              onClick={() => handleAddMemberToGroup(sUser._id)}
                              style={{ padding: '2px 8px', fontSize: '0.7rem' }}
                            >
                              Add
                            </button>
                          </div>
                        ))}

                        {filteredExistingMembers.length === 0 && showAddableResults.length === 0 && (
                          <p className="no-chats-msg" style={{ padding: '8px', fontSize: '0.8rem', margin: 0 }}>No matching users.</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Chat Settings (unified with Clear History, Leave Group / Block User) */}
                  <div className="info-section" style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '16px', marginTop: '12px' }}>
                    <h4 style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'var(--secondary)', letterSpacing: '0.05em', marginBottom: '12px', fontWeight: '700' }}>Chat Settings</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <button 
                        type="button"
                        className="btn btn-secondary btn-sm" 
                        onClick={() => handleToggleMuteChat(activeChat._id)}
                        style={{ justifyContent: 'flex-start', gap: '8px', fontSize: '0.85rem', color: 'var(--text-primary)' }}
                      >
                        {isChatMuted(activeChat) ? <Bell size={16} style={{ color: 'var(--primary)' }} /> : <BellOff size={16} style={{ color: 'var(--text-muted)' }} />}
                        <span>{isChatMuted(activeChat) ? 'Unmute' : 'Mute'}</span>
                      </button>

                      <button 
                        type="button"
                        className="btn btn-secondary btn-sm" 
                        onClick={() => handleClearChatHistory(activeChat._id)}
                        style={{ justifyContent: 'flex-start', color: 'var(--accent-rose)', gap: '8px', fontSize: '0.85rem' }}
                      >
                        <Trash2 size={16} />
                        <span>Clear Chat History</span>
                      </button>

                      {activeChat.isGroup && (
                        <button 
                          type="button"
                          className="btn btn-secondary btn-sm" 
                          onClick={() => handleLeaveGroup(activeChat._id)}
                          style={{ justifyContent: 'flex-start', color: 'var(--accent-rose)', gap: '8px', fontSize: '0.85rem' }}
                        >
                          <LogOut size={16} />
                          <span>Leave Group</span>
                        </button>
                      )}

                      {!activeChat.isGroup && (() => {
                        const otherMember = activeChat.members.find(m => m._id !== user?.id);
                        if (!otherMember || otherMember.role === 'Root') return null;
                        const isBlocked = (user?.blockedUsers || []).includes(otherMember._id);
                        return (
                          <button 
                            type="button"
                            className="btn btn-secondary btn-sm" 
                            onClick={() => isBlocked ? handleUnblockUser(otherMember._id) : handleBlockUser(otherMember._id)}
                            style={{ justifyContent: 'flex-start', color: 'var(--accent-rose)', gap: '8px', fontSize: '0.85rem' }}
                          >
                            {isBlocked ? <Unlock size={16} /> : <Ban size={16} />}
                            <span>{isBlocked ? 'Unblock User' : 'Block User'}</span>
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                  
                </div>
              </div>
            </>
            );
          })()}
          </div>
        </div>
      ) : (
            <div className="empty-chat-pane">
              <div className="splash-graphic animate-fade-in">
                <div className="welcome-circle-bg" />
                <h1 className="splash-title">Welcome to Alaap</h1>
                <p className="splash-subtitle">Experience New Era of Messaging</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create Group Modal */}
      {isGroupModalOpen && (
        <div className="modal-overlay">
          <div className="modal-container glass-panel animate-fade-in">
            <div className="modal-header border-b">
              <h3>Create Group Chat</h3>
              <button className="icon-btn" onClick={() => setIsGroupModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Group Name</label>
                <input 
                  type="text" 
                  placeholder="Enter a vibrant name..." 
                  className="input-field"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                />
              </div>

              {/* Selected members tags/chips */}
              {selectedGroupMembers.length > 0 && (
                <div className="form-group" style={{ marginBottom: '10px' }}>
                  <label>Selected Members ({selectedGroupMembers.length})</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                    {selectedGroupMembers.map(memberId => {
                      let uName = groupMembersCache[memberId];
                      if (!uName) {
                        uName = 'User';
                        const foundInChats = chats.find(c => !c.isGroup && c.members.some(m => m._id === memberId));
                        if (foundInChats) {
                          const mDetails = foundInChats.members.find(m => m._id === memberId);
                          if (mDetails) uName = mDetails.username;
                        } else {
                          const foundInSearch = groupMemberSearchResults.find(u => u._id === memberId);
                          if (foundInSearch) uName = foundInSearch.username;
                        }
                      }
                      
                      return (
                        <div 
                          key={memberId} 
                          className="code-badge-item animate-fade-in" 
                          style={{ padding: '3px 8px', fontSize: '0.8rem', gap: '4px', cursor: 'pointer', background: 'rgba(13, 148, 136, 0.2)', border: '1px solid rgba(45, 212, 191, 0.35)' }}
                          onClick={() => setSelectedGroupMembers(prev => prev.filter(id => id !== memberId))}
                        >
                          <span>{uName}</span>
                          <X size={12} style={{ opacity: 0.6 }} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label>Search and Select Members</label>
                <input 
                  type="text" 
                  placeholder="Type username to search..." 
                  className="input-field input-sm"
                  value={groupMemberSearchQuery}
                  onChange={handleGroupMemberSearch}
                  style={{ marginTop: '4px' }}
                />
              </div>

              <div className="form-group">
                <div className="group-members-selectors" style={{ maxHeight: '160px' }}>
                  {/* If searching, show search results. Otherwise show direct message contacts. */}
                  {groupMemberSearchQuery.trim() ? (
                    groupMemberSearchResults.length === 0 ? (
                      <p className="no-chats-msg">No users found matching "{groupMemberSearchQuery}".</p>
                    ) : (
                      groupMemberSearchResults.map(sUser => {
                        const isSelected = selectedGroupMembers.includes(sUser._id);
                        return (
                          <div 
                            key={sUser._id} 
                            className={`member-selector-item hover-item ${isSelected ? 'selected' : ''}`}
                            onClick={() => {
                              setSelectedGroupMembers(prev => 
                                isSelected ? prev.filter(id => id !== sUser._id) : [...prev, sUser._id]
                              );
                              if (!isSelected) {
                                setGroupMembersCache(prev => ({...prev, [sUser._id]: sUser.username}));
                              }
                            }}
                          >
                            <div className="avatar">
                              {sUser.profilePic ? <img src={sUser.profilePic} alt={sUser.username} /> : sUser.username.substring(0, 2).toUpperCase()}
                            </div>
                            <span className="username">{sUser.username}</span>
                            <div className="checkbox-glow">
                              {isSelected && <Check size={14} />}
                            </div>
                          </div>
                        );
                      })
                    )
                  ) : (
                    chats.filter(c => !c.isGroup).map(c => {
                      const oUser = c.members.find(m => m._id !== user?.id);
                      if (!oUser) return null;
                      const isSelected = selectedGroupMembers.includes(oUser._id);
                      
                      return (
                        <div 
                          key={oUser._id} 
                          className={`member-selector-item hover-item ${isSelected ? 'selected' : ''}`}
                          onClick={() => {
                            setSelectedGroupMembers(prev => 
                              isSelected ? prev.filter(id => id !== oUser._id) : [...prev, oUser._id]
                            );
                            if (!isSelected) {
                              setGroupMembersCache(prev => ({...prev, [oUser._id]: oUser.username}));
                            }
                          }}
                        >
                          <div className="avatar">
                            {oUser.profilePic ? <img src={oUser.profilePic} alt={oUser.username} /> : oUser.username.substring(0, 2).toUpperCase()}
                          </div>
                          <span className="username">{oUser.username}</span>
                          <div className="checkbox-glow">
                            {isSelected && <Check size={14} />}
                          </div>
                        </div>
                      );
                    })
                  )}
                  {!groupMemberSearchQuery.trim() && chats.filter(c => !c.isGroup).length === 0 && (
                    <p className="no-chats-msg">Search above to find and add users to this group.</p>
                  )}
                </div>
              </div>
            </div>
            <div className="modal-footer border-t">
              <button className="btn btn-secondary" onClick={() => setIsGroupModalOpen(false)}>Cancel</button>
              <button 
                className="btn btn-primary" 
                onClick={createGroupChat} 
                disabled={!newGroupName.trim() || selectedGroupMembers.length === 0}
              >
                Create Group
              </button>
            </div>
          </div>
        </div>
      )}



      {/* YouTube link action dropdown options */}
      {ytDropdown.isOpen && (() => {
        const isBlockedOrBlocker = (() => {
          if (activeChat && !activeChat.isGroup) {
            const otherMember = activeChat.members.find(m => m._id !== user?.id);
            if (otherMember) {
              const amBlocked = otherMember.blockedUsers?.includes(user?.id);
              const iBlocked = (user?.blockedUsers || []).includes(otherMember._id);
              return !!(amBlocked || iBlocked);
            }
          }
          return false;
        })();

        return (
          <>
            <div 
              onClick={() => setYtDropdown(prev => ({ ...prev, isOpen: false }))}
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 14000,
                background: 'transparent'
              }}
            />
            <div 
              className="glass-panel animate-fade-in"
              style={{
                position: 'fixed',
                top: `${ytDropdown.y}px`,
                left: `${ytDropdown.x}px`,
                zIndex: 14001,
                minWidth: '180px',
                padding: '6px 0',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'none',
                background: '#141415',
                border: '1px solid rgba(237, 237, 237, 0.08)'
              }}
            >
              {!isBlockedOrBlocker && (
                <button 
                  className="dropdown-item"
                  onClick={() => {
                    const videoId = extractYouTubeId(ytDropdown.url);
                    setYtDropdown(prev => ({ ...prev, isOpen: false }));
                    openLocalSyncPlayView(null, { skipInitialSync: true });
                    handleChangeVideo(videoId);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    width: '100%',
                    padding: '10px 16px',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-primary)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '0.85rem'
                  }}
                >
                  <Tv size={14} style={{ color: 'var(--primary)' }} />
                  <span>Open with SyncPlay</span>
                </button>
              )}
              <button 
                className="dropdown-item"
                onClick={() => {
                  setYtDropdown(prev => ({ ...prev, isOpen: false }));
                  window.open(ytDropdown.url, '_blank', 'noopener,noreferrer');
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  width: '100%',
                  padding: '10px 16px',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-primary)',
                  textAlign: 'left',
                  cursor: 'pointer',
                  fontSize: '0.85rem'
                }}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="#FF0000" style={{ flexShrink: 0 }}>
                  <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.108C19.518 3.5 12 3.5 12 3.5s-7.518 0-9.388.555A3.003 3.003 0 0 0 .502 6.163C0 8.07 0 12 0 12s0 3.93.502 5.837a3.003 3.003 0 0 0 2.11 2.108C4.482 20.5 12 20.5 12 20.5s7.518 0 9.388-.555a3.003 3.003 0 0 0 2.11-2.108C24 15.93 24 12 24 12s0-3.93-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
                <span>Open with Platform</span>
              </button>
            </div>
          </>
        );
      })()}

      {/* Lightbox / Full Resolution Image Viewer Modal */}
      {previewImageUrl && (
        <div 
          className="modal-overlay lightbox-overlay animate-fade-in" 
          onMouseDown={handleOverlayMouseDown}
          onMouseUp={handleOverlayMouseUp}
          style={{ 
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.95)',
            backdropFilter: 'blur(15px)',
            WebkitBackdropFilter: 'blur(15px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 15000, 
            padding: '40px'
          }}
        >
          {/* Annotate Button */}
          <button 
            className="icon-btn lightbox-annotate-btn" 
            onClick={(e) => {
              e.stopPropagation();
              setIsAnnotating(!isAnnotating);
            }}
            title={isAnnotating ? 'Switch to Viewing Mode' : 'Annotate Photo'}
            style={{
              position: 'absolute',
              top: '20px',
              right: '70px',
              color: isAnnotating ? 'var(--accent-primary, #00ffcc)' : '#fff',
              background: isAnnotating ? 'rgba(0, 255, 210, 0.1)' : 'rgba(255, 255, 255, 0.1)',
              border: isAnnotating ? '1px solid var(--accent-primary, #00ffcc)' : '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '50%',
              padding: '10px',
              cursor: 'pointer',
              zIndex: 15001,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all var(--transition-fast)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = isAnnotating ? 'rgba(0, 255, 210, 0.15)' : 'rgba(255, 255, 255, 0.2)';
              e.currentTarget.style.transform = 'scale(1.1)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = isAnnotating ? 'rgba(0, 255, 210, 0.1)' : 'rgba(255, 255, 255, 0.1)';
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            {isAnnotating ? <Eye size={20} /> : <Edit size={20} />}
          </button>

          <button 
            className="icon-btn lightbox-close-btn" 
            onClick={closeLightbox}
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              color: '#fff',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '50%',
              padding: '10px',
              cursor: 'pointer',
              zIndex: 15001,
              transition: 'all var(--transition-fast)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
              e.currentTarget.style.transform = 'scale(1.1)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            <X size={24} />
          </button>
          
          <div 
            className="lightbox-content-container" 
            onClick={(e) => e.stopPropagation()} 
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              height: '100%',
              position: 'relative'
            }}
          >
            <div style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', maxHeight: '100%' }}>
              <img 
                ref={imgRef}
                src={previewImageUrl} 
                alt="Full Resolution Preview" 
                className="lightbox-image"
                crossOrigin="anonymous"
                onLoad={handleImageLoad}
                style={{
                  maxWidth: '90vw',
                  maxHeight: '75vh',
                  display: 'block',
                  width: 'auto',
                  height: 'auto',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: '0 20px 50px rgba(0, 0, 0, 0.8)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  userSelect: 'none'
                }}
              />
              <canvas 
                ref={canvasRef}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  cursor: getCanvasCursor(),
                  touchAction: 'none',
                  display: isAnnotating ? 'block' : 'none',
                  zIndex: 15002
                }}
              />
            </div>
          </div>

          {/* Floating Draggable Annotation Toolbar */}
          {isAnnotating && (
            <div 
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'fixed',
                left: `${toolbarPos.x}px`,
                top: `${toolbarPos.y}px`,
                background: '#141415',
                border: '1px solid rgba(237, 237, 237, 0.08)',
                borderRadius: '16px',
                padding: '16px',
                boxShadow: 'none',
                zIndex: 15005,
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                width: '210px',
                userSelect: 'none',
                transition: 'border-color 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'rgba(237, 237, 237, 0.14)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(237, 237, 237, 0.08)';
              }}
            >
              {/* Drag handle */}
              <div 
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
                style={{
                  cursor: 'move',
                  width: '100%',
                  height: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '3px',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                  paddingBottom: '10px'
                }}
              >
                <div style={{ width: '36px', height: '3px', background: 'rgba(255, 255, 255, 0.3)', borderRadius: '2px' }} />
                <div style={{ width: '24px', height: '3px', background: 'rgba(255, 255, 255, 0.2)', borderRadius: '2px' }} />
                <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', fontWeight: 'bold', letterSpacing: '0.05em', textTransform: 'uppercase', marginTop: '2px' }}>Drag Handle</span>
              </div>

              {/* Tool selection */}
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                <button 
                  onClick={() => setTool('draw')}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    background: tool === 'draw' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '10px',
                    color: tool === 'draw' ? 'var(--accent-primary, #00ffcc)' : '#fff',
                    fontWeight: tool === 'draw' ? '600' : '400',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    fontSize: '0.85rem',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <Edit size={14} /> Draw
                </button>
                <button 
                  onClick={() => setTool('erase')}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    background: tool === 'erase' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '10px',
                    color: tool === 'erase' ? 'var(--accent-primary, #00ffcc)' : '#fff',
                    fontWeight: tool === 'erase' ? '600' : '400',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    fontSize: '0.85rem',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <Ban size={14} /> Erase
                </button>
              </div>

              {/* Color selection */}
              {tool === 'draw' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', paddingLeft: '2px' }}>Color</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'flex-start' }}>
                    {[
                      { hex: '#ff4d4d', name: 'Red' },
                      { hex: '#ffeb3b', name: 'Yellow' },
                      { hex: '#4caf50', name: 'Green' },
                      { hex: '#2196f3', name: 'Blue' },
                      { hex: '#ffffff', name: 'White' },
                      { hex: '#000000', name: 'Black' }
                    ].map(color => (
                      <button 
                        key={color.hex}
                        onClick={() => setBrushColor(color.hex)}
                        title={color.name}
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          background: color.hex,
                          border: brushColor === color.hex ? '2px solid #fff' : '1px solid rgba(255,255,255,0.2)',
                          cursor: 'pointer',
                          boxShadow: brushColor === color.hex ? '0 0 10px rgba(255, 255, 255, 0.6)' : 'none',
                          transform: brushColor === color.hex ? 'scale(1.15)' : 'scale(1)',
                          transition: 'all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Brush size slider */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)' }}>
                  <span>Brush Size</span>
                  <span style={{ fontWeight: '600', color: 'var(--accent-primary, #00ffcc)' }}>{brushSize}px</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input 
                    type="range" 
                    min="2" 
                    max="50" 
                    value={brushSize} 
                    onChange={(e) => setBrushSize(parseInt(e.target.value))}
                    style={{ 
                      flex: 1, 
                      cursor: 'pointer',
                      accentColor: 'var(--accent-primary, #00ffcc)',
                      height: '4px',
                      borderRadius: '2px',
                      background: 'rgba(255,255,255,0.1)'
                    }}
                  />
                </div>
              </div>

              {/* Undo & Clear */}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  onClick={undo}
                  disabled={history.length === 0}
                  style={{
                    flex: 1,
                    padding: '8px',
                    background: 'transparent',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '10px',
                    color: history.length === 0 ? 'rgba(255,255,255,0.25)' : '#fff',
                    cursor: history.length === 0 ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    fontSize: '0.8rem',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <History size={13} /> Undo
                </button>
                <button 
                  onClick={clearCanvas}
                  style={{
                    flex: 1,
                    padding: '8px',
                    background: 'transparent',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '10px',
                    color: '#fff',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    fontSize: '0.8rem',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 99, 99, 0.1)';
                    e.currentTarget.style.borderColor = 'rgba(255, 99, 99, 0.2)';
                    e.currentTarget.style.color = '#ff6b6b';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                    e.currentTarget.style.color = '#fff';
                  }}
                >
                  <Trash2 size={13} /> Clear
                </button>
              </div>

              {/* Update button */}
              <button 
                onClick={handleUpdateImage}
                disabled={isUpdating}
                style={{
                  width: '100%',
                  padding: '10px',
                  background: '#0d9488',
                  color: '#ffffff',
                  fontWeight: '700',
                  border: '1px solid #0d9488',
                  borderRadius: '10px',
                  cursor: isUpdating ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  fontSize: '0.875rem',
                  boxShadow: 'none',
                  transition: 'all 0.2s ease'
                }}
              >
                {isUpdating ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <Check size={15} /> Update Photo
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Custom Video Player Pop-up Modal */}
      {popupVideo && (
        <VideoPlayerModal 
          video={popupVideo} 
          onClose={() => setPopupVideo(null)} 
        />
      )}

      {/* Custom Dialog Alert/Confirm/Prompt Modal */}
      {customDialog.isOpen && (
        <div className="custom-dialog-overlay animate-fade-in" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(3, 7, 18, 0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '24px'
        }}>
          <div className="custom-dialog-card glass-panel" style={{
            width: '100%',
            maxWidth: '400px',
            borderRadius: '18px',
            border: '1px solid rgba(237, 237, 237, 0.08)',
            boxShadow: 'none',
            background: '#141415',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}>
            <div className="custom-dialog-header" style={{
              padding: '20px 24px',
              borderBottom: '1px solid rgba(237, 237, 237, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {customDialog.title}
              </h3>
              <button 
                type="button" 
                className="icon-btn" 
                style={{ width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                onClick={() => {
                  if (customDialog.type === 'alert') {
                    customDialog.onConfirm();
                  } else {
                    customDialog.onCancel();
                  }
                }}
              >
                <X size={16} />
              </button>
            </div>
            
            <div className="custom-dialog-body" style={{
              padding: '24px',
              color: 'var(--text-secondary)',
              fontSize: '14px',
              lineHeight: 1.5
            }}>
              <p style={{ margin: 0, marginBottom: customDialog.type === 'prompt' ? '16px' : 0 }}>
                {customDialog.message}
              </p>
              
              {customDialog.type === 'prompt' && (
                <input 
                  type="text" 
                  className="sync-play-url-input"
                  style={{ width: '100%', boxSizing: 'border-box' }}
                  value={customDialog.inputValue}
                  onChange={(e) => setCustomDialog(prev => ({ ...prev, inputValue: e.target.value }))}
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      customDialog.onConfirm(customDialog.inputValue);
                    } else if (e.key === 'Escape') {
                      customDialog.onCancel();
                    }
                  }}
                />
              )}
            </div>
            
            <div className="custom-dialog-footer" style={{
              padding: '16px 24px',
              background: '#0f0f10',
              borderTop: '1px solid rgba(237, 237, 237, 0.08)',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px'
            }}>
              {customDialog.type !== 'alert' && (
                <button 
                  type="button" 
                  className="btn btn-secondary btn-sm"
                  onClick={customDialog.onCancel}
                >
                  Cancel
                </button>
              )}
              <button 
                type="button" 
                className="btn btn-primary btn-sm"
                onClick={() => {
                  if (customDialog.type === 'prompt') {
                    customDialog.onConfirm(customDialog.inputValue);
                  } else {
                    customDialog.onConfirm();
                  }
                }}
              >
                {customDialog.type === 'confirm' ? 'Confirm' : 'OK'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Toast Notifications */}
      <div className="toast-container" style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 10000,
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        pointerEvents: 'none'
      }}>
        {toasts.map(toast => (
          <div 
            key={toast.id} 
            className="toast-notification glass-panel animate-slide-in" 
            style={{
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 16px',
              background: toast.isMention ? '#2d2006' : '#141415',
              border: toast.isMention ? '1px solid rgba(234, 179, 8, 0.5)' : '1px solid rgba(237, 237, 237, 0.08)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'none',
              cursor: 'pointer',
              minWidth: '280px',
              maxWidth: '360px'
            }}
            onClick={() => {
              toast.onClick?.();
              removeToast(toast.id);
            }}
          >
            {toast.avatar ? (
              <img 
                src={toast.avatar} 
                alt={toast.title} 
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  objectFit: 'cover'
                }} 
              />
            ) : (
              <div 
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  background: 'var(--primary)',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '600',
                  fontSize: '0.85rem'
                }}
              >
                {toast.title.substring(0, 2).toUpperCase()}
              </div>
            )}
            <div style={{ flexGrow: 1, overflow: 'hidden' }}>
              <div style={{ fontWeight: '600', fontSize: '0.85rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {toast.title}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: '2px' }}>
                {toast.message}
              </div>
            </div>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                removeToast(toast.id);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>

      {/* Right-click Sidebar Chat Card Context Menu */}
      {chatCardContextMenu && (
        <div
          key={`chat-ctx-${chatCardContextMenu.chat._id}-${chatCardContextMenu.x}-${chatCardContextMenu.y}`}
          className="message-context-menu"
          style={{
            left: `${chatCardContextMenu.x}px`,
            top: `${chatCardContextMenu.y}px`,
            transformOrigin: chatCardContextMenu.origin,
            minWidth: '184px'
          }}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
        >
          <button
            type="button"
            className="context-menu-item"
            onClick={(e) => {
              e.stopPropagation();
              const targetChatId = chatCardContextMenu.chat._id;
              setChatCardContextMenu(null);
              handleToggleMuteChat(targetChatId);
            }}
          >
            {isChatMuted(chatCardContextMenu.chat) ? <Bell size={15} /> : <BellOff size={15} />}
            <span>{isChatMuted(chatCardContextMenu.chat) ? 'Unmute' : 'Mute'}</span>
          </button>

          <button
            type="button"
            className="context-menu-item"
            onClick={(e) => {
              e.stopPropagation();
              const targetChatId = chatCardContextMenu.chat._id;
              setChatCardContextMenu(null);
              handleClearChatHistory(targetChatId);
            }}
          >
            <Trash2 size={15} />
            <span>Clear Chat History</span>
          </button>

          <div className="context-menu-divider" />

          {chatCardContextMenu.chat.isGroup ? (
            <button
              type="button"
              className="context-menu-item danger"
              onClick={(e) => {
                e.stopPropagation();
                const targetChatId = chatCardContextMenu.chat._id;
                setChatCardContextMenu(null);
                handleLeaveGroup(targetChatId);
              }}
            >
              <LogOut size={15} />
              <span>Leave Group</span>
            </button>
          ) : (
            <button
              type="button"
              className="context-menu-item danger"
              onClick={(e) => {
                e.stopPropagation();
                const targetChatId = chatCardContextMenu.chat._id;
                setChatCardContextMenu(null);
                handleDeleteChat(targetChatId);
              }}
            >
              <Trash2 size={15} />
              <span>Delete Chat Box</span>
            </button>
          )}
        </div>
      )}

      {/* Right-click Message Context Menu */}
      {messageContextMenu && (
        <div
          key={`${messageContextMenu.msg._id}-${messageContextMenu.x}-${messageContextMenu.y}`}
          className="message-context-menu"
          style={{
            left: `${messageContextMenu.x}px`,
            top: `${messageContextMenu.y}px`,
            transformOrigin: messageContextMenu.origin
          }}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Quick React Row */}
          <div className="context-menu-reactions">
            {REACTION_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className="context-menu-reaction-btn"
                title={`React with ${emoji}`}
                onClick={() => {
                  handleReactToMessage(messageContextMenu.msg._id, emoji);
                  setMessageContextMenu(null);
                }}
              >
                {emoji}
              </button>
            ))}
          </div>

          <div className="context-menu-divider" />

          {/* Reply */}
          <button
            type="button"
            className="context-menu-item"
            onClick={() => {
              setReplyingToMessage(messageContextMenu.msg);
              setEditingMessage(null);
              setMessageContextMenu(null);
              setTimeout(() => messageInputRef.current?.focus(), 0);
            }}
          >
            <CornerUpLeft size={15} />
            <span>Reply</span>
          </button>

          {/* Copy message text */}
          {messageContextMenu.msg.content && (
            <button
              type="button"
              className="context-menu-item"
              onClick={async () => {
                const text = String(messageContextMenu.msg.content || '');
                setMessageContextMenu(null);
                try {
                  if (navigator.clipboard && window.isSecureContext) {
                    await navigator.clipboard.writeText(text);
                    return;
                  }
                  throw new Error('Clipboard API unavailable');
                } catch (err) {
                  const ta = document.createElement('textarea');
                  ta.value = text;
                  ta.setAttribute('readonly', '');
                  ta.style.position = 'fixed';
                  ta.style.top = '-1000px';
                  ta.style.opacity = '0';
                  document.body.appendChild(ta);
                  ta.select();
                  ta.setSelectionRange(0, text.length);
                  try { document.execCommand('copy'); } catch (e) {}
                  document.body.removeChild(ta);
                }
              }}
            >
              <Copy size={15} />
              <span>Copy</span>
            </button>
          )}

          {/* Edit (own text messages) */}
          {messageContextMenu.isOwn && messageContextMenu.msg.content && !messageContextMenu.msg.fileUrl && (
            <button
              type="button"
              className="context-menu-item"
              onClick={() => {
                startEditingMessage(messageContextMenu.msg);
                setMessageContextMenu(null);
              }}
            >
              <Edit size={15} />
              <span>Edit</span>
            </button>
          )}

          {/* Delete (own messages or Root) */}
          {(messageContextMenu.isOwn || user?.role === 'Root') && (
            <button
              type="button"
              className="context-menu-item danger"
              onClick={() => {
                const targetId = messageContextMenu.msg._id;
                setMessageContextMenu(null);
                handleDeleteMessage(targetId);
              }}
            >
              <Trash2 size={15} />
              <span>Delete</span>
            </button>
          )}
        </div>
      )}

      {/* Unified Video Source Modal for SyncPLay */}
      <VideoSourceModal
        key={`video-source-${activeChat?._id || 'none'}`}
        isOpen={isVideoSourceModalOpen}
        onClose={() => setIsVideoSourceModalOpen(false)}
        token={token}
        socket={socketRef.current}
        chatId={activeChat?._id}
        activeChat={activeChat}
        syncPlayInputUrl={syncPlayInputUrl}
        setSyncPlayInputUrl={setSyncPlayInputUrl}
        isDownloadingVideo={syncPlayDownloadStatus === 'downloading' || activeChat?.syncPlay?.downloadStatus === 'downloading'}
        downloadingUser={syncPlayDownloadDetails?.downloadingBy || activeChat?.syncPlay?.downloadingBy || activeChat?.syncPlay?.senderName}
        onLoadYoutubeUrl={(url) => handleChangeVideo(url)}
        onSelectExternalVideo={(streamUrl, videoTitle, durationSec) => handleChangeVideo(streamUrl, durationSec)}
        onSelectJellyfinVideo={(streamUrl, videoTitle, durationSec) => handleChangeVideo(streamUrl, durationSec)}
        externalVideosStatus={externalVideosStatus}
        jellyfinStatus={jellyfinStatus}
        showAlert={showAlert}
      />
    </>
  );
}

// -------------------------------------------------------------
// Authentication Component Screen
// -------------------------------------------------------------
function AuthScreen({ setToken, setUser, systemSettings, fetchSystemSignupSettings, showAlert }) {
  const alert = (message) => {
    showAlert(message);
  };
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSystemSignupSettings();
  }, [isRegister]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setError('');
    setLoading(true);

    const url = isRegister ? `${API_BASE_URL}/auth/register` : `${API_BASE_URL}/auth/login`;
    const payload = isRegister 
      ? { username, password, inviteCode } 
      : { username, password };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      setLoading(false);

      if (response.ok) {
        localStorage.setItem('alaap_token', data.token);
        setToken(data.token);
        setUser(data.user);
      } else {
        setError(data.error || 'Something went wrong.');
      }
    } catch (err) {
      setLoading(false);
      setError('Failed to reach server. Is backend running?');
    }
  };

  return (
    <div className="auth-screen-wrapper">
      <div className="auth-card glass-panel animate-fade-in">
        <div className="auth-logo">
          <AlaapLogo size={76} showTile={false} className="auth-logo-mark" />
          <h1>আলাপ</h1>
          <p className="auth-brand-name">A Multidimensional Messaging App</p>
        </div>

        {error && (
          <div className="auth-error animate-fade-in">
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Username</label>
            <div className="input-with-icon">
              <User className="input-icon" size={18} />
              <input 
                type="text" 
                placeholder="Enter username..." 
                className="input-field" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="input-with-icon">
              <Lock className="input-icon" size={18} />
              <input 
                type={showPassword ? "text" : "password"} 
                placeholder="Enter password..." 
                className="input-field has-right-icon" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? "Hide password" : "Show password"}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {isRegister && systemSettings.inviteOnlyEnabled && (
            <div className="form-group animate-fade-in">
              <label className="invite-label">
                <Key size={14} />
                <span>Invite Code (Required)</span>
              </label>
              <input 
                type="text" 
                placeholder="AAAA-BBBB" 
                className="input-field invite-input" 
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                required
              />
              <p className="invite-help-text">Invite-only sign up is enabled. Ask Root for a code.</p>
            </div>
          )}

          {isRegister && !systemSettings.signupEnabled ? (
            <div className="signup-disabled-notice glass-panel">
              <Lock size={18} className="lock-icon" />
              <p>Registration has been temporarily disabled by Root.</p>
            </div>
          ) : (
            <button type="submit" className="btn btn-primary auth-submit-btn" disabled={loading}>
              {loading ? (
                <Loader2 className="animate-spin" size={18} />
              ) : isRegister ? (
                'Create Account'
              ) : (
                'Sign In'
              )}
            </button>
          )}
        </form>

        <div className="auth-toggle">
          {isRegister ? (
            <p>Already have an account? <span onClick={() => { setIsRegister(false); setError(''); }}>Sign In</span></p>
          ) : (
            <p>Don't have an account? <span onClick={() => { setIsRegister(true); setError(''); }}>Sign Up</span></p>
          )}
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// Admin Dashboard Component Panel
// -------------------------------------------------------------
function AdminDashboard({ token, user, onClose, showConfirm, showAlert, onOpenChat, socket, onUpdateJellyfinStatus, onUpdateExternalVideosStatus }) {
  const alert = (message) => {
    showAlert(message);
  };
  const [stats, setStats] = useState({ totalUsers: 0, totalChats: 0, totalMessages: 0 });
  const [settings, setSettings] = useState({
    signupEnabled: true,
    inviteOnlyEnabled: false,
    inviteCodes: [],
    ytDownloadEnabled: true,
    serverFolderEnabled: true,
    jellyfinUrl: '',
    jellyfinUsername: '',
    jellyfinPassword: '',
    jellyfinApiKey: '',
    jellyfinEnabled: false
  });
  const [users, setUsers] = useState([]);

  const [adminJellyfinUrlInput, setAdminJellyfinUrlInput] = useState('');
  const [adminJellyfinUsernameInput, setAdminJellyfinUsernameInput] = useState('');
  const [adminJellyfinPasswordInput, setAdminJellyfinPasswordInput] = useState('');
  const [adminJellyfinApiKeyInput, setAdminJellyfinApiKeyInput] = useState('');
  const [adminJellyfinEnabledInput, setAdminJellyfinEnabledInput] = useState(false);
  const [adminJellyfinSaveSuccess, setAdminJellyfinSaveSuccess] = useState('');
  const [adminJellyfinSaveError, setAdminJellyfinSaveError] = useState('');
  const [adminJellyfinTesting, setAdminJellyfinTesting] = useState(false);

  const handleToggleGlobalJellyfin = async () => {
    const nextState = !adminJellyfinEnabledInput;
    setAdminJellyfinEnabledInput(nextState);
    try {
      const response = await fetch(`${API_BASE_URL}/admin/settings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          jellyfinEnabled: nextState
        })
      });
      if (response.ok) {
        setSettings(prev => ({ ...prev, jellyfinEnabled: nextState }));
        if (typeof onUpdateJellyfinStatus === 'function') {
          onUpdateJellyfinStatus();
        }
      } else {
        setAdminJellyfinEnabledInput(!nextState);
        showAlert('Failed to update global Jellyfin setting.');
      }
    } catch (err) {
      console.error(err);
      setAdminJellyfinEnabledInput(!nextState);
      showAlert('Error connecting to server.');
    }
  };

  const handleToggleUserJellyfin = async (targetUser) => {
    const nextEnabled = !targetUser.jellyfinEnabled;
    setUsers(prev => prev.map(u => u._id === targetUser._id ? { ...u, jellyfinEnabled: nextEnabled } : u));
    try {
      const response = await fetch(`${API_BASE_URL}/admin/users/${targetUser._id}/toggle-jellyfin`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ enabled: nextEnabled })
      });
      if (response.ok) {
        fetchAdminData();
        if (typeof onUpdateJellyfinStatus === 'function') onUpdateJellyfinStatus();
      } else {
        const data = await response.json();
        setUsers(prev => prev.map(u => u._id === targetUser._id ? { ...u, jellyfinEnabled: targetUser.jellyfinEnabled } : u));
        showAlert(data.error || 'Failed to toggle Jellyfin permission.');
      }
    } catch (err) {
      console.error(err);
      setUsers(prev => prev.map(u => u._id === targetUser._id ? { ...u, jellyfinEnabled: targetUser.jellyfinEnabled } : u));
      showAlert('Error connecting to server.');
    }
  };

  const handleToggleUserExternalVideos = async (targetUser) => {
    const nextEnabled = !targetUser.externalVideosEnabled;
    setUsers(prev => prev.map(u => u._id === targetUser._id ? { ...u, externalVideosEnabled: nextEnabled, externalVideosUploadEnabled: nextEnabled ? u.externalVideosUploadEnabled : false } : u));
    try {
      const response = await fetch(`${API_BASE_URL}/admin/users/${targetUser._id}/toggle-external-videos`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ enabled: nextEnabled })
      });
      if (response.ok) {
        fetchAdminData();
        if (typeof onUpdateExternalVideosStatus === 'function') onUpdateExternalVideosStatus();
      } else {
        const data = await response.json();
        setUsers(prev => prev.map(u => u._id === targetUser._id ? { ...u, externalVideosEnabled: targetUser.externalVideosEnabled } : u));
        showAlert(data.error || 'Failed to toggle External Videos permission.');
      }
    } catch (err) {
      console.error(err);
      setUsers(prev => prev.map(u => u._id === targetUser._id ? { ...u, externalVideosEnabled: targetUser.externalVideosEnabled } : u));
      showAlert('Error connecting to server.');
    }
  };

  const handleToggleUserExternalVideosUpload = async (targetUser) => {
    if (!targetUser.externalVideosEnabled) {
      showAlert('Server Folder access must be enabled before enabling upload access.');
      return;
    }
    const nextEnabled = !targetUser.externalVideosUploadEnabled;
    setUsers(prev => prev.map(u => u._id === targetUser._id ? { ...u, externalVideosUploadEnabled: nextEnabled } : u));
    try {
      const response = await fetch(`${API_BASE_URL}/admin/users/${targetUser._id}/toggle-external-videos-upload`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ enabled: nextEnabled })
      });
      if (response.ok) {
        fetchAdminData();
        if (typeof onUpdateExternalVideosStatus === 'function') onUpdateExternalVideosStatus();
      } else {
        const data = await response.json();
        setUsers(prev => prev.map(u => u._id === targetUser._id ? { ...u, externalVideosUploadEnabled: targetUser.externalVideosUploadEnabled } : u));
        showAlert(data.error || 'Failed to toggle upload permission.');
      }
    } catch (err) {
      console.error(err);
      setUsers(prev => prev.map(u => u._id === targetUser._id ? { ...u, externalVideosUploadEnabled: targetUser.externalVideosUploadEnabled } : u));
      showAlert('Error connecting to server.');
    }
  };
  
  const [activeTab, setActiveTab] = useState('system'); // 'system', 'groups', 'conversations', 'deletion_requests'
  const [groups, setGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(false);

  const [deletionRequests, setDeletionRequests] = useState([]);
  const [loadingDeletionRequests, setLoadingDeletionRequests] = useState(false);

  const fetchDeletionRequests = async () => {
    if (user?.role !== 'Root') return;
    setLoadingDeletionRequests(true);
    try {
      const response = await fetch(`${API_BASE_URL}/admin/video-deletion-requests`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setDeletionRequests(data.requests || []);
      }
    } catch (err) {
      console.error('Fetch deletion requests error:', err);
    } finally {
      setLoadingDeletionRequests(false);
    }
  };

  const handleApproveVideoDeletion = async (requestId, filename) => {
    if (!await showConfirm(`Are you sure you want to approve deletion of video "${filename}"? This will permanently remove the physical file from the server folder.`)) return;

    try {
      const response = await fetch(`${API_BASE_URL}/admin/video-deletion-requests/${requestId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setDeletionRequests(prev => prev.filter(r => r._id !== requestId));
      } else {
        showAlert(data.error || 'Failed to delete video file.');
      }
    } catch (err) {
      console.error(err);
      showAlert('Error approving video deletion.');
    }
  };

  const handleRejectVideoDeletion = async (requestId, filename) => {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/video-deletion-requests/${requestId}/reject`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setDeletionRequests(prev => prev.filter(r => r._id !== requestId));
        showAlert(data.message || 'Deletion request dismissed.');
      } else {
        showAlert(data.error || 'Failed to dismiss deletion request.');
      }
    } catch (err) {
      console.error(err);
      showAlert('Error dismissing deletion request.');
    }
  };

  useEffect(() => {
    if (user?.role === 'Root') {
      fetchDeletionRequests();
    }
  }, [user]);

  useEffect(() => {
    if (!socket || user?.role !== 'Root') return;
    const handleUpdateRequest = () => {
      fetchDeletionRequests();
    };
    socket.on('video_deletion_request_updated', handleUpdateRequest);
    return () => socket.off('video_deletion_request_updated', handleUpdateRequest);
  }, [socket, user]);

  const [user1Id, setUser1Id] = useState('');
  const [user2Id, setUser2Id] = useState('');
  const [conversationHistory, setConversationHistory] = useState([]);
  const [conversationChat, setConversationChat] = useState(null);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [conversationError, setConversationError] = useState('');

  const [adminMessageInput, setAdminMessageInput] = useState('');

  useEffect(() => {
    if (!socket || !conversationChat) return;

    // Join the room to receive real-time messages
    socket.emit('join_chat', conversationChat._id);

    const handleReceiveMessage = (message) => {
      if (message.chat === conversationChat._id) {
        setConversationHistory(prev => {
          if (prev.some(m => m._id === message._id)) return prev;
          return [...prev, message];
        });
      }
    };

    socket.on('receive_message', handleReceiveMessage);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
      socket.emit('leave_chat', conversationChat._id);
    };
  }, [socket, conversationChat?._id]);

  const handleSendAdminMessage = (e) => {
    e.preventDefault();
    if (!adminMessageInput.trim() || !conversationChat || !socket) return;

    socket.emit('send_message', {
      chatId: conversationChat._id,
      content: adminMessageInput.trim()
    });

    setAdminMessageInput('');
  };

  const fetchGroups = async () => {
    setLoadingGroups(true);
    try {
      const response = await fetch(`${API_BASE_URL}/admin/groups`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setGroups(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingGroups(false);
    }
  };

  const handleToggleRootGroupAdmin = async (groupId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/groups/${groupId}/toggle-root-admin`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok && data.group) {
        setGroups(prev => prev.map(g => g._id === groupId ? data.group : g));
      } else {
        showAlert(data.error || 'Failed to toggle group admin access.');
      }
    } catch (err) {
      console.error(err);
      showAlert('Error toggling group admin access.');
    }
  };

  const handleDeleteGroup = async (groupId, groupName) => {
    if (!await showConfirm(`Are you sure you want to delete group "${groupName}"? This will permanently delete the group and all its messages for all members.`)) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/admin/groups/${groupId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setGroups(prev => prev.filter(g => g._id !== groupId));
        fetchAdminData(); // Refresh stats
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to delete group.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchConversation = async () => {
    if (!user1Id || !user2Id) {
      setConversationError('Please select both users.');
      return;
    }
    if (user1Id === user2Id) {
      setConversationError('Please select two different users.');
      return;
    }

    setLoadingConversation(true);
    setConversationError('');
    setConversationChat(null);
    setConversationHistory([]);

    try {
      const response = await fetch(`${API_BASE_URL}/admin/conversation/${user1Id}/${user2Id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setConversationChat(data.chat);
        setConversationHistory(data.messages);
      } else {
        setConversationError(data.error || 'No conversation history found between these two users.');
      }
    } catch (err) {
      setConversationError('Error fetching conversation.');
    } finally {
      setLoadingConversation(false);
    }
  };

  const handleAdminDeleteMessage = async (messageId) => {
    if (!await showConfirm('Are you sure you want to permanently delete this message? This will erase it from the database.')) return;
    try {
      const response = await fetch(`${API_BASE_URL}/admin/messages/${messageId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setConversationHistory(prev => prev.filter(msg => msg._id !== messageId));
      } else {
        const err = await response.json();
        alert(err.error || 'Failed to delete message.');
      }
    } catch (err) {
      console.error(err);
      alert('Error deleting message.');
    }
  };

  const handleAdminDeleteConversation = async (chatId) => {
    const user1Name = users.find(u => u._id === user1Id)?.username;
    const user2Name = users.find(u => u._id === user2Id)?.username;
    if (!await showConfirm(`Are you sure you want to permanently delete the entire conversation between ${user1Name} and ${user2Name}? All messages and records will be deleted from the database.`)) return;

    try {
      const response = await fetch(`${API_BASE_URL}/admin/conversation/${chatId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setConversationChat(null);
        setConversationHistory([]);
      } else {
        const err = await response.json();
        alert(err.error || 'Failed to delete conversation.');
      }
    } catch (err) {
      console.error(err);
      alert('Error deleting conversation.');
    }
  };

  useEffect(() => {
    if (activeTab === 'groups') {
      fetchGroups();
    }
  }, [activeTab]);
  
  // Admin form inputs
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [createUserRole, setCreateUserRole] = useState('Regular');
  const [userError, setUserError] = useState('');
  const [userSuccess, setUserSuccess] = useState('');

  const [loading, setLoading] = useState(true);

  // Edit User States
  const [editingUser, setEditingUser] = useState(null);
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editIsAdmin, setEditIsAdmin] = useState(false);
  const [editRole, setEditRole] = useState('Regular');
  const [editUserError, setEditUserError] = useState('');
  const [editUserSuccess, setEditUserSuccess] = useState('');

  const openEditUserModal = (u) => {
    const isSelf = u._id === user?.id || u._id === user?._id;
    if (u.isFirstRoot && !isSelf) {
      alert("The primary system administrator account cannot be edited by other users.");
      return;
    }
    setEditingUser(u);
    setEditUsername(u.username);
    setEditPassword('');
    setEditIsAdmin(u.role === 'Root');
    setEditRole(u.role === 'Root' ? 'Root' : 'Regular');
    setEditUserError('');
    setEditUserSuccess('');
  };

  const handleEditUserSubmit = async (e) => {
    e.preventDefault();
    setEditUserError('');
    setEditUserSuccess('');

    if (!editUsername.trim()) {
      setEditUserError('Username cannot be empty.');
      return;
    }

    const payload = {
      username: editUsername,
      role: editRole
    };

    if (editPassword.trim()) {
      if (editPassword.length < 6) {
        setEditUserError('Password must be at least 6 characters.');
        return;
      }
      payload.password = editPassword;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/admin/users/${editingUser._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (response.ok) {
        setEditUserSuccess('User updated successfully!');
        setEditingUser(null);
        fetchAdminData();
      } else {
        setEditUserError(data.error || 'Failed to update user.');
      }
    } catch (err) {
      setEditUserError('Network error while updating user.');
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  async function fetchAdminData() {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/settings`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setStats(data.stats);
        setSettings({
          ...data.settings,
          ytDownloadEnabled: data.settings?.ytDownloadEnabled !== false,
          serverFolderEnabled: data.settings?.serverFolderEnabled !== false
        });
        setUsers(data.users);
        setAdminJellyfinUrlInput(data.settings?.jellyfinUrl || '');
        setAdminJellyfinUsernameInput(data.settings?.jellyfinUsername || '');
        setAdminJellyfinPasswordInput(data.settings?.jellyfinPassword ? '********' : '');
        setAdminJellyfinApiKeyInput(data.settings?.jellyfinApiKey ? '********' : '');
        setAdminJellyfinEnabledInput(Boolean(data.settings?.jellyfinEnabled));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAdminJellyfinConfig = async (e) => {
    e.preventDefault();
    setAdminJellyfinSaveSuccess('');
    setAdminJellyfinSaveError('');
    try {
      const response = await fetch(`${API_BASE_URL}/admin/settings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          jellyfinUrl: adminJellyfinUrlInput,
          jellyfinUsername: adminJellyfinUsernameInput,
          jellyfinPassword: adminJellyfinPasswordInput,
          jellyfinApiKey: adminJellyfinApiKeyInput,
          jellyfinEnabled: adminJellyfinEnabledInput
        })
      });

      if (response.ok) {
        setAdminJellyfinSaveSuccess('Jellyfin settings saved successfully!');
        setSettings(prev => ({
          ...prev,
          jellyfinUrl: adminJellyfinUrlInput,
          jellyfinUsername: adminJellyfinUsernameInput,
          jellyfinPassword: adminJellyfinPasswordInput,
          jellyfinApiKey: adminJellyfinApiKeyInput,
          jellyfinEnabled: adminJellyfinEnabledInput
        }));
        if (typeof onUpdateJellyfinStatus === 'function') {
          onUpdateJellyfinStatus();
        }
        setTimeout(() => setAdminJellyfinSaveSuccess(''), 5000);
      } else {
        const errData = await response.json();
        setAdminJellyfinSaveError(errData.error || 'Failed to save Jellyfin settings.');
      }
    } catch (err) {
      console.error('Error saving Jellyfin config:', err);
      setAdminJellyfinSaveError(err.message || 'Error connecting to server.');
    }
  };

  const handleTestAdminJellyfinConfig = async () => {
    setAdminJellyfinSaveSuccess('');
    setAdminJellyfinSaveError('');
    setAdminJellyfinTesting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/jellyfin/test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          jellyfinUrl: adminJellyfinUrlInput,
          jellyfinUsername: adminJellyfinUsernameInput,
          jellyfinPassword: adminJellyfinPasswordInput,
          jellyfinApiKey: adminJellyfinApiKeyInput
        })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setAdminJellyfinSaveSuccess(data.message);
      } else {
        setAdminJellyfinSaveError(data.error || 'Failed to connect to Jellyfin server.');
      }
    } catch (err) {
      console.error(err);
      setAdminJellyfinSaveError('Network error connecting to Jellyfin server.');
    } finally {
      setAdminJellyfinTesting(false);
    }
  };

  const handleToggleSetting = async (key, currentValue) => {
    const updatedValue = !currentValue;
    const body = { [key]: updatedValue };
    setSettings(prev => ({ ...prev, [key]: updatedValue }));

    try {
      const response = await fetch(`${API_BASE_URL}/admin/settings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      if (response.ok) {
        if ((key === 'ytDownloadEnabled' || key === 'serverFolderEnabled') && typeof onUpdateExternalVideosStatus === 'function') {
          onUpdateExternalVideosStatus();
        }
      } else {
        setSettings(prev => ({ ...prev, [key]: currentValue }));
      }
    } catch (err) {
      console.error(err);
      setSettings(prev => ({ ...prev, [key]: currentValue }));
    }
  };

  const handleGenerateInviteCode = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/invite-codes`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setSettings(prev => ({ ...prev, inviteCodes: data.inviteCodes }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteInviteCode = async (code) => {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/invite-codes/${code}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setSettings(prev => ({ ...prev, inviteCodes: data.inviteCodes }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setUserError('');
    setUserSuccess('');

    if (!newUsername.trim() || !newPassword) {
      setUserError('Fill out all fields.');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/admin/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          username: newUsername,
          password: newPassword,
          role: createUserRole
        })
      });

      const data = await response.json();
      if (response.ok) {
        setUserSuccess(`User "${data.user.username}" created successfully!`);
        setNewUsername('');
        setNewPassword('');
        setCreateUserRole('Regular');
        // Refresh users list
        fetchAdminData();
      } else {
        setUserError(data.error || 'Failed to create user.');
      }
    } catch (err) {
      setUserError('Network error while creating user.');
    }
  };

  const handleDeleteUser = async (u) => {
    const userId = u._id;
    const username = u.username;

    if (userId === user?.id || userId === user?._id) {
      alert("You can't delete yourself");
      return;
    }

    if (u.isFirstRoot) {
      alert("The primary system administrator account cannot be deleted.");
      return;
    }

    if (!await showConfirm(`Are you sure you want to delete user "${username}"? All their messages will be cleaned up.`)) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        setUsers(prev => prev.filter(u => u._id !== userId));
        // Refresh stats
        fetchAdminData();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to delete user.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="admin-loading">
        <Loader2 className="animate-spin" size={32} />
        <span>Loading Alaap Panel Configs...</span>
      </div>
    );
  }

  return (
    <div className="admin-pane animate-fade-in">
      <div className="admin-header border-b">
        <div className="admin-title-area">
          <Shield className="admin-header-icon" />
          <div>
            <h2>Alaap Control Center</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>Manage system configurations, user access, and server integrations.</p>
          </div>
        </div>
        <button className="icon-btn close-admin-btn" onClick={onClose} title="Back to Chats">
          <X size={24} />
        </button>
      </div>

      <div className="admin-tabs border-b">
        <button 
          className={`admin-tab-btn ${activeTab === 'system' ? 'active' : ''}`}
          onClick={() => setActiveTab('system')}
          style={{ padding: '12px 16px', borderBottom: activeTab === 'system' ? '2px solid var(--primary)' : '2px solid transparent', background: 'none', borderTop: 'none', borderLeft: 'none', borderRight: 'none', cursor: 'pointer', fontWeight: '600', color: activeTab === 'system' ? 'var(--text-primary)' : 'var(--text-muted)' }}
        >
          System & Users
        </button>
        <button 
          className={`admin-tab-btn ${activeTab === 'groups' ? 'active' : ''}`}
          onClick={() => setActiveTab('groups')}
          style={{ padding: '12px 16px', borderBottom: activeTab === 'groups' ? '2px solid var(--primary)' : '2px solid transparent', background: 'none', borderTop: 'none', borderLeft: 'none', borderRight: 'none', cursor: 'pointer', fontWeight: '600', color: activeTab === 'groups' ? 'var(--text-primary)' : 'var(--text-muted)' }}
        >
          Group Chats
        </button>
        <button 
          className={`admin-tab-btn ${activeTab === 'conversations' ? 'active' : ''}`}
          onClick={() => setActiveTab('conversations')}
          style={{ padding: '12px 16px', borderBottom: activeTab === 'conversations' ? '2px solid var(--primary)' : '2px solid transparent', background: 'none', borderTop: 'none', borderLeft: 'none', borderRight: 'none', cursor: 'pointer', fontWeight: '600', color: activeTab === 'conversations' ? 'var(--text-primary)' : 'var(--text-muted)' }}
        >
          User Conversations
        </button>
        <button 
          className={`admin-tab-btn ${activeTab === 'deletion_requests' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('deletion_requests');
            fetchDeletionRequests();
          }}
          style={{ padding: '12px 16px', borderBottom: activeTab === 'deletion_requests' ? '2px solid #ef4444' : '2px solid transparent', background: 'none', borderTop: 'none', borderLeft: 'none', borderRight: 'none', cursor: 'pointer', fontWeight: '600', color: activeTab === 'deletion_requests' ? '#f87171' : 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
        >
          <Trash2 size={16} />
          <span>Video Deletion Requests</span>
          {deletionRequests.length > 0 && (
            <span style={{ background: '#ef4444', color: '#fff', fontSize: '11px', fontWeight: '700', padding: '2px 7px', borderRadius: '10px' }}>
              {deletionRequests.length}
            </span>
          )}
        </button>
        <button 
          className={`admin-tab-btn ${activeTab === 'ytdlp_config' ? 'active' : ''}`}
          onClick={() => setActiveTab('ytdlp_config')}
          style={{ padding: '12px 16px', borderBottom: activeTab === 'ytdlp_config' ? '2px solid var(--primary)' : '2px solid transparent', background: 'none', borderTop: 'none', borderLeft: 'none', borderRight: 'none', cursor: 'pointer', fontWeight: '600', color: activeTab === 'ytdlp_config' ? 'var(--text-primary)' : 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
        >
          <FileCode size={16} />
          <span>yt-dlp Config</span>
        </button>
      </div>

      {activeTab === 'system' && (
        <div className="admin-content-grid">
        {/* Left Side: Stats & Settings */}
        <div className="admin-left-col">
          {/* Stats Section */}
          <div className="admin-card glass-panel stats-card">
            <h3>System Health</h3>
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-val">{stats.totalUsers}</span>
                <span className="stat-label">Registered Users</span>
              </div>
              <div className="stat-item">
                <span className="stat-val">{stats.totalChats}</span>
                <span className="stat-label">Total Chats</span>
              </div>
              <div className="stat-item">
                <span className="stat-val">{stats.totalMessages}</span>
                <span className="stat-label">Messages Exchanged</span>
              </div>
            </div>
          </div>

          {/* Config Controls */}
          <div className="admin-card glass-panel config-card">
            <h3>Registration Security</h3>
            
            <div className="toggle-setting-row">
              <div className="setting-details">
                <h4>Allow Public Sign Up</h4>
                <p>Allow new users to register an account.</p>
              </div>
              <button 
                onClick={() => handleToggleSetting('signupEnabled', settings.signupEnabled)}
                className={`toggle-btn ${settings.signupEnabled ? 'active' : ''}`}
              >
                {settings.signupEnabled ? <ToggleRight size={38} className="toggle-on" /> : <ToggleLeft size={38} className="toggle-off" />}
              </button>
            </div>

            <div className="toggle-setting-row border-t pt-4 mt-4">
              <div className="setting-details">
                <h4>Invite-Only Sign Up</h4>
                <p>Require an active code during registration (only matters if Sign Up is ON).</p>
              </div>
              <button 
                onClick={() => handleToggleSetting('inviteOnlyEnabled', settings.inviteOnlyEnabled)}
                className={`toggle-btn ${settings.inviteOnlyEnabled ? 'active' : ''}`}
                disabled={!settings.signupEnabled}
              >
                {settings.inviteOnlyEnabled ? <ToggleRight size={38} className="toggle-on" /> : <ToggleLeft size={38} className="toggle-off" />}
              </button>
            </div>

            {/* Invite Codes Generation */}
            {settings.inviteOnlyEnabled && settings.signupEnabled && (
              <div className="invite-codes-manager border-t pt-4 mt-4 animate-fade-in">
                <div className="invite-manager-header">
                  <h4>Invite Codes</h4>
                  <button className="btn btn-secondary btn-sm" onClick={handleGenerateInviteCode}>
                    Generate Code
                  </button>
                </div>
                
                <div className="codes-list scroll-container">
                  {settings.inviteCodes.length === 0 ? (
                    <span className="no-codes-msg">No active invite codes. Generate one above.</span>
                  ) : (
                    settings.inviteCodes.map(code => (
                      <div key={code} className="code-badge-item">
                        <span className="code-text font-mono">{code}</span>
                        <button className="delete-code-btn" onClick={() => handleDeleteInviteCode(code)}>
                          <X size={14} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* SyncPlay Media Sources & Jellyfin Server Integration (Unified Section Box) */}
          <div className="admin-card glass-panel config-card">
            <h3>SyncPlay Media Sources</h3>

            <div className="toggle-setting-row">
              <div className="setting-details">
                <h4>YouTube Video Download</h4>
                <p>Allow users to download and play YouTube or external video links in SyncPlay.</p>
              </div>
              <button
                type="button"
                onClick={() => handleToggleSetting('ytDownloadEnabled', settings.ytDownloadEnabled !== false)}
                className={`toggle-btn ${settings.ytDownloadEnabled !== false ? 'active' : ''}`}
              >
                {settings.ytDownloadEnabled !== false ? <ToggleRight size={38} className="toggle-on" /> : <ToggleLeft size={38} className="toggle-off" />}
              </button>
            </div>

            <div className="toggle-setting-row border-t pt-4 mt-4">
              <div className="setting-details">
                <h4>Server Folder Access</h4>
                <p>Allow permitted users to browse, stream, and upload videos in the server folder.</p>
              </div>
              <button
                type="button"
                onClick={() => handleToggleSetting('serverFolderEnabled', settings.serverFolderEnabled !== false)}
                className={`toggle-btn ${settings.serverFolderEnabled !== false ? 'active' : ''}`}
              >
                {settings.serverFolderEnabled !== false ? <ToggleRight size={38} className="toggle-on" /> : <ToggleLeft size={38} className="toggle-off" />}
              </button>
            </div>

            <div className="border-t pt-4 mt-4" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="toggle-setting-row">
                <div className="setting-details">
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <JellyfinLogo size={20} />
                    <span>Jellyfin Server Integration</span>
                  </h4>
                  <p>Configure your self-hosted Jellyfin media server and enable or disable the feature globally across Alaap.</p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleGlobalJellyfin}
                  className={`toggle-btn ${adminJellyfinEnabledInput ? 'active' : ''}`}
                  title={adminJellyfinEnabledInput ? 'Disable Jellyfin Globally' : 'Enable Jellyfin Globally'}
                >
                  {adminJellyfinEnabledInput ? (
                    <ToggleRight size={38} className="toggle-on" />
                  ) : (
                    <ToggleLeft size={38} className="toggle-off" />
                  )}
                </button>
              </div>

              {adminJellyfinSaveSuccess && <div className="admin-alert success">{adminJellyfinSaveSuccess}</div>}
              {adminJellyfinSaveError && <div className="admin-alert error">{adminJellyfinSaveError}</div>}

              <form onSubmit={handleSaveAdminJellyfinConfig} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>
                  Jellyfin Server Address (URL)
                </label>
                <input 
                  type="text" 
                  placeholder="e.g. http://192.168.1.50:8096 or https://jellyfin.example.com"
                  className="chat-text-input" 
                  style={{ width: '100%', fontSize: '13px', padding: '10px 14px' }}
                  value={adminJellyfinUrlInput}
                  onChange={(e) => setAdminJellyfinUrlInput(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>
                  Jellyfin Account Username
                </label>
                <input 
                  type="text" 
                  placeholder="Enter Jellyfin account username..."
                  className="chat-text-input" 
                  style={{ width: '100%', fontSize: '13px', padding: '10px 14px' }}
                  value={adminJellyfinUsernameInput}
                  onChange={(e) => setAdminJellyfinUsernameInput(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>
                  Jellyfin Account Password
                </label>
                <input 
                  type="password" 
                  placeholder="Enter Jellyfin account password..."
                  className="chat-text-input" 
                  style={{ width: '100%', fontSize: '13px', padding: '10px 14px' }}
                  value={adminJellyfinPasswordInput}
                  onChange={(e) => setAdminJellyfinPasswordInput(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '4px' }}>
                <button 
                  type="button" 
                  onClick={handleTestAdminJellyfinConfig}
                  disabled={adminJellyfinTesting}
                  className="btn btn-secondary btn-sm" 
                  style={{ fontWeight: '600', padding: '8px 16px' }}
                >
                  {adminJellyfinTesting ? 'Testing...' : 'Test Connection'}
                </button>
                <button type="submit" className="btn btn-primary btn-sm" style={{ fontWeight: '600', padding: '8px 16px' }}>
                  Save Jellyfin Configuration
                </button>
              </div>
            </form>
            </div>
          </div>

          {/* Quick Create User Form */}
          <div className="admin-card glass-panel create-user-card">
            <h3>Provision User Account</h3>
            {userError && <div className="admin-alert error">{userError}</div>}
            {userSuccess && <div className="admin-alert success">{userSuccess}</div>}
            
            <form onSubmit={handleCreateUser} className="admin-create-form">
              <div className="form-group-row">
                <input 
                  type="text" 
                  placeholder="Username..." 
                  className="input-field input-sm"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                />
                <input 
                  type="password" 
                  placeholder="Password..." 
                  className="input-field input-sm"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              
              <div className="admin-checkbox-row">
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px', marginBottom: 0 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)', margin: 0, whiteSpace: 'nowrap' }}>User Class:</label>
                  <select 
                    className="input-field input-sm"
                    value={createUserRole}
                    onChange={(e) => setCreateUserRole(e.target.value)}
                    style={{ minWidth: '120px', padding: '4px 8px', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                  >
                    <option value="Regular">Regular</option>
                    <option value="Root">Root</option>
                  </select>
                </div>
                <button type="submit" className="btn btn-primary btn-sm">Create User</button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Side: Users List */}
        <div className="admin-right-col">
          <div className="admin-card glass-panel users-table-card">
            <h3>Registered User Accounts</h3>
            <div className="table-wrapper users-table-wrapper scroll-container">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Unique ID</th>
                    <th>Role</th>
                    <th style={{ textAlign: 'center' }}>Jellyfin Access</th>
                    <th style={{ textAlign: 'center' }}>Server Folder</th>
                    <th>Status</th>
                    <th>Registered</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u._id}>
                      <td className="user-td font-semibold">
                        {u.username}
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {u._id}
                      </td>
                      <td>
                        <span className={`role-badge ${u.role === 'Root' ? 'admin' : 'user'}`}>
                          {u.role === 'Root' ? 'Root' : 'Regular'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {u.role === 'Root' ? (
                          <span style={{ fontSize: '0.75rem', color: '#4ade80', fontWeight: '600', background: 'rgba(34,197,94,0.1)', padding: '2px 8px', borderRadius: '8px', border: '1px solid rgba(34,197,94,0.2)' }}>
                            Enabled
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleUserJellyfin(u)}
                            title={u.jellyfinEnabled ? "Click to disable Jellyfin access" : "Click to enable Jellyfin access"}
                            style={{
                              cursor: 'pointer',
                              border: u.jellyfinEnabled ? '1px solid rgba(0,164,220,0.4)' : '1px solid var(--glass-border)',
                              background: u.jellyfinEnabled ? 'rgba(0,164,220,0.15)' : 'rgba(255,255,255,0.05)',
                              color: u.jellyfinEnabled ? '#00a4dc' : 'var(--text-muted)',
                              fontWeight: '600',
                              fontSize: '0.75rem',
                              padding: '4px 10px',
                              borderRadius: '8px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              transition: 'all 0.2s'
                            }}
                          >
                            {u.jellyfinEnabled ? '✓ Enabled' : '✕ Disabled'}
                          </button>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          {u.role === 'Root' ? (
                            <span style={{ fontSize: '0.75rem', color: '#4ade80', fontWeight: '600', background: 'rgba(34,197,94,0.1)', padding: '2px 8px', borderRadius: '8px', border: '1px solid rgba(34,197,94,0.2)' }}>
                              Enabled
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleUserExternalVideos(u)}
                                title={u.externalVideosEnabled ? "Click to disable External Videos access" : "Click to enable External Videos access"}
                                style={{
                                  cursor: 'pointer',
                                  border: u.externalVideosEnabled ? '1px solid rgba(20,184,166,0.4)' : '1px solid var(--glass-border)',
                                  background: u.externalVideosEnabled ? 'rgba(20,184,166,0.15)' : 'rgba(255,255,255,0.05)',
                                  color: u.externalVideosEnabled ? '#2dd4bf' : 'var(--text-muted)',
                                  fontWeight: '600',
                                  fontSize: '0.75rem',
                                  padding: '4px 10px',
                                  borderRadius: '8px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  transition: 'all 0.2s'
                                }}
                              >
                                {u.externalVideosEnabled ? '✓ Enabled' : '✕ Disabled'}
                              </button>

                              <button
                                type="button"
                                disabled={!u.externalVideosEnabled}
                                onClick={() => handleToggleUserExternalVideosUpload(u)}
                                title={!u.externalVideosEnabled ? "Server Folder access must be enabled first" : u.externalVideosUploadEnabled ? "Click to disable Video Upload permission" : "Click to enable Video Upload permission"}
                                style={{
                                  cursor: !u.externalVideosEnabled ? 'not-allowed' : 'pointer',
                                  opacity: !u.externalVideosEnabled ? 0.4 : 1,
                                  border: u.externalVideosEnabled && u.externalVideosUploadEnabled ? '1px solid rgba(20,184,166,0.5)' : '1px solid var(--glass-border)',
                                  background: u.externalVideosEnabled && u.externalVideosUploadEnabled ? 'rgba(20,184,166,0.22)' : 'rgba(255,255,255,0.05)',
                                  color: u.externalVideosEnabled && u.externalVideosUploadEnabled ? '#2dd4bf' : 'var(--text-muted)',
                                  padding: '4px 7px',
                                  borderRadius: '8px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  transition: 'all 0.2s',
                                  boxShadow: u.externalVideosEnabled && u.externalVideosUploadEnabled ? '0 0 8px rgba(20,184,166,0.3)' : 'none'
                                }}
                              >
                                <Upload size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className={`status-text ${u.status}`}>
                          {u.status === 'online' ? '● Online' : '○ Offline'}
                        </span>
                      </td>
                      <td className="time-td text-sm text-muted">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td style={{ display: 'flex', gap: '8px' }}>
                        <button 
                          className="icon-btn" 
                          onClick={() => openEditUserModal(u)}
                          title="Edit User"
                          style={{ width: '32px', height: '32px', padding: '0' }}
                        >
                          <Edit size={16} />
                        </button>
                        <button 
                          className="delete-user-btn" 
                          onClick={() => handleDeleteUser(u)}
                          title="Delete User"
                          style={{ width: '32px', height: '32px', padding: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-md)', border: 'none', cursor: 'pointer', transition: 'all var(--transition-fast)' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      )}

      {activeTab === 'groups' && (
        <div className="admin-groups-view animate-fade-in" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="admin-card glass-panel" style={{ padding: '20px' }}>
            <h3 style={{ marginTop: 0, marginBottom: '16px' }}>Group Chats Registry</h3>
            {loadingGroups ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '20px' }}>
                <Loader2 className="animate-spin" size={20} />
                <span>Fetching groups...</span>
              </div>
            ) : groups.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No group chats created yet.</p>
            ) : (
              <div className="table-wrapper scroll-container">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>Group Name</th>
                      <th>Creator</th>
                      <th>Members</th>
                      <th>Created At</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groups.map(g => {
                      const currentUserId = (user?.id || user?._id)?.toString();
                      const isRootUser = user?.role === 'Root' || (user?.isAdmin && !user?.role);
                      const stealthSet = new Set((g.stealthRootAdmins || []).map(id => (id?._id || id).toString()));
                      const visibleMemberCount = (g.members || []).filter(m => !stealthSet.has((m?._id || m).toString())).length;
                      const isCreator = Boolean(currentUserId && (g.creator?._id || g.creator)?.toString() === currentUserId);
                      const isJoined = Boolean(currentUserId && (g.members || []).some(m => (m?._id || m).toString() === currentUserId));
                      const isGroupAdmin = Boolean(
                        isCreator || (currentUserId && (g.adminMembers || []).some(id => (id?._id || id).toString() === currentUserId))
                      );

                      return (
                        <tr key={g._id}>
                          <td className="user-td font-semibold">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div className="avatar" style={{ width: '32px', height: '32px', fontSize: '0.8rem' }}>
                                {g.groupPic ? <img src={g.groupPic} alt={g.name} /> : <Users size={16} />}
                              </div>
                              <span>{g.name}</span>
                            </div>
                          </td>
                          <td>{g.creator?.username || g.creator || 'System'}</td>
                          <td>{visibleMemberCount} members</td>
                          <td className="time-td text-sm text-muted">
                            {new Date(g.createdAt).toLocaleDateString()}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              {isRootUser && !isCreator && (
                                <button
                                  type="button"
                                  className={`btn ${isGroupAdmin ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                                  onClick={() => handleToggleRootGroupAdmin(g._id)}
                                  title={isGroupAdmin ? 'Click to unassign Group Admin' : 'Click to become Group Admin'}
                                  style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                                >
                                  <Shield size={14} />
                                  <span>{isGroupAdmin ? 'Admin ✓' : 'Group Admin'}</span>
                                </button>
                              )}
                              {isJoined && (
                                <button 
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => onOpenChat(g)}
                                  style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                                >
                                  <MessageSquare size={14} />
                                  <span>Open Chat</span>
                                </button>
                              )}
                              <button 
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDeleteGroup(g._id, g.name)}
                                style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                              >
                                <Trash2 size={14} />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'conversations' && (
        <div className="admin-conversations-view animate-fade-in" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="admin-card glass-panel" style={{ padding: '20px' }}>
            <h3 style={{ marginTop: 0, marginBottom: '16px' }}>Intercept Direct Conversation</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
              Select any two users to view their private conversation history.
            </p>
            
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: '20px' }}>
              <div className="form-group" style={{ flex: '1', minWidth: '200px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>User A</label>
                <select 
                  className="input-field" 
                  value={user1Id}
                  onChange={(e) => setUser1Id(e.target.value)}
                  style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                >
                  <option value="">-- Select User A --</option>
                  {users.filter(u => u._id !== user2Id).map(u => (
                    <option key={u._id} value={u._id}>{u.username}</option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ flex: '1', minWidth: '200px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>User B</label>
                <select 
                  className="input-field" 
                  value={user2Id}
                  onChange={(e) => setUser2Id(e.target.value)}
                  style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                >
                  <option value="">-- Select User B --</option>
                  {users.filter(u => u._id !== user1Id).map(u => (
                    <option key={u._id} value={u._id}>{u.username}</option>
                  ))}
                </select>
              </div>

              <button 
                className="btn btn-primary"
                onClick={fetchConversation}
                disabled={!user1Id || !user2Id || user1Id === user2Id}
                style={{ height: '42px', padding: '0 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <Search size={16} />
                <span>Intercept Chat</span>
              </button>
            </div>

            {conversationError && (
              <div className="admin-alert error" style={{ margin: '10px 0 0 0' }}>
                {conversationError}
              </div>
            )}
          </div>

          {loadingConversation && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '20px' }}>
              <Loader2 className="animate-spin" size={20} />
              <span>Fetching conversation history...</span>
            </div>
          )}

          {!loadingConversation && conversationChat && (
            <div className="admin-card glass-panel animate-fade-in" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--glass-border)', paddingBottom: '12px' }}>
                <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: '600' }}>
                  Conversation: {users.find(u => u._id === user1Id)?.username} ↔ {users.find(u => u._id === user2Id)?.username}
                </h4>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {conversationHistory.length} messages found
                  </span>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleAdminDeleteConversation(conversationChat._id)}
                    style={{ padding: '8px 12px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Trash2 size={12} />
                    <span>Delete Conversation</span>
                  </button>
                </div>
              </div>

              <div 
                className="scroll-container" 
                style={{ 
                  maxHeight: '400px', 
                  overflowY: 'auto', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '12px', 
                  padding: '16px', 
                  background: 'rgba(0,0,0,0.2)', 
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--glass-border)'
                }}
              >
                {conversationHistory.length === 0 ? (
                  <p style={{ textAlign: 'center', color: 'var(--text-muted)', margin: '20px 0' }}>
                    No messages exchanged between these two users yet.
                  </p>
                ) : (
                  conversationHistory.map(msg => {
                    const isUser1 = msg.sender?._id === user1Id;
                    return (
                      <div 
                        key={msg._id} 
                        style={{ 
                          display: 'flex', 
                          flexDirection: 'column',
                          alignSelf: isUser1 ? 'flex-start' : 'flex-end',
                          alignItems: isUser1 ? 'flex-start' : 'flex-end',
                          maxWidth: '70%'
                        }}
                      >
                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginBottom: '2px' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: '600', color: isUser1 ? 'var(--primary)' : 'var(--secondary)' }}>
                            {msg.sender?.username || 'Unknown'}
                          </span>
                          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                            {formatBDMessageTime(msg.createdAt)}
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <div 
                            style={{ 
                              padding: '8px 12px', 
                              borderRadius: 'var(--radius-md)', 
                              background: isUser1 ? 'var(--bg-glass)' : 'rgba(255,255,255,0.05)', 
                              border: '1px solid var(--glass-border)',
                              color: 'var(--text-primary)',
                              fontSize: '0.85rem',
                              wordBreak: 'break-word'
                            }}
                          >
                            {msg.fileUrl ? (
                              msg.fileType?.startsWith('image/') ? (
                                <img src={msg.fileUrl} alt="Upload" style={{ maxWidth: '100%', maxHeight: '200px', borderRadius: '4px' }} />
                              ) : msg.fileType?.startsWith('video/') ? (
                                <div 
                                  className="attachment-video-preview-wrapper"
                                  onClick={() => setPopupVideo({ url: msg.fileUrl, name: msg.fileName })}
                                  style={{ maxWidth: '280px', maxHeight: '160px', cursor: 'pointer' }}
                                >
                                  <video 
                                    src={msg.fileUrl} 
                                    preload="metadata"
                                    className="attachment-preview-video-thumbnail"
                                  />
                                  <div className="video-play-overlay">
                                    <div className="play-button-circle" style={{ width: '40px', height: '40px' }}>
                                      <Play size={18} fill="currentColor" />
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <a href={msg.fileUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--secondary)', textDecoration: 'underline', fontWeight: '600' }}>
                                  📎 {msg.fileName}
                                </a>
                              )
                            ) : (
                              msg.content
                            )}
                          </div>
                          <button
                            type="button"
                            className="icon-btn text-rose"
                            onClick={() => handleAdminDeleteMessage(msg._id)}
                            title="Delete message permanently"
                            style={{ color: 'var(--accent-rose)', opacity: 0.7, padding: '4px', background: 'none', border: 'none', cursor: 'pointer' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <form onSubmit={handleSendAdminMessage} style={{ display: 'flex', gap: '8px', marginTop: '12px', borderTop: '1px solid var(--glass-border)', paddingTop: '12px' }}>
                <input 
                  type="text" 
                  placeholder="Send a message to this conversation as Root..." 
                  className="input-field" 
                  value={adminMessageInput}
                  onChange={(e) => setAdminMessageInput(e.target.value)}
                  style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', flexGrow: 1 }}
                />
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={!adminMessageInput.trim()}
                  style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  <Send size={16} />
                  <span>Send</span>
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {activeTab === 'deletion_requests' && (
        <div className="admin-deletion-requests-view animate-fade-in" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="admin-card glass-panel" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div>
                <h3 style={{ marginTop: 0, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Trash2 size={20} style={{ color: '#ef4444' }} />
                  <span>Server Folder Video Deletion Requests</span>
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                  Review user deletion requests for videos stored in server folder <code style={{ color: '#2dd4bf' }}>/uploads/external/</code>. Only Root accounts can accept and execute file deletions.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={fetchDeletionRequests}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <RefreshCw size={14} />
                <span>Refresh</span>
              </button>
            </div>

            {loadingDeletionRequests ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '20px' }}>
                <Loader2 className="animate-spin" size={20} />
                <span>Loading deletion requests...</span>
              </div>
            ) : deletionRequests.length === 0 ? (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)', background: 'rgba(0,0,0,0.2)', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
                <p style={{ margin: 0, fontSize: '14px' }}>No pending video deletion requests.</p>
              </div>
            ) : (
              <div className="table-wrapper scroll-container">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>Video Filename</th>
                      <th>Requested By</th>
                      <th>Requested At (Date & Time)</th>
                      <th style={{ textAlign: 'center' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deletionRequests.map(req => (
                      <tr key={req._id}>
                        <td className="user-td font-semibold">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div className="avatar" style={{ width: '32px', height: '32px', fontSize: '0.8rem', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171' }}>
                              <Trash2 size={16} />
                            </div>
                            <div>
                              <div style={{ color: '#fff', fontSize: '13px' }}>{req.filename}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className="font-medium" style={{ color: '#2dd4bf' }}>
                              {req.requestedBy?.username || 'Unknown User'}
                            </span>
                            {req.requestedBy?.role && (
                              <span className={`role-badge ${req.requestedBy.role === 'Root' ? 'root' : 'user'}`}>
                                {req.requestedBy.role === 'Root' ? 'Root' : 'Regular'}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="time-td text-sm text-muted">
                          {formatBDMessageTime(req.createdAt)}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', gap: '8px', justifyContent: 'center' }}>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleApproveVideoDeletion(req._id, req.filename)}
                              style={{ padding: '6px 14px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                            >
                              <Trash2 size={14} />
                              <span>Delete</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleRejectVideoDeletion(req._id, req.filename)}
                              style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                            >
                              <X size={14} />
                              <span>Reject</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'ytdlp_config' && (
        <YtdlpConfigEditor token={token} socket={socket} />
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="modal-overlay" style={{ zIndex: '1100' }}>
          <div className="modal-container glass-panel animate-fade-in" style={{ maxWidth: '420px' }}>
            <div className="modal-header border-b">
              <h3>Edit User: {editingUser.username}</h3>
              <button className="icon-btn" onClick={() => setEditingUser(null)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleEditUserSubmit}>
              <div className="modal-body" style={{ padding: '20px' }}>
                {editUserError && <div className="admin-alert error" style={{ marginBottom: '15px' }}>{editUserError}</div>}
                {editUserSuccess && <div className="admin-alert success" style={{ marginBottom: '15px' }}>{editUserSuccess}</div>}
                
                <div className="form-group" style={{ marginBottom: '15px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Username</label>
                  <input 
                    type="text" 
                    className="input-field" 
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '15px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>New Password (leave blank to keep current)</label>
                  <input 
                    type="password" 
                    placeholder="Enter new password..." 
                    className="input-field" 
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '15px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>User Class</label>
                  <select 
                    className="input-field"
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--glass-border)', borderRadius: 'var(--radius-md)', outline: 'none' }}
                  >
                    <option value="Regular">Regular</option>
                    <option value="Root">Root</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer border-t" style={{ padding: '15px 20px', display: 'flex', justifyContent: 'flex-end', gap: '12px', background: 'rgba(0,0,0,0.15)' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingUser(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------
// Settings Center Component Panel (alaap center style)
// -------------------------------------------------------------
function SettingsCenter({ 
  token, 
  user, 
  setUser, 
  onClose, 
  logout,
  deferredPrompt,
  setDeferredPrompt,
  notificationSettings,
  setNotificationSettings,
  requestNotificationPermission,
  sidebarState,
  setSidebarState,
  themePalette,
  setThemePalette
}) {
  const COLOR_PALETTES = [
    { id: 'forest-moss', name: 'Forest Moss', desc: 'Quiet study & focus', swatches: ['#0e100f', '#181c1a', '#2f855a'] },
    { id: 'midnight-ink', name: 'Midnight Ink', desc: 'Deep ink & trust blue', swatches: ['#07080d', '#11141c', '#2563eb'] }
  ];
  const [profileUsername, setProfileUsername] = useState(user?.username || '');
  const [profilePassword, setProfilePassword] = useState('');
  const [profilePicUrl, setProfilePicUrl] = useState(user?.profilePic || '');
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [uploadingProfilePic, setUploadingProfilePic] = useState(false);
  const [showMobilePhotoSheet, setShowMobilePhotoSheet] = useState(false);
  const [showProfilePhotoPreview, setShowProfilePhotoPreview] = useState(false);
  const profilePicFileInputRef = useRef(null);

  const handleProfileAvatarClick = () => {
    if (uploadingProfilePic) return;
    const isMobileDevice =
      window.matchMedia('(max-width: 768px)').matches ||
      window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    if (isMobileDevice) {
      setShowMobilePhotoSheet(true);
    } else {
      profilePicFileInputRef.current?.click();
    }
  };

  // Per-user yt-dlp Cookies state
  const [cookiesStatus, setCookiesStatus] = useState({
    loading: true,
    hasCookies: false,
    cookieCount: 0,
    domains: [],
    updatedAt: null,
    rootFallbackAvailable: false
  });
  const [cookiesTextInput, setCookiesTextInput] = useState('');
  const [cookiesSaving, setCookiesSaving] = useState(false);
  const [cookiesUploading, setCookiesUploading] = useState(false);
  const [cookiesRemoving, setCookiesRemoving] = useState(false);
  const [cookiesError, setCookiesError] = useState('');
  const [cookiesSuccess, setCookiesSuccess] = useState('');
  const cookiesFileInputRef = useRef(null);

  const isRootAccount = user?.role === 'Root' || (user?.isAdmin && user?.role !== 'Regular');

  const fetchCookiesStatus = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/users/cookies`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCookiesStatus({
          loading: false,
          hasCookies: Boolean(data.hasCookies),
          cookieCount: data.cookieCount || 0,
          domains: Array.isArray(data.domains) ? data.domains : [],
          updatedAt: data.updatedAt || null,
          rootFallbackAvailable: Boolean(data.rootFallbackAvailable)
        });
      } else {
        setCookiesStatus(prev => ({ ...prev, loading: false }));
      }
    } catch {
      setCookiesStatus(prev => ({ ...prev, loading: false }));
    }
  };

  useEffect(() => {
    fetchCookiesStatus();
  }, [token]);

  const handleSavePastedCookies = async (e) => {
    e?.preventDefault();
    setCookiesError('');
    setCookiesSuccess('');
    if (!cookiesTextInput.trim()) {
      setCookiesError('Please paste Netscape cookies.txt content first, or upload a .txt file.');
      return;
    }
    setCookiesSaving(true);
    try {
      const res = await fetch(`${API_BASE_URL}/users/cookies`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ cookiesText: cookiesTextInput })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCookiesTextInput('');
        setCookiesSuccess(data.message || 'Cookies saved successfully.');
        setCookiesStatus(prev => ({
          ...prev,
          loading: false,
          hasCookies: true,
          cookieCount: data.cookieCount || 0,
          domains: Array.isArray(data.domains) ? data.domains : [],
          updatedAt: data.updatedAt || new Date().toISOString(),
          rootFallbackAvailable: isRootAccount ? true : prev.rootFallbackAvailable
        }));
      } else {
        setCookiesError(data.error || 'Failed to save cookies.');
      }
    } catch {
      setCookiesError('Network error while saving cookies.');
    } finally {
      setCookiesSaving(false);
    }
  };

  const handleCookiesFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (e.target) e.target.value = '';
    if (!file) return;

    setCookiesError('');
    setCookiesSuccess('');
    setCookiesUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${API_BASE_URL}/users/cookies/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCookiesTextInput('');
        setCookiesSuccess(data.message || 'Cookies file uploaded successfully.');
        setCookiesStatus(prev => ({
          ...prev,
          loading: false,
          hasCookies: true,
          cookieCount: data.cookieCount || 0,
          domains: Array.isArray(data.domains) ? data.domains : [],
          updatedAt: data.updatedAt || new Date().toISOString(),
          rootFallbackAvailable: isRootAccount ? true : prev.rootFallbackAvailable
        }));
      } else {
        setCookiesError(data.error || 'Failed to upload cookies file.');
      }
    } catch {
      setCookiesError('Network error while uploading cookies file.');
    } finally {
      setCookiesUploading(false);
    }
  };

  const handleRemoveCookies = async () => {
    setCookiesError('');
    setCookiesSuccess('');
    setCookiesRemoving(true);
    try {
      const res = await fetch(`${API_BASE_URL}/users/cookies`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCookiesSuccess(data.message || 'Cookies removed.');
        setCookiesStatus(prev => ({
          ...prev,
          hasCookies: false,
          cookieCount: 0,
          domains: [],
          updatedAt: null,
          rootFallbackAvailable: Boolean(data.rootFallbackAvailable)
        }));
      } else {
        setCookiesError(data.error || 'Failed to remove cookies.');
      }
    } catch {
      setCookiesError('Network error while removing cookies.');
    } finally {
      setCookiesRemoving(false);
    }
  };

  const handleProfilePicUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingProfilePic(true);
    setProfileError('');
    setProfileSuccess('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        setProfilePicUrl(data.fileUrl);
        setProfileSuccess('Image uploaded! Click Save Settings to update your profile.');
      } else {
        setProfileError('Failed to upload profile picture.');
      }
    } catch (err) {
      setProfileError('Error uploading image.');
    } finally {
      setUploadingProfilePic(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    const payload = {
      profilePic: profilePicUrl
    };

    if (profilePassword.trim()) {
      if (profilePassword.length < 6) {
        setProfileError('Password must be at least 6 characters.');
        return;
      }
      payload.password = profilePassword;
    }

    if (user?.username && profileUsername.toLowerCase() !== user.username.toLowerCase()) {
      if (profileUsername.trim().length < 3) {
        setProfileError('Username must be at least 3 characters.');
        return;
      }
      payload.username = profileUsername;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (response.ok) {
        setProfileSuccess('Profile updated successfully!');
        setUser(data.user);
        setProfilePassword('');
      } else {
        setProfileError(data.error || 'Failed to update profile.');
      }
    } catch (err) {
      setProfileError('Network error during profile update.');
    }
  };

  return (
    <div className="admin-pane settings-center-pane animate-fade-in">
      <div className="admin-header border-b">
        <div className="admin-title-area">
          <div>
            <h2>Settings</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>Manage your personal profile, notification sounds, and account preferences.</p>
          </div>
        </div>
        <button className="close-admin-btn icon-btn" onClick={onClose} title="Back to Chats">
          <X size={24} />
        </button>
      </div>

      <div className="settings-center-content">
        <div className="settings-center-card glass-panel animate-fade-in">
          <form onSubmit={handleUpdateProfile}>
            {profileError && <div className="admin-alert error" style={{ marginBottom: '15px' }}>{profileError}</div>}
            {profileSuccess && <div className="admin-alert success" style={{ marginBottom: '15px' }}>{profileSuccess}</div>}

            <div className="profile-settings-layout">
              {/* Profile Pic Upload Section */}
              <div className="profile-upload-section">
                <div
                  className={`settings-avatar-trigger ${uploadingProfilePic ? 'is-uploading' : ''}`}
                  role="button"
                  tabIndex={0}
                  aria-label="Change profile photo"
                  onClick={handleProfileAvatarClick}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleProfileAvatarClick();
                    }
                  }}
                >
                  <div className="avatar settings-avatar">
                    {profilePicUrl ? (
                      <img src={profilePicUrl} alt="Profile Preview" />
                    ) : (
                      user?.username?.substring(0, 2).toUpperCase()
                    )}
                    <div className="settings-avatar-hover-overlay">
                      {uploadingProfilePic ? (
                        <>
                          <Loader2 size={22} className="animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Camera size={22} />
                          <span>Change Photo</span>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="settings-avatar-mobile-badge" aria-hidden="true">
                    {uploadingProfilePic ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
                  </span>
                </div>
                <input
                  type="file"
                  ref={profilePicFileInputRef}
                  style={{ display: 'none' }}
                  onChange={handleProfilePicUpload}
                  accept="image/*"
                />
              </div>

              {/* Username & Password Fields */}
              <div className="profile-fields-section">
                <div className="form-group">
                  <label>Username</label>
                  <input
                    type="text"
                    className="input-field"
                    value={profileUsername}
                    onChange={(e) => setProfileUsername(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>New Password (leave blank to keep current)</label>
                  <input
                    type="password"
                    placeholder="Enter new password..."
                    className="input-field"
                    value={profilePassword}
                    onChange={(e) => setProfilePassword(e.target.value)}
                  />
                </div>

                <div className="settings-footer">
                  <button type="submit" className="btn btn-primary" disabled={uploadingProfilePic}>
                    Save Settings
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Color Palette Card */}
        <div className="settings-center-card glass-panel animate-fade-in">
          <h3>Color Palette</h3>
          <p>Choose the surface ramp and accent color across Alaap. Changes apply immediately.</p>
          <div className="theme-palette-grid">
            {COLOR_PALETTES.map((palette) => {
              const isSelected = themePalette === palette.id;
              return (
                <button
                  key={palette.id}
                  type="button"
                  className={`theme-palette-card ${isSelected ? 'active' : ''}`}
                  onClick={() => setThemePalette(palette.id)}
                >
                  <div className="theme-swatches">
                    {palette.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="theme-swatch-dot"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="theme-palette-meta">
                    <div>
                      <div className="theme-palette-name">{palette.name}</div>
                      <div className="theme-palette-desc">{palette.desc}</div>
                    </div>
                    {isSelected && <Check size={16} style={{ color: 'var(--primary-light)', flexShrink: 0 }} />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* yt-dlp Cookies Card (Every User) */}
        <div className="settings-center-card glass-panel animate-fade-in">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0, borderBottom: 'none', paddingBottom: 0 }}>yt-dlp Cookies</h3>
            {!cookiesStatus.loading && (
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  padding: '3px 10px',
                  borderRadius: '999px',
                  background: cookiesStatus.hasCookies
                    ? 'rgba(76, 195, 138, 0.16)'
                    : cookiesStatus.rootFallbackAvailable
                      ? 'var(--primary-soft)'
                      : 'rgba(255, 255, 255, 0.06)',
                  color: cookiesStatus.hasCookies
                    ? 'var(--accent-emerald)'
                    : cookiesStatus.rootFallbackAvailable
                      ? 'var(--primary-light)'
                      : 'var(--text-muted)',
                  border: cookiesStatus.hasCookies
                    ? '1px solid rgba(76, 195, 138, 0.35)'
                    : '1px solid var(--glass-border)'
                }}
              >
                {cookiesStatus.hasCookies
                  ? 'Active'
                  : !isRootAccount && cookiesStatus.rootFallbackAvailable
                    ? 'Using Root Cookies'
                    : 'Not Set'}
              </span>
            )}
          </div>

          <p>
            {isRootAccount
              ? 'Paste Netscape cookies.txt content or upload a .txt file for yt-dlp video downloads. As Root, your cookies are also used automatically whenever another user has not set cookies or their cookies fail.'
              : 'Paste Netscape cookies.txt content or upload a .txt file so SyncPlay uses your own cookies when you download videos. If not set or if your cookies fail, Root cookies are used automatically.'}
          </p>

          {/* Step-by-step Instructions with Chrome Web Store Link */}
          <div
            style={{
              padding: '12px 14px',
              background: 'rgba(0, 0, 0, 0.22)',
              border: '1px solid var(--glass-border)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Info size={15} style={{ color: 'var(--primary-light)', flexShrink: 0 }} />
              <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                How to extract cookies
              </span>
            </div>
            <ol
              style={{
                margin: 0,
                paddingLeft: '18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                fontSize: '0.79rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.5
              }}
            >
              <li>
                Install{' '}
                <a
                  href="https://chromewebstore.google.com/detail/get-cookiestxt-locally/cclelndahbckbenkjhflpdbgdldlbecc"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--primary-light)', fontWeight: 600, textDecoration: 'underline' }}
                >
                  Get cookies.txt LOCALLY
                </a>{' '}
                from the Chrome Web Store in Chrome, Brave, or Edge.
              </li>
              <li>
                Open <strong>youtube.com</strong> and sign in to your account (tip: using a fresh Incognito/Private window keeps exported cookies from expiring early).
              </li>
              <li>
                Click the <strong>Get cookies.txt LOCALLY</strong> extension icon on the YouTube tab, ensure format is set to <strong>Netscape</strong>, and click <strong>Copy</strong> or <strong>Export</strong>.
              </li>
              <li>
                Paste the copied text below and click <strong>Save Cookies</strong>, or click <strong>Upload .txt File</strong> to upload the exported <code>.txt</code> file.
              </li>
            </ol>
          </div>

          {cookiesError && (
            <div className="admin-alert error" style={{ margin: 0 }}>
              {cookiesError}
            </div>
          )}
          {cookiesSuccess && (
            <div className="admin-alert success" style={{ margin: 0 }}>
              {cookiesSuccess}
            </div>
          )}

          {cookiesStatus.hasCookies && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
                padding: '10px 12px',
                background: 'rgba(0, 0, 0, 0.2)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--glass-border)'
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Personal Cookies Configured
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {cookiesStatus.domains.length > 0 ? `Domains: ${cookiesStatus.domains.join(', ')}` : 'Netscape format'}
                  {cookiesStatus.updatedAt ? ` · Updated ${formatBDMessageTime(cookiesStatus.updatedAt)}` : ''}
                </span>
              </div>
              <button
                type="button"
                className="icon-btn text-danger"
                onClick={handleRemoveCookies}
                disabled={cookiesRemoving || cookiesSaving || cookiesUploading}
                title="Remove Cookies"
                aria-label="Remove Cookies"
              >
                {cookiesRemoving ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
              </button>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <label style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)', margin: 0 }}>
                {cookiesStatus.hasCookies ? 'Replace Cookies (Paste Text or Upload .txt)' : 'Add Cookies (Paste Text or Upload .txt)'}
              </label>
              <div>
                <input
                  ref={cookiesFileInputRef}
                  type="file"
                  accept=".txt,text/plain"
                  style={{ display: 'none' }}
                  onChange={handleCookiesFileUpload}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => cookiesFileInputRef.current?.click()}
                  disabled={cookiesUploading || cookiesSaving}
                >
                  {cookiesUploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                  <span>{cookiesUploading ? 'Uploading...' : 'Upload .txt File'}</span>
                </button>
              </div>
            </div>

            <textarea
              className="input-field"
              rows={5}
              value={cookiesTextInput}
              onChange={(e) => {
                setCookiesTextInput(e.target.value);
                if (cookiesError) setCookiesError('');
              }}
              placeholder={'# Netscape HTTP Cookie File\n.youtube.com\tTRUE\t/\tTRUE\t1893456000\tSID\t...'}
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              style={{
                width: '100%',
                resize: 'vertical',
                minHeight: '110px',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                fontSize: '0.78rem',
                lineHeight: 1.45
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleSavePastedCookies}
                disabled={cookiesSaving || cookiesUploading || !cookiesTextInput.trim()}
              >
                {cookiesSaving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                <span>{cookiesSaving ? 'Saving...' : 'Save Cookies'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Notification Preferences Card */}
        <div className="settings-center-card glass-panel animate-fade-in">
          <h3>Notification Preferences</h3>
          <p>Configure how you want to be notified for incoming messages in user and group chats.</p>
          
          <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* Direct Chats Settings */}
            <div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--primary)', borderBottom: '1px solid var(--glass-border)', paddingBottom: '8px', marginBottom: '12px' }}>
                Direct / User Chats
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {/* Sound Alert Toggle */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>Sound Alerts</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Play a chime when a new message is received</div>
                  </div>
                  <button 
                    type="button" 
                    className="toggle-btn"
                    onClick={() => setNotificationSettings(prev => ({
                      ...prev,
                      userChats: { ...prev.userChats, soundEnabled: !prev.userChats.soundEnabled }
                    }))}
                  >
                    {notificationSettings.userChats.soundEnabled ? <ToggleRight size={38} className="toggle-on" style={{ color: 'var(--primary)' }} /> : <ToggleLeft size={38} className="toggle-off" style={{ color: 'var(--text-muted)' }} />}
                  </button>
                </div>

                {/* In-App Toast Toggle */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>In-App Toast Banners</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Show floating alerts on your screen</div>
                  </div>
                  <button 
                    type="button" 
                    className="toggle-btn"
                    onClick={() => setNotificationSettings(prev => ({
                      ...prev,
                      userChats: { ...prev.userChats, inAppBannerEnabled: !prev.userChats.inAppBannerEnabled }
                    }))}
                  >
                    {notificationSettings.userChats.inAppBannerEnabled ? <ToggleRight size={38} className="toggle-on" style={{ color: 'var(--primary)' }} /> : <ToggleLeft size={38} className="toggle-off" style={{ color: 'var(--text-muted)' }} />}
                  </button>
                </div>

                {/* Desktop Native Toggle */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>Desktop Push Notifications</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Receive notifications when the app is in background</div>
                  </div>
                  <button 
                    type="button" 
                    className="toggle-btn"
                    onClick={() => {
                      if (!notificationSettings.userChats.desktopEnabled) {
                        requestNotificationPermission('userChats');
                      } else {
                        setNotificationSettings(prev => ({
                          ...prev,
                          userChats: { ...prev.userChats, desktopEnabled: false }
                        }));
                      }
                    }}
                  >
                    {notificationSettings.userChats.desktopEnabled ? <ToggleRight size={38} className="toggle-on" style={{ color: 'var(--primary)' }} /> : <ToggleLeft size={38} className="toggle-off" style={{ color: 'var(--text-muted)' }} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Group Chats Settings */}
            <div style={{ marginTop: '10px' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--primary)', borderBottom: '1px solid var(--glass-border)', paddingBottom: '8px', marginBottom: '12px' }}>
                Group Chats
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {/* Sound Alert Toggle */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>Sound Alerts</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Play a chime when a new message is received in groups</div>
                  </div>
                  <button 
                    type="button" 
                    className="toggle-btn"
                    onClick={() => setNotificationSettings(prev => ({
                      ...prev,
                      groupChats: { ...prev.groupChats, soundEnabled: !prev.groupChats.soundEnabled }
                    }))}
                  >
                    {notificationSettings.groupChats.soundEnabled ? <ToggleRight size={38} className="toggle-on" style={{ color: 'var(--primary)' }} /> : <ToggleLeft size={38} className="toggle-off" style={{ color: 'var(--text-muted)' }} />}
                  </button>
                </div>

                {/* In-App Toast Toggle */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>In-App Toast Banners</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Show floating alerts for group messages</div>
                  </div>
                  <button 
                    type="button" 
                    className="toggle-btn"
                    onClick={() => setNotificationSettings(prev => ({
                      ...prev,
                      groupChats: { ...prev.groupChats, inAppBannerEnabled: !prev.groupChats.inAppBannerEnabled }
                    }))}
                  >
                    {notificationSettings.groupChats.inAppBannerEnabled ? <ToggleRight size={38} className="toggle-on" style={{ color: 'var(--primary)' }} /> : <ToggleLeft size={38} className="toggle-off" style={{ color: 'var(--text-muted)' }} />}
                  </button>
                </div>

                {/* Desktop Native Toggle */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>Desktop Push Notifications</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Receive desktop notifications for group messages</div>
                  </div>
                  <button 
                    type="button" 
                    className="toggle-btn"
                    onClick={() => {
                      if (!notificationSettings.groupChats.desktopEnabled) {
                        requestNotificationPermission('groupChats');
                      } else {
                        setNotificationSettings(prev => ({
                          ...prev,
                          groupChats: { ...prev.groupChats, desktopEnabled: false }
                        }));
                      }
                    }}
                  >
                    {notificationSettings.groupChats.desktopEnabled ? <ToggleRight size={38} className="toggle-on" style={{ color: 'var(--primary)' }} /> : <ToggleLeft size={38} className="toggle-off" style={{ color: 'var(--text-muted)' }} />}
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* PWA / App Installation Card */}
        <div className="settings-center-card glass-panel animate-fade-in">
          <h3>Desktop & Mobile App</h3>
          <p>Install Alaap as a Progressive Web App (PWA) to run it as a native standalone app with a dedicated window, startup shortcut, and improved system integration.</p>
          
          <div style={{ marginTop: '15px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(0, 0, 0, 0.2)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div className="status-dot online" style={{ position: 'static', display: 'inline-block' }}></div>
                <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>
                  App Status
                </span>
              </div>
              <span className="admin-badge" style={{ background: (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) ? 'var(--accent-emerald)' : 'var(--primary)', color: '#fff', padding: '2px 8px', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', fontWeight: 600 }}>
                {(window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) ? 'Running Standalone (App Mode)' : 'Running in Browser'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(0, 0, 0, 0.2)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)' }}>
              <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>
                App Version
              </span>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', background: 'var(--bg-secondary)', border: '1px solid var(--glass-border)', padding: '2px 10px', borderRadius: 'var(--radius-sm)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
                v{APP_VERSION}
              </span>
            </div>

            {(window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) ? (
              (window.matchMedia('(max-width: 768px)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))) ? null : (
                <div className="admin-alert success" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Sparkles size={18} />
                  <span>You are running Alaap in desktop app mode. Updates are automatically synced in the background.</span>
                </div>
              )
            ) : deferredPrompt ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Alaap is ready to install on your device. Click the button below to complete the setup.</p>
                <button 
                  type="button" 
                  className="btn btn-primary" 
                  onClick={async () => {
                    if (!deferredPrompt) return;
                    deferredPrompt.prompt();
                    const { outcome } = await deferredPrompt.userChoice;
                    if (outcome === 'accepted') {
                      setDeferredPrompt(null);
                    }
                  }}
                  style={{ width: 'fit-content' }}
                >
                  <Download size={16} />
                  <span>Install Alaap App</span>
                </button>
              </div>
            ) : (
              <div className="admin-alert" style={{ margin: 0, background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)', display: 'flex', alignItems: 'start', gap: '10px', border: '1px dashed var(--glass-border)' }}>
                <Info size={18} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--primary)' }} />
                <div style={{ fontSize: '0.85rem' }}>
                  To install Alaap on this device, look for the install icon (<span style={{ fontWeight: 600 }}>⊕</span> or desktop icon) in your browser's address bar, or open the browser menu and select <span style={{ fontWeight: 600 }}>"Add to Home screen"</span> / <span style={{ fontWeight: 600 }}>"Install Alaap"</span>.
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="settings-center-card glass-panel danger-zone-card animate-fade-in">
          <h3>Logout & Session</h3>
          <p>Sign out of your account on this device. You will need to log back in to access your chats.</p>
          <div className="danger-zone-action">
            <button className="btn btn-secondary text-danger" onClick={logout}>
              <LogOut size={16} />
              <span>Logout Account</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Profile Photo Bottom Action Sheet */}
      {showMobilePhotoSheet && (
        <div
          className="profile-photo-sheet-backdrop"
          onClick={() => setShowMobilePhotoSheet(false)}
        >
          <div
            className="profile-photo-sheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Profile photo options"
          >
            <div className="profile-photo-sheet-handle" />
            <div className="profile-photo-sheet-title">Profile Photo</div>
            <button
              type="button"
              className="profile-photo-sheet-option"
              disabled={!profilePicUrl}
              onClick={() => {
                setShowMobilePhotoSheet(false);
                if (profilePicUrl) setShowProfilePhotoPreview(true);
              }}
            >
              <Eye size={18} />
              <span>{profilePicUrl ? 'See Photo' : 'No Photo Set'}</span>
            </button>
            <button
              type="button"
              className="profile-photo-sheet-option"
              onClick={() => {
                setShowMobilePhotoSheet(false);
                profilePicFileInputRef.current?.click();
              }}
            >
              <Upload size={18} />
              <span>Upload Photo</span>
            </button>
            <button
              type="button"
              className="profile-photo-sheet-cancel"
              onClick={() => setShowMobilePhotoSheet(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Profile Photo Fullscreen Preview Modal */}
      {showProfilePhotoPreview && profilePicUrl && (
        <div
          className="modal-overlay lightbox-overlay animate-fade-in"
          onClick={() => setShowProfilePhotoPreview(false)}
        >
          <button
            type="button"
            className="icon-btn lightbox-close-btn"
            onClick={() => setShowProfilePhotoPreview(false)}
            title="Close preview"
          >
            <X size={24} />
          </button>
          <div
            className="lightbox-content-container"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={profilePicUrl}
              alt="Profile Photo"
              className="lightbox-image"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
