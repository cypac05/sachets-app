// server/api/assets/[membre]/[id].get.ts
// Proxy des fichiers Directus : le navigateur ne voit jamais de token.

import { catalogues } from '../../../../config/catalogues';

export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'private, no-store');
  await requireHumhubAuth(event);

  const slug = getRouterParam(event, 'membre');
  const fileId = getRouterParam(event, 'id');
  const stored = slug && !Object.hasOwn(catalogues, slug) ? readStoredCatalogue(slug) : undefined;
  const config = slug && Object.hasOwn(catalogues, slug) ? catalogues[slug] : stored;

  if (!config || !fileId) {
    throw createError({ statusCode: 404, statusMessage: 'Fichier introuvable' });
  }

  // Token par instance, défini côté serveur uniquement (fichier .env)
  const tokenMap: Record<string, string | undefined> = {
    volos: process.env.CATALOGUE_TOKEN_VOLOS,
    rodopis: process.env.CATALOGUE_TOKEN_RODOPIS,
    gdm: process.env.CATALOGUE_TOKEN_GDM,
  };

  const headers: Record<string, string> = {};
  const token = stored ? stored.token : tokenMap[slug || ''];
  if (token) headers.Authorization = `Bearer ${token}`;

  if (stored) {
    const allowed = await cataloguePhotoIds(config, token || '');
    if (!allowed.has(fileId)) throw createError({ statusCode: 404, statusMessage: 'Fichier introuvable' });
    const response = await requestDirectus(new URL(`${config.api}/assets/${encodeURIComponent(fileId)}`), token || '');
    if (!/^image\/(?:jpeg|png|gif|webp|avif)(?:;|$)/i.test(response.contentType)) {
      throw createError({ statusCode: 415, statusMessage: 'Format d’image non pris en charge.' });
    }
    setHeader(event, 'content-type', response.contentType);
    setHeader(event, 'x-content-type-options', 'nosniff');
    return response.body;
  }
  const upstream = await fetch(`${config.api}/assets/${encodeURIComponent(fileId)}`, { headers });

  if (!upstream.ok || !upstream.body) {
    throw createError({ statusCode: upstream.status, statusMessage: 'Fichier inaccessible' });
  }

  setHeader(event, 'content-type', upstream.headers.get('content-type') || 'application/octet-stream');
  return upstream.body;
});