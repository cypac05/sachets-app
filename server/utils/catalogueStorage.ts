import { closeSync, existsSync, lstatSync, mkdirSync, openSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, relative } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { catalogues, type CatalogueConfig } from '../../config/catalogues';

export interface StoredCatalogue extends CatalogueConfig {
  token: string;
}

let database: DatabaseSync | undefined;

export function getDatabase(): DatabaseSync {
  if (database) return database;
  const directory = process.env.CATALOGUE_DATA_DIR || join(homedir(), '.sachets-app');
  if (!isAbsolute(directory)) throw new Error('CATALOGUE_DATA_DIR doit être un chemin absolu.');
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const stat = lstatSync(directory);
  if (!stat.isDirectory() || stat.isSymbolicLink() || (stat.mode & 0o077) !== 0 ||
      (typeof process.getuid === 'function' && stat.uid !== process.getuid())) {
    throw new Error('Le dossier des catalogues doit être privé (permissions 700) et appartenir au serveur.');
  }
  const path = join(realpathSync(directory), 'catalogues.sqlite');
  const webPath = realpathSync(process.cwd());
  const inside = relative(webPath, path);
  if (inside && !inside.startsWith('..') && !isAbsolute(inside)) {
    throw new Error('Le dossier des catalogues doit être en dehors du dossier de l’application.');
  }
  if (!existsSync(path)) {
    try { closeSync(openSync(path, 'wx', 0o600)); }
    catch (error) {
      if (!(error && typeof error === 'object' && 'code' in error && error.code === 'EEXIST')) throw error;
    }
  }
  const file = lstatSync(path);
  if (!file.isFile() || file.isSymbolicLink() || (file.mode & 0o077) !== 0 ||
      (typeof process.getuid === 'function' && file.uid !== process.getuid())) {
    throw new Error('Le fichier des catalogues doit être privé (permissions 600).');
  }
  database = new DatabaseSync(path);
  database.exec('CREATE TABLE IF NOT EXISTS catalogues (slug TEXT PRIMARY KEY, config TEXT NOT NULL, token TEXT NOT NULL)');
  return database;
}

export function listStoredCatalogues(): CatalogueConfig[] {
  const rows = getDatabase().prepare('SELECT config FROM catalogues ORDER BY slug').all();
  return rows.map((row) => JSON.parse(String(row.config)) as CatalogueConfig);
}

export function readStoredCatalogue(slug: string): StoredCatalogue | undefined {
  const row = getDatabase().prepare('SELECT config, token FROM catalogues WHERE slug = ?').get(slug);
  return row ? { ...JSON.parse(String(row.config)), token: String(row.token) } as StoredCatalogue : undefined;
}

export function createStoredCatalogue(config: CatalogueConfig, token: string): void {
  if (Object.hasOwn(catalogues, config.slug)) throw createError({ statusCode: 409, statusMessage: 'Ce nom est déjà utilisé.' });
  const result = getDatabase().prepare('INSERT OR IGNORE INTO catalogues (slug, config, token) VALUES (?, ?, ?)')
    .run(config.slug, JSON.stringify(config), token);
  if (!result.changes) throw createError({ statusCode: 409, statusMessage: 'Ce nom est déjà utilisé.' });
}

export function updateStoredCatalogue(config: CatalogueConfig, token?: string): void {
  const db = getDatabase();
  const result = token === undefined
    ? db.prepare('UPDATE catalogues SET config = ? WHERE slug = ?').run(JSON.stringify(config), config.slug)
    : db.prepare('UPDATE catalogues SET config = ?, token = ? WHERE slug = ?').run(JSON.stringify(config), token, config.slug);
  if (!result.changes) throw createError({ statusCode: 404, statusMessage: 'Catalogue introuvable.' });
}

export function deleteStoredCatalogue(slug: string): void {
  const result = getDatabase().prepare('DELETE FROM catalogues WHERE slug = ?').run(slug);
  if (!result.changes) throw createError({ statusCode: 404, statusMessage: 'Catalogue introuvable.' });
}
