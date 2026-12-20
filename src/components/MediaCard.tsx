import React from 'react';
import { Bookmark, Check, Play, Star } from 'lucide-react';
import { formatAudioLabel } from '../data/catalog';
import type { MediaItem } from '../types/media';
import { useAuth } from '../context/AuthContext';
import { PosterArtwork } from './PosterArtwork';

interface MediaCardProps {
  item: MediaItem;
  onOpenDetail: (item: MediaItem) => void;
  onQuickPlay?: (item: MediaItem) => void;
  size?: 'default' | 'large';
}

export function MediaCard({ item, onOpenDetail, onQuickPlay, size = 'default' }: MediaCardProps) {
  const { isInWatchlist, toggleWatchlist } = useAuth();
  const saved = isInWatchlist(item);

  return (
    <article
      className={`group relative shrink-0 snap-start flex flex-col cursor-pointer focus-within:outline-none ${
        size === 'large'
          ? 'w-[190px] sm:w-[220px] lg:w-[245px]'
          : 'w-[152px] sm:w-[176px] lg:w-[192px]'
      }`}
      onClick={() => onOpenDetail(item)}
    >
      <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden bg-[#13161c] border border-black/10 dark:border-white/8 transition-transform duration-200 ease-out group-hover:-translate-y-1 group-hover:shadow-2xl group-hover:shadow-black/50">
        <PosterArtwork
          title={item.title}
          year={item.year}
          posterUrl={item.posterUrl}
          palette={item.posterPalette}
          className="transition-transform duration-300 ease-out group-hover:scale-105"
        />

        {/* Subtle gradient scrim on hover for action legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/35 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />

        {/* Quiet top-left label only for featured badge */}
        {item.badge && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/75 backdrop-blur-sm text-[11px] font-semibold text-white tracking-wide">
            {item.badge}
          </span>
        )}

        {/* Top-right IMDb numeric readout */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/75 backdrop-blur-sm text-[11px] font-semibold text-amber-400 tabular-nums">
          <Star className="w-3 h-3 fill-amber-400" />
          <span>{item.rating.toFixed(1)}</span>
        </div>

        {/* Hover quick actions */}
        <div className="absolute inset-x-2.5 bottom-2.5 flex items-center gap-2 opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onQuickPlay) {
                onQuickPlay(item);
              } else {
                onOpenDetail(item);
              }
            }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#e53935] hover:bg-[#f04a46] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>İzle</span>
          </button>
          <button
            type="button"
            aria-label={saved ? 'Listemden çıkar' : 'Listeme ekle'}
            onClick={(e) => {
              e.stopPropagation();
              void toggleWatchlist(item);
            }}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              saved
                ? 'bg-white text-black'
                : 'bg-black/75 hover:bg-white/20 text-white border border-white/20'
            }`}
          >
            {saved ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Unboxed clean metadata directly underneath */}
      <div className="pt-2.5 px-0.5">
        <h3 className="font-display text-[15px] font-semibold text-neutral-900 dark:text-white leading-snug truncate group-hover:text-[#e53935] transition-colors">
          {item.title}
        </h3>
        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-400 tabular-nums truncate">
          <span>{item.year}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{formatAudioLabel(item.audioType)}</span>
        </div>
      </div>
    </article>
  );
}
