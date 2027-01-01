import { randomUUID } from 'node:crypto';
import type { SachetBlock, SachetModel, StoredSachetModel } from '../../config/sachetModels';

function invalid(name: string): never {
  throw createError({ statusCode: 400, statusMessage: `${name} : valeur invalide.` });
}

function number(value: unknown, name: string, minimum: number, maximum: number): number {
  if (typeof value !== 'number' || !(value >= minimum && value <= maximum)) invalid(name);
  return value;
}

function parseBlock(input: unknown): SachetBlock {
  if (!input || typeof input !== 'object') invalid('Bloc');
  const data = input as Record<string, unknown>;
  const { type, align, source, text, src } = data;
  if (type !== 'text' && type !== 'image') invalid('Type de bloc');
  if (align !== 'left' && align !== 'center' && align !== 'right' && align !== 'justify') invalid('Alignement');
  if (source !== 'producer' && source !== 'fixed') invalid('Origine du logo');
  if (typeof text !== 'string' || text.length > 1000) invalid('Texte');
  if (typeof src !== 'string' || src.length > 400_000 ||
      (src && src !== '/logo.png' && !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(src))) invalid('Image');
  for (const key of ['visible', 'bottom', 'bold', 'italic', 'uppercase']) {
    if (typeof data[key] !== 'boolean') invalid('Option de bloc');
  }
  return {
    type, align, source, text, src,
    size: number(data.size, 'Taille', 3, 200),
    visible: data.visible as boolean,
    bottom: data.bottom as boolean,
    bold: data.bold as boolean,
    italic: data.italic as boolean,
    uppercase: data.uppercase as boolean,
  };
}

export function parseSachetModel(input: unknown): SachetModel {
  if (!input || typeof input !== 'object') invalid('Modèle');
  const data = input as Record<string, unknown>;
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  if (!name || name.length > 100) invalid('Nom du modèle');
  const width = number(data.width, 'Largeur', 20, 420);
  const height = number(data.height, 'Hauteur', 20, 420);
  const values = (data.margins || {}) as Record<string, unknown>;
  const margins = {
    top: number(values.top, 'Marge haute', 0, 50),
    right: number(values.right, 'Marge droite', 0, 50),
    bottom: number(values.bottom, 'Marge basse', 0, 50),
    left: number(values.left, 'Marge gauche', 0, 50),
  };
  if (margins.left + margins.right >= width || margins.top + margins.bottom >= height) invalid('Marges');
  if (!Array.isArray(data.blocks) || data.blocks.length > 40) invalid('Éléments');
  return { name, width, height, margins, blocks: data.blocks.map(parseBlock) };
}

function modelDatabase() {
  const db = getDatabase();
  db.exec('CREATE TABLE IF NOT EXISTS sachet_models (id TEXT PRIMARY KEY, model TEXT NOT NULL)');
  return db;
}

export function listSachetModels(): StoredSachetModel[] {
  return modelDatabase().prepare('SELECT id, model FROM sachet_models').all()
    .map(row => ({ ...JSON.parse(String(row.model)) as SachetModel, id: String(row.id) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

export function createSachetModel(model: SachetModel): StoredSachetModel {
  const id = randomUUID();
  modelDatabase().prepare('INSERT INTO sachet_models (id, model) VALUES (?, ?)').run(id, JSON.stringify(model));
  return { ...model, id };
}

export function updateSachetModel(id: string, model: SachetModel): StoredSachetModel {
  const result = modelDatabase().prepare('UPDATE sachet_models SET model = ? WHERE id = ?').run(JSON.stringify(model), id);
  if (!result.changes) throw createError({ statusCode: 404, statusMessage: 'Modèle introuvable.' });
  return { ...model, id };
}

export function deleteSachetModel(id: string): void {
  const result = modelDatabase().prepare('DELETE FROM sachet_models WHERE id = ?').run(id);
  if (!result.changes) throw createError({ statusCode: 404, statusMessage: 'Modèle introuvable.' });
}
