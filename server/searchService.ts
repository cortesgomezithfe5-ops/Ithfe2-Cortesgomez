export interface WebResultItem {
  title: string;
  url: string;
  displayUrl: string;
  snippet: string;
}

export interface NewsResultItem {
  title: string;
  url: string;
  source: string;
  published: string;
}

export interface ImageResultItem {
  title: string;
  thumbUrl: string;
  fullUrl: string;
  pageUrl: string;
}

export interface WikiKnowledgeCard {
  title: string;
  description: string;
  extract: string;
  url: string;
  thumbUrl?: string;
}

export interface SearchResponse {
  query: string;
  type: 'web' | 'news' | 'images';
  knowledge: WikiKnowledgeCard | null;
  webResults: WebResultItem[];
  newsResults: NewsResultItem[];
  imageResults: ImageResultItem[];
}

export interface ReadablePage {
  title: string;
  url: string;
  paragraphs: string[];
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const searchCache = new Map<string, CacheEntry<SearchResponse>>();
const CACHE_TTL_MS = 8 * 60 * 1000;

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(re);
  return m ? decodeXmlEntities(m[1]) : '';
}

function extractDomain(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    return u.hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

async function fetchWikipediaSummary(query: string): Promise<WikiKnowledgeCard | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const searchUrl = `https://es.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=1&namespace=0&format=json`;
    const res = await fetch(searchUrl, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as [string, string[], string[], string[]];
    const title = data[1]?.[0];
    if (!title) return null;

    const sumUrl = `https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
    const sumRes = await fetch(sumUrl, {
      headers: { 'User-Agent': 'BuscaMini/1.0' },
      signal: controller.signal,
    });
    if (!sumRes.ok) return null;
    const summary = (await sumRes.json()) as {
      title?: string;
      description?: string;
      extract?: string;
      content_urls?: { desktop?: { page?: string } };
      thumbnail?: { source?: string };
    };
    if (!summary.extract) return null;

    return {
      title: summary.title || title,
      description: summary.description || 'Enciclopedia libre',
      extract: summary.extract,
      url: summary.content_urls?.desktop?.page || `https://es.wikipedia.org/wiki/${encodeURIComponent(title)}`,
      thumbUrl: summary.thumbnail?.source
        ? `/api/img?url=${encodeURIComponent(summary.thumbnail.source)}`
        : undefined,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchBingWebRss(query: string): Promise<WebResultItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const url = `https://www.bing.com/search?q=${encodeURIComponent(query)}&format=rss&mkt=es-MX&count=15`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'es-MX,es;q=0.9',
      },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
    const results: WebResultItem[] = [];
    for (const item of items) {
      const title = extractTag(item, 'title');
      const link = extractTag(item, 'link');
      const description = extractTag(item, 'description');
      if (title && link && link.startsWith('http')) {
        results.push({
          title,
          url: link,
          displayUrl: extractDomain(link),
          snippet: description || 'Resultado web disponible.',
        });
      }
      if (results.length >= 14) break;
    }
    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchGoogleNewsRss(query: string): Promise<NewsResultItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=es-419&gl=MX&ceid=MX:es-419`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
    const results: NewsResultItem[] = [];
    for (const item of items) {
      const rawTitle = extractTag(item, 'title');
      const link = extractTag(item, 'link');
      const pubDate = extractTag(item, 'pubDate');
      const source = extractTag(item, 'source') || 'Google Noticias';
      if (!rawTitle || !link) continue;

      let formattedDate = pubDate;
      try {
        const d = new Date(pubDate);
        if (!Number.isNaN(d.getTime())) {
          formattedDate = d.toLocaleDateString('es-MX', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });
        }
      } catch {
        // keep raw pubDate
      }

      results.push({
        title: rawTitle,
        url: link,
        source,
        published: formattedDate,
      });
      if (results.length >= 15) break;
    }
    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchWikimediaImages(query: string): Promise<ImageResultItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6` +
      `&gsrsearch=${encodeURIComponent(query)}&gsrlimit=18&prop=imageinfo&iiprop=url|mime&iiurlwidth=480&format=json`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'BuscaMini/1.0' },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            imageinfo?: Array<{
              thumburl?: string;
              url?: string;
              descriptionurl?: string;
              mime?: string;
            }>;
          }
        >;
      };
    };

    const pages = Object.values(data.query?.pages || {});
    const results: ImageResultItem[] = [];
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      if (info.mime && !info.mime.startsWith('image/')) continue;
      const thumb = info.thumburl || info.url;
      if (!thumb) continue;
      const cleanTitle = (page.title || 'Imagen').replace(/^File:/i, '').replace(/\.[^.]+$/, '');
      results.push({
        title: cleanTitle,
        thumbUrl: `/api/img?url=${encodeURIComponent(thumb)}`,
        fullUrl: info.url || thumb,
        pageUrl: info.descriptionurl || thumb,
      });
      if (results.length >= 16) break;
    }
    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function searchGoogleWithoutAccount(
  rawQuery: string,
  type: 'web' | 'news' | 'images' = 'web',
): Promise<SearchResponse> {
  const query = rawQuery.trim();
  if (!query) {
    return { query: '', type, knowledge: null, webResults: [], newsResults: [], imageResults: [] };
  }

  const cacheKey = `${type}:${query.toLowerCase()}`;
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  let response: SearchResponse;

  if (type === 'news') {
    const newsResults = await fetchGoogleNewsRss(query);
    response = {
      query,
      type,
      knowledge: null,
      webResults: [],
      newsResults,
      imageResults: [],
    };
  } else if (type === 'images') {
    const imageResults = await fetchWikimediaImages(query);
    response = {
      query,
      type,
      knowledge: null,
      webResults: [],
      newsResults: [],
      imageResults,
    };
  } else {
    const [knowledge, webResults] = await Promise.all([
      fetchWikipediaSummary(query),
      fetchBingWebRss(query),
    ]);

    // If web search returns few items, include Wikipedia as fallback web item
    if (webResults.length === 0 && knowledge) {
      webResults.push({
        title: `${knowledge.title} — Wikipedia`,
        url: knowledge.url,
        displayUrl: 'es.wikipedia.org',
        snippet: knowledge.extract,
      });
    }

    response = {
      query,
      type: 'web',
      knowledge,
      webResults,
      newsResults: [],
      imageResults: [],
    };
  }

  if (searchCache.size > 100) {
    const firstKey = searchCache.keys().next().value;
    if (firstKey) searchCache.delete(firstKey);
  }
  searchCache.set(cacheKey, { data: response, expiresAt: Date.now() + CACHE_TTL_MS });
  return response;
}

export async function getGoogleSuggestions(query: string): Promise<string[]> {
  const q = query.trim();
  if (!q) return [];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  try {
    const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=es&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];
    const data = (await res.json()) as [string, string[]];
    return Array.isArray(data[1]) ? data[1].slice(0, 7) : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export function isSafePublicUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function fetchReadablePage(rawUrl: string): Promise<ReadablePage> {
  const safeUrl = isSafePublicUrl(rawUrl);
  if (!safeUrl) {
    throw new Error('URL no permitida para vista ligera');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7500);
  try {
    const res = await fetch(safeUrl.toString(), {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 4.4.2) AppleWebKit/537.36 Chrome/30.0.0.0 Mobile Safari/537.36',
        'Accept-Language': 'es-MX,es;q=0.9',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`El sitio respondió con código ${res.status}`);
    }
    const html = await res.text();

    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? decodeXmlEntities(titleMatch[1]) : safeUrl.hostname;

    const cleaned = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
      .replace(/<footer[\s\S]*?<\/footer>/gi, ' ');

    const blocks = cleaned.match(/<(p|h1|h2|h3|li)[^>]*>[\s\S]*?<\/\1>/gi) || [];
    const paragraphs: string[] = [];
    for (const b of blocks) {
      const text = decodeXmlEntities(b);
      if (text.length >= 28 && !paragraphs.includes(text)) {
        paragraphs.push(text);
      }
      if (paragraphs.length >= 45) break;
    }

    if (paragraphs.length === 0) {
      const fallbackText = decodeXmlEntities(cleaned).slice(0, 2000);
      if (fallbackText) paragraphs.push(fallbackText);
    }

    return {
      title,
      url: safeUrl.toString(),
      paragraphs,
    };
  } finally {
    clearTimeout(timeout);
  }
}
