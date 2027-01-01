export interface SachetBlock {
  type: 'text' | 'image';
  visible: boolean;
  bottom: boolean;
  text: string;
  size: number; // pt pour un texte, hauteur en mm pour une image
  align: 'left' | 'center' | 'right' | 'justify';
  bold: boolean;
  italic: boolean;
  uppercase: boolean;
  source: 'producer' | 'fixed';
  src: string;
}

export interface SachetModel {
  name: string;
  width: number;
  height: number;
  margins: { top: number; right: number; bottom: number; left: number };
  blocks: SachetBlock[];
}

export interface StoredSachetModel extends SachetModel {
  id: string;
}

// Les clés serviront à la correspondance avec les champs Directus.
export const sachetExample: Record<string, string> = {
  variete: 'Coco rose de Vallouise',
  espece: 'Haricot nain',
  famille: 'Fabacées',
  poids: '80',
  description: "Cette variété existe depuis une centaine d'années à Vallouise. Rustique et productive. Ce haricot se consomme en frais ou en sec. Ses grains sont d'un rose nacré. Excellente saveur.",
  lot: '32',
  producteur: 'Prénom Nom',
  certification: 'N&P et AB',
  recolte: '2024',
  date_germination: '2024-12-01',
  germination: '97',
};

export function textBlock(text = '', options: Partial<SachetBlock> = {}): SachetBlock {
  return { type: 'text', visible: true, bottom: false, text, size: 8, align: 'center', bold: false, italic: false, uppercase: false, source: 'fixed', src: '', ...options };
}

export function imageBlock(options: Partial<SachetBlock> = {}): SachetBlock {
  return textBlock('', { type: 'image', size: 10, src: '/logo.png', ...options });
}

export function defaultSachetModel(): SachetModel {
  return {
    name: '',
    width: 83,
    height: 145,
    margins: { top: 3, right: 5, bottom: 5, left: 5 },
    blocks: [
      imageBlock({ source: 'producer', size: 28 }),
      textBlock('{variete}', { size: 16, bold: true, uppercase: true }),
      textBlock('{espece} - {famille}', { size: 14 }),
      textBlock('Poids : {poids} g net', { size: 10 }),
      textBlock('{description}', { align: 'left' }),
      textBlock('N° de lot : {lot}'),
      textBlock('Graines produites par {producteur}'),
      textBlock('Certifié {certification} - Récolte {recolte}'),
      textBlock('Taux de germination au {date_germination} : {germination} %'),
      textBlock('Si vous souhaitez faire vos graines : grainedesmontagnes.org', { bottom: true }),
      textBlock("Nos graines sont issues d'une gestion collective de la biodiversité cultivée en tant que commun. Elles sont libres de droits, reproductibles et peuvent être échangées.", { size: 7, align: 'justify' }),
      textBlock('Membre du réseau Semences Paysannes', { size: 7, italic: true }),
      textBlock("Graines vendues en vue d'une utilisation non commerciale de la plante", { size: 7, italic: true }),
      imageBlock({ size: 8 }),
    ],
  };
}
