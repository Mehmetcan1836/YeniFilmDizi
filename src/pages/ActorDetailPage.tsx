import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Calendar, MapPin, User } from 'lucide-react';
import { MediaCard } from '../components/MediaCard';
import { fetchPersonDetail } from '../services/tmdb';
import type { AppRoute, MediaItem, PersonDetail } from '../types/media';

interface ActorDetailPageProps {
  personId: string;
  catalogPool: MediaItem[];
  onNavigate: (route: AppRoute) => void;
}

function computeAge(birthday?: string, deathday?: string): number | null {
  if (!birthday) return null;
  const start = new Date(birthday);
  const end = deathday ? new Date(deathday) : new Date();
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  return Math.floor((end.getTime() - start.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
}

export function ActorDetailPage({ personId, catalogPool, onNavigate }: ActorDetailPageProps) {
  const [person, setPerson] = useState<PersonDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPersonDetail(personId, catalogPool).then((data) => {
      if (active) {
        setPerson(data);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [personId, catalogPool]);

  const movieCredits = useMemo(
    () => (person?.credits || []).filter((c) => c.mediaType === 'movie'),
    [person]
  );
  const tvCredits = useMemo(
    () => (person?.credits || []).filter((c) => c.mediaType === 'tv' || c.mediaType === 'anime'),
    [person]
  );

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#e53935] border-t-transparent animate-spin mx-auto mb-3" />
        <p className="text-sm text-neutral-500 dark:text-neutral-400">Oyuncu bilgileri yükleniyor...</p>
      </div>
    );
  }

  if (!person) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-neutral-900 dark:text-white mb-2">
          Oyuncu profili bulunamadı
        </h1>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'home' })}
          className="mt-4 px-5 py-2.5 rounded-xl bg-[#e53935] text-white text-sm font-semibold cursor-pointer"
        >
          Ana Sayfaya Dön
        </button>
      </div>
    );
  }

  const age = computeAge(person.birthday, person.deathday);
  const openDetail = (item: MediaItem) =>
    onNavigate({ name: 'detail', mediaType: item.mediaType, id: item.id });

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16">
      <button
        type="button"
        onClick={() => window.history.back()}
        className="inline-flex items-center gap-1.5 text-sm text-neutral-600 dark:text-neutral-400 hover:text-[#e53935] transition-colors mb-7 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Geri Dön</span>
      </button>

      <section className="rounded-2xl bg-white dark:bg-[#13161c] border border-black/8 dark:border-white/8 p-6 sm:p-8 flex flex-col md:flex-row gap-8 items-start">
        <div className="w-44 sm:w-56 aspect-[3/4] shrink-0 rounded-xl overflow-hidden bg-black/10 dark:bg-[#1b2029] border border-black/8 dark:border-white/10 mx-auto md:mx-0 flex items-center justify-center">
          {person.profileUrl ? (
            <img
              src={person.profileUrl}
              alt={person.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <User className="w-16 h-16 text-neutral-400 dark:text-neutral-600" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white">
            {person.name}
          </h1>
          <p className="text-sm text-[#e53935] font-medium mt-1">
            {person.knownForDepartment || 'Oyunculuk'}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-neutral-600 dark:text-neutral-400 tabular-nums">
            {person.birthday && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {new Date(person.birthday).toLocaleDateString('tr-TR')}
                {age !== null ? ` (${age} yaş)` : ''}
              </span>
            )}
            {person.placeOfBirth && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                {person.placeOfBirth}
              </span>
            )}
          </div>

          <p className="mt-5 text-sm sm:text-base text-neutral-700 dark:text-neutral-300 leading-relaxed max-w-3xl whitespace-pre-line">
            {person.biography}
          </p>
        </div>
      </section>

      <div className="mt-12 space-y-12">
        {tvCredits.length > 0 && (
          <section>
            <h2 className="font-display text-2xl font-bold text-neutral-900 dark:text-white mb-5 tabular-nums">
              Rol Aldığı Diziler ({tvCredits.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
              {tvCredits.map((item) => (
                <div key={`p-tv-${item.id}`} className="[&>article]:w-full">
                  <MediaCard item={item} onOpenDetail={openDetail} />
                </div>
              ))}
            </div>
          </section>
        )}

        {movieCredits.length > 0 && (
          <section>
            <h2 className="font-display text-2xl font-bold text-neutral-900 dark:text-white mb-5 tabular-nums">
              Rol Aldığı Filmler ({movieCredits.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
              {movieCredits.map((item) => (
                <div key={`p-mov-${item.id}`} className="[&>article]:w-full">
                  <MediaCard item={item} onOpenDetail={openDetail} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
