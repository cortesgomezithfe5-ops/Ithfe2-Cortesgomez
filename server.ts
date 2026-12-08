import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getYouTubeHome, getYouTubeVideo, searchYouTube } from './server/youtubeService.ts';
import {
  fetchReadablePage,
  getGoogleSuggestions,
  isSafePublicUrl,
  searchGoogleWithoutAccount,
} from './server/searchService.ts';
import { isLegacyUserAgent, renderClassicPage, renderClassicReader } from './server/legacyHtml.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_IMG_HOSTS = new Set([
  'upload.wikimedia.org',
  'i.ytimg.com',
  'yt3.ggpht.com',
  'encrypted-tbn0.gstatic.com',
]);

async function startServer() {
  const app = express();
  const PORT = 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.use(express.json());

  // YouTube Mini API
  app.get('/api/yt/home', async (req, res) => {
    try {
      const cat = typeof req.query.cat === 'string' ? req.query.cat : 'tendencias';
      const videos = await getYouTubeHome(cat);
      res.json({ videos });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'No se pudieron cargar los videos',
      });
    }
  });

  app.get('/api/yt/search', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      if (!q.trim()) {
        res.json({ videos: [] });
        return;
      }
      const videos = await searchYouTube(q);
      res.json({ videos });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Error al buscar videos',
      });
    }
  });

  app.get('/api/yt/video/:id', async (req, res) => {
    try {
      const video = await getYouTubeVideo(req.params.id);
      res.json({ video });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Error al cargar el video',
      });
    }
  });

  // Proxied thumbnail so Android 4.4.2 with outdated SSL certs can load thumbnails safely
  app.get('/api/thumb/:id', async (req, res) => {
    const id = req.params.id;
    if (!/^[a-zA-Z0-9_-]{6,15}$/.test(id)) {
      res.status(400).send('Invalid ID');
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const ytRes = await fetch(`https://i.ytimg.com/vi/${id}/mqdefault.jpg`, {
        signal: controller.signal,
      });
      if (!ytRes.ok) {
        res.status(404).send('Not found');
        return;
      }
      const buf = Buffer.from(await ytRes.arrayBuffer());
      res.setHeader('Content-Type', ytRes.headers.get('content-type') || 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buf);
    } catch {
      res.status(502).send('Thumbnail error');
    } finally {
      clearTimeout(timeout);
    }
  });

  // Safe image proxy for Wikipedia / Wikimedia thumbnails
  app.get('/api/img', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const parsed = isSafePublicUrl(rawUrl);
    if (!parsed || !ALLOWED_IMG_HOSTS.has(parsed.hostname.toLowerCase())) {
      res.status(400).send('Disallowed image host');
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const imgRes = await fetch(parsed.toString(), {
        headers: { 'User-Agent': 'BuscaMini/1.0' },
        signal: controller.signal,
      });
      if (!imgRes.ok) {
        res.status(404).send('Not found');
        return;
      }
      const ct = imgRes.headers.get('content-type') || 'image/jpeg';
      if (!ct.startsWith('image/')) {
        res.status(400).send('Not an image');
        return;
      }
      const buf = Buffer.from(await imgRes.arrayBuffer());
      res.setHeader('Content-Type', ct);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buf);
    } catch {
      res.status(502).send('Image proxy error');
    } finally {
      clearTimeout(timeout);
    }
  });

  // Google-without-account Search API
  app.get('/api/search', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const rawType = typeof req.query.type === 'string' ? req.query.type : 'web';
      const type: 'web' | 'news' | 'images' =
        rawType === 'news' ? 'news' : rawType === 'images' ? 'images' : 'web';
      const data = await searchGoogleWithoutAccount(q, type);
      res.json(data);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Error al realizar la búsqueda',
      });
    }
  });

  app.get('/api/suggest', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const suggestions = await getGoogleSuggestions(q);
    res.json({ suggestions });
  });

  app.get('/api/read', async (req, res) => {
    try {
      const url = typeof req.query.url === 'string' ? req.query.url : '';
      const page = await fetchReadablePage(url);
      res.json({ page });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'No se pudo leer la página',
      });
    }
  });

  // Classic Android 4.4.2 & Old PC routes
  app.get(['/clasico', '/mini'], async (req, res) => {
    try {
      const html = await renderClassicPage({
        modo: typeof req.query.modo === 'string' ? req.query.modo : undefined,
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        cat: typeof req.query.cat === 'string' ? req.query.cat : undefined,
        v: typeof req.query.v === 'string' ? req.query.v : undefined,
        tipo: typeof req.query.tipo === 'string' ? req.query.tipo : undefined,
        mirror: typeof req.query.mirror === 'string' ? req.query.mirror : undefined,
        low: typeof req.query.low === 'string' ? req.query.low : undefined,
      });
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(html);
    } catch {
      res.status(500).send('Error al cargar el modo clásico.');
    }
  });

  app.get('/clasico/leer', async (req, res) => {
    const url = typeof req.query.url === 'string' ? req.query.url : '';
    const low = req.query.low === '1';
    const html = await renderClassicReader(url, low);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  });

  // Auto-route ancient Android 4.4.2 / IE / Opera Mini browsers on root '/'
  app.get('/', async (req, res, next) => {
    const ua = req.headers['user-agent'] || '';
    if (req.query.modern !== '1' && isLegacyUserAgent(ua)) {
      try {
        const html = await renderClassicPage({
          modo: typeof req.query.modo === 'string' ? req.query.modo : undefined,
          q: typeof req.query.q === 'string' ? req.query.q : undefined,
        });
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(html);
        return;
      } catch {
        // fall through to SPA
      }
    }
    next();
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BuscaMini server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
