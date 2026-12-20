import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Info, Play, Star } from 'lucide-react';
import { EpisodeCard } from '../components/EpisodeCard';
import { MediaCard } from '../components/MediaCard';
import { MediaShelf } from '../components/MediaShelf';
import { PosterArtwork } from '../components/PosterArtwork';
import { SpinWheel } from '../components/SpinWheel';
import { useAuth } from '../context/AuthContext';
import { formatAudioLabel } from '../data/catalog';
import type { HomeCatalogData } from '../services/tmdb';
import type { AppRoute, MediaItem, RecentEpisodeItem } from '../types/media';

interface HomePageProps {
  catalog: HomeCatalogData;
  onNavigate: (route: AppRoute) => void;
}

type MovieAudioFilter = 'all' | 'dublaj' | 'altyazi';

export function HomePage({ catalog, onNavigate }: HomePageProps) {
  const { history, isInWatchlist, toggleWatchlist } = useAuth();
  const [movieAudioFilter, setMovieAudioFilter] = useState<MovieAudioFilter>('all');

  const featured = catalog.featured;
  const featuredSaved = isInWatchlist(featured);

  const filteredNewMovies = useMemo(() => {
    if (movieAudioFilter === 'all') return catalog.newMovies;
    return catalog.newMovies.filter(
      (m) => m.audioType === movieAudioFilter || m.audioType === 'both'
    );
  }, [catalog.newMovies, movieAudioFilter]);

  const openDetail = (item: MediaItem) =>
    onNavigate({ name: 'detail', mediaType: item.mediaType, id: item.id });

  const openPlayer = (item: MediaItem, season = 1, episode = 1) =>
    onNavigate({
      name: 'player',
      mediaType: item.mediaType,
      id: item.id,
      season: item.mediaType === 'movie' ? 0 : season,
      episode: item.mediaType === 'movie' ? 0 : episode,
    });

  const handleEpisodePlay = (ep: RecentEpisodeItem) =>
    onNavigate({
      name: 'player',
      mediaType: ep.mediaType,
      id: ep.mediaId,
      season: ep.seasonNumber,
      episode: ep.episodeNumber,
    });

  const heroBackdrop = featured.backdropUrl || featured.posterUrl;

  return (
    <div className="space-y-14 sm:space-y-16 lg:space-y-20">
      {/* Cinematic Hero Banner */}
      <section className="relative w-full min-h-[470px] sm:min-h-[540px] lg:min-h-[600px] flex items-end overflow-hidden bg-[#090b0f]">
        {heroBackdrop && (
          <img
            src={heroBackdrop}
            alt={featured.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-75"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(11,13,16,0.95) 0%, rgba(11,13,16,0.72) 45%, rgba(11,13,16,0.18) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(0deg, rgba(11,13,16,1) 0%, rgba(11,13,16,0.35) 35%, rgba(11,13,16,0.3) 100%)',
          }}
        />

        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16 pt-20">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-semibold text-[#e53935] tracking-wide mb-2">
              Öne Çıkan Yapım
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.06] [text-wrap:balance]">
              {featured.title}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-2.5 text-sm text-neutral-200 tabular-nums">
              <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                <Star className="w-4 h-4 fill-current" />
                {featured.rating.toFixed(1)} IMDb
              </span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span>{featured.year}</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span>{featured.genres.slice(0, 3).join(', ')}</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span>{formatAudioLabel(featured.audioType)}</span>
            </div>

            <p className="mt-4 text-sm sm:text-base text-neutral-300 leading-relaxed max-w-xl line-clamp-3">
              {featured.overview}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => openPlayer(featured)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#e53935] hover:bg-[#f04a46] text-white text-sm font-semibold shadow-lg shadow-black/40 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>İzlemeye Başla</span>
              </button>

              <button
                type="button"
                onClick={() => openDetail(featured)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/12 hover:bg-white/20 backdrop-blur-sm text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Info className="w-4 h-4" />
                <span>Detaylar</span>
              </button>

              <button
                type="button"
                onClick={() => void toggleWatchlist(featured)}
                className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap border ${
                  featuredSaved
                    ? 'bg-white text-black border-white'
                    : 'bg-black/40 hover:bg-white/15 text-white border-white/20'
                }`}
              >
                {featuredSaved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                <span>{featuredSaved ? 'Listemde' : 'Listeme Ekle'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-14 sm:space-y-16 lg:space-y-20">
        {/* Continue Watching Shelf (only when user has history) */}
        {history.length > 0 && (
          <MediaShelf
            title="Kaldığınız Yerden Devam Et"
            actionLabel="Geçmişin Tümü"
            onAction={() => onNavigate({ name: 'profile', tab: 'history' })}
          >
            {history.slice(0, 8).map((entry) => {
              const matched = catalog.allItems.find(
                (i) => i.mediaType === entry.mediaType && i.id === entry.mediaId
              );
              const palette = matched?.posterPalette || {
                from: '#1a1f29',
                via: '#283142',
                to: '#0b0d10',
                accent: '#e53935',
                motif: 'horizon' as const,
              };
              return (
                <article
                  key={`${entry.mediaType}_${entry.mediaId}`}
                  onClick={() =>
                    onNavigate({
                      name: 'player',
                      mediaType: entry.mediaType,
                      id: entry.mediaId,
                      season: entry.seasonNumber,
                      episode: entry.episodeNumber,
                    })
                  }
                  className="group shrink-0 snap-start w-[240px] sm:w-[270px] cursor-pointer"
                >
                  <div className="relative aspect-video rounded-xl overflow-hidden bg-[#13161c] border border-black/10 dark:border-white/8">
                    <PosterArtwork
                      title={entry.title}
                      posterUrl={entry.posterKey || matched?.backdropUrl || matched?.posterUrl}
                      palette={palette}
                      className="transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/45 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="p-3 rounded-full bg-[#e53935] text-white shadow-lg">
                        <Play className="w-5 h-5 fill-current" />
                      </span>
                    </div>
                    <div className="absolute bottom-0 inset-x-0 h-1 bg-white/20">
                      <div
                        className="h-full bg-[#e53935]"
                        style={{ width: `${Math.max(4, entry.progressPercent)}%` }}
                      />
                    </div>
                  </div>
                  <div className="pt-2 px-0.5">
                    <h3 className="font-display text-sm font-semibold text-neutral-900 dark:text-white truncate">
                      {entry.title}
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums mt-0.5 truncate">
                      {entry.mediaType === 'movie'
                        ? `%${entry.progressPercent} izlendi`
                        : `S${String(entry.seasonNumber).padStart(2, '0')} E${String(entry.episodeNumber).padStart(2, '0')} · %${entry.progressPercent}`}
                    </p>
                  </div>
                </article>
              );
            })}
          </MediaShelf>
        )}

        {/* 1. Trend Diziler */}
        <MediaShelf
          title="Trend Diziler"
          subtitle="Bu hafta en çok ilgi gören yerli ve yabancı diziler"
          actionLabel="Tüm Diziler"
          onAction={() => onNavigate({ name: 'catalog', category: 'tv' })}
        >
          {catalog.trendingTV.map((item) => (
            <MediaCard
              key={`trend-tv-${item.id}`}
              item={item}
              onOpenDetail={openDetail}
              onQuickPlay={(m) => openPlayer(m)}
            />
          ))}
        </MediaShelf>

        {/* 2. Bugün Ne İzlesem? Interaktif Çark */}
        <SpinWheel
          items={catalog.allItems}
          onOpenDetail={openDetail}
          onPlay={(m) => openPlayer(m)}
        />

        {/* 3. Son Eklenen Bölümler */}
        <section>
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
                Son Eklenen Bölümler
              </h2>
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                Güncel sezonlardan yayına giren en yeni bölümler
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'catalog', category: 'episodes' })}
              className="text-xs sm:text-sm font-medium text-neutral-600 dark:text-neutral-300 hover:text-[#e53935] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tümünü Gör
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {catalog.recentEpisodes.map((ep) => (
              <EpisodeCard key={ep.id} episode={ep} onPlay={handleEpisodePlay} />
            ))}
          </div>
        </section>

        {/* 4. Yeni Eklenen Diziler */}
        <MediaShelf
          title="Yeni Eklenen Diziler"
          actionLabel="Tümünü Gör"
          onAction={() => onNavigate({ name: 'catalog', category: 'tv' })}
        >
          {catalog.newTV.map((item) => (
            <MediaCard
              key={`new-tv-${item.id}`}
              item={item}
              onOpenDetail={openDetail}
              onQuickPlay={(m) => openPlayer(m)}
            />
          ))}
        </MediaShelf>

        {/* 5. Trend Filmler (Büyük Poster Kartları) */}
        <MediaShelf
          title="Trend Filmler"
          subtitle="Öne çıkan uzun metraj sinema seçkisi"
          actionLabel="Tüm Filmler"
          onAction={() => onNavigate({ name: 'catalog', category: 'movie' })}
        >
          {catalog.trendingMovies.map((item) => (
            <MediaCard
              key={`trend-mov-${item.id}`}
              item={item}
              size="large"
              onOpenDetail={openDetail}
              onQuickPlay={(m) => openPlayer(m)}
            />
          ))}
        </MediaShelf>

        {/* 6. Yeni Eklenen Filmler (Türkçe Dublaj / Altyazı / Tümü filtreli) */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
                Yeni Eklenen Filmler
              </h2>
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                Seslendirme ve altyazı tercihine göre hızlıca filtreleyin
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/5 dark:bg-[#13161c] self-start">
              {[
                { id: 'all' as const, label: 'Tümü' },
                { id: 'dublaj' as const, label: 'Türkçe Dublaj' },
                { id: 'altyazi' as const, label: 'Türkçe Altyazı' },
              ].map((tab) => {
                const active = movieAudioFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMovieAudioFilter(tab.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#1f2430] text-neutral-900 dark:text-white shadow-sm'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredNewMovies.length === 0 ? (
            <div className="rounded-xl border border-dashed border-black/15 dark:border-white/12 py-12 text-center text-sm text-neutral-500">
              Seçili filtreye uygun film bulunamadı.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
              {filteredNewMovies.map((movie) => (
                <div key={`new-mov-${movie.id}`} className="[&>article]:w-full">
                  <MediaCard
                    item={movie}
                    onOpenDetail={openDetail}
                    onQuickPlay={(m) => openPlayer(m)}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Yerli Diziler ve Filmler */}
        {catalog.turkishList.length > 0 && (
          <MediaShelf
            title="Yerli Yapımlar"
            subtitle="Türkiye yapımı öne çıkan dizi ve sinema filmleri"
            actionLabel="Tüm Yerli Yapımlar"
            onAction={() => onNavigate({ name: 'catalog', category: 'turkish' })}
          >
            {catalog.turkishList.map((item) => (
              <MediaCard
                key={`tr-${item.mediaType}-${item.id}`}
                item={item}
                onOpenDetail={openDetail}
                onQuickPlay={(m) => openPlayer(m)}
              />
            ))}
          </MediaShelf>
        )}

        {/* Anime Keşif Rafı */}
        <MediaShelf
          title="Popüler Anime Seçkisi"
          actionLabel="Tüm Animeler"
          onAction={() => onNavigate({ name: 'catalog', category: 'anime' })}
        >
          {catalog.animeList.map((item) => (
            <MediaCard
              key={`anime-${item.id}`}
              item={item}
              onOpenDetail={openDetail}
              onQuickPlay={(m) => openPlayer(m)}
            />
          ))}
        </MediaShelf>
      </div>
    </div>
  );
}
