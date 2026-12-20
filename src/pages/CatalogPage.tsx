import React, { useEffect, useMemo, useState } from 'react';
import { EpisodeCard } from '../components/EpisodeCard';
import { MediaCard } from '../components/MediaCard';
import { fetchCatalogPage, type HomeCatalogData } from '../services/tmdb';
import type { AppRoute, CatalogCategory, MediaItem, RecentEpisodeItem } from '../types/media';

interface CatalogPageProps {
  category: CatalogCategory;
  initialGenre?: string;
  catalog: HomeCatalogData;
  onNavigate: (route: AppRoute) => void;
}

const HEADINGS: Record<CatalogCategory, { title: string; desc: string }> = {
  tv: { title: 'Diziler', desc: 'En popüler ve yeni başlayan yerli-yabancı dizileri keşfedin.' },
  movie: { title: 'Filmler', desc: 'Türkçe dublaj ve altyazı seçenekli geniş film arşivi.' },
  anime: { title: 'Anime', desc: 'Öne çıkan Japon animasyon dizileri ve özel yapımlar.' },
  turkish: { title: 'Yerli Yapımlar', desc: 'Türkiye yapımı en sevilen dizi ve sinema filmleri.' },
  episodes: { title: 'Yeni Bölümler', desc: 'Platforma son eklenen güncel dizi ve anime bölümleri.' },
};

export function CatalogPage({
  category,
  initialGenre = 'all',
  catalog,
  onNavigate,
}: CatalogPageProps) {
  const [genre, setGenre] = useState(initialGenre);
  const [audio, setAudio] = useState<'all' | 'dublaj' | 'altyazi'>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'rating'>('popular');
  const [extraItems, setExtraItems] = useState<MediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    setGenre(initialGenre || 'all');
  }, [initialGenre, category]);

  useEffect(() => {
    setExtraItems([]);
    setPage(1);
  }, [category]);

  const meta = HEADINGS[category];

  const items = useMemo(() => {
    if (category === 'episodes') return [];
    const base =
      category === 'tv'
        ? [...catalog.trendingTV, ...catalog.newTV, ...extraItems]
        : category === 'movie'
          ? [...catalog.trendingMovies, ...catalog.newMovies, ...extraItems]
          : category === 'turkish'
            ? [...catalog.turkishList, ...extraItems]
            : [...catalog.animeList, ...extraItems];

    const unique = Array.from(new Map(base.map((i) => [`${i.mediaType}_${i.id}`, i])).values());

    let filtered = unique;
    if (genre !== 'all') {
      filtered = filtered.filter((i) => i.genres.includes(genre));
    }
    if (audio !== 'all') {
      filtered = filtered.filter((i) => i.audioType === audio || i.audioType === 'both');
    }

    if (sortBy === 'newest') {
      filtered = [...filtered].sort((a, b) => b.year - a.year);
    } else if (sortBy === 'rating') {
      filtered = [...filtered].sort((a, b) => b.rating - a.rating);
    }
    return filtered;
  }, [category, catalog, extraItems, genre, audio, sortBy]);

  const filteredEpisodes = useMemo(() => {
    if (audio === 'all') return catalog.recentEpisodes;
    return catalog.recentEpisodes.filter(
      (ep) => ep.audioType === audio || ep.audioType === 'both'
    );
  }, [catalog.recentEpisodes, audio]);

  const handleLoadMore = async () => {
    if (category === 'episodes' || loadingMore) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    const more = await fetchCatalogPage(category, nextPage);
    if (more.length > 0) {
      setExtraItems((prev) => [...prev, ...more]);
      setPage(nextPage);
    }
    setLoadingMore(false);
  };

  const openDetail = (item: MediaItem) =>
    onNavigate({ name: 'detail', mediaType: item.mediaType, id: item.id });

  const openPlayer = (item: MediaItem) =>
    onNavigate({
      name: 'player',
      mediaType: item.mediaType,
      id: item.id,
      season: item.mediaType === 'movie' ? 0 : 1,
      episode: item.mediaType === 'movie' ? 0 : 1,
    });

  const handleEpisodePlay = (ep: RecentEpisodeItem) =>
    onNavigate({
      name: 'player',
      mediaType: ep.mediaType,
      id: ep.mediaId,
      season: ep.seasonNumber,
      episode: ep.episodeNumber,
    });

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-black/8 dark:border-white/8">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 dark:text-white">
            {meta.title}
          </h1>
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">{meta.desc}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {category !== 'episodes' && (
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              aria-label="Tür filtresi"
              className="h-10 px-3 rounded-xl bg-white dark:bg-[#13161c] border border-black/10 dark:border-white/10 text-sm text-neutral-900 dark:text-white outline-none focus:border-[#e53935]"
            >
              <option value="all">Tüm Türler</option>
              {catalog.genres.map((g) => (
                <option key={g.id} value={g.name}>
                  {g.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={audio}
            onChange={(e) => setAudio(e.target.value as 'all' | 'dublaj' | 'altyazi')}
            aria-label="Seslendirme filtresi"
            className="h-10 px-3 rounded-xl bg-white dark:bg-[#13161c] border border-black/10 dark:border-white/10 text-sm text-neutral-900 dark:text-white outline-none focus:border-[#e53935]"
          >
            <option value="all">Dublaj & Altyazı</option>
            <option value="dublaj">Türkçe Dublaj</option>
            <option value="altyazi">Türkçe Altyazı</option>
          </select>

          {category !== 'episodes' && (
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'popular' | 'newest' | 'rating')}
              aria-label="Sıralama"
              className="h-10 px-3 rounded-xl bg-white dark:bg-[#13161c] border border-black/10 dark:border-white/10 text-sm text-neutral-900 dark:text-white outline-none focus:border-[#e53935]"
            >
              <option value="popular">Popüler</option>
              <option value="newest">En Yeni</option>
              <option value="rating">IMDb Puanı</option>
            </select>
          )}
        </div>
      </div>

      <div className="mt-8">
        {category === 'episodes' ? (
          filteredEpisodes.length === 0 ? (
            <p className="py-16 text-center text-sm text-neutral-500">Seçili filtreye uygun bölüm bulunamadı.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredEpisodes.map((ep) => (
                <EpisodeCard key={ep.id} episode={ep} onPlay={handleEpisodePlay} />
              ))}
            </div>
          )
        ) : items.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm text-neutral-500 mb-4">Bu filtrelerle eşleşen yapım bulunamadı.</p>
            <button
              type="button"
              onClick={() => {
                setGenre('all');
                setAudio('all');
              }}
              className="px-4 py-2 rounded-lg bg-[#e53935] text-white text-sm font-semibold cursor-pointer"
            >
              Filtreleri Sıfırla
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
              {items.map((item) => (
                <div key={`${item.mediaType}_${item.id}`} className="[&>article]:w-full">
                  <MediaCard item={item} onOpenDetail={openDetail} onQuickPlay={openPlayer} />
                </div>
              ))}
            </div>

            {catalog.usingLiveApi && (
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void handleLoadMore()}
                  className="px-6 py-2.5 rounded-xl bg-black/6 dark:bg-white/8 hover:bg-black/12 dark:hover:bg-white/14 text-sm font-semibold text-neutral-900 dark:text-white transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {loadingMore ? 'Yükleniyor...' : 'Daha Fazla Yükle'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
