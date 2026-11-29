import React, { useId } from 'react';

export function AlaapLogo({ size = 64, showTile = true, className = '', style = {} }) {
  const uid = useId().replace(/:/g, '');

  if (!showTile) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="68 122 376 276"
        width={size}
        height={Math.round(size * 0.74)}
        fill="none"
        className={className}
        style={style}
        aria-label="Alaap Paper Envelope Logo"
      >
        <defs>
          <linearGradient id={`top-${uid}`} x1="256" y1="142" x2="256" y2="302" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fafcfa" />
            <stop offset="100%" stopColor="#e5eee8" />
          </linearGradient>
          <linearGradient id={`bot-${uid}`} x1="256" y1="246" x2="256" y2="378" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f2f7f3" />
            <stop offset="100%" stopColor="#d5e3da" />
          </linearGradient>
          <linearGradient id={`lw-${uid}`} x1="92" y1="154" x2="256" y2="366" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ebf3ed" />
            <stop offset="100%" stopColor="#c9dad0" />
          </linearGradient>
          <linearGradient id={`rw-${uid}`} x1="420" y1="154" x2="256" y2="366" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e1ece5" />
            <stop offset="100%" stopColor="#bdd1c5" />
          </linearGradient>
          <linearGradient id={`seal-${uid}`} x1="232" y1="258" x2="280" y2="310" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4cc38a" />
            <stop offset="100%" stopColor="#2f855a" />
          </linearGradient>
          <filter id={`fl-${uid}`} x="80" y="136" width="352" height="196" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#0a140f" floodOpacity="0.22" />
          </filter>
          <clipPath id={`clip-${uid}`}>
            <rect x="88" y="142" width="336" height="236" rx="30" />
          </clipPath>
        </defs>
        <g clipPath={`url(#clip-${uid})`}>
          <rect x="88" y="142" width="336" height="236" rx="30" fill="#276749" />
          <path d="M88 142L256 268L88 378V142Z" fill={`url(#lw-${uid})`} />
          <path d="M424 142L256 268L424 378V142Z" fill={`url(#rw-${uid})`} />
          <path d="M88 378L236 254" stroke="#6b8577" strokeOpacity="0.35" strokeWidth="2.5" />
          <path d="M424 378L276 254" stroke="#6b8577" strokeOpacity="0.35" strokeWidth="2.5" />
          <path d="M88 378L233.5 256.5C246.5 245.6 265.5 245.6 278.5 256.5L424 378H88Z" fill={`url(#bot-${uid})`} />
          <path d="M88 378L233.5 256.5C246.5 245.6 265.5 245.6 278.5 256.5L424 378" stroke="#ffffff" strokeOpacity="0.75" strokeWidth="2.5" />
          <g filter={`url(#fl-${uid})`}>
            <path d="M88 142H424L280.2 275.4C266.5 288.1 245.5 288.1 231.8 275.4L88 142Z" fill={`url(#top-${uid})`} />
          </g>
          <rect x="89.5" y="143.5" width="333" height="233" rx="28.5" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="3" />
        </g>
        <circle cx="256" cy="276" r="21" fill={`url(#seal-${uid})`} stroke="#fafcfa" strokeWidth="4" />
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      fill="none"
      className={className}
      style={style}
      aria-label="Alaap Logo"
    >
      <defs>
        <linearGradient id={`bg-${uid}`} x1="64" y1="32" x2="448" y2="480" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#181c1a" />
          <stop offset="100%" stopColor="#0e100f" />
        </linearGradient>
        <radialGradient id={`glow-${uid}`} cx="50%" cy="28%" r="58%">
          <stop offset="0%" stopColor="#4cc38a" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#2f855a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`top-${uid}`} x1="256" y1="142" x2="256" y2="302" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fafcfa" />
          <stop offset="100%" stopColor="#e5eee8" />
        </linearGradient>
        <linearGradient id={`bot-${uid}`} x1="256" y1="246" x2="256" y2="378" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f2f7f3" />
          <stop offset="100%" stopColor="#d5e3da" />
        </linearGradient>
        <linearGradient id={`lw-${uid}`} x1="92" y1="154" x2="256" y2="366" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ebf3ed" />
          <stop offset="100%" stopColor="#c9dad0" />
        </linearGradient>
        <linearGradient id={`rw-${uid}`} x1="420" y1="154" x2="256" y2="366" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e1ece5" />
          <stop offset="100%" stopColor="#bdd1c5" />
        </linearGradient>
        <linearGradient id={`seal-${uid}`} x1="232" y1="258" x2="280" y2="310" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4cc38a" />
          <stop offset="100%" stopColor="#2f855a" />
        </linearGradient>
        <filter id={`sh-${uid}`} x="64" y="120" width="384" height="296" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="12" stdDeviation="12" floodColor="#000000" floodOpacity="0.45" />
        </filter>
        <filter id={`fl-${uid}`} x="80" y="136" width="352" height="196" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#0a140f" floodOpacity="0.22" />
        </filter>
        <clipPath id={`clip-${uid}`}>
          <rect x="88" y="142" width="336" height="236" rx="30" />
        </clipPath>
      </defs>

      <rect x="16" y="16" width="480" height="480" rx="112" fill={`url(#bg-${uid})`} />
      <rect x="16" y="16" width="480" height="480" rx="112" fill={`url(#glow-${uid})`} />
      <rect x="18" y="18" width="476" height="476" rx="110" stroke="#ecefe9" strokeOpacity="0.1" strokeWidth="4" />

      <g filter={`url(#sh-${uid})`}>
        <g clipPath={`url(#clip-${uid})`}>
          <rect x="88" y="142" width="336" height="236" rx="30" fill="#276749" />
          <path d="M88 142L256 268L88 378V142Z" fill={`url(#lw-${uid})`} />
          <path d="M424 142L256 268L424 378V142Z" fill={`url(#rw-${uid})`} />
          <path d="M88 378L236 254" stroke="#6b8577" strokeOpacity="0.35" strokeWidth="2.5" />
          <path d="M424 378L276 254" stroke="#6b8577" strokeOpacity="0.35" strokeWidth="2.5" />
          <path d="M88 378L233.5 256.5C246.5 245.6 265.5 245.6 278.5 256.5L424 378H88Z" fill={`url(#bot-${uid})`} />
          <path d="M88 378L233.5 256.5C246.5 245.6 265.5 245.6 278.5 256.5L424 378" stroke="#ffffff" strokeOpacity="0.75" strokeWidth="2.5" />
          <g filter={`url(#fl-${uid})`}>
            <path d="M88 142H424L280.2 275.4C266.5 288.1 245.5 288.1 231.8 275.4L88 142Z" fill={`url(#top-${uid})`} />
          </g>
          <rect x="89.5" y="143.5" width="333" height="233" rx="28.5" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="3" />
        </g>
        <circle cx="256" cy="276" r="21" fill={`url(#seal-${uid})`} stroke="#fafcfa" strokeWidth="4" />
      </g>
    </svg>
  );
}

export default AlaapLogo;
