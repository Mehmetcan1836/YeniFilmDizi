import React, { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, User, X } from 'lucide-react';
import { MediaCard } from '../components/MediaCard';
import { searchCatalog, searchPeople } from '../services/tmdb';
import type { AppRoute, CastMember, GenreItem, MediaItem } from '../types/media';

interface SearchPageProps {
  initialQuery?: string;
  initialGenre?: string;
  catalogPool: MediaItem[];
  genres: GenreItem[];
  onNavigate: (route: AppRoute) => void;
}

export function SearchPage({
  initialQuery = '',
  initialGenre = 'all',
  catalogPool,
  genres,
  onNavigate,
}: SearchPageProps) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<MediaItem[]>(catalogPool);
  const [peopleResults, setPeopleResults] = useState<CastMember[]>([]);
  const [genre, setGenre] = useState(initialGenre);
  const [yearFilter, setYearFilter] = useState('all');
  const [minRating, setMinRating] = useState(0);
  const [audio, setAudio] = useState<'all' | 'dublaj' | 'altyazi'>('all');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setGenre(initialGenre || 'all');
  }, [initialGenre]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      const [found, people] = await Promise.all([
        searchCatalog(query, catalogPool),
        query.trim().length >= 2 ? searchPeople(query, catalogPool) : Promise.resolve([]),
      ]);
      if (active) {
        setResults(found);
        setPeopleResults(people);
        setLoading(false);
      }
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, catalogPool]);

  const years = useMemo(() => {
    const set = new Set(catalogPool.map((i) => i.year));
    return Array.from(set).sort((a, b) => b - a);
  }, [catalogPool]);

  const filtered = useMemo(() => {
    return results.filter((item) => {
      if (genre !== 'all' && !item.genres.includes(genre)) return false;
      if (yearFilter !== 'all' && String(item.year) !== yearFilter) return false;
      if (item.rating < minRating) return false;
      if (audio !== 'all' && item.audioType !== audio && item.audioType !== 'both') return false;
      return true;
    });
  }, [results, genre, yearFilter, minRating, audio]);

  const tvResults = filtered.filter((i) => i.mediaType === 'tv');
  const movieResults = filtered.filter((i) => i.mediaType === 'movie');
  const animeResults = filtered.filter((i) => i.mediaType === 'anime');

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

  const resetFilters = () => {
    setQuery('');
    setGenre('all');
    setYearFilter('all');
    setMinRating(0);
    setAudio('all');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 dark:text-white">
          Arama ve Keşfet
        </h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          Dizi, film, anime, oyuncu veya türe göre anlık arama yapın ve filtreleyin.
        </p>

        <div className="relative mt-5 max-w-2xl">
          <Search className="w-5 h-5 text-neutral-500 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Dizi, film, anime, yönetmen veya oyuncu yazın..."
            className="w-full h-12 pl-12 pr-10 rounded-xl bg-white dark:bg-[#13161c] border border-black/10 dark:border-white/12 text-sm sm:text-base text-neutral-900 dark:text-white outline-none focus:border-[#e53935] transition-colors"
          />
          {query && (
            <button
              type="button"
              aria-label="Aramayı temizle"
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400 mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filtreler
          </span>

          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            aria-label="Tür"
            className="h-9 px-3 rounded-lg bg-white dark:bg-[#13161c] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-neutral-900 dark:text-white outline-none focus:border-[#e53935]"
          >
            <option value="all">Tüm Türler</option>
            {genres.map((g) => (
              <option key={g.id} value={g.name}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            aria-label="Yıl"
            className="h-9 px-3 rounded-lg bg-white dark:bg-[#13161c] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-neutral-900 dark:text-white outline-none focus:border-[#e53935]"
          >
            <option value="all">Tüm Yıllar</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>

          <select
            value={String(minRating)}
            onChange={(e) => setMinRating(Number(e.target.value))}
            aria-label="Minimum IMDb puanı"
            className="h-9 px-3 rounded-lg bg-white dark:bg-[#13161c] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-neutral-900 dark:text-white outline-none focus:border-[#e53935]"
          >
            <option value="0">Tüm Puanlar</option>
            <option value="7">7.0+ IMDb</option>
            <option value="8">8.0+ IMDb</option>
            <option value="8.5">8.5+ IMDb</option>
          </select>

          <select
            value={audio}
            onChange={(e) => setAudio(e.target.value as 'all' | 'dublaj' | 'altyazi')}
            aria-label="Türkçe dublaj ve altyazı"
            className="h-9 px-3 rounded-lg bg-white dark:bg-[#13161c] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-neutral-900 dark:text-white outline-none focus:border-[#e53935]"
          >
            <option value="all">Dublaj & Altyazı</option>
            <option value="dublaj">Türkçe Dublaj</option>
            <option value="altyazi">Türkçe Altyazı</option>
          </select>

          {(query || genre !== 'all' || yearFilter !== 'all' || minRating > 0 || audio !== 'all') && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-[#e53935] hover:underline ml-2 cursor-pointer"
            >
              Temizle
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-neutral-500">Aranıyor...</div>
      ) : filtered.length === 0 && peopleResults.length === 0 ? (
        <div className="py-20 text-center rounded-2xl border border-dashed border-black/15 dark:border-white/12">
          <p className="font-display text-lg font-semibold text-neutral-900 dark:text-white">
            Eşleşen sonuç bulunamadı
          </p>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Farklı bir anahtar kelime veya daha esnek filtreler deneyin.
          </p>
        </div>
      ) : (
        <div className="space-y-12">
          {peopleResults.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-white mb-4 tabular-nums">
                Oyuncular ({peopleResults.length})
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
                {peopleResults.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => onNavigate({ name: 'actor', id: person.id })}
                    className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-[#13161c] border border-black/8 dark:border-white/8 hover:border-[#e53935]/40 text-left transition-colors cursor-pointer"
                  >
                    {person.profileUrl ? (
                      <img
                        src={person.profileUrl}
                        alt={person.name}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-lg object-cover shrink-0 bg-black/20"
                      />
                    ) : (
                      <span className="w-11 h-11 rounded-lg bg-black/6 dark:bg-white/8 flex items-center justify-center shrink-0">
                        <User className="w-5 h-5 text-neutral-400" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="font-display text-sm font-semibold text-neutral-900 dark:text-white truncate">
                        {person.name}
                      </p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                        {person.character}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {tvResults.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-white mb-4 tabular-nums">
                Diziler ({tvResults.length})
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
                {tvResults.map((item) => (
                  <div key={`s-tv-${item.id}`} className="[&>article]:w-full">
                    <MediaCard item={item} onOpenDetail={openDetail} onQuickPlay={openPlayer} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {movieResults.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-white mb-4 tabular-nums">
                Filmler ({movieResults.length})
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
                {movieResults.map((item) => (
                  <div key={`s-mov-${item.id}`} className="[&>article]:w-full">
                    <MediaCard item={item} onOpenDetail={openDetail} onQuickPlay={openPlayer} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {animeResults.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-white mb-4 tabular-nums">
                Anime ({animeResults.length})
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
                {animeResults.map((item) => (
                  <div key={`s-ani-${item.id}`} className="[&>article]:w-full">
                    <MediaCard item={item} onOpenDetail={openDetail} onQuickPlay={openPlayer} />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
