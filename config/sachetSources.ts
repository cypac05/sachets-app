export interface SachetSource {
  name: string;
  api: string;
  collection: string;
  map: Record<string, string>;
}

// Le jeton reste sur le serveur : seule sa présence est indiquée.
export interface StoredSachetSource extends SachetSource {
  id: string;
  hasToken: boolean;
}

type Row = Record<string, unknown>;

// Les indices sont comparés à la fin des chemins, du plus précis au plus général.
export const sachetFields = [
  { key: 'variete', label: 'Variété', hints: ['variete.nom', 'selection_de_la_variete.nom', 'variety', 'variete'] },
  { key: 'espece', label: 'Espèce', hints: ['espece.espece', 'espece.nom', 'species', 'espece'] },
  { key: 'famille', label: 'Famille', hints: ['famille.famille', 'famille.nom', 'family', 'famille'] },
  { key: 'poids', label: 'Poids', hints: ['poids_par_sachet', 'poids', 'weight'] },
  { key: 'description', label: 'Description', hints: ['description'] },
  { key: 'lot', label: 'Numéro de lot', hints: ['numero_lot', 'lot', 'id'] },
  { key: 'producteur_prenom', label: 'Prénom du producteur-rice', hints: ['prenom_producteur', 'prenom', 'first_name'] },
  { key: 'producteur', label: 'Nom du producteur-rice', hints: ['nom_producteur', 'producteur.nom', 'grower'] },
  { key: 'certification', label: 'Certification', hints: ['certification_producteur', 'certification'] },
  { key: 'recolte', label: 'Année de récolte', hints: ['annee_lot', 'annee_recolte', 'year'] },
  { key: 'date_germination', label: 'Date du test de germination', hints: ['date_test', 'date_germination'] },
  { key: 'germination', label: 'Taux de germination', hints: ['tg', 'taux_germination', 'germination'] },
  { key: 'logo', label: 'Logo du producteur-rice', hints: ['logo_pour_sachet', 'logo'] },
];

export function fieldPaths(rows: Row[]): string[] {
  const found = new Set<string>();
  const walk = (value: unknown, path: string, depth: number) => {
    if (depth > 7) return;
    if (Array.isArray(value)) {
      if (value.length) walk(value[0], path, depth + 1);
      else if (path) found.add(path);
      return;
    }
    if (path) found.add(path);
    if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) walk(child, path ? `${path}.${key}` : key, depth + 1);
    }
  };
  rows.forEach(row => walk(row, '', 0));
  return [...found].sort();
}

export function pathValue(row: Row, path: string): unknown {
  let value: unknown = row;
  for (const part of path.split('.')) {
    if (Array.isArray(value)) value = value[0];
    if (!value || typeof value !== 'object') return undefined;
    value = (value as Row)[part];
  }
  return Array.isArray(value) ? value[0] : value;
}

export function guessPath(paths: string[], hints: string[]): string {
  for (const hint of hints) {
    const matches = paths.filter(path => {
      const lower = path.toLowerCase();
      // « id » seul désigne le lot, pas l'identifiant d'une table liée.
      return lower === hint || (hint !== 'id' && lower.endsWith(`.${hint}`));
    });
    if (matches.length) return matches.sort((a, b) => a.length - b.length)[0]!;
  }
  return '';
}

function asText(value: unknown): string {
  if (typeof value === 'number') return String(value);
  if (typeof value !== 'string') return '';
  return value.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

export function lotData(row: Row, map: Record<string, string>): Record<string, string> {
  const data: Record<string, string> = {};
  for (const { key } of sachetFields) {
    data[key] = map[key] ? asText(pathValue(row, map[key])) : '';
  }
  data.producteur = [data.producteur_prenom, data.producteur].filter(Boolean).join(' ');
  delete data.producteur_prenom;
  delete data.logo;
  return data;
}

export function fileId(value: unknown): string {
  if (value && typeof value === 'object') value = (value as Row).id;
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}
