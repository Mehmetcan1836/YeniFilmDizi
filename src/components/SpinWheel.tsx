import React, { useMemo, useState } from 'react';
import { Play, RotateCw, Star } from 'lucide-react';
import { formatAudioLabel } from '../data/catalog';
import type { MediaItem } from '../types/media';
import { PosterArtwork } from './PosterArtwork';

type WheelCategory = 'all' | 'tv' | 'movie' | 'anime';

interface SpinWheelProps {
  items: MediaItem[];
  onOpenDetail: (item: MediaItem) => void;
  onPlay: (item: MediaItem) => void;
}

const WHEEL_TABS: { id: WheelCategory; label: string }[] = [
  { id: 'all', label: 'Hepsi' },
  { id: 'tv', label: 'Diziler' },
  { id: 'movie', label: 'Filmler' },
  { id: 'anime', label: 'Anime' },
];

const SLICE_COLORS = [
  '#1f2430',
  '#281d22',
  '#192629',
  '#29241a',
  '#201d2b',
  '#1d2420',
  '#2b1f1c',
  '#1c222e',
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function slicePath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? 0 : 1;
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export function SpinWheel({ items, onOpenDetail, onPlay }: SpinWheelProps) {
  const [category, setCategory] = useState<WheelCategory>('all');
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [selected, setSelected] = useState<MediaItem | null>(null);

  const slices = useMemo(() => {
    const filtered =
      category === 'all' ? items : items.filter((item) => item.mediaType === category);
    const pool = filtered.length >= 4 ? filtered : items;
    return pool.slice(0, 8);
  }, [category, items]);

  const segmentAngle = 360 / Math.max(slices.length, 1);

  const handleCategoryChange = (next: WheelCategory) => {
    if (spinning) return;
    setCategory(next);
    setSelected(null);
  };

  const handleSpin = () => {
    if (spinning || slices.length === 0) return;
    setSpinning(true);
    setSelected(null);

    const winIndex = Math.floor(Math.random() * slices.length);
    const targetSliceCenter = winIndex * segmentAngle + segmentAngle / 2;
    const extraSpins = 5 * 360;
    const currentNormalized = ((rotation % 360) + 360) % 360;
    const desiredFinal = (360 - targetSliceCenter + 360) % 360;
    const delta = (desiredFinal - currentNormalized + 360) % 360;
    const nextRotation = rotation + extraSpins + delta;

    setRotation(nextRotation);

    window.setTimeout(() => {
      setSpinning(false);
      setSelected(slices[winIndex]);
    }, 3600);
  };

  const featuredResult = selected || slices[0];

  return (
    <section className="rounded-2xl bg-white dark:bg-[#13161c] border border-black/8 dark:border-white/8 p-6 sm:p-8 lg:p-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">
            Bugün Ne İzlesem?
          </h2>
          <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">
            Kategori seçin, çarkı çevirin ve gecenin sürpriz yapımını keşfedin.
          </p>
        </div>

        {/* Category segmented buttons */}
        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/5 dark:bg-[#0b0d10] self-start"
          role="tablist"
          aria-label="Çark kategorileri"
        >
          {WHEEL_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleCategoryChange(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#1c212b] text-neutral-900 dark:text-white shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Wheel Column */}
        <div className="lg:col-span-6 flex flex-col items-center">
          <div className="relative w-[290px] h-[290px] sm:w-[340px] sm:h-[340px]">
            {/* Top indicator arrow */}
            <div
              className="absolute left-1/2 -top-2.5 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[20px] border-t-[#e53935] drop-shadow-md"
              aria-hidden="true"
            />

            <div
              className="w-full h-full rounded-full border-4 border-black/15 dark:border-white/12 shadow-2xl overflow-hidden bg-[#0b0d10]"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? 'transform 3.6s cubic-bezier(0.14, 0.85, 0.22, 1)' : 'none',
              }}
            >
              <svg viewBox="0 0 360 360" className="w-full h-full">
                {slices.map((item, idx) => {
                  const startAngle = idx * segmentAngle;
                  const endAngle = startAngle + segmentAngle;
                  const midAngle = startAngle + segmentAngle / 2;
                  const textPos = polarToCartesian(180, 180, 112, midAngle);
                  const label = item.title.length > 15 ? `${item.title.slice(0, 14)}…` : item.title;
                  return (
                    <g key={`${item.mediaType}_${item.id}`}>
                      <path
                        d={slicePath(180, 180, 180, startAngle, endAngle)}
                        fill={SLICE_COLORS[idx % SLICE_COLORS.length]}
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="1.5"
                      />
                      <text
                        x={textPos.x}
                        y={textPos.y}
                        fill="#f3f4f6"
                        fontSize="11.5"
                        fontWeight="600"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${midAngle - 90}, ${textPos.x}, ${textPos.y})`}
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Center Spin Trigger */}
            <button
              type="button"
              onClick={handleSpin}
              disabled={spinning}
              aria-label="Çarkı çevir"
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-20 h-20 rounded-full bg-[#e53935] hover:bg-[#f04a46] disabled:opacity-75 text-white shadow-xl border-4 border-[#0b0d10] flex flex-col items-center justify-center gap-0.5 transition-transform active:scale-95 cursor-pointer"
            >
              <RotateCw className={`w-5 h-5 ${spinning ? 'animate-spin' : ''}`} />
              <span className="text-[11px] font-bold tracking-wide">
                {spinning ? 'Dönüyor' : 'Çevir'}
              </span>
            </button>
          </div>
        </div>

        {/* Result Column */}
        <div className="lg:col-span-6">
          {featuredResult && (
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              <div
                onClick={() => onOpenDetail(featuredResult)}
                className="w-40 sm:w-44 aspect-[3/4] shrink-0 rounded-xl overflow-hidden bg-black border border-black/10 dark:border-white/10 shadow-xl cursor-pointer mx-auto sm:mx-0"
              >
                <PosterArtwork
                  title={featuredResult.title}
                  year={featuredResult.year}
                  posterUrl={featuredResult.posterUrl}
                  palette={featuredResult.posterPalette}
                />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-[#e53935] mb-1.5">
                  {selected ? 'Sizin İçin Seçilen Öneri' : 'Çarktan Öne Çıkan'}
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white leading-tight">
                  {featuredResult.title}
                </h3>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400 tabular-nums">
                  <span className="inline-flex items-center gap-1 text-amber-500 dark:text-amber-400 font-semibold">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {featuredResult.rating.toFixed(1)} IMDb
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{featuredResult.year}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {featuredResult.mediaType === 'movie'
                      ? 'Film'
                      : featuredResult.mediaType === 'anime'
                        ? 'Anime'
                        : 'Dizi'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatAudioLabel(featuredResult.audioType)}</span>
                </div>

                <p className="mt-3.5 text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed line-clamp-4">
                  {featuredResult.overview}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onPlay(featuredResult)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#e53935] hover:bg-[#f04a46] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Hemen İzle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(featuredResult)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-black/6 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/14 text-neutral-900 dark:text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>Detayları Gör</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSpin}
                    disabled={spinning}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-[#e53935] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RotateCw className="w-4 h-4" />
                    <span>Tekrar Çevir</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
