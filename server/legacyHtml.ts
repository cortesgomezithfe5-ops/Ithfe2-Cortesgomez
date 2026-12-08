import { getYouTubeHome, getYouTubeVideo, searchYouTube, type VideoDetails, type VideoItem } from './youtubeService.ts';
import { fetchReadablePage, searchGoogleWithoutAccount, type SearchResponse } from './searchService.ts';

function esc(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isLegacyUserAgent(ua: string): boolean {
  if (!ua) return false;
  if (/Android [1-4]\./i.test(ua)) return true;
  if (/MSIE |Trident\//i.test(ua)) return true;
  if (/Opera Mini/i.test(ua)) return true;
  const chromeMatch = ua.match(/Chrome\/(\d+)/i);
  if (chromeMatch && Number(chromeMatch[1]) < 55) return true;
  const ffMatch = ua.match(/Firefox\/(\d+)/i);
  if (ffMatch && Number(ffMatch[1]) < 52) return true;
  return false;
}

function layoutShell(opts: {
  title: string;
  mode: 'yt' | 'google';
  lowData: boolean;
  bodyHtml: string;
}): string {
  const ytActive = opts.mode === 'yt';
  const lowParam = opts.lowData ? '&low=1' : '';
  return `<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN" "http://www.w3.org/TR/html4/loose.dtd">
<html lang="es">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=2.0">
  <title>${esc(opts.title)} — BuscaMini 4.4.2</title>
  <style type="text/css">
    body {
      margin: 0;
      padding: 0;
      background-color: #f4f5f7;
      color: #111827;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 14px;
      line-height: 1.45;
    }
    a { color: #1d4ed8; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .topbar {
      background-color: #ffffff;
      border-bottom: 1px solid #d1d5db;
      padding: 10px 12px;
    }
    .topbar-inner {
      max-width: 960px;
      margin: 0 auto;
    }
    .brand {
      font-size: 18px;
      font-weight: bold;
      color: #111827;
      margin-right: 14px;
      display: inline-block;
      vertical-align: middle;
    }
    .nav-btn {
      display: inline-block;
      padding: 7px 12px;
      margin: 3px 4px 3px 0;
      font-size: 13px;
      font-weight: bold;
      border: 1px solid #d1d5db;
      background-color: #f9fafb;
      color: #111827;
      vertical-align: middle;
    }
    .nav-btn-yt {
      background-color: #dc2626;
      border-color: #b91c1c;
      color: #ffffff;
    }
    .nav-btn-google {
      background-color: #1d4ed8;
      border-color: #1e40af;
      color: #ffffff;
    }
    .container {
      max-width: 960px;
      margin: 0 auto;
      padding: 12px;
    }
    .search-box {
      background-color: #ffffff;
      border: 1px solid #d1d5db;
      padding: 10px;
      margin-bottom: 12px;
    }
    .search-table {
      width: 100%;
      border-collapse: collapse;
    }
    .search-input {
      width: 98%;
      padding: 9px 8px;
      font-size: 15px;
      border: 1px solid #9ca3af;
      background-color: #ffffff;
      color: #111827;
    }
    .search-submit {
      padding: 9px 14px;
      font-size: 14px;
      font-weight: bold;
      border: none;
      color: #ffffff;
      cursor: pointer;
    }
    .btn-red { background-color: #dc2626; }
    .btn-blue { background-color: #1d4ed8; }
    .btn-gray {
      background-color: #e5e7eb;
      color: #111827;
      border: 1px solid #d1d5db;
      padding: 6px 10px;
      font-size: 12px;
      display: inline-block;
      margin-right: 6px;
      margin-top: 4px;
    }
    .cats {
      margin-bottom: 12px;
    }
    .cat-link {
      display: inline-block;
      padding: 6px 10px;
      margin: 2px 4px 2px 0;
      border: 1px solid #d1d5db;
      background-color: #ffffff;
      color: #374151;
      font-size: 13px;
    }
    .cat-link-active {
      background-color: #111827;
      color: #ffffff;
      border-color: #111827;
      font-weight: bold;
    }
    .card {
      background-color: #ffffff;
      border: 1px solid #d1d5db;
      padding: 10px;
      margin-bottom: 10px;
    }
    .video-row {
      width: 100%;
      border-collapse: collapse;
    }
    .video-thumb-cell {
      width: 136px;
      vertical-align: top;
      padding-right: 10px;
    }
    .video-thumb {
      width: 128px;
      height: 72px;
      display: block;
      background-color: #1f2937;
      border: 0;
    }
    .video-title {
      font-size: 15px;
      font-weight: bold;
      color: #111827;
      margin-bottom: 4px;
      display: block;
    }
    .meta {
      font-size: 12px;
      color: #4b5563;
    }
    .player-wrap {
      background-color: #000000;
      width: 100%;
      margin-bottom: 10px;
    }
    .player-iframe {
      width: 100%;
      height: 240px;
      border: 0;
      display: block;
    }
    .wiki-card {
      background-color: #eff6ff;
      border: 1px solid #bfdbfe;
      padding: 12px;
      margin-bottom: 12px;
    }
    .result-url {
      font-size: 12px;
      color: #15803d;
      word-break: break-all;
    }
    .footer {
      max-width: 960px;
      margin: 16px auto;
      padding: 10px 12px;
      border-top: 1px solid #d1d5db;
      font-size: 12px;
      color: #4b5563;
    }
  </style>
</head>
<body>
  <div class="topbar">
    <div class="topbar-inner">
      <span class="brand">BuscaMini</span>
      <a href="/clasico?modo=yt${lowParam}" class="nav-btn ${ytActive ? 'nav-btn-yt' : ''}">YouTube Mini</a>
      <a href="/clasico?modo=google${lowParam}" class="nav-btn ${!ytActive ? 'nav-btn-google' : ''}">Google Sin Cuenta</a>
      <a href="/clasico?modo=${opts.mode}&amp;low=${opts.lowData ? '0' : '1'}" class="nav-btn">
        ${opts.lowData ? 'Mostrar fotos' : 'Ahorro datos (sin fotos)'}
      </a>
    </div>
  </div>
  <div class="container">
    ${opts.bodyHtml}
  </div>
  <div class="footer">
    Edición ligera compatible con Android 4.4.2 KitKat y PC antiguos · Sin cuenta requerida ·
    <a href="/?modern=1">Cambiar a interfaz moderna</a>
  </div>
  <script type="text/javascript">
    (function() {
      var form = document.getElementById('classic-search-form');
      if (form) {
        form.onsubmit = function() {
          var input = document.getElementById('classic-q');
          if (input && input.value.replace(/^\s+|\s+$/g, '') === '') {
            return false;
          }
          return true;
        };
      }
    })();
  </script>
</body>
</html>`;
}

function renderVideoList(videos: VideoItem[], lowData: boolean): string {
  if (!videos || videos.length === 0) {
    return '<div class="card">No se encontraron videos para esa búsqueda. Intenta con otras palabras.</div>';
  }
  const lowParam = lowData ? '&amp;low=1' : '';
  return videos
    .map((v) => {
      const watchHref = `/clasico?modo=yt&amp;v=${encodeURIComponent(v.id)}${lowParam}`;
      const thumbHtml = lowData
        ? ''
        : `<td class="video-thumb-cell"><a href="${watchHref}"><img class="video-thumb" src="${esc(v.thumbnail)}" alt="${esc(v.title)}"></a></td>`;
      return `<div class="card">
        <table class="video-row" cellpadding="0" cellspacing="0">
          <tr>
            ${thumbHtml}
            <td valign="top">
              <a class="video-title" href="${watchHref}">${esc(v.title)}</a>
              <div class="meta">
                ${esc(v.channel)}${v.duration ? ' &middot; ' + esc(v.duration) : ''}${v.views ? ' &middot; ' + esc(v.views) : ''}${v.published ? ' &middot; ' + esc(v.published) : ''}
              </div>
            </td>
          </tr>
        </table>
      </div>`;
    })
    .join('\n');
}

function renderWatchView(video: VideoDetails, mirror: string, lowData: boolean): string {
  const lowParam = lowData ? '&amp;low=1' : '';
  let embedSrc = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?rel=0&amp;hl=es`;
  if (mirror === 'invidious') {
    embedSrc = `https://yewtu.be/embed/${encodeURIComponent(video.id)}`;
  }

  return `
    <div class="card">
      <div style="margin-bottom: 8px;">
        <a href="/clasico?modo=yt${lowParam}" class="btn-gray">&larr; Volver a videos</a>
        <a href="/clasico?modo=yt&amp;v=${encodeURIComponent(video.id)}&amp;mirror=${mirror === 'invidious' ? 'yt' : 'invidious'}${lowParam}" class="btn-gray">
          ${mirror === 'invidious' ? 'Usar reproductor YouTube' : 'Si no reproduce: servidor alternativo'}
        </a>
        <a href="vnd.youtube:${encodeURIComponent(video.id)}" class="btn-gray">Abrir en app Android</a>
      </div>
      <div class="player-wrap">
        <iframe class="player-iframe" src="${embedSrc}" allowfullscreen="allowfullscreen"></iframe>
      </div>
      <div class="video-title" style="font-size: 17px;">${esc(video.title)}</div>
      <div class="meta" style="margin-bottom: 8px;">
        <strong>${esc(video.channel)}</strong>
        ${video.views ? ' &middot; ' + esc(video.views) : ''}
        ${video.published ? ' &middot; ' + esc(video.published) : ''}
      </div>
      ${
        video.description
          ? `<div style="font-size: 13px; color: #374151; border-top: 1px solid #e5e7eb; padding-top: 8px; white-space: pre-line;">${esc(video.description.slice(0, 600))}</div>`
          : ''
      }
      <div style="margin-top: 8px; font-size: 12px; color: #4b5563;">
        Consejo Android 4.4.2: si el video integrado se traba en tu dispositivo, toca <strong>Abrir en app Android</strong> o usa <strong>servidor alternativo</strong>.
      </div>
    </div>
    <div style="font-weight: bold; margin: 12px 0 8px 0;">Videos relacionados</div>
    ${renderVideoList(video.related, lowData)}
  `;
}

function renderGoogleResults(res: SearchResponse, lowData: boolean): string {
  const parts: string[] = [];

  if (res.knowledge) {
    parts.push(`<div class="wiki-card">
      <div style="font-size: 16px; font-weight: bold; margin-bottom: 4px;">${esc(res.knowledge.title)}</div>
      <div class="meta" style="margin-bottom: 6px;">${esc(res.knowledge.description)}</div>
      <div style="font-size: 13px; color: #1f2937; margin-bottom: 6px;">${esc(res.knowledge.extract)}</div>
      <a href="/clasico/leer?url=${encodeURIComponent(res.knowledge.url)}${lowData ? '&amp;low=1' : ''}" class="btn-gray">Leer en Vista Ligera</a>
      <a href="${esc(res.knowledge.url)}" target="_blank" class="btn-gray">Abrir Wikipedia</a>
    </div>`);
  }

  if (res.type === 'news') {
    if (res.newsResults.length === 0) {
      parts.push('<div class="card">No se encontraron noticias para esa búsqueda.</div>');
    } else {
      for (const n of res.newsResults) {
        parts.push(`<div class="card">
          <a class="video-title" href="${esc(n.url)}" target="_blank">${esc(n.title)}</a>
          <div class="meta">${esc(n.source)}${n.published ? ' &middot; ' + esc(n.published) : ''}</div>
          <a href="/clasico/leer?url=${encodeURIComponent(n.url)}${lowData ? '&amp;low=1' : ''}" class="btn-gray">Vista Ligera (solo texto)</a>
        </div>`);
      }
    }
  } else if (res.type === 'images') {
    if (res.imageResults.length === 0) {
      parts.push('<div class="card">No se encontraron imágenes para esa búsqueda.</div>');
    } else {
      const cards = res.imageResults
        .map((img) => {
          return `<div class="card" style="display: inline-block; width: 150px; vertical-align: top; margin-right: 6px;">
            <a href="${esc(img.pageUrl)}" target="_blank">
              ${lowData ? '' : `<img src="${esc(img.thumbUrl)}" alt="${esc(img.title)}" style="width: 148px; height: 110px; display: block; border: 0; margin-bottom: 4px;">`}
              <div style="font-size: 12px; color: #111827;">${esc(img.title.slice(0, 48))}</div>
            </a>
          </div>`;
        })
        .join('');
      parts.push(`<div>${cards}</div>`);
    }
  } else {
    if (res.webResults.length === 0) {
      parts.push('<div class="card">No se encontraron resultados web. Prueba con palabras más simples.</div>');
    } else {
      for (const item of res.webResults) {
        parts.push(`<div class="card">
          <div class="result-url">${esc(item.displayUrl)}</div>
          <a class="video-title" href="${esc(item.url)}" target="_blank">${esc(item.title)}</a>
          <div style="font-size: 13px; color: #374151; margin-bottom: 4px;">${esc(item.snippet)}</div>
          <a href="/clasico/leer?url=${encodeURIComponent(item.url)}${lowData ? '&amp;low=1' : ''}" class="btn-gray">Vista Ligera (sin anuncios ni JS)</a>
          <a href="${esc(item.url)}" target="_blank" class="btn-gray">Abrir página original</a>
        </div>`);
      }
    }
  }

  return parts.join('\n');
}

export async function renderClassicPage(params: {
  modo?: string;
  q?: string;
  cat?: string;
  v?: string;
  tipo?: string;
  mirror?: string;
  low?: string;
}): Promise<string> {
  const mode: 'yt' | 'google' = params.modo === 'google' ? 'google' : 'yt';
  const lowData = params.low === '1';
  const lowParam = lowData ? '&amp;low=1' : '';
  const query = (params.q || '').trim();

  if (mode === 'yt') {
    const videoId = (params.v || '').trim();
    if (videoId) {
      try {
        const video = await getYouTubeVideo(videoId);
        const searchBar = `<div class="search-box">
          <form id="classic-search-form" action="/clasico" method="get">
            <input type="hidden" name="modo" value="yt">
            ${lowData ? '<input type="hidden" name="low" value="1">' : ''}
            <table class="search-table"><tr>
              <td><input id="classic-q" class="search-input" type="text" name="q" value="${esc(query)}" placeholder="Buscar videos en YouTube Mini..."></td>
              <td width="90" align="right"><input class="search-submit btn-red" type="submit" value="Buscar"></td>
            </tr></table>
          </form>
        </div>`;
        return layoutShell({
          title: video.title,
          mode: 'yt',
          lowData,
          bodyHtml: searchBar + renderWatchView(video, params.mirror || 'yt', lowData),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error al cargar el video';
        return layoutShell({
          title: 'Error de video',
          mode: 'yt',
          lowData,
          bodyHtml: `<div class="card">No se pudo cargar el video: ${esc(msg)}. <a href="/clasico?modo=yt${lowParam}">Volver al inicio</a></div>`,
        });
      }
    }

    const cat = (params.cat || 'tendencias').trim().toLowerCase();
    const cats = [
      ['tendencias', 'Tendencias'],
      ['musica', 'Música'],
      ['noticias', 'Noticias'],
      ['tecnologia', 'Tecnología'],
      ['educacion', 'Educación'],
      ['deportes', 'Deportes'],
      ['cocina', 'Cocina'],
    ];

    let videos: VideoItem[] = [];
    let errorMsg = '';
    try {
      videos = query ? await searchYouTube(query) : await getYouTubeHome(cat);
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : 'Error al buscar en YouTube';
    }

    const catHtml = cats
      .map(([slug, label]) => {
        const active = !query && cat === slug;
        return `<a href="/clasico?modo=yt&amp;cat=${slug}${lowParam}" class="cat-link ${active ? 'cat-link-active' : ''}">${label}</a>`;
      })
      .join('');

    const bodyHtml = `
      <div class="search-box">
        <form id="classic-search-form" action="/clasico" method="get">
          <input type="hidden" name="modo" value="yt">
          ${lowData ? '<input type="hidden" name="low" value="1">' : ''}
          <table class="search-table"><tr>
            <td><input id="classic-q" class="search-input" type="text" name="q" value="${esc(query)}" placeholder="Buscar videos en YouTube Mini..."></td>
            <td width="90" align="right"><input class="search-submit btn-red" type="submit" value="Buscar"></td>
          </tr></table>
        </form>
      </div>
      <div class="cats">${catHtml}</div>
      ${errorMsg ? `<div class="card">${esc(errorMsg)}</div>` : renderVideoList(videos, lowData)}
    `;

    return layoutShell({
      title: query ? `YouTube: ${query}` : 'YouTube Mini',
      mode: 'yt',
      lowData,
      bodyHtml,
    });
  }

  // Google Sin Cuenta mode
  const tipo: 'web' | 'news' | 'images' =
    params.tipo === 'news' ? 'news' : params.tipo === 'images' ? 'images' : 'web';

  let searchHtml = '';
  if (query) {
    try {
      const results = await searchGoogleWithoutAccount(query, tipo);
      searchHtml = renderGoogleResults(results, lowData);
    } catch {
      searchHtml = '<div class="card">No se pudo completar la búsqueda en este momento. Intenta de nuevo.</div>';
    }
  } else {
    searchHtml = `
      <div class="card">
        <div style="font-size: 16px; font-weight: bold; margin-bottom: 6px;">Buscador web sin cuenta de Google</div>
        <div style="color: #374151; margin-bottom: 10px;">
          Busca información, noticias, Wikipedia e imágenes sin iniciar sesión, sin cookies de rastreo y con Vista Ligera para celulares Android 4.4.2 y PC antiguos.
        </div>
        <div>
          <a href="/clasico?modo=google&amp;q=noticias+hoy${lowParam}" class="btn-gray">Noticias de hoy</a>
          <a href="/clasico?modo=google&amp;q=clima+mexico${lowParam}" class="btn-gray">Clima</a>
          <a href="/clasico?modo=google&amp;q=recetas+faciles${lowParam}" class="btn-gray">Recetas</a>
          <a href="/clasico?modo=google&amp;q=historia+universal${lowParam}" class="btn-gray">Enciclopedia</a>
        </div>
      </div>
    `;
  }

  const tabsHtml = query
    ? `<div class="cats">
        <a href="/clasico?modo=google&amp;q=${encodeURIComponent(query)}&amp;tipo=web${lowParam}" class="cat-link ${tipo === 'web' ? 'cat-link-active' : ''}">Web</a>
        <a href="/clasico?modo=google&amp;q=${encodeURIComponent(query)}&amp;tipo=news${lowParam}" class="cat-link ${tipo === 'news' ? 'cat-link-active' : ''}">Noticias</a>
        <a href="/clasico?modo=google&amp;q=${encodeURIComponent(query)}&amp;tipo=images${lowParam}" class="cat-link ${tipo === 'images' ? 'cat-link-active' : ''}">Imágenes</a>
      </div>`
    : '';

  const bodyHtml = `
    <div class="search-box">
      <form id="classic-search-form" action="/clasico" method="get">
        <input type="hidden" name="modo" value="google">
        <input type="hidden" name="tipo" value="${tipo}">
        ${lowData ? '<input type="hidden" name="low" value="1">' : ''}
        <table class="search-table"><tr>
          <td><input id="classic-q" class="search-input" type="text" name="q" value="${esc(query)}" placeholder="Buscar en Google sin cuenta..."></td>
          <td width="90" align="right"><input class="search-submit btn-blue" type="submit" value="Buscar"></td>
        </tr></table>
      </form>
    </div>
    ${tabsHtml}
    ${searchHtml}
  `;

  return layoutShell({
    title: query ? `Buscar: ${query}` : 'Google Sin Cuenta',
    mode: 'google',
    lowData,
    bodyHtml,
  });
}

export async function renderClassicReader(rawUrl: string, lowData: boolean): Promise<string> {
  const lowParam = lowData ? '&amp;low=1' : '';
  try {
    const page = await fetchReadablePage(rawUrl);
    const parasHtml = page.paragraphs
      .map((p) => `<p style="margin: 0 0 10px 0; font-size: 15px; color: #111827;">${esc(p)}</p>`)
      .join('');
    return layoutShell({
      title: page.title,
      mode: 'google',
      lowData,
      bodyHtml: `
        <div class="card">
          <div style="margin-bottom: 10px;">
            <a href="javascript:history.back()" class="btn-gray">&larr; Volver a resultados</a>
            <a href="${esc(page.url)}" target="_blank" class="btn-gray">Abrir página original</a>
            <a href="/clasico?modo=google${lowParam}" class="btn-gray">Nueva búsqueda</a>
          </div>
          <h2 style="margin: 0 0 6px 0; font-size: 19px;">${esc(page.title)}</h2>
          <div class="result-url" style="margin-bottom: 12px;">${esc(page.url)}</div>
          <div style="border-top: 1px solid #e5e7eb; padding-top: 10px;">
            ${parasHtml}
          </div>
        </div>
      `,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'No se pudo cargar la página';
    return layoutShell({
      title: 'Vista Ligera',
      mode: 'google',
      lowData,
      bodyHtml: `<div class="card">No fue posible abrir la Vista Ligera (${esc(msg)}). <a href="${esc(rawUrl)}" target="_blank">Intentar enlace directo</a></div>`,
    });
  }
}
