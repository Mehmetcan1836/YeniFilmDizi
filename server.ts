import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const CACHE_TTL_MS = 5 * 60 * 1000;

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

interface ViewRecord {
  id: string;
  mediaType: 'movie' | 'tv' | 'anime';
  title: string;
  views: number;
  updatedAt: number;
}

const tmdbCache = new Map<string, CacheEntry>();
const viewStore = new Map<string, ViewRecord>();
const contactMessages: { name: string; email: string; subject: string; message: string; createdAt: number }[] = [];

// All TMDB endpoints used across original Film-Sitesi + new Sineva features
const ALLOWED_TMDB_PATHS: RegExp[] = [
  /^trending\/(movie|tv|all)\/(day|week)$/,
  /^movie\/(popular|now_playing|top_rated|upcoming)$/,
  /^tv\/(popular|on_the_air|airing_today|top_rated)$/,
  /^discover\/(movie|tv)$/,
  /^search\/(multi|movie|tv|person)$/,
  /^genre\/(movie|tv)\/list$/,
  /^movie\/\d+$/,
  /^movie\/\d+\/(videos|credits|recommendations|similar)$/,
  /^tv\/\d+$/,
  /^tv\/\d+\/(videos|credits|recommendations|similar)$/,
  /^tv\/\d+\/season\/\d+$/,
  /^tv\/\d+\/season\/\d+\/videos$/,
  /^person\/\d+$/,
  /^person\/\d+\/(combined_credits|movie_credits|tv_credits)$/,
];

const ALLOWED_QUERY_KEYS = new Set([
  'language',
  'page',
  'query',
  'with_genres',
  'sort_by',
  'primary_release_year',
  'first_air_date_year',
  'vote_average.gte',
  'vote_count.gte',
  'with_original_language',
  'with_origin_country',
  'region',
  'append_to_response',
  'include_adult',
]);

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      tmdbConfigured: Boolean(process.env.TMDB_API_KEY?.trim()),
      contactConfigured: Boolean(process.env.WEB3FORMS_ACCESS_KEY?.trim()),
    });
  });

  app.get('/api/tmdb/status', (_req, res) => {
    res.json({
      configured: Boolean(process.env.TMDB_API_KEY?.trim()),
    });
  });

  // View tracking API (restored from original js/header.js)
  app.post('/api/movies/:id/views', (req, res) => {
    const id = String(req.params.id || '').trim();
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
      return res.status(400).json({ error: 'Invalid media id' });
    }
    const rawType = req.body?.mediaType;
    const mediaType: 'movie' | 'tv' | 'anime' =
      rawType === 'tv' || rawType === 'anime' ? rawType : 'movie';
    const title = String(req.body?.title || '').trim().slice(0, 160);
    const key = `${mediaType}_${id}`;
    const existing = viewStore.get(key);
    const next: ViewRecord = {
      id,
      mediaType,
      title: title || existing?.title || id,
      views: (existing?.views || 0) + 1,
      updatedAt: Date.now(),
    };
    viewStore.set(key, next);
    res.json(next);
  });

  app.get('/api/popular/movies', (_req, res) => {
    const items = Array.from(viewStore.values())
      .filter((v) => v.mediaType === 'movie')
      .sort((a, b) => b.views - a.views)
      .slice(0, 12);
    res.json(items);
  });

  app.get('/api/popular/series', (_req, res) => {
    const items = Array.from(viewStore.values())
      .filter((v) => v.mediaType === 'tv' || v.mediaType === 'anime')
      .sort((a, b) => b.views - a.views)
      .slice(0, 12);
    res.json(items);
  });

  // Contact form API (restored from original iletişim.html Web3Forms integration)
  app.post('/api/contact', async (req, res) => {
    const name = String(req.body?.name || '').trim().slice(0, 80);
    const email = String(req.body?.email || '').trim().slice(0, 120);
    const subject = String(req.body?.subject || 'Genel').trim().slice(0, 120);
    const message = String(req.body?.message || '').trim().slice(0, 2000);

    if (!name || !email || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Lütfen tüm alanları geçerli şekilde doldurun.' });
    }

    const web3Key = process.env.WEB3FORMS_ACCESS_KEY?.trim();
    if (web3Key) {
      try {
        const upstream = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: web3Key,
            name,
            email,
            subject,
            message,
          }),
        });
        if (!upstream.ok) {
          return res.status(502).json({ error: 'Mesaj servisi şu an yanıt vermiyor.' });
        }
        return res.json({ ok: true, mode: 'web3forms' });
      } catch {
        return res.status(502).json({ error: 'Mesaj gönderilemedi.' });
      }
    }

    contactMessages.push({ name, email, subject, message, createdAt: Date.now() });
    if (contactMessages.length > 200) contactMessages.shift();
    res.json({ ok: true, mode: 'local' });
  });

  // Secure server-side proxy for all TMDB endpoints (keeps TMDB_API_KEY strictly on server)
  app.get(/^\/api\/tmdb\/(.+)$/, async (req, res) => {
    const rawPath = String((req.params as Record<string, string>)[0] || '').replace(/^\/+|\/+$/g, '');
    const isAllowed = ALLOWED_TMDB_PATHS.some((re) => re.test(rawPath));
    if (!isAllowed) {
      return res.status(400).json({ error: 'Unsupported TMDB endpoint' });
    }

    const apiKey = process.env.TMDB_API_KEY?.trim();
    if (!apiKey) {
      return res.status(503).json({
        error: 'TMDB API key not configured',
        fallback: true,
      });
    }

    const upstreamUrl = new URL(`${TMDB_BASE_URL}/${rawPath}`);
    const isBearerToken = apiKey.startsWith('eyJ') || apiKey.length > 64;
    if (!isBearerToken) {
      upstreamUrl.searchParams.set('api_key', apiKey);
    }

    for (const [key, value] of Object.entries(req.query)) {
      if (!ALLOWED_QUERY_KEYS.has(key)) continue;
      const strVal = Array.isArray(value) ? String(value[0] ?? '') : String(value ?? '');
      if (strVal.length > 0 && strVal.length <= 240) {
        upstreamUrl.searchParams.set(key, strVal);
      }
    }

    if (!upstreamUrl.searchParams.has('language')) {
      upstreamUrl.searchParams.set('language', 'tr-TR');
    }

    const safeParams = new URLSearchParams(upstreamUrl.searchParams);
    safeParams.delete('api_key');
    const cacheKey = `${upstreamUrl.pathname}?${safeParams.toString()}`;
    const cached = tmdbCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return res.json(cached.data);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (isBearerToken) {
      headers.Authorization = `Bearer ${apiKey}`;
    }
    try {
      const response = await fetch(upstreamUrl.toString(), {
        signal: controller.signal,
        headers,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        return res.status(response.status).json({
          error: `TMDB upstream error: ${response.status}`,
          fallback: true,
        });
      }

      const data = await response.json();
      if (tmdbCache.size > 300) {
        const oldestKey = tmdbCache.keys().next().value;
        if (oldestKey) tmdbCache.delete(oldestKey);
      }
      tmdbCache.set(cacheKey, { data, expiresAt: Date.now() + CACHE_TTL_MS });
      res.json(data);
    } catch (error) {
      clearTimeout(timeout);
      res.status(502).json({
        error: error instanceof Error ? error.message : 'Failed to reach TMDB',
        fallback: true,
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(__dirname, 'dist', 'index.html'));

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api/')) {
        return res.sendFile(path.join(distDir, 'index.html'));
      }
      next();
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Sineva server running at http://${HOST}:${PORT} (${isProd ? 'prod' : 'dev'})`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
