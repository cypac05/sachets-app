import { createHash } from 'node:crypto';
import type { CatalogueConfig } from '../../config/catalogues';

function pathValue(row: unknown, path: string): unknown {
  let value: unknown = row;
  for (const part of path.split('.')) {
    if (Array.isArray(value)) value = value[0];
    if (!value || typeof value !== 'object') return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

export function producerName(row: unknown, path: string, firstNamePath?: string): string {
  if (firstNamePath) {
    return [producerName(row, firstNamePath), producerName(row, path)].filter(Boolean).join(' ');
  }
  let value = pathValue(row, path);
  if (Array.isArray(value)) value = value[0];
  if (value && typeof value === 'object') {
    const object = value as Record<string, unknown>;
    value = object.title || object.name || object.id;
  }
  return String(value ?? '').trim();
}

export function filterCatalogueRows(rows: unknown[], config: CatalogueConfig): unknown[] {
  return rows.filter(row => {
    if (config.onlyOnline && config.onlineField) {
      const value = pathValue(row, config.onlineField);
      const values = Array.isArray(value) ? value : [value];
      const expected = config.onlineValue.trim().toLowerCase();
      if (!values.some(item => {
        const actual = String(item).trim().toLowerCase();
        return actual === expected || (expected === 'true' && ['yes', '1', 'on'].includes(actual));
      })) return false;
    }
    if (config.excludeArchived && config.map.archived) {
      const value = pathValue(row, config.map.archived);
      const values = Array.isArray(value) ? value : [value];
      if (values.some(item => [true, 1, 'true', 'yes', '1', 'on'].includes(typeof item === 'string' ? item.trim().toLowerCase() : item))) return false;
    }
    if (config.singleProducer && config.map.grower &&
        producerName(row, config.map.grower, config.map.growerFirstName) !== config.producerValue) return false;
    return true;
  });
}

export async function readDynamicRows(config: CatalogueConfig, token: string): Promise<unknown[]> {
  const url = new URL(`${config.api}/items/${encodeURIComponent(config.collection)}`);
  url.searchParams.set('fields', [...new Set(Object.values(config.map).filter(Boolean))].join(','));
  url.searchParams.set('limit', '-1');
  const response = await requestDirectus(url, token);
  let payload: unknown;
  try { payload = JSON.parse(response.body.toString('utf8')); } catch {
    throw createError({ statusCode: 502, statusMessage: 'Réponse Directus invalide.' });
  }
  if (!payload || typeof payload !== 'object' || !('data' in payload) || !Array.isArray(payload.data)) {
    throw createError({ statusCode: 502, statusMessage: 'Réponse Directus invalide.' });
  }
  return filterCatalogueRows(payload.data, config);
}

const pendingPhotos = new Map<string, Promise<Set<string>>>();

export async function cataloguePhotoIds(config: CatalogueConfig, token: string): Promise<Set<string>> {
  const key = createHash('sha256').update(JSON.stringify(config)).update(token).digest('hex');
  let pending = pendingPhotos.get(key);
  if (!pending) {
    pending = readDynamicRows(config, token).then(rows => {
      const ids = new Set<string>();
      if (!config.map.photo) return ids;
      for (const row of rows) {
        let value = pathValue(row, config.map.photo);
        if (Array.isArray(value)) value = value[0];
        if (value && typeof value === 'object') {
          const object = value as Record<string, unknown>;
          value = object.id || object.uuid || object.filename_disk;
        }
        if (typeof value === 'string' || typeof value === 'number') ids.add(String(value));
      }
      return ids;
    });
    pendingPhotos.set(key, pending);
    const cleanup = () => { if (pendingPhotos.get(key) === pending) pendingPhotos.delete(key); };
    pending.then(cleanup, cleanup);
  }
  return pending;
}
