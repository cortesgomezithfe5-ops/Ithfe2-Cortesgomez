export interface VideoItem {
  id: string;
  title: string;
  channel: string;
  channelId: string;
  views: string;
  published: string;
  duration: string;
  thumbnail: string;
}

export interface VideoDetails extends VideoItem {
  description: string;
  related: VideoItem[];
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const searchCache = new Map<string, CacheEntry<VideoItem[]>>();
const videoCache = new Map<string, CacheEntry<VideoDetails>>();
const CACHE_TTL_MS = 10 * 60 * 1000;

const YT_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept-Language': 'es-MX,es-419;q=0.9,es;q=0.8,en;q=0.5',
};

const CATEGORY_QUERIES: Record<string, string> = {
  tendencias: 'videos populares entretenimiento musica ciencia español',
  musica: 'musica pop latina exitos oficiales',
  noticias: 'noticias hoy mexico latinoamerica en vivo',
  tecnologia: 'tecnologia celulares android tutorial español',
  educacion: 'documental ciencia historia universo español',
  deportes: 'futbol resumen mejores jugadas hoy',
  cocina: 'recetas faciles comida casera rapida',
};

function readText(obj: unknown): string {
  if (!obj || typeof obj !== 'object') return '';
  const rec = obj as Record<string, unknown>;
  if (typeof rec.simpleText === 'string') return rec.simpleText;
  if (Array.isArray(rec.runs)) {
    return rec.runs
      .map((r) => (r && typeof r === 'object' && typeof (r as Record<string, unknown>).text === 'string' ? (r as Record<string, unknown>).text : ''))
      .join('');
  }
  return '';
}

function extractJsonObjectAfter(html: string, marker: string): unknown | null {
  const idx = html.indexOf(marker);
  if (idx === -1) return null;
  const start = html.indexOf('{', idx + marker.length);
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (inString) {
      if (escape) {
        escape = false;
      } else if (ch === '\\') {
        escape = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function collectRenderers(node: unknown, targetKey: string, out: Record<string, unknown>[], max = 30): void {
  if (!node || typeof node !== 'object' || out.length >= max) return;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      if (out.length >= max) break;
      collectRenderers(node[i], targetKey, out, max);
    }
    return;
  }
  const rec = node as Record<string, unknown>;
  if (rec[targetKey] && typeof rec[targetKey] === 'object') {
    out.push(rec[targetKey] as Record<string, unknown>);
  }
  const keys = Object.keys(rec);
  for (let i = 0; i < keys.length; i++) {
    if (out.length >= max) break;
    const val = rec[keys[i]];
    if (val && typeof val === 'object') {
      collectRenderers(val, targetKey, out, max);
    }
  }
}

function mapVideoRenderer(v: Record<string, unknown>): VideoItem | null {
  const id = typeof v.videoId === 'string' ? v.videoId : '';
  if (!id || !/^[a-zA-Z0-9_-]{6,15}$/.test(id)) return null;

  const title = readText(v.title);
  if (!title) return null;

  const channel =
    readText(v.ownerText) ||
    readText(v.longBylineText) ||
    readText(v.shortBylineText) ||
    'Canal de YouTube';

  let channelId = '';
  const ownerRuns = (v.ownerText as Record<string, unknown> | undefined)?.runs as Array<Record<string, unknown>> | undefined;
  const browseEndpoint = (ownerRuns?.[0]?.navigationEndpoint as Record<string, unknown> | undefined)?.browseEndpoint as Record<string, unknown> | undefined;
  if (typeof browseEndpoint?.browseId === 'string') {
    channelId = browseEndpoint.browseId;
  }

  const views = readText(v.shortViewCountText) || readText(v.viewCountText) || 'Video';
  const published = readText(v.publishedTimeText) || '';
  const duration = readText(v.lengthText) || 'En vivo';

  return {
    id,
    title,
    channel,
    channelId,
    views,
    published,
    duration,
    thumbnail: `/api/thumb/${id}`,
  };
}

function mapCompactVideoRenderer(v: Record<string, unknown>): VideoItem | null {
  const id = typeof v.videoId === 'string' ? v.videoId : '';
  if (!id || !/^[a-zA-Z0-9_-]{6,15}$/.test(id)) return null;

  const title = readText(v.title);
  if (!title) return null;

  const channel = readText(v.longBylineText) || readText(v.shortBylineText) || 'Canal de YouTube';
  const views = readText(v.shortViewCountText) || readText(v.viewCountText) || '';
  const published = readText(v.publishedTimeText) || '';
  const duration = readText(v.lengthText) || '';

  return {
    id,
    title,
    channel,
    channelId: '',
    views,
    published,
    duration,
    thumbnail: `/api/thumb/${id}`,
  };
}

export async function searchYouTube(rawQuery: string): Promise<VideoItem[]> {
  const query = rawQuery.trim();
  if (!query) return [];

  const cacheKey = `q:${query.toLowerCase()}`;
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=es&gl=MX`;
    const res = await fetch(url, { headers: YT_HEADERS, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`YouTube HTTP ${res.status}`);
    }
    const html = await res.text();
    const initialData =
      extractJsonObjectAfter(html, 'var ytInitialData = ') ||
      extractJsonObjectAfter(html, 'window["ytInitialData"] = ');

    if (!initialData) {
      throw new Error('No se pudieron leer los resultados de YouTube');
    }

    const renderers: Record<string, unknown>[] = [];
    collectRenderers(initialData, 'videoRenderer', renderers, 32);

    const seen = new Set<string>();
    const items: VideoItem[] = [];
    for (const r of renderers) {
      const mapped = mapVideoRenderer(r);
      if (mapped && !seen.has(mapped.id)) {
        seen.add(mapped.id);
        items.push(mapped);
      }
      if (items.length >= 24) break;
    }

    if (items.length > 0) {
      if (searchCache.size > 100) {
        const firstKey = searchCache.keys().next().value;
        if (firstKey) searchCache.delete(firstKey);
      }
      searchCache.set(cacheKey, { data: items, expiresAt: Date.now() + CACHE_TTL_MS });
    }
    return items;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getYouTubeHome(category: string): Promise<VideoItem[]> {
  const normalized = category.trim().toLowerCase();
  const query = CATEGORY_QUERIES[normalized] || CATEGORY_QUERIES.tendencias;
  return searchYouTube(query);
}

export async function getYouTubeVideo(videoId: string): Promise<VideoDetails> {
  const id = videoId.trim();
  if (!/^[a-zA-Z0-9_-]{6,15}$/.test(id)) {
    throw new Error('ID de video inválido');
  }

  const cached = videoCache.get(id);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const url = `https://www.youtube.com/watch?v=${encodeURIComponent(id)}&hl=es&gl=MX`;
    const res = await fetch(url, { headers: YT_HEADERS, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`No se pudo cargar el video (${res.status})`);
    }
    const html = await res.text();
    const initialData =
      extractJsonObjectAfter(html, 'var ytInitialData = ') ||
      extractJsonObjectAfter(html, 'window["ytInitialData"] = ');
    const playerData = extractJsonObjectAfter(html, 'var ytInitialPlayerResponse = ') as Record<string, unknown> | null;

    const videoDetailsObj = (playerData?.videoDetails || {}) as Record<string, unknown>;
    let title = typeof videoDetailsObj.title === 'string' ? videoDetailsObj.title : '';
    let channel = typeof videoDetailsObj.author === 'string' ? videoDetailsObj.author : '';
    let channelId = typeof videoDetailsObj.channelId === 'string' ? videoDetailsObj.channelId : '';
    const description = typeof videoDetailsObj.shortDescription === 'string' ? videoDetailsObj.shortDescription : '';
    const rawViews = typeof videoDetailsObj.viewCount === 'string' ? Number(videoDetailsObj.viewCount) : 0;
    let views = rawViews > 0 ? `${rawViews.toLocaleString('es-MX')} vistas` : '';
    let published = '';
    const durationSec = typeof videoDetailsObj.lengthSeconds === 'string' ? Number(videoDetailsObj.lengthSeconds) : 0;
    let duration = '';
    if (durationSec > 0) {
      const mins = Math.floor(durationSec / 60);
      const secs = durationSec % 60;
      duration = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    const relatedRenderers: Record<string, unknown>[] = [];
    if (initialData) {
      const primaryInfo: Record<string, unknown>[] = [];
      collectRenderers(initialData, 'videoPrimaryInfoRenderer', primaryInfo, 1);
      if (primaryInfo[0]) {
        if (!title) title = readText(primaryInfo[0].title);
        if (!published) published = readText(primaryInfo[0].dateText) || readText(primaryInfo[0].relativeDateText);
        if (!views) {
          const vc = (primaryInfo[0].viewCount as Record<string, unknown> | undefined)?.videoViewCountRenderer as Record<string, unknown> | undefined;
          views = readText(vc?.viewCount) || readText(vc?.shortViewCount);
        }
      }

      const secondaryInfo: Record<string, unknown>[] = [];
      collectRenderers(initialData, 'videoSecondaryInfoRenderer', secondaryInfo, 1);
      if (secondaryInfo[0] && !channel) {
        const owner = (secondaryInfo[0].owner as Record<string, unknown> | undefined)?.videoOwnerRenderer as Record<string, unknown> | undefined;
        channel = readText(owner?.title);
      }

      collectRenderers(initialData, 'compactVideoRenderer', relatedRenderers, 16);
    }

    if (!title) {
      try {
        const oembedRes = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`);
        if (oembedRes.ok) {
          const oe = (await oembedRes.json()) as { title?: string; author_name?: string };
          title = oe.title || 'Video de YouTube';
          channel = channel || oe.author_name || 'YouTube';
        }
      } catch {
        // ignore oembed fallback error
      }
    }

    const related: VideoItem[] = [];
    const seen = new Set<string>([id]);
    for (const r of relatedRenderers) {
      const mapped = mapCompactVideoRenderer(r);
      if (mapped && !seen.has(mapped.id)) {
        seen.add(mapped.id);
        related.push(mapped);
      }
      if (related.length >= 12) break;
    }

    const result: VideoDetails = {
      id,
      title: title || 'Video de YouTube',
      channel: channel || 'Canal de YouTube',
      channelId,
      views: views || 'Video',
      published,
      duration,
      thumbnail: `/api/thumb/${id}`,
      description,
      related,
    };

    if (videoCache.size > 80) {
      const firstKey = videoCache.keys().next().value;
      if (firstKey) videoCache.delete(firstKey);
    }
    videoCache.set(id, { data: result, expiresAt: Date.now() + CACHE_TTL_MS });
    return result;
  } finally {
    clearTimeout(timeout);
  }
}
