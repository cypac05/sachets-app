import { randomUUID } from 'node:crypto';
import { sachetFields, type SachetSource, type StoredSachetSource } from '../../config/sachetSources';

function invalid(name: string): never {
  throw createError({ statusCode: 400, statusMessage: `${name} : valeur invalide.` });
}

function text(value: unknown, name: string, maximum = 200): string {
  if (typeof value !== 'string' || value.length > maximum || /[\u0000-\u001f\u007f]/.test(value)) invalid(name);
  return value.trim();
}

export function parseSachetConnection(input: unknown): { api: string; collection: string; token: string; id: string } {
  if (!input || typeof input !== 'object') invalid('Connexion');
  const data = input as Record<string, unknown>;
  const api = directusBase(text(data.api, 'Adresse Directus', 2048));
  const collection = text(data.collection, 'Table');
  if (!/^[a-zA-Z0-9_-]+$/.test(collection)) invalid('Table');
  return { api, collection, token: text(data.token ?? '', 'Jeton', 4096), id: text(data.id ?? '', 'Connexion') };
}

export function parseSachetSource(input: unknown): { source: SachetSource; token: string } {
  const { api, collection, token } = parseSachetConnection(input);
  const data = input as Record<string, unknown>;
  const name = text(data.name, 'Nom de la connexion', 100);
  if (!name) invalid('Nom de la connexion');
  const values = (data.map || {}) as Record<string, unknown>;
  const map: Record<string, string> = {};
  for (const { key, label } of sachetFields) {
    const value = text(values[key] ?? '', label);
    if (value && !/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(value)) invalid(label);
    if (value) map[key] = value;
  }
  return { source: { name, api, collection, map }, token };
}

function sourceDatabase() {
  const db = getDatabase();
  db.exec('CREATE TABLE IF NOT EXISTS sachet_sources (id TEXT PRIMARY KEY, source TEXT NOT NULL, token TEXT NOT NULL)');
  return db;
}

function stored(id: string): { source: SachetSource; token: string } | undefined {
  const row = sourceDatabase().prepare('SELECT source, token FROM sachet_sources WHERE id = ?').get(id);
  return row && { source: JSON.parse(String(row.source)) as SachetSource, token: String(row.token) };
}

// Un jeton enregistré n'est jamais envoyé vers une autre adresse que la sienne.
export function sachetToken(id: string, api: string, token: string): string {
  if (token || !id) return token;
  const saved = stored(id);
  return saved?.source.api === api ? saved.token : '';
}

export function listSachetSources(): StoredSachetSource[] {
  return sourceDatabase().prepare('SELECT id, source, token FROM sachet_sources').all()
    .map(row => ({ ...JSON.parse(String(row.source)) as SachetSource, id: String(row.id), hasToken: !!row.token }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

export function createSachetSource(source: SachetSource, token: string): StoredSachetSource {
  const id = randomUUID();
  sourceDatabase().prepare('INSERT INTO sachet_sources (id, source, token) VALUES (?, ?, ?)').run(id, JSON.stringify(source), token);
  return { ...source, id, hasToken: !!token };
}

export function updateSachetSource(id: string, source: SachetSource, token: string): StoredSachetSource {
  if (!stored(id)) throw createError({ statusCode: 404, statusMessage: 'Connexion introuvable.' });
  const kept = sachetToken(id, source.api, token);
  sourceDatabase().prepare('UPDATE sachet_sources SET source = ?, token = ? WHERE id = ?').run(JSON.stringify(source), kept, id);
  return { ...source, id, hasToken: !!kept };
}

export function deleteSachetSource(id: string): void {
  const result = sourceDatabase().prepare('DELETE FROM sachet_sources WHERE id = ?').run(id);
  if (!result.changes) throw createError({ statusCode: 404, statusMessage: 'Connexion introuvable.' });
}
