export type MediaType = 'movie' | 'tv' | 'anime';
export type AudioType = 'dublaj' | 'altyazi' | 'both';
export type AudioMode = 'dublaj' | 'altyazi';

export interface Episode {
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  overview: string;
  durationMinutes: number;
  airDate: string;
  audioType: AudioType;
  stillUrl?: string;
  videoUrl?: string;
}

export interface Season {
  seasonNumber: number;
  name: string;
  episodeCount: number;
  episodes: Episode[];
}

export interface CastMember {
  id: string;
  name: string;
  character: string;
  profileUrl?: string;
}

export interface PersonDetail {
  id: string;
  name: string;
  biography: string;
  birthday?: string;
  deathday?: string;
  placeOfBirth?: string;
  knownForDepartment?: string;
  profileUrl?: string;
  credits: MediaItem[];
}

export interface GenreItem {
  id: number;
  name: string;
}

export interface MediaItem {
  id: string;
  mediaType: MediaType;
  title: string;
  originalTitle?: string;
  overview: string;
  year: number;
  rating: number;
  durationMinutes: number;
  genres: string[];
  cast: CastMember[];
  director: string;
  audioType: AudioType;
  originCountry?: string[];
  originalLanguage?: string;
  isTrending?: boolean;
  isNew?: boolean;
  badge?: 'Yeni' | 'Popüler' | 'Özel' | 'Yerli';
  posterUrl?: string;
  backdropUrl?: string;
  posterPalette: {
    from: string;
    via: string;
    to: string;
    accent: string;
    motif: 'horizon' | 'monolith' | 'noir' | 'peaks' | 'lantern' | 'abyss';
  };
  trailerYoutubeId?: string;
  videoUrl?: string;
  seasons?: Season[];
}

export interface RecentEpisodeItem {
  id: string;
  mediaId: string;
  mediaType: MediaType;
  seriesTitle: string;
  seasonNumber: number;
  episodeNumber: number;
  episodeTitle: string;
  addedLabel: string;
  audioType: AudioType;
  posterUrl?: string;
  posterPalette: MediaItem['posterPalette'];
  year: number;
  rating: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  bio: string;
  preferredTheme: 'dark' | 'light';
  preferredAudio: AudioMode;
  autoPlayNext: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedMediaItem {
  userId: string;
  mediaId: string;
  mediaType: MediaType;
  title: string;
  posterKey: string;
  year: number;
  rating: number;
  audioType: AudioType;
  createdAt?: number;
}

export interface WatchHistoryEntry {
  userId: string;
  mediaId: string;
  mediaType: MediaType;
  title: string;
  posterKey: string;
  year: number;
  rating: number;
  seasonNumber: number;
  episodeNumber: number;
  episodeTitle: string;
  progressSeconds: number;
  durationSeconds: number;
  progressPercent: number;
  audioMode: AudioMode;
  createdAt?: number;
  updatedAt?: number;
}

export type CatalogCategory = 'tv' | 'movie' | 'anime' | 'turkish' | 'episodes';

export type AppRoute =
  | { name: 'home' }
  | { name: 'catalog'; category: CatalogCategory; genre?: string }
  | { name: 'search'; query?: string; genre?: string }
  | { name: 'detail'; mediaType: MediaType; id: string }
  | { name: 'actor'; id: string }
  | { name: 'player'; mediaType: MediaType; id: string; season: number; episode: number }
  | { name: 'profile'; tab?: 'watchlist' | 'favorites' | 'history' | 'settings' }
  | { name: 'contact' };
