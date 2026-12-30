import { getHeader, type H3Event } from 'h3';
import type { CatalogueConfig } from '../../config/catalogues';

const mapKeys = [
  'id', 'doi', 'categoryGreek', 'categoryEnglish', 'familyGreek', 'familyEnglish',
  'speciesGreek', 'speciesEnglish', 'variety', 'description', 'grower', 'growerFirstName', 'farm',
  'year', 'photo', 'archived', 'online', 'categoryColor',
] as const;

export async function requireCatalogueAdmin(event: H3Event, write = false): Promise<void> {
  setHeader(event, 'cache-control', 'private, no-store');
  if (write) {
    const origin = process.env.APP_ORIGIN || 'https://roots.seedroutes.org';
    if (getHeader(event, 'origin') !== origin) {
      throw createError({ statusCode: 403, statusMessage: 'Origine de la requête invalide.' });
    }
  }
  await requireHumhubAdmin(event);
}

function text(value: unknown, name: string, maximum = 200): string {
  if (typeof value !== 'string' || value.length > maximum || /[\u0000-\u001f\u007f]/.test(value)) {
    throw createError({ statusCode: 400, statusMessage: `${name} invalide.` });
  }
  return value.trim();
}

export function parseCatalogue(input: unknown): { config: CatalogueConfig; token?: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw createError({ statusCode: 400, statusMessage: 'Configuration invalide.' });
  }
  const data = input as Record<string, unknown>;
  const slug = text(data.slug, 'Identifiant', 60);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw createError({ statusCode: 400, statusMessage: 'Identifiant : lettres minuscules, chiffres et tirets uniquement.' });
  }
  const title = text(data.title, 'Titre');
  const api = directusBase(text(data.api, 'Adresse Directus', 2048));
  const collection = text(data.collection, 'Collection');
  if (!title || !/^[a-zA-Z0-9_-]+$/.test(collection)) throw createError({ statusCode: 400, statusMessage: 'Titre ou collection invalide.' });
  if (!data.map || typeof data.map !== 'object' || Array.isArray(data.map)) {
    throw createError({ statusCode: 400, statusMessage: 'Correspondance des champs invalide.' });
  }
  const map: Record<string, string> = {};
  const values = data.map as Record<string, unknown>;
  for (const key of mapKeys) {
    const value = text(values[key] ?? '', key);
    if (value && !/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(value)) {
      throw createError({ statusCode: 400, statusMessage: `Champ ${key} invalide.` });
    }
    if (value) map[key] = value;
  }
  if (!map.id || !map.variety) throw createError({ statusCode: 400, statusMessage: 'Identifiant et variété requis.' });
  if (data.onlyOnline && !map.online) throw createError({ statusCode: 400, statusMessage: 'Champ visible en ligne requis.' });
  if (data.excludeArchived && !map.archived) throw createError({ statusCode: 400, statusMessage: 'Champ archivé requis.' });
  if ((data.singleProducer || data.producerFilter) && !map.grower) {
    throw createError({ statusCode: 400, statusMessage: 'Champ producteur-rice requis.' });
  }
  const producerValue = text(data.producerValue ?? '', 'Producteur-rice');
  if (data.singleProducer && !producerValue) throw createError({ statusCode: 400, statusMessage: 'Producteur-rice requis·e.' });
  if (!Array.isArray(data.languages) || !data.languages.length ||
      data.languages.some((lang) => lang !== 'en' && lang !== 'el') ||
      !data.languages.includes(data.defaultLanguage)) {
    throw createError({ statusCode: 400, statusMessage: 'Langues invalides.' });
  }
  for (const key of ['onlyOnline', 'excludeArchived', 'categoryColors', 'producerFilter', 'singleProducer']) {
    if (typeof data[key] !== 'boolean') throw createError({ statusCode: 400, statusMessage: `Option ${key} invalide.` });
  }
  const token = data.token === undefined ? undefined : text(data.token, 'Jeton', 4096);
  return {
    config: {
      slug, title, api, collection, map,
      languages: [...new Set(data.languages as string[])],
      defaultLanguage: String(data.defaultLanguage),
      onlyOnline: data.onlyOnline as boolean,
      onlineField: map.online || '',
      onlineValue: text(data.onlineValue ?? '', 'Valeur de publication') || 'true',
      categoryColors: data.categoryColors as boolean,
      excludeArchived: data.excludeArchived as boolean,
      producerFilter: data.producerFilter as boolean,
      singleProducer: data.singleProducer as boolean,
      producerValue,
    },
    token,
  };
}
