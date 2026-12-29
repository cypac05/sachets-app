// server/api/assets/[membre]/[id].get.ts
// Proxy des fichiers Directus : le navigateur ne voit jamais de token.

import { catalogues } from '../../../../config/catalogues';

export default defineEventHandler(async (event) => {
  await requireHumhubAuth(event);

  const slug = getRouterParam(event, 'membre');
  const fileId = getRouterParam(event, 'id');
  const config = catalogues[slug || ''];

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
  const token = tokenMap[slug || ''];
  if (token) headers.Authorization = `Bearer ${token}`;

  const upstream = await fetch(`${config.api}/assets/${encodeURIComponent(fileId)}`, { headers });

  if (!upstream.ok || !upstream.body) {
    throw createError({ statusCode: upstream.status, statusMessage: 'Fichier inaccessible' });
  }

  setHeader(event, 'content-type', upstream.headers.get('content-type') || 'application/octet-stream');
  // "private" : aucun cache partagé ne doit resservir la photo à un visiteur non connecté
  setHeader(event, 'cache-control', 'private, max-age=3600');

  return upstream.body;
});