import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Star,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { searchCatalog, searchPeople } from '../services/tmdb';
import type { AppRoute, CastMember, GenreItem, MediaItem } from '../types/media';
import { PosterArtwork } from './PosterArtwork';

interface HeaderProps {
  route: AppRoute;
  catalogPool: MediaItem[];
  genres: GenreItem[];
  onNavigate: (route: AppRoute) => void;
}

const NAV_ITEMS: { label: string; route: AppRoute; match: (r: AppRoute) => boolean }[] = [
  { label: 'Ana Sayfa', route: { name: 'home' }, match: (r) => r.name === 'home' },
  {
    label: 'Diziler',
    route: { name: 'catalog', category: 'tv' },
    match: (r) => r.name === 'catalog' && r.category === 'tv',
  },
  {
    label: 'Filmler',
    route: { name: 'catalog', category: 'movie' },
    match: (r) => r.name === 'catalog' && r.category === 'movie',
  },
  {
    label: 'Anime',
    route: { name: 'catalog', category: 'anime' },
    match: (r) => r.name === 'catalog' && r.category === 'anime',
  },
  {
    label: 'Yeni Bölümler',
    route: { name: 'catalog', category: 'episodes' },
    match: (r) => r.name === 'catalog' && r.category === 'episodes',
  },
];

export function Header({ route, catalogPool, genres, onNavigate }: HeaderProps) {
  const { user, profile, watchlist, signInWithGoogle, signOutUser } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState('');
  const [instantResults, setInstantResults] = useState<MediaItem[]>([]);
  const [instantPeople, setInstantPeople] = useState<CastMember[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [genresOpen, setGenresOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const genresRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
      if (genresRef.current && !genresRef.current.contains(e.target as Node)) {
        setGenresOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setInstantResults([]);
      setInstantPeople([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      const [results, people] = await Promise.all([
        searchCatalog(trimmed, catalogPool),
        searchPeople(trimmed, catalogPool),
      ]);
      setInstantResults(results.slice(0, 5));
      setInstantPeople(people.slice(0, 3));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query, catalogPool]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    setMobileSearchOpen(false);
    setMobileMenuOpen(false);
    onNavigate({ name: 'search', query: trimmed || undefined });
  };

  const handleGo = (next: AppRoute) => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    setSearchOpen(false);
    onNavigate(next);
  };

  const handleSignIn = async () => {
    setProfileMenuOpen(false);
    try {
      await signInWithGoogle();
    } catch {
      // handled gracefully in AuthContext
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 ${
        scrolled
          ? 'bg-white/95 dark:bg-[#0b0d10]/95 backdrop-blur-md border-b border-black/8 dark:border-white/8'
          : 'bg-white/85 dark:bg-[#0b0d10]/80 backdrop-blur-sm border-b border-transparent'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-6">
        {/* Left: Original Wordmark + Primary Nav */}
        <div className="flex items-center gap-6 lg:gap-8 min-w-0">
          <button
            type="button"
            onClick={() => handleGo({ name: 'home' })}
            className="font-display text-2xl font-extrabold tracking-tight text-neutral-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer flex items-center"
          >
            Sine<span className="text-[#e53935]">va</span>
          </button>

          <nav className="hidden lg:flex items-center gap-5" aria-label="Ana menü">
            {NAV_ITEMS.map((item) => {
              const active = item.match(route);
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleGo(item.route)}
                  className={`relative text-sm font-medium whitespace-nowrap shrink-0 py-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'text-neutral-900 dark:text-white'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-[#e53935]" />
                  )}
                </button>
              );
            })}

            <div ref={genresRef} className="relative">
              <button
                type="button"
                onClick={() => setGenresOpen((v) => !v)}
                className="inline-flex items-center gap-1 text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white whitespace-nowrap shrink-0 py-1.5 transition-colors cursor-pointer"
              >
                <span>Türler</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {genresOpen && (
                <div className="absolute left-0 mt-2 w-56 rounded-xl bg-white dark:bg-[#141820] border border-black/10 dark:border-white/10 shadow-2xl p-2 z-50 grid grid-cols-1 max-h-80 overflow-y-auto">
                  {genres.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setGenresOpen(false);
                        handleGo({ name: 'search', genre: g.name });
                      }}
                      className="text-left px-3 py-2 rounded-lg text-xs sm:text-sm text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer"
                    >
                      {g.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Center: Real-time Search */}
        <div ref={searchRef} className="hidden md:block relative flex-1 max-w-md mx-2">
          <form onSubmit={submitSearch} className="relative">
            <Search className="w-4 h-4 text-neutral-500 dark:text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Dizi, film, oyuncu veya tür ara..."
              aria-label="İçerik ara"
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-black/5 dark:bg-[#161a22] text-sm text-neutral-900 dark:text-white placeholder:text-neutral-500 border border-transparent focus:border-[#e53935]/60 focus:bg-white dark:focus:bg-[#1a1f29] transition-colors outline-none"
            />
          </form>

          {searchOpen && query.trim().length >= 2 && (
            <div className="absolute left-0 right-0 mt-2 rounded-xl bg-white dark:bg-[#141820] border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden z-50">
              {instantResults.length === 0 && instantPeople.length === 0 ? (
                <p className="px-4 py-5 text-sm text-neutral-500 dark:text-neutral-400 text-center">
                  “{query.trim()}” için sonuç bulunamadı.
                </p>
              ) : (
                <div className="divide-y divide-black/5 dark:divide-white/6">
                  {instantResults.map((item) => (
                    <button
                      key={`${item.mediaType}_${item.id}`}
                      type="button"
                      onClick={() => handleGo({ name: 'detail', mediaType: item.mediaType, id: item.id })}
                      className="w-full flex items-center gap-3 px-3.5 py-2.5 hover:bg-black/5 dark:hover:bg-white/6 transition-colors text-left cursor-pointer"
                    >
                      <div className="w-10 h-14 rounded overflow-hidden shrink-0 bg-black">
                        <PosterArtwork
                          title={item.title}
                          posterUrl={item.posterUrl}
                          palette={item.posterPalette}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-sm font-semibold text-neutral-900 dark:text-white truncate">
                          {item.title}
                        </p>
                        <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums mt-0.5">
                          <span>
                            {item.mediaType === 'movie'
                              ? 'Film'
                              : item.mediaType === 'anime'
                                ? 'Anime'
                                : 'Dizi'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.year}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-0.5 text-amber-500 dark:text-amber-400">
                            <Star className="w-3 h-3 fill-current" />
                            {item.rating.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}

                  {instantPeople.length > 0 && (
                    <div className="p-2 bg-black/[0.02] dark:bg-white/[0.02]">
                      <p className="px-2 pb-1 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                        Oyuncular
                      </p>
                      {instantPeople.map((person) => (
                        <button
                          key={person.id}
                          type="button"
                          onClick={() => handleGo({ name: 'actor', id: person.id })}
                          className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/6 text-left cursor-pointer"
                        >
                          {person.profileUrl ? (
                            <img
                              src={person.profileUrl}
                              alt={person.name}
                              referrerPolicy="no-referrer"
                              className="w-7 h-7 rounded-md object-cover shrink-0"
                            />
                          ) : (
                            <User className="w-4 h-4 text-neutral-400 shrink-0" />
                          )}
                          <span className="text-xs font-medium text-neutral-900 dark:text-white truncate">
                            {person.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={submitSearch}
                    className="w-full py-2.5 text-xs font-semibold text-[#e53935] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    Tüm arama sonuçlarını gör
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Watchlist + Profile / Theme Settings */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label="Ara"
            onClick={() => setMobileSearchOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer"
          >
            <Search className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => handleGo({ name: 'profile', tab: 'watchlist' })}
            className="hidden sm:inline-flex items-center gap-2 h-10 px-3 rounded-xl text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bookmark className="w-4 h-4" />
            <span className="hidden xl:inline">İzleme Listem</span>
            {watchlist.length > 0 && (
              <span className="text-xs font-semibold text-[#e53935] tabular-nums">
                {watchlist.length}
              </span>
            )}
          </button>

          <div ref={profileRef} className="relative">
            {user ? (
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2 h-10 pl-1.5 pr-3 rounded-xl bg-black/5 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/12 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-lg object-cover"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-lg bg-[#e53935] text-white flex items-center justify-center text-xs font-bold">
                    {profile.displayName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden sm:inline text-sm font-medium text-neutral-900 dark:text-white max-w-[110px] truncate">
                  {profile.displayName}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#e53935] hover:bg-[#f04a46] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">Giriş Yap</span>
              </button>
            )}

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-xl bg-white dark:bg-[#141820] border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-black/6 dark:border-white/8">
                  <p className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                    {user ? profile.displayName : 'Misafir İzleyici'}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                    {user ? user.email : 'Cihazlar arası eşitleme için giriş yapın'}
                  </p>
                </div>

                <div className="p-1.5">
                  {!user && (
                    <button
                      type="button"
                      onClick={() => void handleSignIn()}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold text-white bg-[#e53935] hover:bg-[#f04a46] transition-colors mb-1 cursor-pointer"
                    >
                      <User className="w-4 h-4" />
                      <span>Google ile Giriş Yap</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleGo({ name: 'profile', tab: 'watchlist' })}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer"
                  >
                    <Bookmark className="w-4 h-4" />
                    <span>İzleme Listem</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleGo({ name: 'profile', tab: 'settings' })}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Profil ve Ayarlar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      toggleTheme();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                      <span>{theme === 'dark' ? 'Açık Tema' : 'Koyu Tema'}</span>
                    </span>
                  </button>

                  {user && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        void signOutUser();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer mt-1 border-t border-black/6 dark:border-white/8 pt-2.5"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Çıkış Yap</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label="Menüyü aç"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Mobile Search */}
      {mobileSearchOpen && (
        <div className="md:hidden px-4 pb-3 border-t border-black/6 dark:border-white/8 pt-3 bg-white dark:bg-[#0b0d10]">
          <form onSubmit={submitSearch} className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Dizi, film, oyuncu veya tür ara..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-black/5 dark:bg-[#161a22] text-sm text-neutral-900 dark:text-white outline-none focus:ring-1 focus:ring-[#e53935]"
            />
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav className="lg:hidden px-4 py-3 border-t border-black/6 dark:border-white/8 bg-white dark:bg-[#0b0d10] flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = item.match(route);
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleGo(item.route)}
                className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e53935]/12 text-[#e53935]'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/6'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleGo({ name: 'catalog', category: 'turkish' })}
            className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              route.name === 'catalog' && route.category === 'turkish'
                ? 'bg-[#e53935]/12 text-[#e53935]'
                : 'text-neutral-700 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/6'
            }`}
          >
            Yerli Yapımlar
          </button>
          <button
            type="button"
            onClick={() => handleGo({ name: 'contact' })}
            className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              route.name === 'contact'
                ? 'bg-[#e53935]/12 text-[#e53935]'
                : 'text-neutral-700 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/6'
            }`}
          >
            İletişim
          </button>
        </nav>
      )}
    </header>
  );
}
