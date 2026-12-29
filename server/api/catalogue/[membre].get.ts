// server/api/catalogue/[membre].get.ts
// Route serveur : le navigateur appelle /api/catalogue/<membre>,
// et C'EST LE SERVEUR NUXT qui interroge Directus. Plus de CORS, plus de token côté navigateur.

import { catalogues } from '../../../config/catalogues';

export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'private, no-store');
  await requireHumhubAuth(event);

  const slug = getRouterParam(event, 'membre');
  const stored = slug && !Object.hasOwn(catalogues, slug) ? readStoredCatalogue(slug) : undefined;
  const config = slug && Object.hasOwn(catalogues, slug) ? catalogues[slug] : stored;

  if (!config) {
    throw createError({ statusCode: 404, statusMessage: `Catalogue inconnu : ${slug}` });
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

  if (stored) return { title: config.title, rows: await readDynamicRows(config, token || '') };

  const paths = [...new Set(Object.values(config.map).filter(Boolean))];
  const url = new URL(`${config.api}/items/${encodeURIComponent(config.collection)}`);
  url.searchParams.set('fields', paths.join(','));
  url.searchParams.set('limit', '-1');

  const response = await fetch(url.toString(), { headers });
  const payload = await response.json();
  if (!response.ok) {
    throw createError({ statusCode: response.status, statusMessage: payload?.errors?.[0]?.message || `Erreur Directus : HTTP ${response.status}` });
  }

  const rows: unknown[] = Array.isArray(payload.data) ? payload.data : [];
  return { title: config.title, rows: filterCatalogueRows(rows, config) };
});