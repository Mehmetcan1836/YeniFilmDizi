import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface MediaShelfProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  children: React.ReactNode;
}

export function MediaShelf({ title, subtitle, actionLabel, onAction, children }: MediaShelfProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollBy = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(el.clientWidth * 0.78, 320);
    el.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  return (
    <section className="relative">
      <div className="flex items-end justify-between gap-4 mb-5">
        <div className="min-w-0">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400 truncate">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="text-xs sm:text-sm font-medium text-neutral-600 dark:text-neutral-300 hover:text-[#e53935] dark:hover:text-[#e53935] transition-colors whitespace-nowrap shrink-0 cursor-pointer mr-1"
            >
              {actionLabel}
            </button>
          )}
          <div className="hidden md:flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Önceki içerikler"
              onClick={() => scrollBy(-1)}
              className="p-2 rounded-lg bg-black/5 dark:bg-white/6 hover:bg-black/10 dark:hover:bg-white/12 text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Sonraki içerikler"
              onClick={() => scrollBy(1)}
              className="p-2 rounded-lg bg-black/5 dark:bg-white/6 hover:bg-black/10 dark:hover:bg-white/12 text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="shelf-scroll flex gap-4 sm:gap-5 overflow-x-auto pb-2 -mx-1 px-1"
      >
        {children}
      </div>
    </section>
  );
}
