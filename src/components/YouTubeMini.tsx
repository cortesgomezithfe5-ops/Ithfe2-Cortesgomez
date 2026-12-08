import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  EyeOff,
  Play,
  RefreshCw,
  Search,
  Tv,
} from 'lucide-react';
import type { VideoDetails, VideoItem } from '../types';

interface YouTubeMiniProps {
  lowData: boolean;
  onToggleLowData: () => void;
  savedVideos: VideoItem[];
  onToggleSaveVideo: (video: VideoItem) => void;
  selectedVideoId: string | null;
  onSelectVideo: (id: string | null) => void;
}

const CATEGORIES = [
  { id: 'tendencias', label: 'Tendencias' },
  { id: 'musica', label: 'Música' },
  { id: 'noticias', label: 'Noticias' },
  { id: 'tecnologia', label: 'Tecnología' },
  { id: 'educacion', label: 'Educación' },
  { id: 'deportes', label: 'Deportes' },
  { id: 'cocina', label: 'Cocina' },
];

export default function YouTubeMini({
  lowData,
  onToggleLowData,
  savedVideos,
  onToggleSaveVideo,
  selectedVideoId,
  onSelectVideo,
}: YouTubeMiniProps) {
  const [query, setQuery] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [category, setCategory] = useState('tendencias');
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [videoDetails, setVideoDetails] = useState<VideoDetails | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState('');
  const [mirror, setMirror] = useState<'yt' | 'invidious'>('yt');
  const [showFullDesc, setShowFullDesc] = useState(false);

  // Load feed when category or activeSearch changes
  useEffect(() => {
    let cancelled = false;
    async function loadFeed() {
      setLoading(true);
      setError('');
      try {
        const endpoint = activeSearch
          ? `/api/yt/search?q=${encodeURIComponent(activeSearch)}`
          : `/api/yt/home?cat=${encodeURIComponent(category)}`;
        const res = await fetch(endpoint);
        const data = (await res.json()) as { videos?: VideoItem[]; error?: string };
        if (!res.ok) throw new Error(data.error || 'Error al cargar videos');
        if (!cancelled) {
          setVideos(data.videos || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'No se pudo conectar con YouTube');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadFeed();
    return () => {
      cancelled = true;
    };
  }, [category, activeSearch]);

  // Load selected video details
  useEffect(() => {
    if (!selectedVideoId) {
      setVideoDetails(null);
      setVideoError('');
      return;
    }
    const vid = selectedVideoId;
    let cancelled = false;
    async function loadVideo() {
      setVideoLoading(true);
      setVideoError('');
      setShowFullDesc(false);
      try {
        const res = await fetch(`/api/yt/video/${encodeURIComponent(vid)}`);
        const data = (await res.json()) as { video?: VideoDetails; error?: string };
        if (!res.ok || !data.video) throw new Error(data.error || 'No se pudo cargar el video');
        if (!cancelled) setVideoDetails(data.video);
      } catch (err) {
        if (!cancelled) {
          setVideoError(err instanceof Error ? err.message : 'Error al abrir el video');
        }
      } finally {
        if (!cancelled) setVideoLoading(false);
      }
    }
    loadVideo();
    return () => {
      cancelled = true;
    };
  }, [selectedVideoId]);

  // Autocomplete suggestions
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
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setShowSuggestions(false);
    onSelectVideo(null);
    setActiveSearch(trimmed);
  }

  function handleCategoryClick(catId: string) {
    setActiveSearch('');
    setQuery('');
    setCategory(catId);
    onSelectVideo(null);
  }

  const isSaved = (id: string) => savedVideos.some((v) => v.id === id);

  // Video watch screen
  if (selectedVideoId) {
    const embedSrc =
      mirror === 'invidious'
        ? `https://yewtu.be/embed/${encodeURIComponent(selectedVideoId)}`
        : `https://www.youtube-nocookie.com/embed/${encodeURIComponent(selectedVideoId)}?autoplay=1&rel=0&hl=es`;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectVideo(null)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a videos
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMirror(mirror === 'yt' ? 'invidious' : 'yt')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {mirror === 'yt' ? 'Usar reproductor alternativo' : 'Volver a YouTube Embed'}
            </button>
            <a
              href={`https://www.youtube.com/watch?v=${encodeURIComponent(selectedVideoId)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Abrir directo
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-black">
              <iframe
                key={`${selectedVideoId}-${mirror}`}
                src={embedSrc}
                title={videoDetails?.title || 'Reproductor YouTube Mini'}
                className="h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            {videoLoading && (
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" />
                <div className="mt-3 h-4 w-1/3 animate-pulse rounded bg-slate-100" />
              </div>
            )}

            {videoError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                {videoError}
              </div>
            )}

            {videoDetails && !videoLoading && (
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <h1 className="font-display text-lg font-semibold leading-snug text-slate-900 sm:text-xl">
                      {videoDetails.title}
                    </h1>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      <span className="font-medium text-slate-900">{videoDetails.channel}</span>
                      {videoDetails.views && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{videoDetails.views}</span>
                        </>
                      )}
                      {videoDetails.published && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{videoDetails.published}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleSaveVideo(videoDetails)}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isSaved(videoDetails.id)
                        ? 'bg-red-600 text-white hover:bg-red-700'
                        : 'border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {isSaved(videoDetails.id) ? (
                      <>
                        <BookmarkCheck className="h-4 w-4" />
                        Guardado
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-4 w-4" />
                        Ver más tarde
                      </>
                    )}
                  </button>
                </div>

                {videoDetails.description && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <p
                      className={`whitespace-pre-line text-sm leading-relaxed text-slate-700 ${
                        showFullDesc ? '' : 'line-clamp-3'
                      }`}
                    >
                      {videoDetails.description}
                    </p>
                    {videoDetails.description.length > 180 && (
                      <button
                        type="button"
                        onClick={() => setShowFullDesc(!showFullDesc)}
                        className="mt-2 text-xs font-semibold text-slate-900 hover:underline"
                      >
                        {showFullDesc ? 'Mostrar menos' : 'Mostrar descripción completa'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-3">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              A continuación
            </h2>
            {videoDetails?.related && videoDetails.related.length > 0 ? (
              <div className="space-y-2.5">
                {videoDetails.related.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectVideo(rel.id)}
                    className="flex w-full items-start gap-3 rounded-xl border border-slate-200 bg-white p-2.5 text-left transition-colors hover:border-slate-300 hover:bg-slate-50"
                  >
                    {!lowData && (
                      <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-lg bg-slate-900">
                        <img
                          src={rel.thumbnail}
                          alt={rel.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        {rel.duration && (
                          <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-white">
                            {rel.duration}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="line-clamp-2 text-sm font-medium leading-snug text-slate-900">
                        {rel.title}
                      </div>
                      <div className="mt-1 text-xs text-slate-500 truncate">
                        {rel.channel}
                        {rel.views ? ` · ${rel.views}` : ''}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
                {videoLoading ? 'Cargando videos relacionados...' : 'Sin sugerencias adicionales.'}
              </div>
            )}
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search & Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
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
                  placeholder="Buscar videos, música, tutoriales sin cuenta..."
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/15"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-11 min-w-[44px] items-center justify-center gap-2 rounded-lg bg-red-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-red-700 whitespace-nowrap shrink-0"
              >
                Buscar
              </button>
            </div>

            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute left-0 right-24 top-12 z-20 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onMouseDown={() => {
                      setQuery(s);
                      setShowSuggestions(false);
                      setActiveSearch(s);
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

          <button
            type="button"
            onClick={onToggleLowData}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              lowData
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <EyeOff className="h-3.5 w-3.5" />
            {lowData ? 'Ahorro datos activo' : 'Ahorro de datos'}
          </button>
        </div>

        {/* Category Segmented Bar */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          {CATEGORIES.map((cat) => {
            const active = !activeSearch && category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat.id)}
                className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
          {activeSearch && (
            <button
              type="button"
              onClick={() => {
                setActiveSearch('');
                setQuery('');
              }}
              className="min-h-[38px] rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Limpiar búsqueda: "{activeSearch}"
            </button>
          )}
        </div>
      </div>

      {/* Loading / Error / Video Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="aspect-video w-full animate-pulse rounded-lg bg-slate-200" />
              <div className="mt-3 h-4 w-5/6 animate-pulse rounded bg-slate-200" />
              <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm font-medium text-red-900">{error}</p>
          <button
            type="button"
            onClick={() => setActiveSearch(activeSearch ? `${activeSearch} ` : '')}
            className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
          >
            Reintentar
          </button>
        </div>
      ) : videos.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <Tv className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-medium text-slate-800">
            No encontramos videos para esa búsqueda.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Intenta con términos más generales o elige una categoría arriba.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((video) => {
            const saved = isSaved(video.id);
            return (
              <article
                key={video.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3 transition-colors hover:border-slate-300"
              >
                <button
                  type="button"
                  onClick={() => onSelectVideo(video.id)}
                  className="group text-left"
                >
                  {!lowData && (
                    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-900">
                      <img
                        src={video.thumbnail}
                        alt={video.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600/90 text-white opacity-0 transition-opacity group-hover:opacity-100">
                          <Play className="h-4 w-4 fill-current" />
                        </span>
                      </div>
                      {video.duration && (
                        <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-white">
                          {video.duration}
                        </span>
                      )}
                    </div>
                  )}

                  <h3 className="mt-3 line-clamp-2 font-display text-sm font-semibold leading-snug text-slate-900 group-hover:text-red-700">
                    {video.title}
                  </h3>
                </button>

                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <div className="min-w-0 flex-1 text-xs text-slate-500">
                    <span className="block truncate font-medium text-slate-700">{video.channel}</span>
                    <span className="block truncate tabular-nums">
                      {video.views}
                      {video.published ? ` · ${video.published}` : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSaveVideo(video)}
                    aria-label={saved ? 'Quitar de guardados' : 'Guardar para ver después'}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      saved
                        ? 'border-red-200 bg-red-50 text-red-600'
                        : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                    }`}
                  >
                    {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
