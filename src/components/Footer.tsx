import React from 'react';
import type { AppRoute } from '../types/media';

interface FooterProps {
  usingLiveApi?: boolean;
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ usingLiveApi = false, onNavigate }: FooterProps) {
  return (
    <footer className="mt-20 border-t border-black/8 dark:border-white/8 bg-white/60 dark:bg-[#090b0e]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row justify-between gap-8">
          <div className="max-w-md">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'home' })}
              className="font-display text-2xl font-extrabold tracking-tight text-neutral-900 dark:text-white cursor-pointer"
            >
              Sine<span className="text-[#e53935]">va</span>
            </button>
            <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Modern dizi, film ve anime keşif platformu. Oynatıcı alanı yalnızca lisanslı veya
              kullanıcının yetkili olduğu video kaynaklarıyla çalışır.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 text-sm">
            <div>
              <h3 className="font-display font-semibold text-neutral-900 dark:text-white mb-3">
                Keşfet
              </h3>
              <ul className="space-y-2 text-neutral-600 dark:text-neutral-400">
                <li>
                  <button onClick={() => onNavigate({ name: 'catalog', category: 'tv' })} className="hover:text-[#e53935] transition-colors cursor-pointer">
                    Diziler
                  </button>
                </li>
                <li>
                  <button onClick={() => onNavigate({ name: 'catalog', category: 'movie' })} className="hover:text-[#e53935] transition-colors cursor-pointer">
                    Filmler
                  </button>
                </li>
                <li>
                  <button onClick={() => onNavigate({ name: 'catalog', category: 'anime' })} className="hover:text-[#e53935] transition-colors cursor-pointer">
                    Anime
                  </button>
                </li>
                <li>
                  <button onClick={() => onNavigate({ name: 'catalog', category: 'turkish' })} className="hover:text-[#e53935] transition-colors cursor-pointer">
                    Yerli Yapımlar
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display font-semibold text-neutral-900 dark:text-white mb-3">
                Güncel
              </h3>
              <ul className="space-y-2 text-neutral-600 dark:text-neutral-400">
                <li>
                  <button onClick={() => onNavigate({ name: 'catalog', category: 'episodes' })} className="hover:text-[#e53935] transition-colors cursor-pointer">
                    Yeni Bölümler
                  </button>
                </li>
                <li>
                  <button onClick={() => onNavigate({ name: 'search' })} className="hover:text-[#e53935] transition-colors cursor-pointer">
                    Gelişmiş Arama
                  </button>
                </li>
                <li>
                  <button onClick={() => onNavigate({ name: 'contact' })} className="hover:text-[#e53935] transition-colors cursor-pointer">
                    İletişim
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display font-semibold text-neutral-900 dark:text-white mb-3">
                Hesabım
              </h3>
              <ul className="space-y-2 text-neutral-600 dark:text-neutral-400">
                <li>
                  <button onClick={() => onNavigate({ name: 'profile', tab: 'watchlist' })} className="hover:text-[#e53935] transition-colors cursor-pointer">
                    İzleme Listem
                  </button>
                </li>
                <li>
                  <button onClick={() => onNavigate({ name: 'profile', tab: 'history' })} className="hover:text-[#e53935] transition-colors cursor-pointer">
                    İzleme Geçmişi
                  </button>
                </li>
                <li>
                  <button onClick={() => onNavigate({ name: 'profile', tab: 'settings' })} className="hover:text-[#e53935] transition-colors cursor-pointer">
                    Ayarlar
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-black/6 dark:border-white/6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-500">
          <p>© {new Date().getFullYear()} Sineva. Tüm hakları saklıdır.</p>
          <p>{usingLiveApi ? 'Canlı TMDB kataloğu aktif' : 'Örnek katalog aktif (TMDB_API_KEY ile canlıya geçer)'}</p>
        </div>
      </div>
    </footer>
  );
}
