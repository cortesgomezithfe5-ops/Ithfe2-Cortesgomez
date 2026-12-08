import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Smartphone } from 'lucide-react';
import GoogleMini from './components/GoogleMini';
import SavedView from './components/SavedView';
import YouTubeMini from './components/YouTubeMini';
import type { SavedLink, VideoItem } from './types';

type ActiveTab = 'youtube' | 'google' | 'saved' | 'legacy';

const STORAGE_VIDEOS = 'buscamini_saved_videos_v1';
const STORAGE_LINKS = 'buscamini_saved_links_v1';
const STORAGE_SEARCHES = 'buscamini_recent_searches_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('youtube');
  const [lowData, setLowData] = useState(false);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [copiedClassicUrl, setCopiedClassicUrl] = useState(false);

  const [savedVideos, setSavedVideos] = useState<VideoItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_VIDEOS);
      return raw ? (JSON.parse(raw) as VideoItem[]) : [];
    } catch {
      return [];
    }
  });

  const [savedLinks, setSavedLinks] = useState<SavedLink[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_LINKS);
      return raw ? (JSON.parse(raw) as SavedLink[]) : [];
    } catch {
      return [];
    }
  });

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SEARCHES);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VIDEOS, JSON.stringify(savedVideos));
    } catch {
      // ignore storage quota
    }
  }, [savedVideos]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LINKS, JSON.stringify(savedLinks));
    } catch {
      // ignore storage quota
    }
  }, [savedLinks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SEARCHES, JSON.stringify(recentSearches));
    } catch {
      // ignore storage quota
    }
  }, [recentSearches]);

  function toggleSaveVideo(video: VideoItem) {
    setSavedVideos((prev) => {
      const exists = prev.some((v) => v.id === video.id);
      if (exists) return prev.filter((v) => v.id !== video.id);
      return [video, ...prev].slice(0, 40);
    });
  }

  function toggleSaveLink(link: SavedLink) {
    setSavedLinks((prev) => {
      const exists = prev.some((l) => l.url === link.url);
      if (exists) return prev.filter((l) => l.url !== link.url);
      return [link, ...prev].slice(0, 40);
    });
  }

  function recordSearch(q: string) {
    setRecentSearches((prev) => {
      const next = [q, ...prev.filter((item) => item.toLowerCase() !== q.toLowerCase())];
      return next.slice(0, 8);
    });
  }

  const classicUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/clasico` : '/clasico';

  function handleCopyClassicUrl() {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(classicUrl).then(() => {
        setCopiedClassicUrl(true);
        setTimeout(() => setCopiedClassicUrl(false), 2000);
      });
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900">
      {/* Three-Zone Top Bar Contract */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('youtube');
              setSelectedVideoId(null);
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            BuscaMini
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => {
                setActiveTab('youtube');
                setSelectedVideoId(null);
              }}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'youtube' ? 'text-red-600 font-semibold' : ''
              }`}
            >
              YouTube Mini
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('google')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'google' ? 'text-blue-700 font-semibold' : ''
              }`}
            >
              Google Sin Cuenta
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'saved' ? 'text-slate-900 font-semibold' : ''
              }`}
            >
              Guardados ({savedVideos.length + savedLinks.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('legacy')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'legacy' ? 'text-slate-900 font-semibold' : ''
              }`}
            >
              Android 4.4.2
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <a
              href="/clasico"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Abrir Modo 4.4.2
            </a>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-6">
        {/* Compact Mobile / Workspace Mode Bar */}
        <div className="mb-5 flex items-center gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1 md:hidden">
          <button
            type="button"
            onClick={() => {
              setActiveTab('youtube');
              setSelectedVideoId(null);
            }}
            className={`min-h-[40px] flex-1 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeTab === 'youtube' ? 'bg-red-600 text-white' : 'text-slate-700'
            }`}
          >
            YouTube Mini
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('google')}
            className={`min-h-[40px] flex-1 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeTab === 'google' ? 'bg-blue-700 text-white' : 'text-slate-700'
            }`}
          >
            Google
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`min-h-[40px] flex-1 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeTab === 'saved' ? 'bg-slate-900 text-white' : 'text-slate-700'
            }`}
          >
            Guardados
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('legacy')}
            className={`min-h-[40px] flex-1 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeTab === 'legacy' ? 'bg-slate-900 text-white' : 'text-slate-700'
            }`}
          >
            4.4.2
          </button>
        </div>

        {activeTab === 'youtube' && (
          <YouTubeMini
            lowData={lowData}
            onToggleLowData={() => setLowData(!lowData)}
            savedVideos={savedVideos}
            onToggleSaveVideo={toggleSaveVideo}
            selectedVideoId={selectedVideoId}
            onSelectVideo={setSelectedVideoId}
          />
        )}

        {activeTab === 'google' && (
          <GoogleMini
            lowData={lowData}
            savedLinks={savedLinks}
            onToggleSaveLink={toggleSaveLink}
            recentSearches={recentSearches}
            onRecordSearch={recordSearch}
          />
        )}

        {activeTab === 'saved' && (
          <SavedView
            savedVideos={savedVideos}
            savedLinks={savedLinks}
            onOpenVideo={(id) => {
              setSelectedVideoId(id);
              setActiveTab('youtube');
            }}
            onRemoveVideo={(id) =>
              setSavedVideos((prev) => prev.filter((v) => v.id !== id))
            }
            onRemoveLink={(url) =>
              setSavedLinks((prev) => prev.filter((l) => l.url !== url))
            }
          />
        )}

        {activeTab === 'legacy' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="max-w-3xl space-y-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="font-display text-xl font-bold text-slate-900">
                    Edición Compatible con Android 4.4.2 KitKat y PC Antiguos
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    El navegador de Android 4.4.2 (Chrome 30 / WebView clásico) y las computadoras antiguas con Windows XP o 7 no soportan JavaScript moderno ni certificados recientes. Por eso incluimos una versión paralela optimizada.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <h2 className="font-display text-sm font-semibold text-slate-900">
                    Qué incluye el Modo Clásico
                  </h2>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
                    <li>1. Código HTML clásico y JavaScript ES5 compatible con Chrome 30 e IE9+.</li>
                    <li>2. Miniaturas y búsquedas servidas desde este servidor para evitar errores SSL.</li>
                    <li>3. Modo ahorro de datos sin imágenes para dispositivos con 512 MB de RAM.</li>
                    <li>4. Vista Ligera de solo texto para abrir páginas pesadas sin trabarse.</li>
                  </ul>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <h2 className="font-display text-sm font-semibold text-slate-900">
                    Cómo abrirlo en tu celular 4.4.2
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-700">
                    Si abres este portal desde un celular Android 4.4.2, el servidor lo detecta automáticamente y muestra el Modo Clásico. También puedes entrar directo con este enlace:
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <code className="flex-1 truncate rounded border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-800">
                      {classicUrl}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyClassicUrl}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0"
                    >
                      {copiedClassicUrl ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copiar
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="/clasico?modo=yt"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 whitespace-nowrap"
                >
                  <ExternalLink className="h-4 w-4" />
                  Probar YouTube Mini 4.4.2
                </a>
                <a
                  href="/clasico?modo=google"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  <ExternalLink className="h-4 w-4" />
                  Probar Google Sin Cuenta 4.4.2
                </a>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-slate-500 sm:px-6">
          <span>BuscaMini · YouTube Mini y Buscador Web sin cuenta</span>
          <a href="/clasico" className="font-medium text-slate-700 hover:underline">
            Cambiar a Edición Clásica (Android 4.4.2 / PC Antiguos)
          </a>
        </div>
      </footer>
    </div>
  );
}
