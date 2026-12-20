import React from 'react';
import { Play } from 'lucide-react';
import { formatAudioLabel } from '../data/catalog';
import type { RecentEpisodeItem } from '../types/media';
import { PosterArtwork } from './PosterArtwork';

interface EpisodeCardProps {
  episode: RecentEpisodeItem;
  onPlay: (episode: RecentEpisodeItem) => void;
}

export function EpisodeCard({ episode, onPlay }: EpisodeCardProps) {
  const code = `S${String(episode.seasonNumber).padStart(2, '0')} E${String(episode.episodeNumber).padStart(2, '0')}`;

  return (
    <article
      onClick={() => onPlay(episode)}
      className="group flex items-center gap-3.5 p-2.5 rounded-xl bg-white dark:bg-[#13161c] border border-black/8 dark:border-white/6 hover:border-[#e53935]/40 transition-all duration-200 cursor-pointer"
    >
      <div className="relative w-[68px] aspect-[3/4] shrink-0 rounded-lg overflow-hidden bg-black">
        <PosterArtwork
          title={episode.seriesTitle}
          posterUrl={episode.posterUrl}
          palette={episode.posterPalette}
          className="transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <Play className="w-5 h-5 text-white fill-white" />
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#e53935] tabular-nums">
          <span>{code}</span>
          <span className="text-neutral-400 dark:text-neutral-500" aria-hidden="true">·</span>
          <span className="text-neutral-600 dark:text-neutral-400 font-medium">{episode.addedLabel}</span>
        </div>
        <h3 className="mt-0.5 font-display text-[15px] font-semibold text-neutral-900 dark:text-white truncate group-hover:text-[#e53935] transition-colors">
          {episode.seriesTitle}
        </h3>
        <p className="text-xs text-neutral-600 dark:text-neutral-400 truncate mt-0.5">
          {episode.episodeTitle}
        </p>
        <p className="text-[11px] text-neutral-500 dark:text-neutral-500 mt-1">
          {formatAudioLabel(episode.audioType)}
        </p>
      </div>
    </article>
  );
}
