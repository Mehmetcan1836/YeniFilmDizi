import React, { useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ALL_GENRES, CURATED_CATALOG, RECENT_EPISODES } from './data/catalog';
import { ActorDetailPage } from './pages/ActorDetailPage';
import { CatalogPage } from './pages/CatalogPage';
import { ContactPage } from './pages/ContactPage';
import { DetailPage } from './pages/DetailPage';
import { HomePage } from './pages/HomePage';
import { PlayerPage } from './pages/PlayerPage';
import { ProfilePage } from './pages/ProfilePage';
import { SearchPage } from './pages/SearchPage';
import { loadHomeCatalog, type HomeCatalogData } from './services/tmdb';
import type { AppRoute, CatalogCategory, GenreItem, MediaType } from './types/media';

const INITIAL_GENRES: GenreItem[] = ALL_GENRES.map((name, idx) => ({ id: idx + 1, name }));

const INITIAL_CATALOG: HomeCatalogData = {
  featured: CURATED_CATALOG[0],
  trendingTV: CURATED_CATALOG.filter((i) => i.mediaType === 'tv'),
  newTV: CURATED_CATALOG.filter((i) => i.mediaType === 'tv'),
  trendingMovies: CURATED_CATALOG.filter((i) => i.mediaType === 'movie'),
  newMovies: CURATED_CATALOG.filter((i) => i.mediaType === 'movie'),
  animeList: CURATED_CATALOG.filter((i) => i.mediaType === 'anime'),
  turkishList: CURATED_CATALOG.filter(
    (i) => i.originalLanguage === 'tr' || (i.originCountry?.includes('TR') ?? false)
  ),
  recentEpisodes: RECENT_EPISODES,
  genres: INITIAL_GENRES,
  allItems: CURATED_CATALOG,
  usingLiveApi: false,
};

function isValidMediaType(val: string | undefined): val is MediaType {
  return val === 'movie' || val === 'tv' || val === 'anime';
}

function parseHash(rawHash: string): AppRoute {
  const cleaned = rawHash.replace(/^#/, '');
  if (!cleaned || cleaned === '/') return { name: 'home' };

  const [pathPart, queryString = ''] = cleaned.split('?');
  const parts = pathPart.split('/').filter(Boolean).map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });
  const params = new URLSearchParams(queryString);

  switch (parts[0]) {
    case 'diziler':
      return { name: 'catalog', category: 'tv', genre: params.get('tur') || undefined };
    case 'filmler':
      return { name: 'catalog', category: 'movie', genre: params.get('tur') || undefined };
    case 'anime':
      return { name: 'catalog', category: 'anime', genre: params.get('tur') || undefined };
    case 'yerli':
      return { name: 'catalog', category: 'turkish', genre: params.get('tur') || undefined };
    case 'yeni-bolumler':
      return { name: 'catalog', category: 'episodes' };
    case 'arama':
      return {
        name: 'search',
        query: params.get('q') || undefined,
        genre: params.get('tur') || undefined,
      };
    case 'detay': {
      const mType = parts[1];
      const id = parts[2];
      if (isValidMediaType(mType) && id) {
        return { name: 'detail', mediaType: mType, id };
      }
      return { name: 'home' };
    }
    case 'oyuncu':
      return parts[1] ? { name: 'actor', id: parts[1] } : { name: 'home' };
    case 'izle': {
      const mType = parts[1];
      const id = parts[2];
      const season = Math.max(1, Number.parseInt(parts[3] || '1', 10) || 1);
      const episode = Math.max(1, Number.parseInt(parts[4] || '1', 10) || 1);
      if (isValidMediaType(mType) && id) {
        return { name: 'player', mediaType: mType, id, season, episode };
      }
      return { name: 'home' };
    }
    case 'profil': {
      const tab = parts[1];
      const validTab =
        tab === 'watchlist' || tab === 'favorites' || tab === 'history' || tab === 'settings'
          ? tab
          : undefined;
      return { name: 'profile', tab: validTab };
    }
    case 'iletisim':
      return { name: 'contact' };
    default:
      return { name: 'home' };
  }
}

function routeToHash(route: AppRoute): string {
  const categorySlug: Record<CatalogCategory, string> = {
    tv: 'diziler',
    movie: 'filmler',
    anime: 'anime',
    turkish: 'yerli',
    episodes: 'yeni-bolumler',
  };

  switch (route.name) {
    case 'home':
      return '#/';
    case 'catalog': {
      const base = `#/${categorySlug[route.category]}`;
      return route.genre ? `${base}?tur=${encodeURIComponent(route.genre)}` : base;
    }
    case 'search': {
      const params = new URLSearchParams();
      if (route.query) params.set('q', route.query);
      if (route.genre) params.set('tur', route.genre);
      const qs = params.toString();
      return qs ? `#/arama?${qs}` : '#/arama';
    }
    case 'detail':
      return `#/detay/${route.mediaType}/${encodeURIComponent(route.id)}`;
    case 'actor':
      return `#/oyuncu/${encodeURIComponent(route.id)}`;
    case 'player':
      return `#/izle/${route.mediaType}/${encodeURIComponent(route.id)}/${route.season}/${route.episode}`;
    case 'profile':
      return route.tab ? `#/profil/${route.tab}` : '#/profil';
    case 'contact':
      return '#/iletisim';
  }
}

function AppShell() {
  const [route, setRoute] = useState<AppRoute>(() => parseHash(window.location.hash));
  const [catalog, setCatalog] = useState<HomeCatalogData>(INITIAL_CATALOG);

  useEffect(() => {
    let active = true;
    loadHomeCatalog().then((data) => {
      if (active) setCatalog(data);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = (next: AppRoute) => {
    const nextHash = routeToHash(next);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute(next);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f5f7] text-[#111318] dark:bg-[#0b0d10] dark:text-[#f2f4f8] transition-colors duration-200">
      <Header
        route={route}
        catalogPool={catalog.allItems}
        genres={catalog.genres}
        onNavigate={handleNavigate}
      />

      <main className="flex-1">
        {route.name === 'home' && (
          <HomePage catalog={catalog} onNavigate={handleNavigate} />
        )}

        {route.name === 'catalog' && (
          <CatalogPage
            category={route.category}
            initialGenre={route.genre}
            catalog={catalog}
            onNavigate={handleNavigate}
          />
        )}

        {route.name === 'search' && (
          <SearchPage
            initialQuery={route.query}
            initialGenre={route.genre}
            genres={catalog.genres}
            catalogPool={catalog.allItems}
            onNavigate={handleNavigate}
          />
        )}

        {route.name === 'detail' && (
          <DetailPage
            mediaType={route.mediaType}
            id={route.id}
            catalogPool={catalog.allItems}
            onNavigate={handleNavigate}
          />
        )}

        {route.name === 'actor' && (
          <ActorDetailPage
            personId={route.id}
            catalogPool={catalog.allItems}
            onNavigate={handleNavigate}
          />
        )}

        {route.name === 'player' && (
          <PlayerPage
            mediaType={route.mediaType}
            id={route.id}
            season={route.season}
            episode={route.episode}
            catalogPool={catalog.allItems}
            onNavigate={handleNavigate}
          />
        )}

        {route.name === 'profile' && (
          <ProfilePage
            initialTab={route.tab}
            catalogPool={catalog.allItems}
            onNavigate={handleNavigate}
          />
        )}

        {route.name === 'contact' && <ContactPage />}
      </main>

      {route.name !== 'player' && (
        <Footer usingLiveApi={catalog.usingLiveApi} onNavigate={handleNavigate} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ThemeProvider>
  );
}
