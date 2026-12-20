import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, testConnection } from '../lib/firebase';
import type {
  AudioMode,
  MediaItem,
  SavedMediaItem,
  UserProfile,
  WatchHistoryEntry,
} from '../types/media';
import { useTheme } from './ThemeContext';

const LOCAL_WATCHLIST_KEY = 'sineva_guest_watchlist';
const LOCAL_FAVORITES_KEY = 'sineva_guest_favorites';
const LOCAL_HISTORY_KEY = 'sineva_guest_history';
const LOCAL_PROFILE_KEY = 'sineva_guest_profile';

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'item';
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  profile: UserProfile;
  watchlist: SavedMediaItem[];
  favorites: SavedMediaItem[];
  history: WatchHistoryEntry[];
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateProfileSettings: (updates: Partial<Pick<UserProfile, 'displayName' | 'bio' | 'preferredTheme' | 'preferredAudio' | 'autoPlayNext'>>) => Promise<void>;
  isInWatchlist: (media: Pick<MediaItem, 'id' | 'mediaType'>) => boolean;
  isFavorite: (media: Pick<MediaItem, 'id' | 'mediaType'>) => boolean;
  toggleWatchlist: (media: MediaItem) => Promise<void>;
  toggleFavorite: (media: MediaItem) => Promise<void>;
  recordProgress: (payload: {
    media: MediaItem;
    seasonNumber: number;
    episodeNumber: number;
    episodeTitle: string;
    progressSeconds: number;
    durationSeconds: number;
    audioMode: AudioMode;
  }) => Promise<void>;
  removeHistoryItem: (mediaType: string, mediaId: string) => Promise<void>;
  clearHistory: () => Promise<void>;
}

const DEFAULT_GUEST_PROFILE: UserProfile = {
  uid: 'guest',
  displayName: 'Misafir İzleyici',
  bio: 'Dizi, film ve anime keşfetmeye hazırsınız.',
  preferredTheme: 'dark',
  preferredAudio: 'altyazi',
  autoPlayNext: true,
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setTheme } = useTheme();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile>(() =>
    readLocal<UserProfile>(LOCAL_PROFILE_KEY, DEFAULT_GUEST_PROFILE)
  );
  const [watchlist, setWatchlist] = useState<SavedMediaItem[]>(() =>
    readLocal<SavedMediaItem[]>(LOCAL_WATCHLIST_KEY, [])
  );
  const [favorites, setFavorites] = useState<SavedMediaItem[]>(() =>
    readLocal<SavedMediaItem[]>(LOCAL_FAVORITES_KEY, [])
  );
  const [history, setHistory] = useState<WatchHistoryEntry[]>(() =>
    readLocal<WatchHistoryEntry[]>(LOCAL_HISTORY_KEY, [])
  );

  // Startup connectivity check
  useEffect(() => {
    void testConnection();
  }, []);

  const loadUserCloudData = useCallback(
    async (firebaseUser: User) => {
      const uid = firebaseUser.uid;
      const profileRef = doc(db, 'users', uid);

      try {
        const snap = await getDoc(profileRef);
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile(data);
          setTheme(data.preferredTheme === 'light' ? 'light' : 'dark');
        } else {
          const displayName = clampString(firebaseUser.displayName || 'Sineva Üyesi', 60);
          const newProfile = {
            uid,
            displayName,
            bio: 'Sineva izleyicisi.',
            preferredTheme: 'dark' as const,
            preferredAudio: 'altyazi' as const,
            autoPlayNext: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(profileRef, newProfile);
          setProfile({
            uid,
            displayName,
            bio: 'Sineva izleyicisi.',
            preferredTheme: 'dark',
            preferredAudio: 'altyazi',
            autoPlayNext: true,
          });
        }
      } catch (err) {
        console.warn('Profil senkronizasyonu başarısız:', err);
        return;
      }

      try {
        const [wlSnap, favSnap, histSnap] = await Promise.all([
          getDocs(query(collection(db, 'users', uid, 'watchlist'), where('userId', '==', uid), limit(100))),
          getDocs(query(collection(db, 'users', uid, 'favorites'), where('userId', '==', uid), limit(100))),
          getDocs(query(collection(db, 'users', uid, 'history'), where('userId', '==', uid), limit(50))),
        ]);

        setWatchlist(
          wlSnap.docs.map((d) => {
            const raw = d.data();
            return {
              ...raw,
              createdAt: raw.createdAt?.toMillis?.() ?? Date.now(),
            } as SavedMediaItem;
          })
        );
        setFavorites(
          favSnap.docs.map((d) => {
            const raw = d.data();
            return {
              ...raw,
              createdAt: raw.createdAt?.toMillis?.() ?? Date.now(),
            } as SavedMediaItem;
          })
        );
        const histItems = histSnap.docs.map((d) => {
          const raw = d.data();
          return {
            ...raw,
            createdAt: raw.createdAt?.toMillis?.() ?? Date.now(),
            updatedAt: raw.updatedAt?.toMillis?.() ?? Date.now(),
          } as WatchHistoryEntry;
        });
        histItems.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        setHistory(histItems);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}`);
      }
    },
    [setTheme]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        await loadUserCloudData(nextUser).catch((e) => console.error(e));
      } else {
        setProfile(readLocal<UserProfile>(LOCAL_PROFILE_KEY, DEFAULT_GUEST_PROFILE));
        setWatchlist(readLocal<SavedMediaItem[]>(LOCAL_WATCHLIST_KEY, []));
        setFavorites(readLocal<SavedMediaItem[]>(LOCAL_FAVORITES_KEY, []));
        setHistory(readLocal<WatchHistoryEntry[]>(LOCAL_HISTORY_KEY, []));
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadUserCloudData]);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Giriş yapılamadı.';
      setAuthError(msg);
      throw err;
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    await firebaseSignOut(auth);
  };

  const updateProfileSettings = async (
    updates: Partial<Pick<UserProfile, 'displayName' | 'bio' | 'preferredTheme' | 'preferredAudio' | 'autoPlayNext'>>
  ) => {
    const next: UserProfile = {
      ...profile,
      displayName: clampString(updates.displayName ?? profile.displayName, 60) || 'Sineva Üyesi',
      bio: clampString(updates.bio ?? profile.bio, 240),
      preferredTheme: updates.preferredTheme ?? profile.preferredTheme,
      preferredAudio: updates.preferredAudio ?? profile.preferredAudio,
      autoPlayNext: updates.autoPlayNext ?? profile.autoPlayNext,
    };

    if (updates.preferredTheme) {
      setTheme(updates.preferredTheme);
    }

    setProfile(next);

    if (user && user.emailVerified) {
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: next.displayName,
          bio: next.bio,
          preferredTheme: next.preferredTheme,
          preferredAudio: next.preferredAudio,
          autoPlayNext: next.autoPlayNext,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      writeLocal(LOCAL_PROFILE_KEY, next);
    }
  };

  const isInWatchlist = (media: Pick<MediaItem, 'id' | 'mediaType'>) =>
    watchlist.some((w) => w.mediaType === media.mediaType && w.mediaId === sanitizeId(media.id));

  const isFavorite = (media: Pick<MediaItem, 'id' | 'mediaType'>) =>
    favorites.some((f) => f.mediaType === media.mediaType && f.mediaId === sanitizeId(media.id));

  const toggleSavedCollection = async (
    collectionName: 'watchlist' | 'favorites',
    currentList: SavedMediaItem[],
    setter: React.Dispatch<React.SetStateAction<SavedMediaItem[]>>,
    localKey: string,
    media: MediaItem
  ) => {
    const safeMediaId = sanitizeId(media.id);
    const itemId = `${media.mediaType}_${safeMediaId}`;
    const exists = currentList.some((x) => x.mediaType === media.mediaType && x.mediaId === safeMediaId);

    if (exists) {
      const updated = currentList.filter((x) => !(x.mediaType === media.mediaType && x.mediaId === safeMediaId));
      setter(updated);
      if (user && user.emailVerified) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, collectionName, itemId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/${collectionName}/${itemId}`);
        }
      } else {
        writeLocal(localKey, updated);
      }
      return;
    }

    const uid = user && user.emailVerified ? user.uid : 'guest';
    const localItem: SavedMediaItem = {
      userId: uid,
      mediaId: safeMediaId,
      mediaType: media.mediaType,
      title: clampString(media.title, 160),
      posterKey: clampString(media.posterUrl || '', 500),
      year: Math.min(2100, Math.max(1900, Math.round(media.year || 2024))),
      rating: Math.min(10, Math.max(0, Number(media.rating.toFixed(1)))),
      audioType: media.audioType,
      createdAt: Date.now(),
    };

    const updated = [localItem, ...currentList];
    setter(updated);

    if (user && user.emailVerified) {
      try {
        await setDoc(doc(db, 'users', user.uid, collectionName, itemId), {
          userId: uid,
          mediaId: localItem.mediaId,
          mediaType: localItem.mediaType,
          title: localItem.title,
          posterKey: localItem.posterKey,
          year: localItem.year,
          rating: localItem.rating,
          audioType: localItem.audioType,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/${collectionName}/${itemId}`);
      }
    } else {
      writeLocal(localKey, updated);
    }
  };

  const toggleWatchlist = (media: MediaItem) =>
    toggleSavedCollection('watchlist', watchlist, setWatchlist, LOCAL_WATCHLIST_KEY, media);

  const toggleFavorite = (media: MediaItem) =>
    toggleSavedCollection('favorites', favorites, setFavorites, LOCAL_FAVORITES_KEY, media);

  const recordProgress = useCallback(
    async ({
      media,
      seasonNumber,
      episodeNumber,
      episodeTitle,
      progressSeconds,
      durationSeconds,
      audioMode,
    }: {
      media: MediaItem;
      seasonNumber: number;
      episodeNumber: number;
      episodeTitle: string;
      progressSeconds: number;
      durationSeconds: number;
      audioMode: AudioMode;
    }) => {
      const safeMediaId = sanitizeId(media.id);
      const itemId = `${media.mediaType}_${safeMediaId}`;
      const uid = user && user.emailVerified ? user.uid : 'guest';
      const safeDuration = Math.min(86400, Math.max(1, Math.round(durationSeconds || 1)));
      const safeProgress = Math.min(safeDuration, Math.max(0, Math.round(progressSeconds || 0)));
      const progressPercent = Math.min(100, Math.max(0, Math.round((safeProgress / safeDuration) * 100)));

      const entry: WatchHistoryEntry = {
        userId: uid,
        mediaId: safeMediaId,
        mediaType: media.mediaType,
        title: clampString(media.title, 160),
        posterKey: clampString(media.posterUrl || '', 500),
        year: Math.min(2100, Math.max(1900, Math.round(media.year || 2024))),
        rating: Math.min(10, Math.max(0, Number(media.rating.toFixed(1)))),
        seasonNumber: Math.min(100, Math.max(0, Math.round(seasonNumber))),
        episodeNumber: Math.min(5000, Math.max(0, Math.round(episodeNumber))),
        episodeTitle: clampString(episodeTitle, 160),
        progressSeconds: safeProgress,
        durationSeconds: safeDuration,
        progressPercent,
        audioMode,
        updatedAt: Date.now(),
      };

      setHistory((prev) => {
        const next = [entry, ...prev.filter((h) => !(h.mediaType === media.mediaType && h.mediaId === safeMediaId))].slice(0, 50);
        if (!user || !user.emailVerified) {
          writeLocal(LOCAL_HISTORY_KEY, next);
        }
        return next;
      });

      if (user && user.emailVerified) {
        const ref = doc(db, 'users', user.uid, 'history', itemId);
        const path = `users/${user.uid}/history/${itemId}`;
        try {
          const existing = await getDoc(ref);
          if (existing.exists()) {
            await updateDoc(ref, {
              title: entry.title,
              posterKey: entry.posterKey,
              year: entry.year,
              rating: entry.rating,
              seasonNumber: entry.seasonNumber,
              episodeNumber: entry.episodeNumber,
              episodeTitle: entry.episodeTitle,
              progressSeconds: entry.progressSeconds,
              durationSeconds: entry.durationSeconds,
              progressPercent: entry.progressPercent,
              audioMode: entry.audioMode,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(ref, {
              userId: uid,
              mediaId: entry.mediaId,
              mediaType: entry.mediaType,
              title: entry.title,
              posterKey: entry.posterKey,
              year: entry.year,
              rating: entry.rating,
              seasonNumber: entry.seasonNumber,
              episodeNumber: entry.episodeNumber,
              episodeTitle: entry.episodeTitle,
              progressSeconds: entry.progressSeconds,
              durationSeconds: entry.durationSeconds,
              progressPercent: entry.progressPercent,
              audioMode: entry.audioMode,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
    },
    [user]
  );

  const removeHistoryItem = async (mediaType: string, mediaId: string) => {
    const safeId = sanitizeId(mediaId);
    const itemId = `${mediaType}_${safeId}`;
    const updated = history.filter((h) => !(h.mediaType === mediaType && h.mediaId === safeId));
    setHistory(updated);
    if (user && user.emailVerified) {
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'history', itemId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/history/${itemId}`);
      }
    } else {
      writeLocal(LOCAL_HISTORY_KEY, updated);
    }
  };

  const clearHistory = async () => {
    const snapshot = [...history];
    setHistory([]);
    if (user && user.emailVerified) {
      for (const h of snapshot) {
        const itemId = `${h.mediaType}_${sanitizeId(h.mediaId)}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'history', itemId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/history/${itemId}`);
        }
      }
    } else {
      writeLocal(LOCAL_HISTORY_KEY, []);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        profile,
        watchlist,
        favorites,
        history,
        authError,
        signInWithGoogle,
        signOutUser,
        updateProfileSettings,
        isInWatchlist,
        isFavorite,
        toggleWatchlist,
        toggleFavorite,
        recordProgress,
        removeHistoryItem,
        clearHistory,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
