import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Clock,
  Film,
  Heart,
  Play,
  Star,
} from 'lucide-react';
import { MediaCard } from '../components/MediaCard';
import { MediaShelf } from '../components/MediaShelf';
import { PosterArtwork } from '../components/PosterArtwork';
import { TrailerModal } from '../components/TrailerModal';
import { useAuth } from '../context/AuthContext';
import { formatAudioLabel } from '../data/catalog';
import { fetchMediaDetail, fetchSeasonEpisodes, getSimilarItems, trackMediaView } from '../services/tmdb';
import type { AppRoute, Episode, MediaItem, MediaType } from '../types/media';

interface DetailPageProps {
  mediaType: MediaType;
  id: string;
  catalogPool: MediaItem[];
  onNavigate: (route: AppRoute) => void;
}

export function DetailPage({ mediaType, id, catalogPool, onNavigate }: DetailPageProps) {
  const { isInWatchlist, isFavorite, toggleWatchlist, toggleFavorite, history } = useAuth();
  const [item, setItem] = useState<MediaItem | null>(() =>
    catalogPool.find((m) => m.id === id) || null
  );
  const [loading, setLoading] = useState(!item);
  const [activeSeason, setActiveSeason] = useState(1);
  const [liveEpisodes, setLiveEpisodes] = useState<Episode[] | null>(null);
  const [trailerOpen, setTrailerOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLiveEpisodes(null);
    fetchMediaDetail(mediaType, id).then((detail) => {
      if (cancelled) return;
      if (detail) {
        setItem(detail);
        setActiveSeason(detail.seasons?.[0]?.seasonNumber || 1);
        void trackMediaView(detail);
      } else {
        setItem(catalogPool.find((m) => m.id === id) || null);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [mediaType, id, catalogPool]);

  useEffect(() => {
    if (!item || item.mediaType === 'movie' || !/^\d+$/.test(item.id)) {
      setLiveEpisodes(null);
      return;
    }
    let cancelled = false;
    fetchSeasonEpisodes(item.id, activeSeason).then((eps) => {
      if (!cancelled) setLiveEpisodes(eps);
    });
    return () => {
      cancelled = true;
    };
  }, [item, activeSeason]);

  const similar = useMemo(
    () => (item ? getSimilarItems(item, catalogPool) : []),
    [item, catalogPool]
  );

  const historyMatch = useMemo(
    () =>
      item ? history.find((h) => h.mediaType === item.mediaType && h.mediaId === item.id) : undefined,
    [history, item]
  );

  if (loading && !item) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#e53935] border-t-transparent animate-spin mx-auto mb-3" />
        <p className="text-sm text-neutral-500 dark:text-neutral-400">İçerik yükleniyor...</p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-neutral-900 dark:text-white mb-2">
          İçerik bulunamadı
        </h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6">
          Aradığınız dizi veya film kaldırılmış olabilir.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'home' })}
          className="px-5 py-2.5 rounded-xl bg-[#e53935] text-white text-sm font-semibold cursor-pointer"
        >
          Ana Sayfaya Dön
        </button>
      </div>
    );
  }

  const saved = isInWatchlist(item);
  const fav = isFavorite(item);
  const backdrop = item.backdropUrl || item.posterUrl;
  const currentSeason =
    item.seasons?.find((s) => s.seasonNumber === activeSeason) || item.seasons?.[0];

  const handleStartWatching = (season?: number, episode?: number) => {
    const targetSeason =
      item.mediaType === 'movie'
        ? 0
        : season ?? historyMatch?.seasonNumber ?? item.seasons?.[0]?.seasonNumber ?? 1;
    const targetEpisode =
      item.mediaType === 'movie'
        ? 0
        : episode ?? historyMatch?.episodeNumber ?? 1;

    onNavigate({
      name: 'player',
      mediaType: item.mediaType,
      id: item.id,
      season: targetSeason,
      episode: targetEpisode,
    });
  };

  return (
    <div className="pb-12">
      {/* Large Backdrop Hero */}
      <section className="relative overflow-hidden bg-[#090b0f] border-b border-white/8">
        {backdrop && (
          <img
            src={backdrop}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-40 blur-[2px] scale-105"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(11,13,16,0.68) 0%, rgba(11,13,16,0.92) 72%, rgba(11,13,16,1) 100%)',
          }}
        />

        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pb-16">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="inline-flex items-center gap-1.5 text-sm text-neutral-300 hover:text-white transition-colors mb-7 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Geri Dön</span>
          </button>

          <div className="flex flex-col md:flex-row gap-8 lg:gap-10 items-start">
            {/* Left Poster */}
            <div className="w-52 sm:w-64 lg:w-72 aspect-[3/4] shrink-0 rounded-2xl overflow-hidden bg-black border border-white/12 shadow-2xl mx-auto md:mx-0">
              <PosterArtwork
                title={item.title}
                year={item.year}
                posterUrl={item.posterUrl}
                palette={item.posterPalette}
                priority
              />
            </div>

            {/* Right Metadata */}
            <div className="flex-1 min-w-0">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight [text-wrap:balance]">
                {item.title}
              </h1>
              {item.originalTitle && item.originalTitle !== item.title && (
                <p className="mt-1.5 text-sm text-neutral-400">{item.originalTitle}</p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2.5 text-sm text-neutral-200 tabular-nums">
                <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                  <Star className="w-4 h-4 fill-current" />
                  {item.rating.toFixed(1)} IMDb
                </span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span>{item.year}</span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-neutral-400" />
                  {item.durationMinutes} dk
                </span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span>{formatAudioLabel(item.audioType)}</span>
              </div>

              {item.genres.length > 0 && (
                <p className="mt-3 text-sm text-neutral-300">
                  <span className="text-neutral-500">Türler:</span> {item.genres.join(' · ')}
                </p>
              )}

              <p className="mt-5 text-sm sm:text-base text-neutral-200 leading-relaxed max-w-3xl">
                {item.overview}
              </p>

              {/* Director & Cast */}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm max-w-2xl border-t border-white/10 pt-5">
                <div>
                  <p className="text-neutral-500 text-xs mb-1">Yönetmen</p>
                  <p className="text-white font-medium">{item.director}</p>
                </div>
                {item.cast.length > 0 && (
                  <div>
                    <p className="text-neutral-500 text-xs mb-1">Oyuncular</p>
                    <p className="text-neutral-200 leading-relaxed">
                      {item.cast.slice(0, 4).map((c) => c.name).join(', ')}
                    </p>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleStartWatching()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#e53935] hover:bg-[#f04a46] text-white text-sm font-semibold shadow-lg transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    {historyMatch
                      ? item.mediaType === 'movie'
                        ? `Devam Et (%${historyMatch.progressPercent})`
                        : `Devam Et (S${String(historyMatch.seasonNumber).padStart(2, '0')}E${String(historyMatch.episodeNumber).padStart(2, '0')})`
                      : 'İzlemeye Başla'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setTrailerOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/12 hover:bg-white/20 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Film className="w-4 h-4" />
                  <span>Fragmanı İzle</span>
                </button>

                <button
                  type="button"
                  onClick={() => void toggleWatchlist(item)}
                  className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer border ${
                    saved
                      ? 'bg-white text-black border-white'
                      : 'bg-black/40 hover:bg-white/15 text-white border-white/20'
                  }`}
                >
                  {saved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                  <span>{saved ? 'Listemde' : 'Listeme Ekle'}</span>
                </button>

                <button
                  type="button"
                  aria-label={fav ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                  onClick={() => void toggleFavorite(item)}
                  className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                    fav
                      ? 'bg-rose-600/20 border-rose-500 text-rose-400'
                      : 'bg-black/40 border-white/20 text-neutral-200 hover:bg-white/15'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 mt-12 space-y-16">
        {/* Seasons & Episodes (TV / Anime) */}
        {item.seasons && item.seasons.length > 0 && currentSeason && (
          <section>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h2 className="font-display text-2xl font-bold text-neutral-900 dark:text-white">
                Bölümler
              </h2>

              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-black/5 dark:bg-[#13161c] self-start">
                {item.seasons.map((s) => {
                  const active = s.seasonNumber === currentSeason.seasonNumber;
                  return (
                    <button
                      key={s.seasonNumber}
                      type="button"
                      onClick={() => setActiveSeason(s.seasonNumber)}
                      className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-white dark:bg-[#1f2430] text-neutral-900 dark:text-white shadow-sm'
                          : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                      }`}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {(liveEpisodes && liveEpisodes.length > 0 ? liveEpisodes : currentSeason.episodes).map((ep) => {
                const isLastWatched =
                  historyMatch &&
                  historyMatch.seasonNumber === ep.seasonNumber &&
                  historyMatch.episodeNumber === ep.episodeNumber;
                return (
                  <article
                    key={`${ep.seasonNumber}_${ep.episodeNumber}`}
                    onClick={() => handleStartWatching(ep.seasonNumber, ep.episodeNumber)}
                    className={`group flex items-start gap-4 p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isLastWatched
                        ? 'bg-[#e53935]/8 border-[#e53935]/40'
                        : 'bg-white dark:bg-[#13161c] border-black/8 dark:border-white/8 hover:border-[#e53935]/40'
                    }`}
                  >
                    {ep.stillUrl ? (
                      <img
                        src={ep.stillUrl}
                        alt={ep.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-24 aspect-video rounded-lg object-cover shrink-0 bg-black"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-lg bg-black/6 dark:bg-white/6 group-hover:bg-[#e53935] text-neutral-800 dark:text-neutral-200 group-hover:text-white flex items-center justify-center font-display font-bold text-sm tabular-nums shrink-0 transition-colors">
                        {String(ep.episodeNumber).padStart(2, '0')}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-base font-semibold text-neutral-900 dark:text-white truncate group-hover:text-[#e53935] transition-colors">
                          {ep.title}
                        </h3>
                        <span className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums shrink-0">
                          {ep.durationMinutes} dk
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                        {ep.overview}
                      </p>
                      <div className="mt-2 flex items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                        <span>{formatAudioLabel(ep.audioType)}</span>
                        {isLastWatched && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#e53935] font-semibold">Son izlenen</span>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Cast Grid */}
        {item.cast.length > 0 && (
          <section>
            <h2 className="font-display text-2xl font-bold text-neutral-900 dark:text-white mb-5">
              Oyuncu Kadrosu
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
              {item.cast.map((person) => (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => onNavigate({ name: 'actor', id: person.id })}
                  className="p-3.5 rounded-xl bg-white dark:bg-[#13161c] border border-black/8 dark:border-white/6 hover:border-[#e53935]/40 text-left transition-colors cursor-pointer flex items-center gap-3"
                >
                  {person.profileUrl && (
                    <img
                      src={person.profileUrl}
                      alt={person.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-lg object-cover shrink-0 bg-black/20"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-display text-sm font-semibold text-neutral-900 dark:text-white truncate">
                      {person.name}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                      {person.character}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Similar Titles */}
        {similar.length > 0 && (
          <MediaShelf title="Benzer İçerikler">
            {similar.map((sim) => (
              <MediaCard
                key={`sim-${sim.mediaType}-${sim.id}`}
                item={sim}
                onOpenDetail={(m) =>
                  onNavigate({ name: 'detail', mediaType: m.mediaType, id: m.id })
                }
              />
            ))}
          </MediaShelf>
        )}
      </div>

      <TrailerModal item={trailerOpen ? item : null} onClose={() => setTrailerOpen(false)} />
    </div>
  );
}
