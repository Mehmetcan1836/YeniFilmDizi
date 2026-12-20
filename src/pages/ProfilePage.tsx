import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Heart,
  LogOut,
  Play,
  Settings,
  Trash2,
  User,
} from 'lucide-react';
import { PosterArtwork } from '../components/PosterArtwork';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { AppRoute, AudioMode, MediaItem, SavedMediaItem } from '../types/media';

type ProfileTab = 'watchlist' | 'favorites' | 'history' | 'settings';

interface ProfilePageProps {
  initialTab?: ProfileTab;
  catalogPool: MediaItem[];
  onNavigate: (route: AppRoute) => void;
}

export function ProfilePage({
  initialTab = 'watchlist',
  catalogPool,
  onNavigate,
}: ProfilePageProps) {
  const {
    user,
    profile,
    watchlist,
    favorites,
    history,
    authError,
    signInWithGoogle,
    signOutUser,
    updateProfileSettings,
    toggleWatchlist,
    toggleFavorite,
    removeHistoryItem,
    clearHistory,
  } = useAuth();
  const { theme } = useTheme();

  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [preferredAudio, setPreferredAudio] = useState<AudioMode>(profile.preferredAudio);
  const [autoPlayNext, setAutoPlayNext] = useState(profile.autoPlayNext);
  const [preferredTheme, setPreferredTheme] = useState<'dark' | 'light'>(theme);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setBio(profile.bio);
    setPreferredAudio(profile.preferredAudio);
    setAutoPlayNext(profile.autoPlayNext);
    setPreferredTheme(theme);
  }, [profile.displayName, profile.bio, profile.preferredAudio, profile.autoPlayNext, theme]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfileSettings({
      displayName,
      bio,
      preferredAudio,
      autoPlayNext,
      preferredTheme,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const renderSavedGrid = (items: SavedMediaItem[], listType: 'watchlist' | 'favorites') => {
    if (items.length === 0) {
      return (
        <div className="py-16 text-center rounded-2xl border border-dashed border-black/15 dark:border-white/12">
          <p className="font-display text-lg font-semibold text-neutral-900 dark:text-white">
            {listType === 'watchlist' ? 'İzleme listeniz henüz boş' : 'Henüz favori içeriğiniz yok'}
          </p>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400 mb-5">
            Beğendiğiniz dizi, film ve animeleri kaydedip dilediğiniz zaman ulaşabilirsiniz.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="px-5 py-2.5 rounded-xl bg-[#e53935] text-white text-sm font-semibold cursor-pointer"
          >
            İçerikleri Keşfet
          </button>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
        {items.map((saved) => {
          const matched = catalogPool.find(
            (m) => m.id === saved.mediaId && m.mediaType === saved.mediaType
          );
          const palette = matched?.posterPalette || {
            from: '#161b24',
            via: '#252c3b',
            to: '#0b0d10',
            accent: '#e53935',
            motif: 'horizon' as const,
          };
          const fallbackItem: MediaItem = matched || {
            id: saved.mediaId,
            mediaType: saved.mediaType,
            title: saved.title,
            overview: '',
            year: saved.year,
            rating: saved.rating,
            durationMinutes: 60,
            genres: [],
            cast: [],
            director: '',
            audioType: saved.audioType,
            posterUrl: saved.posterKey || undefined,
            posterPalette: palette,
          };

          return (
            <article key={`${saved.mediaType}_${saved.mediaId}`} className="group flex flex-col">
              <div
                onClick={() =>
                  onNavigate({ name: 'detail', mediaType: saved.mediaType, id: saved.mediaId })
                }
                className="relative aspect-[3/4] rounded-xl overflow-hidden bg-black border border-black/10 dark:border-white/8 cursor-pointer"
              >
                <PosterArtwork
                  title={saved.title}
                  year={saved.year}
                  posterUrl={saved.posterKey || matched?.posterUrl}
                  palette={palette}
                  className="transition-transform duration-300 group-hover:scale-105"
                />
                <button
                  type="button"
                  aria-label="Listeden kaldır"
                  onClick={(e) => {
                    e.stopPropagation();
                    void (listType === 'watchlist'
                      ? toggleWatchlist(fallbackItem)
                      : toggleFavorite(fallbackItem));
                  }}
                  className="absolute top-2 right-2 p-2 rounded-lg bg-black/75 text-white hover:bg-[#e53935] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <h3 className="mt-2 font-display text-sm font-semibold text-neutral-900 dark:text-white truncate">
                {saved.title}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                {saved.year} · {saved.rating.toFixed(1)} IMDb
              </p>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-10">
      {/* User Summary Banner */}
      <section className="rounded-2xl bg-white dark:bg-[#13161c] border border-black/8 dark:border-white/8 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-8">
        <div className="flex items-center gap-4 min-w-0">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-white/10"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-[#e53935] text-white flex items-center justify-center font-display text-2xl font-bold shrink-0">
              {profile.displayName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white truncate">
              {profile.displayName}
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-0.5 truncate">
              {user ? user.email : 'Misafir modundasınız — verileriniz bu tarayıcıda saklanır.'}
            </p>
            {profile.bio && (
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-1">
                {profile.bio}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black/6 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/14 text-sm font-medium text-neutral-900 dark:text-white transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Çıkış Yap</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#e53935] hover:bg-[#f04a46] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <User className="w-4 h-4" />
              <span>Google ile Giriş Yap</span>
            </button>
          )}
        </div>
      </section>

      {authError && (
        <div className="mb-6 p-3.5 rounded-xl bg-rose-500/12 border border-rose-500/30 text-sm text-rose-600 dark:text-rose-300">
          {authError}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-black/5 dark:bg-[#13161c] mb-8 w-fit">
        {[
          { id: 'watchlist' as const, label: `İzleme Listem (${watchlist.length})`, icon: Bookmark },
          { id: 'favorites' as const, label: `Favoriler (${favorites.length})`, icon: Heart },
          { id: 'history' as const, label: `İzleme Geçmişi (${history.length})`, icon: Clock },
          { id: 'settings' as const, label: 'Profil ve Ayarlar', icon: Settings },
        ].map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-white dark:bg-[#1f2430] text-neutral-900 dark:text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="tabular-nums">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'watchlist' && renderSavedGrid(watchlist, 'watchlist')}
      {activeTab === 'favorites' && renderSavedGrid(favorites, 'favorites')}

      {activeTab === 'history' && (
        <div>
          {history.length > 0 && (
            <div className="flex justify-end mb-4">
              <button
                type="button"
                onClick={() => void clearHistory()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Geçmişi Temizle</span>
              </button>
            </div>
          )}

          {history.length === 0 ? (
            <div className="py-16 text-center rounded-2xl border border-dashed border-black/15 dark:border-white/12">
              <p className="font-display text-lg font-semibold text-neutral-900 dark:text-white">
                İzleme geçmişiniz boş
              </p>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                Bir bölüm veya film izlediğinizde kaldığınız yer burada görünür.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {history.map((entry) => {
                const matched = catalogPool.find(
                  (m) => m.id === entry.mediaId && m.mediaType === entry.mediaType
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
                    key={`hist-${entry.mediaType}_${entry.mediaId}`}
                    className="flex gap-4 p-3 rounded-xl bg-white dark:bg-[#13161c] border border-black/8 dark:border-white/8"
                  >
                    <div
                      onClick={() =>
                        onNavigate({
                          name: 'player',
                          mediaType: entry.mediaType,
                          id: entry.mediaId,
                          season: entry.seasonNumber,
                          episode: entry.episodeNumber,
                        })
                      }
                      className="relative w-20 aspect-[3/4] rounded-lg overflow-hidden bg-black shrink-0 cursor-pointer"
                    >
                      <PosterArtwork
                        title={entry.title}
                        posterUrl={entry.posterKey || matched?.posterUrl}
                        palette={palette}
                      />
                    </div>
                    <div className="min-w-0 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-display text-base font-semibold text-neutral-900 dark:text-white truncate">
                          {entry.title}
                        </h3>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums mt-0.5 truncate">
                          {entry.mediaType === 'movie'
                            ? `Film · %${entry.progressPercent} izlendi`
                            : `S${String(entry.seasonNumber).padStart(2, '0')}E${String(entry.episodeNumber).padStart(2, '0')} · ${entry.episodeTitle}`}
                        </p>
                        <div className="mt-2 h-1.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-[#e53935]"
                            style={{ width: `${Math.max(4, entry.progressPercent)}%` }}
                          />
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({
                              name: 'player',
                              mediaType: entry.mediaType,
                              id: entry.mediaId,
                              season: entry.seasonNumber,
                              episode: entry.episodeNumber,
                            })
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e53935] hover:underline cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Devam Et</span>
                        </button>
                        <button
                          type="button"
                          aria-label="Geçmişten sil"
                          onClick={() => void removeHistoryItem(entry.mediaType, entry.mediaId)}
                          className="p-1.5 rounded text-neutral-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'settings' && (
        <form
          onSubmit={(e) => void handleSaveSettings(e)}
          className="max-w-2xl rounded-2xl bg-white dark:bg-[#13161c] border border-black/8 dark:border-white/8 p-6 sm:p-8 space-y-5"
        >
          <div>
            <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-200 mb-1.5">
              Görünen Ad
            </label>
            <input
              type="text"
              maxLength={60}
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-black/5 dark:bg-[#0b0d10] border border-black/10 dark:border-white/10 text-sm text-neutral-900 dark:text-white outline-none focus:border-[#e53935]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-200 mb-1.5">
              Kısa Biyografi
            </label>
            <textarea
              maxLength={240}
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-black/5 dark:bg-[#0b0d10] border border-black/10 dark:border-white/10 text-sm text-neutral-900 dark:text-white outline-none focus:border-[#e53935] resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-200 mb-1.5">
                Tema Tercihi
              </label>
              <select
                value={preferredTheme}
                onChange={(e) => setPreferredTheme(e.target.value as 'dark' | 'light')}
                className="w-full h-11 px-3.5 rounded-xl bg-black/5 dark:bg-[#0b0d10] border border-black/10 dark:border-white/10 text-sm text-neutral-900 dark:text-white outline-none focus:border-[#e53935]"
              >
                <option value="dark">Koyu Tema (Sinema)</option>
                <option value="light">Açık Tema</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-200 mb-1.5">
                Varsayılan Seslendirme
              </label>
              <select
                value={preferredAudio}
                onChange={(e) => setPreferredAudio(e.target.value as AudioMode)}
                className="w-full h-11 px-3.5 rounded-xl bg-black/5 dark:bg-[#0b0d10] border border-black/10 dark:border-white/10 text-sm text-neutral-900 dark:text-white outline-none focus:border-[#e53935]"
              >
                <option value="altyazi">Türkçe Altyazı</option>
                <option value="dublaj">Türkçe Dublaj</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={autoPlayNext}
              onChange={(e) => setAutoPlayNext(e.target.checked)}
              className="accent-[#e53935] w-4 h-4 cursor-pointer"
            />
            <span className="text-sm text-neutral-800 dark:text-neutral-200">
              Bölüm bitince sonraki bölümü otomatik başlat
            </span>
          </label>

          <div className="pt-3 flex items-center gap-4">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#e53935] hover:bg-[#f04a46] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Ayarları Kaydet
            </button>
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400 font-medium">
                <Check className="w-4 h-4" />
                Kaydedildi
              </span>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
