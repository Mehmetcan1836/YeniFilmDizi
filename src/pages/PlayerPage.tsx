import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Link2,
  List,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Subtitles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MediaCard } from '../components/MediaCard';
import { MediaShelf } from '../components/MediaShelf';
import { useAuth } from '../context/AuthContext';
import { SAMPLE_STREAMS } from '../data/catalog';
import {
  fetchMediaDetail,
  fetchSeasonEpisodes,
  getSimilarItems,
  trackMediaView,
} from '../services/tmdb';
import type { AppRoute, AudioMode, MediaItem, MediaType } from '../types/media';

interface PlayerPageProps {
  mediaType: MediaType;
  id: string;
  season: number;
  episode: number;
  catalogPool: MediaItem[];
  onNavigate: (route: AppRoute) => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function isSafeVideoUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function PlayerPage({
  mediaType,
  id,
  season,
  episode,
  catalogPool,
  onNavigate,
}: PlayerPageProps) {
  const { profile, history, recordProgress, updateProfileSettings } = useAuth();

  const [item, setItem] = useState<MediaItem | null>(() =>
    catalogPool.find((m) => m.id === id) || null
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [audioMode, setAudioMode] = useState<AudioMode>(profile.preferredAudio);
  const [subtitleLang, setSubtitleLang] = useState<'off' | 'tr' | 'en'>(
    profile.preferredAudio === 'altyazi' ? 'tr' : 'off'
  );
  const [quality, setQuality] = useState<'1080p' | '720p' | '480p'>('1080p');
  const [playbackRate, setPlaybackRate] = useState(1);
  const [autoNext, setAutoNext] = useState(profile.autoPlayNext);
  const [customSourceOpen, setCustomSourceOpen] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [customUrlError, setCustomUrlError] = useState('');
  const [overrideStreamUrl, setOverrideStreamUrl] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [nextCountdown, setNextCountdown] = useState<number | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const lastSavedRef = useRef<number>(0);

  useEffect(() => {
    let cancelled = false;
    fetchMediaDetail(mediaType, id).then((detail) => {
      if (!cancelled && detail) {
        setItem(detail);
        void trackMediaView(detail);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [mediaType, id]);

  useEffect(() => {
    if (mediaType === 'movie' || !/^\d+$/.test(id)) return;
    let cancelled = false;
    fetchSeasonEpisodes(id, season).then((episodes) => {
      if (cancelled || !episodes?.length) return;
      setItem((prev) => {
        if (!prev || prev.id !== id) return prev;
        const seasons = prev.seasons ? [...prev.seasons] : [];
        const existingIdx = seasons.findIndex((s) => s.seasonNumber === season);
        if (existingIdx >= 0) {
          seasons[existingIdx] = {
            ...seasons[existingIdx],
            episodeCount: episodes.length,
            episodes,
          };
        } else {
          seasons.push({
            seasonNumber: season,
            name: `${season}. Sezon`,
            episodeCount: episodes.length,
            episodes,
          });
          seasons.sort((a, b) => a.seasonNumber - b.seasonNumber);
        }
        return { ...prev, seasons };
      });
    });
    return () => {
      cancelled = true;
    };
  }, [mediaType, id, season]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const v = videoRef.current;
      if (!v) return;
      if (e.key === ' ') {
        e.preventDefault();
        if (v.paused) void v.play().catch(() => undefined);
        else v.pause();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        v.currentTime = Math.min(v.duration || 0, v.currentTime + 10);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        v.currentTime = Math.max(0, v.currentTime - 10);
      } else if (e.key === 'm' || e.key === 'M') {
        v.muted = !v.muted;
        setIsMuted(v.muted);
      } else if (e.key === 'f' || e.key === 'F') {
        if (!document.fullscreenElement) {
          void containerRef.current?.requestFullscreen?.().catch(() => undefined);
        } else {
          void document.exitFullscreen?.().catch(() => undefined);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    setOverrideStreamUrl(null);
    setVideoError(false);
    setNextCountdown(null);
    setCurrentTime(0);
  }, [mediaType, id, season, episode]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const allEpisodes = useMemo(() => {
    if (!item?.seasons) return [];
    return item.seasons.flatMap((s) => s.episodes);
  }, [item]);

  const currentEpisodeIdx = useMemo(() => {
    if (!allEpisodes.length) return -1;
    const found = allEpisodes.findIndex(
      (ep) => ep.seasonNumber === season && ep.episodeNumber === episode
    );
    return found >= 0 ? found : 0;
  }, [allEpisodes, season, episode]);

  const currentEp = currentEpisodeIdx >= 0 ? allEpisodes[currentEpisodeIdx] : null;
  const prevEp = currentEpisodeIdx > 0 ? allEpisodes[currentEpisodeIdx - 1] : null;
  const nextEp =
    currentEpisodeIdx >= 0 && currentEpisodeIdx < allEpisodes.length - 1
      ? allEpisodes[currentEpisodeIdx + 1]
      : null;

  const streamUrl = overrideStreamUrl || currentEp?.videoUrl || item?.videoUrl || SAMPLE_STREAMS.sintel;
  const similar = useMemo(
    () => (item ? getSimilarItems(item, catalogPool) : []),
    [item, catalogPool]
  );

  // Resume from last saved position for matching item & episode
  const savedProgress = useMemo(() => {
    if (!item) return 0;
    const match = history.find(
      (h) =>
        h.mediaType === item.mediaType &&
        h.mediaId === item.id &&
        h.seasonNumber === (currentEp?.seasonNumber ?? 0) &&
        h.episodeNumber === (currentEp?.episodeNumber ?? 0)
    );
    return match && match.progressPercent < 95 ? match.progressSeconds : 0;
  }, [history, item, currentEp]);

  // Countdown handler for auto-next episode
  useEffect(() => {
    if (nextCountdown === null) return;
    if (nextCountdown <= 0) {
      if (nextEp && item) {
        onNavigate({
          name: 'player',
          mediaType: item.mediaType,
          id: item.id,
          season: nextEp.seasonNumber,
          episode: nextEp.episodeNumber,
        });
      }
      setNextCountdown(null);
      return;
    }
    const timer = window.setTimeout(() => setNextCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => window.clearTimeout(timer);
  }, [nextCountdown, nextEp, item, onNavigate]);

  const saveProgressThrottled = (curSec: number, durSec: number, force = false) => {
    if (!item || durSec <= 0) return;
    const now = Date.now();
    if (!force && now - lastSavedRef.current < 8000) return;
    lastSavedRef.current = now;
    void recordProgress({
      media: item,
      seasonNumber: currentEp?.seasonNumber ?? 0,
      episodeNumber: currentEp?.episodeNumber ?? 0,
      episodeTitle: currentEp?.title || item.title,
      progressSeconds: curSec,
      durationSeconds: durSec,
      audioMode,
    });
  };

  const revealControls = () => {
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    if (isPlaying) {
      hideTimerRef.current = window.setTimeout(() => setControlsVisible(false), 3200);
    }
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play().catch(() => setVideoError(true));
    } else {
      v.pause();
    }
  };

  const seekBy = (delta: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.min(v.duration || 0, Math.max(0, v.currentTime + delta));
    setCurrentTime(v.currentTime);
    revealControls();
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setIsMuted(v.muted);
  };

  const handleVolumeChange = (next: number) => {
    const v = videoRef.current;
    setVolume(next);
    if (v) {
      v.volume = next;
      v.muted = next === 0;
      setIsMuted(next === 0);
    }
  };

  const handleRateChange = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) videoRef.current.playbackRate = rate;
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen?.().catch(() => undefined);
    } else {
      await document.exitFullscreen?.().catch(() => undefined);
    }
  };

  const handleApplyCustomSource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSafeVideoUrl(customUrlInput)) {
      setCustomUrlError('Lütfen geçerli bir https:// veya http:// video bağlantısı girin.');
      return;
    }
    setCustomUrlError('');
    setVideoError(false);
    setOverrideStreamUrl(customUrlInput.trim());
    setCustomSourceOpen(false);
  };

  const sampleSubtitleLine =
    subtitleLang === 'tr'
      ? currentEp
        ? `“${currentEp.title}” — Lisanslı örnek oynatma akışı (Türkçe altyazı)`
        : 'Lisanslı örnek video oynatıcısı aktif'
      : subtitleLang === 'en'
        ? currentEp
          ? `“${currentEp.title}” — Licensed sample playback (English subtitles)`
          : 'Licensed sample video player active'
        : null;

  if (!item) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
        <p className="text-sm text-neutral-400">Oynatıcı hazırlanıyor...</p>
      </div>
    );
  }

  return (
    <div className="bg-[#07080b] text-white min-h-screen pb-16">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-5">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'detail', mediaType: item.mediaType, id: item.id })}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/8 hover:bg-white/14 text-sm text-neutral-200 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Detaya Dön</span>
            </button>

            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                {item.title}
                {currentEp && (
                  <span className="text-neutral-400 font-medium">
                    {' '}
                    · S{String(currentEp.seasonNumber).padStart(2, '0')}E
                    {String(currentEp.episodeNumber).padStart(2, '0')}
                  </span>
                )}
              </h1>
              {currentEp && (
                <p className="text-xs text-neutral-400 truncate">{currentEp.title}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCustomSourceOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/8 hover:bg-white/14 text-xs font-medium text-neutral-200 transition-colors cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Yetkili Kaynak</span>
            </button>

            {allEpisodes.length > 0 && (
              <button
                type="button"
                onClick={() => setDrawerOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/8 hover:bg-white/14 text-xs font-medium text-neutral-200 transition-colors cursor-pointer"
              >
                <List className="w-4 h-4" />
                <span>Bölümler</span>
              </button>
            )}
          </div>
        </div>

        {/* Authorized stream source panel */}
        {customSourceOpen && (
          <form
            onSubmit={handleApplyCustomSource}
            className="mb-4 p-4 rounded-xl bg-[#13161c] border border-white/10 flex flex-col sm:flex-row gap-3 items-start sm:items-center"
          >
            <div className="flex-1 w-full">
              <label className="block text-xs text-neutral-400 mb-1">
                Kendi lisanslı / yetkili MP4 video bağlantınız (https://)
              </label>
              <input
                type="url"
                value={customUrlInput}
                onChange={(e) => setCustomUrlInput(e.target.value)}
                placeholder="https://ornek-domain.com/video.mp4"
                className="w-full h-10 px-3 rounded-lg bg-[#0b0d10] border border-white/12 text-sm text-white outline-none focus:border-[#e53935]"
              />
              {customUrlError && (
                <p className="mt-1 text-xs text-rose-400">{customUrlError}</p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0 sm:mt-4">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#e53935] hover:bg-[#f04a46] text-white text-sm font-semibold cursor-pointer"
              >
                Kaynağı Yükle
              </button>
              <button
                type="button"
                onClick={() => setCustomSourceOpen(false)}
                className="p-2 rounded-lg bg-white/8 text-neutral-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* Main Video Player Stage */}
        <div
          ref={containerRef}
          onMouseMove={revealControls}
          onMouseLeave={() => isPlaying && setControlsVisible(false)}
          className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-white/10 shadow-2xl select-none"
        >
          <video
            key={streamUrl}
            ref={videoRef}
            src={streamUrl}
            playsInline
            poster={item.backdropUrl || item.posterUrl}
            onClick={togglePlay}
            onPlay={() => {
              setIsPlaying(true);
              setNextCountdown(null);
            }}
            onPause={() => {
              setIsPlaying(false);
              setControlsVisible(true);
              saveProgressThrottled(currentTime, duration, true);
            }}
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              setDuration(v.duration || 0);
              v.volume = volume;
              v.playbackRate = playbackRate;
              if (savedProgress > 5 && savedProgress < (v.duration || 0) - 10) {
                v.currentTime = savedProgress;
              }
            }}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              setCurrentTime(v.currentTime);
              saveProgressThrottled(v.currentTime, v.duration || 0);
            }}
            onEnded={() => {
              saveProgressThrottled(duration, duration, true);
              if (autoNext && nextEp) {
                setNextCountdown(8);
              }
            }}
            onError={() => setVideoError(true)}
            className="w-full h-full object-contain bg-black cursor-pointer"
          />

          {/* Graceful error overlay */}
          {videoError && (
            <div className="absolute inset-0 bg-[#0b0d10]/92 flex flex-col items-center justify-center p-6 text-center">
              <p className="font-display text-xl font-bold text-white mb-2">
                Video akışı yüklenemedi
              </p>
              <p className="text-sm text-neutral-400 max-w-md mb-5">
                Ağ kısıtlaması veya kaynak bağlantısı nedeniyle örnek video oynatılamadı. Yetkili
                bir MP4 URL ekleyebilir veya tekrar deneyebilirsiniz.
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setVideoError(false);
                    videoRef.current?.load();
                  }}
                  className="px-4 py-2 rounded-lg bg-[#e53935] text-white text-sm font-semibold cursor-pointer"
                >
                  Tekrar Dene
                </button>
                <button
                  type="button"
                  onClick={() => setCustomSourceOpen(true)}
                  className="px-4 py-2 rounded-lg bg-white/12 text-white text-sm font-semibold cursor-pointer"
                >
                  Yetkili URL Gir
                </button>
              </div>
            </div>
          )}

          {/* Subtitle overlay */}
          {sampleSubtitleLine && !videoError && (
            <div className="absolute bottom-20 inset-x-4 flex justify-center pointer-events-none">
              <p className="px-4 py-1.5 rounded bg-black/75 text-white text-xs sm:text-sm md:text-base text-center max-w-2xl">
                {sampleSubtitleLine}
              </p>
            </div>
          )}

          {/* Auto-next episode countdown */}
          {nextCountdown !== null && nextEp && (
            <div className="absolute right-6 bottom-24 z-30 p-4 rounded-xl bg-[#13161c]/95 border border-white/15 shadow-2xl w-72">
              <p className="text-xs text-[#e53935] font-semibold">Sonraki Bölüm Başlıyor</p>
              <p className="font-display text-base font-bold text-white mt-0.5 truncate">
                S{String(nextEp.seasonNumber).padStart(2, '0')}E
                {String(nextEp.episodeNumber).padStart(2, '0')} · {nextEp.title}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setNextCountdown(null);
                    onNavigate({
                      name: 'player',
                      mediaType: item.mediaType,
                      id: item.id,
                      season: nextEp.seasonNumber,
                      episode: nextEp.episodeNumber,
                    });
                  }}
                  className="flex-1 py-2 rounded-lg bg-[#e53935] text-white text-xs font-semibold cursor-pointer"
                >
                  Şimdi Oynat ({nextCountdown}s)
                </button>
                <button
                  type="button"
                  onClick={() => setNextCountdown(null)}
                  className="px-3 py-2 rounded-lg bg-white/10 text-neutral-200 text-xs font-medium cursor-pointer"
                >
                  İptal
                </button>
              </div>
            </div>
          )}

          {/* Custom Player Controls Bar */}
          <div
            className={`absolute inset-x-0 bottom-0 z-20 px-4 sm:px-5 pt-12 pb-3.5 transition-opacity duration-200 ${
              controlsVisible || !isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
            style={{
              background: 'linear-gradient(0deg, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.45) 60%, transparent 100%)',
            }}
          >
            {/* Seek slider */}
            <div className="flex items-center gap-3 mb-2.5">
              <span className="text-[11px] text-neutral-300 tabular-nums w-11 text-right">
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.5}
                value={Math.min(currentTime, duration || 100)}
                aria-label="İlerleme çubuğu"
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setCurrentTime(val);
                  if (videoRef.current) videoRef.current.currentTime = val;
                }}
                className="flex-1 h-1.5 accent-[#e53935] cursor-pointer"
              />
              <span className="text-[11px] text-neutral-400 tabular-nums w-11">
                {formatTime(duration)}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Left controls */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                  onClick={togglePlay}
                  className="p-2 rounded-lg hover:bg-white/15 text-white transition-colors cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
                </button>
                <button
                  type="button"
                  aria-label="10 saniye geri sar"
                  onClick={() => seekBy(-10)}
                  className="p-2 rounded-lg hover:bg-white/15 text-neutral-200 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="10 saniye ileri sar"
                  onClick={() => seekBy(10)}
                  className="p-2 rounded-lg hover:bg-white/15 text-neutral-200 transition-colors cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-1.5 ml-1">
                  <button
                    type="button"
                    aria-label={isMuted ? 'Sesi aç' : 'Sessize al'}
                    onClick={toggleMute}
                    className="p-2 rounded-lg hover:bg-white/15 text-neutral-200 transition-colors cursor-pointer"
                  >
                    {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    aria-label="Ses düzeyi"
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="w-16 sm:w-20 h-1 accent-[#e53935] cursor-pointer hidden sm:block"
                  />
                </div>
              </div>

              {/* Right controls */}
              <div className="flex items-center gap-2 text-xs">
                {/* Subtitle select */}
                <label className="inline-flex items-center gap-1 bg-white/10 rounded-lg px-2 py-1.5">
                  <Subtitles className="w-3.5 h-3.5 text-neutral-300" />
                  <select
                    value={subtitleLang}
                    onChange={(e) => {
                      const next = e.target.value as 'off' | 'tr' | 'en';
                      setSubtitleLang(next);
                      setAudioMode(next === 'off' ? 'dublaj' : 'altyazi');
                    }}
                    aria-label="Altyazı seçimi"
                    className="bg-transparent text-white outline-none cursor-pointer"
                  >
                    <option value="tr" className="bg-[#13161c]">TR Altyazı</option>
                    <option value="en" className="bg-[#13161c]">EN Altyazı</option>
                    <option value="off" className="bg-[#13161c]">Kapalı</option>
                  </select>
                </label>

                {/* Quality select */}
                <select
                  value={quality}
                  onChange={(e) => setQuality(e.target.value as '1080p' | '720p' | '480p')}
                  aria-label="Video kalitesi"
                  className="bg-white/10 rounded-lg px-2.5 py-1.5 text-white outline-none cursor-pointer"
                >
                  <option value="1080p" className="bg-[#13161c]">1080p</option>
                  <option value="720p" className="bg-[#13161c]">720p</option>
                  <option value="480p" className="bg-[#13161c]">480p</option>
                </select>

                {/* Speed select */}
                <select
                  value={playbackRate}
                  onChange={(e) => handleRateChange(Number(e.target.value))}
                  aria-label="Oynatma hızı"
                  className="bg-white/10 rounded-lg px-2 py-1.5 text-white outline-none cursor-pointer hidden sm:block tabular-nums"
                >
                  {[0.75, 1, 1.25, 1.5, 2].map((r) => (
                    <option key={r} value={r} className="bg-[#13161c]">
                      {r}x
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  aria-label={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
                  onClick={() => void toggleFullscreen()}
                  className="p-2 rounded-lg hover:bg-white/15 text-white transition-colors cursor-pointer"
                >
                  {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Episode Navigation & Auto-Next Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#13161c] border border-white/8">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!prevEp}
              onClick={() =>
                prevEp &&
                onNavigate({
                  name: 'player',
                  mediaType: item.mediaType,
                  id: item.id,
                  season: prevEp.seasonNumber,
                  episode: prevEp.episodeNumber,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/8 hover:bg-white/14 disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-medium text-white transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Önceki Bölüm</span>
            </button>
            <button
              type="button"
              disabled={!nextEp}
              onClick={() =>
                nextEp &&
                onNavigate({
                  name: 'player',
                  mediaType: item.mediaType,
                  id: item.id,
                  season: nextEp.seasonNumber,
                  episode: nextEp.episodeNumber,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/8 hover:bg-white/14 disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-medium text-white transition-colors cursor-pointer"
            >
              <span>Sonraki Bölüm</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0b0d10]">
              <button
                type="button"
                onClick={() => {
                  setAudioMode('dublaj');
                  setSubtitleLang('off');
                }}
                className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  audioMode === 'dublaj' ? 'bg-[#e53935] text-white' : 'text-neutral-400 hover:text-white'
                }`}
              >
                TR Dublaj
              </button>
              <button
                type="button"
                onClick={() => {
                  setAudioMode('altyazi');
                  setSubtitleLang('tr');
                }}
                className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  audioMode === 'altyazi' ? 'bg-[#e53935] text-white' : 'text-neutral-400 hover:text-white'
                }`}
              >
                TR Altyazı
              </button>
            </div>

            {allEpisodes.length > 0 && (
              <label className="inline-flex items-center gap-2 text-neutral-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoNext}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setAutoNext(checked);
                    void updateProfileSettings({ autoPlayNext: checked });
                  }}
                  className="accent-[#e53935] w-4 h-4 cursor-pointer"
                />
                <span>Otomatik Sonraki Bölüm</span>
              </label>
            )}
          </div>
        </div>

        {/* Episode Synopsis & Info */}
        <section className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8">
            <h2 className="font-display text-2xl font-bold text-white">
              {currentEp
                ? `${item.title} — ${currentEp.seasonNumber}. Sezon ${currentEp.episodeNumber}. Bölüm`
                : item.title}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-neutral-300 leading-relaxed">
              {currentEp?.overview || item.overview}
            </p>
            <p className="mt-4 text-xs text-neutral-500">
              Bilgi: Varsayılan oynatma akışı lisanslı Creative Commons örnek video ile sağlanmaktadır.
              Kendi yetkili MP4 bağlantınızı üstteki “Yetkili Kaynak” düğmesinden yükleyebilirsiniz.
            </p>
          </div>

          {allEpisodes.length > 0 && (
            <div className="lg:col-span-4 rounded-xl bg-[#13161c] border border-white/8 p-4 max-h-80 overflow-y-auto">
              <h3 className="font-display text-sm font-semibold text-white mb-3">
                Bölüm Listesi
              </h3>
              <div className="space-y-1.5">
                {allEpisodes.map((ep) => {
                  const active =
                    currentEp?.seasonNumber === ep.seasonNumber &&
                    currentEp?.episodeNumber === ep.episodeNumber;
                  return (
                    <button
                      key={`list-${ep.seasonNumber}-${ep.episodeNumber}`}
                      type="button"
                      onClick={() =>
                        onNavigate({
                          name: 'player',
                          mediaType: item.mediaType,
                          id: item.id,
                          season: ep.seasonNumber,
                          episode: ep.episodeNumber,
                        })
                      }
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#e53935] text-white font-semibold'
                          : 'text-neutral-300 hover:bg-white/8'
                      }`}
                    >
                      <span className="truncate">
                        S{String(ep.seasonNumber).padStart(2, '0')}E
                        {String(ep.episodeNumber).padStart(2, '0')} · {ep.title}
                      </span>
                      <span className="tabular-nums opacity-75 shrink-0">{ep.durationMinutes}dk</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Similar Content */}
        {similar.length > 0 && (
          <div className="mt-14">
            <MediaShelf title="Benzer İçerikler">
              {similar.map((sim) => (
                <MediaCard
                  key={`player-sim-${sim.mediaType}-${sim.id}`}
                  item={sim}
                  onOpenDetail={(m) =>
                    onNavigate({ name: 'detail', mediaType: m.mediaType, id: m.id })
                  }
                />
              ))}
            </MediaShelf>
          </div>
        )}
      </div>

      {/* Slide-out Episode Picker Drawer */}
      {drawerOpen && allEpisodes.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex justify-end"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="w-full max-w-sm bg-[#11141a] h-full border-l border-white/10 p-5 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
              <h2 className="font-display text-lg font-bold text-white">Bölüm Seç</h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-lg text-neutral-300 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2">
              {allEpisodes.map((ep) => {
                const active =
                  currentEp?.seasonNumber === ep.seasonNumber &&
                  currentEp?.episodeNumber === ep.episodeNumber;
                return (
                  <button
                    key={`dr-${ep.seasonNumber}-${ep.episodeNumber}`}
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onNavigate({
                        name: 'player',
                        mediaType: item.mediaType,
                        id: item.id,
                        season: ep.seasonNumber,
                        episode: ep.episodeNumber,
                      });
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#e53935]/15 border-[#e53935] text-white'
                        : 'bg-[#171b24] border-white/6 text-neutral-200 hover:border-white/20'
                    }`}
                  >
                    <p className="text-xs text-[#e53935] font-semibold tabular-nums">
                      Sezon {ep.seasonNumber} · Bölüm {ep.episodeNumber}
                    </p>
                    <p className="font-display text-sm font-semibold mt-0.5">{ep.title}</p>
                    <p className="text-[11px] text-neutral-400 mt-1 tabular-nums">
                      {ep.durationMinutes} dk
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
