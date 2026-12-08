import React from 'react';
import { Bookmark, ExternalLink, Play, Trash2 } from 'lucide-react';
import type { SavedLink, VideoItem } from '../types';

interface SavedViewProps {
  savedVideos: VideoItem[];
  savedLinks: SavedLink[];
  onOpenVideo: (id: string) => void;
  onRemoveVideo: (id: string) => void;
  onRemoveLink: (url: string) => void;
}

export default function SavedView({
  savedVideos,
  savedLinks,
  onOpenVideo,
  onRemoveVideo,
  onRemoveLink,
}: SavedViewProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Saved Videos */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="font-display text-base font-bold text-slate-900">
            Videos guardados ({savedVideos.length})
          </h2>
          <span className="text-xs text-slate-500">Guardados localmente</span>
        </div>

        {savedVideos.length === 0 ? (
          <div className="py-10 text-center">
            <Bookmark className="mx-auto h-7 w-7 text-slate-300" />
            <p className="mt-2 text-sm text-slate-600">
              Aún no has guardado videos para ver más tarde.
            </p>
          </div>
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {savedVideos.map((v) => (
              <div key={v.id} className="flex items-center justify-between gap-3 py-3">
                <button
                  type="button"
                  onClick={() => onOpenVideo(v.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left group"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors">
                    <Play className="h-4 w-4 fill-current" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-slate-900 group-hover:text-red-700">
                      {v.title}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {v.channel}
                      {v.duration ? ` · ${v.duration}` : ''}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveVideo(v.id)}
                  aria-label="Eliminar video guardado"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Saved Search Links */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="font-display text-base font-bold text-slate-900">
            Páginas guardadas ({savedLinks.length})
          </h2>
          <span className="text-xs text-slate-500">Sin cuenta de Google</span>
        </div>

        {savedLinks.length === 0 ? (
          <div className="py-10 text-center">
            <Bookmark className="mx-auto h-7 w-7 text-slate-300" />
            <p className="mt-2 text-sm text-slate-600">
              Guarda resultados del buscador para consultarlos cuando quieras.
            </p>
          </div>
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {savedLinks.map((link) => (
              <div key={link.url} className="flex items-center justify-between gap-3 py-3">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-0 flex-1 group"
                >
                  <div className="truncate text-sm font-semibold text-blue-800 group-hover:underline">
                    {link.title}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <ExternalLink className="h-3 w-3 shrink-0" />
                    <span className="truncate">{link.displayUrl}</span>
                    <span aria-hidden="true">·</span>
                    <span>{link.savedAt}</span>
                  </div>
                </a>
                <button
                  type="button"
                  onClick={() => onRemoveLink(link.url)}
                  aria-label="Eliminar enlace guardado"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
