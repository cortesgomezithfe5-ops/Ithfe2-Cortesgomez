import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Newspaper,
  Search,
  X,
} from 'lucide-react';
import type { ReadablePage, SavedLink, SearchResponse } from '../types';

interface GoogleMiniProps {
  lowData: boolean;
  savedLinks: SavedLink[];
  onToggleSaveLink: (link: SavedLink) => void;
  recentSearches: string[];
  onRecordSearch: (q: string) => void;
}

const QUICK_TOPICS = [
  'Noticias de hoy',
  'Clima en México',
  'Recetas rápidas',
  'Historia de América Latina',
  'Cómo funciona el internet',
  'Resultados fútbol hoy',
];

export default function GoogleMini({
  lowData,
  savedLinks,
  onToggleSaveLink,
  recentSearches,
  onRecordSearch,
}: GoogleMiniProps) {
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [searchType, setSearchType] = useState<'web' | 'news' | 'images'>('web');
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [readerOpen, setReaderOpen] = useState(false);
  const [readerLoading, setReaderLoading] = useState(false);
  const [readerError, setReaderError] = useState('');
  const [readerPage, setReaderPage] = useState<ReadablePage | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(trimmed)}`);
        const data = (await res.json()) as { suggestions?: string[] };
        setSuggestions(data.suggestions || []);
      } catch {
        setSuggestions([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  async function executeSearch(q: string, type: 'web' | 'news' | 'images') {
    const clean = q.trim();
    if (!clean) return;
    setSubmittedQuery(clean);
    setSearchType(type);
    setShowSuggestions(false);
    setLoading(true);
    setError('');
    onRecordSearch(clean);
    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(clean)}&type=${encodeURIComponent(type)}`,
      );
      const data = (await res.json()) as SearchResponse & { error?: string };
      if (!res.ok) throw new Error(data.error || 'No se pudo completar la búsqueda');
      setResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al buscar');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    executeSearch(query, searchType);
  }

  async function openLightReader(url: string) {
    setReaderOpen(true);
    setReaderLoading(true);
    setReaderError('');
    setReaderPage(null);
    try {
      const res = await fetch(`/api/read?url=${encodeURIComponent(url)}`);
      const data = (await res.json()) as { page?: ReadablePage; error?: string };
      if (!res.ok || !data.page) {
        throw new Error(data.error || 'No se pudo extraer la lectura');
      }
      setReaderPage(data.page);
    } catch (err) {
      setReaderError(err instanceof Error ? err.message : 'No se pudo abrir en Vista Ligera');
    } finally {
      setReaderLoading(false);
    }
  }

  const isLinkSaved = (url: string) => savedLinks.some((item) => item.url === url);

  return (
    <div className="space-y-6">
      {/* Search Stage */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="mx-auto max-w-3xl">
          {!submittedQuery && (
            <div className="mb-5 text-center">
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Buscador Web sin Cuenta
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Web, noticias, Wikipedia e imágenes al instante sin iniciar sesión ni rastreadores.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="relative">
            <div className="flex items-stretch gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                  placeholder="Busca cualquier tema, pregunta o noticia..."
                  className="h-12 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-12 min-w-[44px] items-center justify-center rounded-lg bg-blue-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                Buscar
              </button>
            </div>

            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute left-0 right-24 top-13 z-20 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onMouseDown={() => {
                      setQuery(s);
                      executeSearch(s, searchType);
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{s}</span>
                  </button>
                ))}
              </div>
            )}
          </form>

          {/* Search Tabs */}
          {submittedQuery && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => executeSearch(submittedQuery, 'web')}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  searchType === 'web'
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                Web
              </button>
              <button
                type="button"
                onClick={() => executeSearch(submittedQuery, 'news')}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  searchType === 'news'
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Newspaper className="h-3.5 w-3.5" />
                Noticias
              </button>
              <button
                type="button"
                onClick={() => executeSearch(submittedQuery, 'images')}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  searchType === 'images'
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Imágenes
              </button>
            </div>
          )}

          {/* Initial quick suggestions & recent history */}
          {!submittedQuery && (
            <div className="mt-5 space-y-4">
              <div>
                <p className="mb-2 text-xs font-medium text-slate-500">Búsquedas populares</p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => {
                        setQuery(topic);
                        executeSearch(topic, 'web');
                      }}
                      className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100"
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>

              {recentSearches.length > 0 && (
                <div className="border-t border-slate-100 pt-3">
                  <p className="mb-2 text-xs font-medium text-slate-500">
                    Tu historial local (solo en este dispositivo)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          setQuery(item);
                          executeSearch(item, 'web');
                        }}
                        className="min-h-[36px] rounded-md bg-white px-2.5 py-1 text-xs text-blue-700 underline-offset-2 hover:underline border border-slate-200"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Results Area */}
      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="h-3 w-40 animate-pulse rounded bg-slate-200" />
              <div className="mt-2.5 h-5 w-2/3 animate-pulse rounded bg-slate-200" />
              <div className="mt-2 h-4 w-full animate-pulse rounded bg-slate-100" />
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900">
          {error}
        </div>
      )}

      {results && !loading && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className={results.knowledge ? 'lg:col-span-8 space-y-3' : 'lg:col-span-12 space-y-3'}>
            {results.type === 'web' &&
              (results.webResults.length > 0 ? (
                results.webResults.map((item) => {
                  const saved = isLinkSaved(item.url);
                  return (
                    <article
                      key={item.url}
                      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
                    >
                      <div className="text-xs font-medium text-emerald-700">{item.displayUrl}</div>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 block font-display text-base font-semibold text-blue-800 hover:underline sm:text-lg"
                      >
                        {item.title}
                      </a>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.snippet}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          onClick={() => openLightReader(item.url)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          Vista Ligera (sin anuncios)
                        </button>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Abrir sitio
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleSaveLink({
                              title: item.title,
                              url: item.url,
                              displayUrl: item.displayUrl,
                              savedAt: new Date().toLocaleDateString('es-MX'),
                            })
                          }
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                            saved
                              ? 'border-blue-200 bg-blue-50 text-blue-700'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {saved ? (
                            <>
                              <BookmarkCheck className="h-3.5 w-3.5" />
                              Guardado
                            </>
                          ) : (
                            <>
                              <Bookmark className="h-3.5 w-3.5" />
                              Guardar
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                  No se encontraron páginas web para "{results.query}".
                </div>
              ))}

            {results.type === 'news' &&
              (results.newsResults.length > 0 ? (
                results.newsResults.map((news, idx) => (
                  <article
                    key={`${news.url}-${idx}`}
                    className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">{news.source}</span>
                      {news.published && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{news.published}</span>
                        </>
                      )}
                    </div>
                    <a
                      href={news.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 block font-display text-base font-semibold text-blue-800 hover:underline"
                    >
                      {news.title}
                    </a>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openLightReader(news.url)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        Leer texto ligero
                      </button>
                      <a
                        href={news.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Fuente original
                      </a>
                    </div>
                  </article>
                ))
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                  No se encontraron noticias para "{results.query}".
                </div>
              ))}

            {results.type === 'images' &&
              (results.imageResults.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {results.imageResults.map((img) => (
                    <a
                      key={img.pageUrl}
                      href={img.pageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group overflow-hidden rounded-xl border border-slate-200 bg-white p-2 transition-colors hover:border-slate-300"
                    >
                      {!lowData && (
                        <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-100">
                          <img
                            src={img.thumbUrl}
                            alt={img.title}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                          />
                        </div>
                      )}
                      <div className="mt-2 line-clamp-2 text-xs font-medium text-slate-700">
                        {img.title}
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                  No se encontraron imágenes libres para "{results.query}".
                </div>
              ))}
          </div>

          {results.knowledge && (
            <aside className="lg:col-span-4">
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-5">
                {!lowData && results.knowledge.thumbUrl && (
                  <img
                    src={results.knowledge.thumbUrl}
                    alt={results.knowledge.title}
                    referrerPolicy="no-referrer"
                    className="mb-4 max-h-48 w-full rounded-lg object-cover"
                  />
                )}
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {results.knowledge.title}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-slate-600">
                  {results.knowledge.description}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">
                  {results.knowledge.extract}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openLightReader(results.knowledge!.url)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Leer resumen completo
                  </button>
                </div>
              </div>
            </aside>
          )}
        </div>
      )}

      {/* Lightweight Text Reader Modal */}
      {readerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5">
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-display text-sm font-semibold text-slate-900">
                  {readerPage?.title || 'Vista Ligera sin anuncios'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReaderOpen(false)}
                aria-label="Cerrar lectura"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              {readerLoading && (
                <div className="space-y-3">
                  <div className="h-5 w-2/3 animate-pulse rounded bg-slate-200" />
                  <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-5/6 animate-pulse rounded bg-slate-100" />
                </div>
              )}

              {readerError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                  {readerError}
                </div>
              )}

              {readerPage && !readerLoading && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    {readerPage.title}
                  </h2>
                  <a
                    href={readerPage.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline break-all"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    {readerPage.url}
                  </a>
                  <div className="space-y-3 border-t border-slate-100 pt-4 text-[15px] leading-relaxed text-slate-800">
                    {readerPage.paragraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
