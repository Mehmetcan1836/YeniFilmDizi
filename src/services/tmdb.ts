import { ALL_GENRES, CURATED_CATALOG, RECENT_EPISODES, SAMPLE_STREAMS } from '../data/catalog';
import type {
  CastMember,
  Episode,
  GenreItem,
  MediaItem,
  MediaType,
  PersonDetail,
  RecentEpisodeItem,
  Season,
} from '../types/media';

const TMDB_IMAGE_W300 = 'https://image.tmdb.org/t/p/w300';
const TMDB_IMAGE_W500 = 'https://image.tmdb.org/t/p/w500';
const TMDB_IMAGE_W1280 = 'https://image.tmdb.org/t/p/w1280';

const GENRE_MAP: Record<number, string> = {
  28: 'Aksiyon',
  12: 'Macera',
  16: 'Animasyon',
  35: 'Komedi',
  80: 'Suç',
  18: 'Dram',
  14: 'Fantastik',
  36: 'Tarih',
  27: 'Korku',
  9648: 'Gizem',
  10749: 'Romantik',
  878: 'Bilim Kurgu',
  53: 'Gerilim',
  10759: 'Aksiyon',
  10765: 'Bilim Kurgu',
};

let tmdbStatusCache: boolean | null = null;

export async function isTmdbConfigured(): Promise<boolean> {
  if (tmdbStatusCache !== null) return tmdbStatusCache;
  try {
    const res = await fetch('/api/tmdb/status');
    if (!res.ok) {
      tmdbStatusCache = false;
      return false;
    }
    const data = await res.json();
    tmdbStatusCache = Boolean(data?.configured);
    return tmdbStatusCache;
  } catch {
    tmdbStatusCache = false;
    return false;
  }
}

interface TmdbListResult {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  genre_ids?: number[];
  original_language?: string;
  origin_country?: string[];
  media_type?: string;
}

function mapPalette(id: number): MediaItem['posterPalette'] {
  const palettes: MediaItem['posterPalette'][] = [
    { from: '#1a1612', via: '#2a1f16', to: '#0b0d10', accent: '#f59e0b', motif: 'noir' },
    { from: '#111820', via: '#1e293b', to: '#090c10', accent: '#e53935', motif: 'monolith' },
    { from: '#241c13', via: '#3a2b1c', to: '#0d0b09', accent: '#d97706', motif: 'peaks' },
    { from: '#081b21', via: '#10323a', to: '#060c0f', accent: '#2dd4bf', motif: 'abyss' },
    { from: '#2a1226', via: '#4c1d3d', to: '#0c0b14', accent: '#fb7185', motif: 'lantern' },
    { from: '#151226', via: '#262044', to: '#0a0912', accent: '#818cf8', motif: 'horizon' },
  ];
  return palettes[Math.abs(id) % palettes.length];
}

function mapTmdbItem(raw: TmdbListResult, fallbackType: MediaType): MediaItem {
  const isAnime =
    fallbackType === 'anime' ||
    ((raw.genre_ids?.includes(16) ?? false) && raw.original_language === 'ja');
  const mediaType: MediaType = isAnime
    ? 'anime'
    : raw.media_type === 'movie' || raw.media_type === 'tv'
      ? raw.media_type
      : fallbackType;
  const dateStr = raw.release_date || raw.first_air_date || '2024-01-01';
  const year = Number.parseInt(dateStr.slice(0, 4), 10) || 2024;
  const isTurkish =
    raw.original_language === 'tr' || (raw.origin_country?.includes('TR') ?? false);
  const audioMod = raw.id % 3;
  const audioType: MediaItem['audioType'] = isTurkish
    ? 'dublaj'
    : audioMod === 0
      ? 'both'
      : audioMod === 1
        ? 'altyazi'
        : 'dublaj';

  return {
    id: String(raw.id),
    mediaType,
    title: raw.title || raw.name || 'İsimsiz Yapım',
    originalTitle: raw.original_title || raw.original_name,
    overview: raw.overview || 'Bu yapım için Türkçe özet henüz eklenmedi.',
    year,
    rating: Number((raw.vote_average || 7.2).toFixed(1)),
    durationMinutes: mediaType === 'movie' ? 118 : mediaType === 'anime' ? 24 : 50,
    genres: (raw.genre_ids || []).map((g) => GENRE_MAP[g]).filter(Boolean).slice(0, 3),
    cast: [],
    director: 'Bilinmiyor',
    audioType,
    originCountry: raw.origin_country,
    originalLanguage: raw.original_language,
    isTrending: (raw.vote_average || 0) >= 7,
    isNew: year >= 2024,
    badge: isTurkish ? 'Yerli' : year >= 2025 ? 'Yeni' : undefined,
    posterUrl: raw.poster_path ? `${TMDB_IMAGE_W500}${raw.poster_path}` : undefined,
    backdropUrl: raw.backdrop_path ? `${TMDB_IMAGE_W1280}${raw.backdrop_path}` : undefined,
    posterPalette: mapPalette(raw.id),
    videoUrl: mediaType === 'anime' ? SAMPLE_STREAMS.bigBuckBunny : SAMPLE_STREAMS.tearsOfSteel,
  };
}

async function fetchTmdbList(endpoint: string, fallbackType: MediaType): Promise<MediaItem[] | null> {
  const configured = await isTmdbConfigured();
  if (!configured) return null;
  try {
    const res = await fetch(`/api/tmdb/${endpoint}`);
    if (!res.ok) return null;
    const data = await res.json();
    const results = Array.isArray(data?.results) ? (data.results as TmdbListResult[]) : [];
    return results.slice(0, 20).map((r) => mapTmdbItem(r, fallbackType));
  } catch {
    return null;
  }
}

export interface HomeCatalogData {
  featured: MediaItem;
  trendingTV: MediaItem[];
  newTV: MediaItem[];
  trendingMovies: MediaItem[];
  newMovies: MediaItem[];
  animeList: MediaItem[];
  turkishList: MediaItem[];
  recentEpisodes: RecentEpisodeItem[];
  genres: GenreItem[];
  allItems: MediaItem[];
  usingLiveApi: boolean;
}

export async function fetchGenres(): Promise<GenreItem[]> {
  const configured = await isTmdbConfigured();
  if (configured) {
    try {
      const [movRes, tvRes] = await Promise.all([
        fetch('/api/tmdb/genre/movie/list'),
        fetch('/api/tmdb/genre/tv/list'),
      ]);
      const map = new Map<number, string>();
      if (movRes.ok) {
        const d = await movRes.json();
        for (const g of d?.genres || []) map.set(g.id, g.name);
      }
      if (tvRes.ok) {
        const d = await tvRes.json();
        for (const g of d?.genres || []) map.set(g.id, g.name);
      }
      if (map.size > 0) {
        return Array.from(map.entries())
          .map(([id, name]) => ({ id, name }))
          .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
      }
    } catch {
      // fall through
    }
  }
  return ALL_GENRES.map((name, idx) => ({ id: idx + 1, name }));
}

export async function loadHomeCatalog(): Promise<HomeCatalogData> {
  const [
    liveTrendingTV,
    liveNewTV,
    liveTrendingMovies,
    liveNewMovies,
    liveAnime,
    liveTurkishTV,
    liveTurkishMovies,
    genres,
  ] = await Promise.all([
    fetchTmdbList('trending/tv/week', 'tv'),
    fetchTmdbList('tv/on_the_air', 'tv'),
    fetchTmdbList('trending/movie/week', 'movie'),
    fetchTmdbList('movie/now_playing', 'movie'),
    fetchTmdbList('discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc', 'anime'),
    fetchTmdbList('discover/tv?with_original_language=tr&sort_by=popularity.desc', 'tv'),
    fetchTmdbList('discover/movie?with_original_language=tr&sort_by=popularity.desc', 'movie'),
    fetchGenres(),
  ]);

  const usingLiveApi = Boolean(liveTrendingTV?.length || liveTrendingMovies?.length);

  const fallbackTV = CURATED_CATALOG.filter((item) => item.mediaType === 'tv');
  const fallbackMovies = CURATED_CATALOG.filter((item) => item.mediaType === 'movie');
  const fallbackAnime = CURATED_CATALOG.filter((item) => item.mediaType === 'anime');
  const fallbackTurkish = CURATED_CATALOG.filter(
    (item) => item.originalLanguage === 'tr' || item.originCountry?.includes('TR')
  );

  const trendingTV = liveTrendingTV?.length ? liveTrendingTV : fallbackTV;
  const newTV = liveNewTV?.length ? liveNewTV : [...fallbackTV].sort((a, b) => b.year - a.year);
  const trendingMovies = liveTrendingMovies?.length ? liveTrendingMovies : fallbackMovies;
  const newMovies = liveNewMovies?.length ? liveNewMovies : [...fallbackMovies].sort((a, b) => b.year - a.year);
  const animeList = liveAnime?.length ? liveAnime : fallbackAnime;
  const turkishList =
    liveTurkishTV?.length || liveTurkishMovies?.length
      ? [...(liveTurkishTV || []), ...(liveTurkishMovies || [])].slice(0, 18)
      : fallbackTurkish;

  const uniqueMap = new Map<string, MediaItem>();
  for (const item of [
    ...trendingTV,
    ...newTV,
    ...trendingMovies,
    ...newMovies,
    ...animeList,
    ...turkishList,
  ]) {
    uniqueMap.set(`${item.mediaType}_${item.id}`, item);
  }
  const allItems = Array.from(uniqueMap.values());

  const recentEpisodes: RecentEpisodeItem[] = usingLiveApi
    ? newTV.slice(0, 8).map((show, idx) => ({
        id: `live-ep-${show.id}-${idx}`,
        mediaId: show.id,
        mediaType: show.mediaType,
        seriesTitle: show.title,
        seasonNumber: 1,
        episodeNumber: (idx % 6) + 1,
        episodeTitle: `Bölüm ${(idx % 6) + 1}`,
        addedLabel: idx < 2 ? 'Bugün' : idx < 4 ? 'Dün' : `${idx} gün önce`,
        audioType: show.audioType,
        posterUrl: show.posterUrl,
        posterPalette: show.posterPalette,
        year: show.year,
        rating: show.rating,
      }))
    : RECENT_EPISODES;

  return {
    featured: trendingTV[0] || CURATED_CATALOG[0],
    trendingTV,
    newTV,
    trendingMovies,
    newMovies,
    animeList,
    turkishList,
    recentEpisodes,
    genres,
    allItems,
    usingLiveApi,
  };
}

export async function fetchCatalogPage(
  category: 'tv' | 'movie' | 'anime' | 'turkish',
  page: number
): Promise<MediaItem[]> {
  const configured = await isTmdbConfigured();
  if (!configured) return [];

  const endpoints: Record<typeof category, { path: string; type: MediaType }[]> = {
    tv: [{ path: `tv/popular?page=${page}`, type: 'tv' }],
    movie: [{ path: `movie/popular?page=${page}`, type: 'movie' }],
    anime: [
      {
        path: `discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc&page=${page}`,
        type: 'anime',
      },
    ],
    turkish: [
      { path: `discover/tv?with_original_language=tr&sort_by=popularity.desc&page=${page}`, type: 'tv' },
      { path: `discover/movie?with_original_language=tr&sort_by=popularity.desc&page=${page}`, type: 'movie' },
    ],
  };

  const lists = await Promise.all(endpoints[category].map((e) => fetchTmdbList(e.path, e.type)));
  return lists.flatMap((l) => l || []);
}

export async function fetchSeasonEpisodes(tvId: string, seasonNumber: number): Promise<Episode[] | null> {
  const configured = await isTmdbConfigured();
  if (!configured || !/^\d+$/.test(tvId)) return null;
  try {
    const res = await fetch(`/api/tmdb/tv/${tvId}/season/${seasonNumber}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data?.episodes)) return null;
    return data.episodes.map(
      (ep: {
        season_number: number;
        episode_number: number;
        name?: string;
        overview?: string;
        runtime?: number;
        air_date?: string;
        still_path?: string | null;
      }) => ({
        seasonNumber: ep.season_number || seasonNumber,
        episodeNumber: ep.episode_number,
        title: ep.name || `${ep.episode_number}. Bölüm`,
        overview: ep.overview || 'Bu bölüm için özet bilgisi henüz eklenmedi.',
        durationMinutes: ep.runtime || 45,
        airDate: ep.air_date || '',
        audioType: 'altyazi',
        stillUrl: ep.still_path ? `${TMDB_IMAGE_W300}${ep.still_path}` : undefined,
        videoUrl: SAMPLE_STREAMS.tearsOfSteel,
      })
    );
  } catch {
    return null;
  }
}

export async function fetchMediaDetail(mediaType: MediaType, id: string): Promise<MediaItem | null> {
  const localMatch = CURATED_CATALOG.find((item) => item.id === id);
  if (localMatch) return localMatch;

  const configured = await isTmdbConfigured();
  if (!configured || !/^\d+$/.test(id)) return null;

  const endpoint = mediaType === 'movie' ? `movie/${id}` : `tv/${id}`;
  try {
    const res = await fetch(`/api/tmdb/${endpoint}?append_to_response=credits,videos,recommendations,external_ids`);
    if (!res.ok) return null;
    const raw = await res.json();
    const mapped = mapTmdbItem(raw, mediaType);

    const cast: CastMember[] = Array.isArray(raw?.credits?.cast)
      ? raw.credits.cast.slice(0, 10).map(
          (c: { id: number; name: string; character?: string; profile_path?: string | null }) => ({
            id: String(c.id),
            name: c.name,
            character: c.character || 'Oyuncu',
            profileUrl: c.profile_path ? `${TMDB_IMAGE_W300}${c.profile_path}` : undefined,
          })
        )
      : [];

    const directorObj = Array.isArray(raw?.credits?.crew)
      ? raw.credits.crew.find((c: { job?: string }) => c.job === 'Director')
      : null;

    const trailerObj = Array.isArray(raw?.videos?.results)
      ? raw.videos.results.find(
          (v: { type?: string; site?: string }) => v.type === 'Trailer' && v.site === 'YouTube'
        )
      : null;

    const genres = Array.isArray(raw?.genres)
      ? raw.genres.map((g: { name: string }) => g.name).slice(0, 4)
      : mapped.genres;

    let seasons: Season[] | undefined;
    if (mediaType !== 'movie' && Array.isArray(raw?.seasons)) {
      seasons = raw.seasons
        .filter(
          (s: { season_number: number; episode_count: number }) =>
            s.season_number > 0 && s.episode_count > 0
        )
        .slice(0, 8)
        .map((s: { season_number: number; name?: string; episode_count: number }) => ({
          seasonNumber: s.season_number,
          name: s.name || `${s.season_number}. Sezon`,
          episodeCount: Math.min(s.episode_count, 30),
          episodes: Array.from({ length: Math.min(s.episode_count, 30) }, (_, idx) => ({
            seasonNumber: s.season_number,
            episodeNumber: idx + 1,
            title: `${s.season_number}. Sezon ${idx + 1}. Bölüm`,
            overview: `${mapped.title} dizisinin ${s.season_number}. sezon ${idx + 1}. bölüm ayrıntıları.`,
            durationMinutes: mapped.durationMinutes,
            airDate: raw.first_air_date || `${mapped.year}`,
            audioType: mapped.audioType,
            videoUrl: mapped.videoUrl,
          })),
        }));
    }

    return {
      ...mapped,
      genres,
      cast,
      director:
        directorObj?.name ||
        (Array.isArray(raw?.created_by) ? raw.created_by[0]?.name : undefined) ||
        'Bilinmiyor',
      durationMinutes: raw.runtime || raw.episode_run_time?.[0] || mapped.durationMinutes,
      trailerYoutubeId: trailerObj?.key,
      seasons,
    };
  } catch {
    return null;
  }
}

export async function fetchPersonDetail(
  personId: string,
  fallbackPool: MediaItem[]
): Promise<PersonDetail | null> {
  const configured = await isTmdbConfigured();
  if (configured && /^\d+$/.test(personId)) {
    try {
      const res = await fetch(
        `/api/tmdb/person/${personId}?append_to_response=combined_credits`
      );
      if (res.ok) {
        const raw = await res.json();
        const castCredits: TmdbListResult[] = Array.isArray(raw?.combined_credits?.cast)
          ? raw.combined_credits.cast
          : [];
        const unique = new Map<string, MediaItem>();
        for (const c of castCredits) {
          if (c.media_type !== 'movie' && c.media_type !== 'tv') continue;
          const mapped = mapTmdbItem(c, c.media_type);
          unique.set(`${mapped.mediaType}_${mapped.id}`, mapped);
        }
        return {
          id: String(raw.id),
          name: raw.name || 'Oyuncu',
          biography: raw.biography || 'Bu oyuncu için Türkçe biyografi henüz eklenmedi.',
          birthday: raw.birthday || undefined,
          deathday: raw.deathday || undefined,
          placeOfBirth: raw.place_of_birth || undefined,
          knownForDepartment: raw.known_for_department || 'Oyunculuk',
          profileUrl: raw.profile_path ? `${TMDB_IMAGE_W500}${raw.profile_path}` : undefined,
          credits: Array.from(unique.values())
            .sort((a, b) => b.year - a.year)
            .slice(0, 18),
        };
      }
    } catch {
      // fall through to curated cast lookup
    }
  }

  for (const item of fallbackPool) {
    const member = item.cast.find((c) => c.id === personId);
    if (member) {
      const credits = fallbackPool.filter((m) =>
        m.cast.some((c) => c.name.toLocaleLowerCase('tr') === member.name.toLocaleLowerCase('tr'))
      );
      return {
        id: member.id,
        name: member.name,
        biography: `${member.name}, platformumuzdaki ${credits.length} yapımda rol almıştır.`,
        knownForDepartment: 'Oyunculuk',
        credits,
      };
    }
  }
  return null;
}

export async function searchPeople(
  query: string,
  fallbackPool: MediaItem[]
): Promise<CastMember[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const configured = await isTmdbConfigured();
  if (configured) {
    try {
      const res = await fetch(`/api/tmdb/search/person?query=${encodeURIComponent(q)}&include_adult=false`);
      if (res.ok) {
        const data = await res.json();
        const people = Array.isArray(data?.results) ? data.results : [];
        return people.slice(0, 10).map(
          (p: { id: number; name: string; known_for_department?: string; profile_path?: string | null }) => ({
            id: String(p.id),
            name: p.name,
            character: p.known_for_department || 'Oyuncu',
            profileUrl: p.profile_path ? `${TMDB_IMAGE_W300}${p.profile_path}` : undefined,
          })
        );
      }
    } catch {
      // fall through
    }
  }

  const lower = q.toLocaleLowerCase('tr');
  const seen = new Map<string, CastMember>();
  for (const item of fallbackPool) {
    for (const c of item.cast) {
      if (c.name.toLocaleLowerCase('tr').includes(lower) && !seen.has(c.id)) {
        seen.set(c.id, c);
      }
    }
  }
  return Array.from(seen.values()).slice(0, 10);
}

export async function searchCatalog(query: string, fallbackItems: MediaItem[]): Promise<MediaItem[]> {
  const q = query.trim();
  if (!q) return fallbackItems;

  const configured = await isTmdbConfigured();
  if (configured) {
    try {
      const res = await fetch(`/api/tmdb/search/multi?query=${encodeURIComponent(q)}&include_adult=false`);
      if (res.ok) {
        const data = await res.json();
        const filtered = (Array.isArray(data?.results) ? data.results : []).filter(
          (r: TmdbListResult) => r.media_type === 'movie' || r.media_type === 'tv'
        );
        if (filtered.length > 0) {
          return filtered
            .slice(0, 24)
            .map((r: TmdbListResult) => mapTmdbItem(r, r.media_type === 'movie' ? 'movie' : 'tv'));
        }
      }
    } catch {
      // fall through to local search
    }
  }

  const lower = q.toLocaleLowerCase('tr');
  return fallbackItems.filter((item) => {
    const hay = [
      item.title,
      item.originalTitle || '',
      item.director,
      ...item.genres,
      ...item.cast.map((c) => c.name),
    ]
      .join(' ')
      .toLocaleLowerCase('tr');
    return hay.includes(lower);
  });
}

export async function trackMediaView(item: Pick<MediaItem, 'id' | 'mediaType' | 'title'>): Promise<void> {
  try {
    await fetch(`/api/movies/${encodeURIComponent(item.id)}/views`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mediaType: item.mediaType, title: item.title }),
    });
  } catch {
    // non-critical telemetry
  }
}

export function getSimilarItems(current: MediaItem, pool: MediaItem[]): MediaItem[] {
  const genreSet = new Set(current.genres);
  return pool
    .filter((item) => !(item.id === current.id && item.mediaType === current.mediaType))
    .map((item) => {
      let score = 0;
      if (item.mediaType === current.mediaType) score += 2;
      for (const g of item.genres) {
        if (genreSet.has(g)) score += 3;
      }
      score += item.rating * 0.1;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((entry) => entry.item);
}
