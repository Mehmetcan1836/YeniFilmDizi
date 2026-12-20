import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { MediaItem } from '../types/media';

interface TrailerModalProps {
  item: MediaItem | null;
  onClose: () => void;
}

export function TrailerModal({ item, onClose }: TrailerModalProps) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  const validYoutubeId =
    item.trailerYoutubeId && /^[a-zA-Z0-9_-]{6,20}$/.test(item.trailerYoutubeId)
      ? item.trailerYoutubeId
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.title} Fragman`}
    >
      <div
        className="w-full max-w-4xl rounded-2xl overflow-hidden bg-[#0e1014] border border-white/10 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">{item.title} — Fragman</h2>
          </div>
          <button
            type="button"
            aria-label="Kapat"
            onClick={onClose}
            className="p-2 rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="aspect-video w-full bg-black">
          {validYoutubeId ? (
            <iframe
              src={`https://www.youtube.com/embed/${validYoutubeId}?autoplay=1&rel=0`}
              title={`${item.title} fragmanı`}
              className="w-full h-full border-0"
              allow="autoplay; encrypted-media; fullscreen"
              allowFullScreen
            />
          ) : item.videoUrl ? (
            <video
              src={item.videoUrl}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-neutral-400 text-sm">
              Bu yapım için fragman bağlantısı henüz eklenmedi.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
