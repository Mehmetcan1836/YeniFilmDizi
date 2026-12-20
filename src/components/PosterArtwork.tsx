import React, { useState } from 'react';
import type { MediaItem } from '../types/media';

interface PosterArtworkProps {
  title: string;
  year?: number;
  posterUrl?: string;
  palette: MediaItem['posterPalette'];
  className?: string;
  priority?: boolean;
}

function MotifSvg({ motif, accent }: { motif: MediaItem['posterPalette']['motif']; accent: string }) {
  if (motif === 'monolith') {
    return (
      <svg viewBox="0 0 200 280" className="absolute inset-0 w-full h-full opacity-55" aria-hidden="true">
        <defs>
          <linearGradient id="monoGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.35" />
            <stop offset="100%" stopColor="#000" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect x="74" y="42" width="52" height="162" rx="2" fill="#090c12" stroke={accent} strokeOpacity="0.35" strokeWidth="1" />
        <rect x="92" y="138" width="16" height="66" fill="url(#monoGlow)" />
        <path d="M0 220 Q100 185 200 220 L200 280 L0 280 Z" fill="#06080d" opacity="0.85" />
      </svg>
    );
  }
  if (motif === 'peaks') {
    return (
      <svg viewBox="0 0 200 280" className="absolute inset-0 w-full h-full opacity-55" aria-hidden="true">
        <circle cx="145" cy="78" r="34" fill={accent} fillOpacity="0.22" />
        <polygon points="0,210 58,125 118,210" fill="#0c0a08" opacity="0.8" />
        <polygon points="75,220 142,110 205,220" fill="#080706" opacity="0.92" />
        <rect x="0" y="210" width="200" height="70" fill="#080706" opacity="0.95" />
      </svg>
    );
  }
  if (motif === 'lantern') {
    return (
      <svg viewBox="0 0 200 280" className="absolute inset-0 w-full h-full opacity-60" aria-hidden="true">
        <circle cx="100" cy="112" r="46" fill={accent} fillOpacity="0.2" />
        <circle cx="62" cy="84" r="5" fill={accent} fillOpacity="0.55" />
        <circle cx="142" cy="128" r="4" fill={accent} fillOpacity="0.45" />
        <circle cx="122" cy="68" r="3" fill={accent} fillOpacity="0.6" />
        <path d="M0 198 Q65 170 130 196 T200 190 L200 280 L0 280 Z" fill="#0b0810" opacity="0.85" />
      </svg>
    );
  }
  if (motif === 'abyss') {
    return (
      <svg viewBox="0 0 200 280" className="absolute inset-0 w-full h-full opacity-55" aria-hidden="true">
        <path d="M40 280 L40 135 A60 60 0 0 1 160 135 L160 280" fill="none" stroke={accent} strokeOpacity="0.32" strokeWidth="14" />
        <circle cx="100" cy="145" r="24" fill={accent} fillOpacity="0.16" />
        <circle cx="68" cy="92" r="2" fill="#fff" fillOpacity="0.3" />
        <circle cx="138" cy="70" r="2.5" fill="#fff" fillOpacity="0.25" />
      </svg>
    );
  }
  if (motif === 'noir') {
    return (
      <svg viewBox="0 0 200 280" className="absolute inset-0 w-full h-full opacity-50" aria-hidden="true">
        <polygon points="100,45 185,260 15,260" fill={accent} fillOpacity="0.14" />
        <rect x="97" y="42" width="6" height="6" rx="3" fill={accent} fillOpacity="0.85" />
        <line x1="0" y1="215" x2="200" y2="215" stroke="#fff" strokeOpacity="0.08" strokeWidth="1" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 200 280" className="absolute inset-0 w-full h-full opacity-50" aria-hidden="true">
      <circle cx="100" cy="150" r="64" fill="none" stroke={accent} strokeOpacity="0.28" strokeWidth="1.5" />
      <circle cx="100" cy="150" r="36" fill={accent} fillOpacity="0.16" />
      <line x1="0" y1="185" x2="200" y2="185" stroke={accent} strokeOpacity="0.25" strokeWidth="1" />
    </svg>
  );
}

export function PosterArtwork({
  title,
  year,
  posterUrl,
  palette,
  className = '',
  priority = false,
}: PosterArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (posterUrl && !imgFailed) {
    return (
      <img
        src={posterUrl}
        alt={title}
        loading={priority ? 'eager' : 'lazy'}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden flex flex-col justify-end p-4 select-none ${className}`}
      style={{
        background: `linear-gradient(155deg, ${palette.from} 0%, ${palette.via} 48%, ${palette.to} 100%)`,
      }}
      role="img"
      aria-label={title}
    >
      <MotifSvg motif={palette.motif} accent={palette.accent} />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(to top, rgba(6,8,12,0.88) 0%, rgba(6,8,12,0.18) 55%, rgba(255,255,255,0.03) 100%)',
        }}
      />
      <div className="relative z-10">
        {year && (
          <p className="text-[11px] font-medium tracking-wider text-white/60 tabular-nums mb-1">
            {year}
          </p>
        )}
        <p className="font-display text-lg font-bold leading-tight text-white/95 line-clamp-2">
          {title}
        </p>
      </div>
    </div>
  );
}
