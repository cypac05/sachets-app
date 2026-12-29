// config/catalogues.ts
// Un catalogue = une instance Directus + un mapping de champs + les options d'affichage
// Pour ajouter un catalogue : copier un bloc et adapter.

export interface CatalogueConfig {
  slug: string;          // utilisé dans l'URL : /catalogue/<slug>
  api: string;           // URL de l'instance Directus
  collection: string;    // collection principale à interroger
  title: string;
  map: Record<string, string>; // concept générique -> chemin des champs dans l'item
  languages: string[];
  defaultLanguage: string;
  onlyOnline: boolean;
  onlineField: string;
  onlineValue: string;
  categoryColors: boolean;
  excludeArchived?: boolean;
  producerFilter?: boolean;
  singleProducer?: boolean;
  producerValue?: string;
}

export const catalogues: Record<string, CatalogueConfig> = {
  rodopis: {
    slug: 'rodopis',
    api: 'https://rodopis.seedroutes.org',
    collection: 'accessions',
    title: 'Κατάλογος Σπορίτες Ροδόπης',
    map: {
      id: 'id_accession',
      doi: 'zenodo_doi',
      categoryGreek: 'varieties_selection.cat_name.id_category',
      categoryEnglish: 'varieties_selection.cat_name.category_english',
      familyGreek: 'varieties_selection.fam_name.id_family',
      familyEnglish: 'varieties_selection.fam_name.family_english',
      speciesGreek: 'varieties_selection.spe_name.id_species',
      speciesEnglish: 'varieties_selection.spe_name.species_english',
      variety: 'varieties_selection.var_name',
      description: 'varieties_selection.var_description',
      grower: 'actors_selection.act_surname',
      farm: 'actors_selection.act_city',
      year: 'year_of_harvest',
      photo: 'varieties_selection.var_image_1',
      online: 'acc_viewable_online',
      categoryColor: 'varieties_selection.cat_name.category_color',
    },
    languages: ['el', 'en'],
    defaultLanguage: 'el',
    onlyOnline: true,
    onlineField: 'acc_viewable_online',
    onlineValue: 'true',
    categoryColors: true,
  },
  volos: {
    slug: 'volos',
    api: 'https://volos.seedroutes.org',
    collection: 'accessions',
    title: 'Κατάλογο Volos',
    map: {
      id: 'id_accession',
      doi: 'zenodo_doi',
      categoryGreek: 'acc_varieties_selection.var_plant_category_selection.cat_plant_category_el',
      categoryEnglish: 'acc_varieties_selection.var_plant_category_selection.cat_plant_category_en',
      familyGreek: 'acc_varieties_selection.var_plant_fam_selection.fam_plant_fam_el',
      familyEnglish: 'acc_varieties_selection.var_plant_fam_selection.fam_plant_fam_en',
      speciesGreek: 'acc_varieties_selection.var_plant_species_selection.spe_plant_species_el',
      speciesEnglish: 'acc_varieties_selection.var_plant_species_selection.spe_plant_species_en',
      variety: 'acc_varieties_selection.var_name',
      description: 'acc_varieties_selection.var_description',
      grower: 'acc_actors_selection',
      farm: 'acc_place_of_cultivation',
      year: 'acc_year_of_harvest',
      photo: 'acc_varieties_selection.var_image_1',
      online: 'acc_viewable_online',
      categoryColor: 'acc_varieties_selection.var_plant_category_selection.cat_category_color',
    },
    languages: ['el', 'en'],
    defaultLanguage: 'el',
    onlyOnline: true,
    onlineField: 'acc_viewable_online',
    onlineValue: 'true',
    categoryColors: true,
  },

  gdm: {
    slug: 'gdm',
    api: 'https://gdm.farmingsoul.org',
    collection: 'Lots',
    title: 'Catalogue Graine des Montagnes',
    map: {
      id: 'id',
      doi: 'zenodo_doi',
      categoryGreek: 'selection_de_la_variete.Rubrique.Rubrique',
      categoryEnglish: 'selection_de_la_variete.Rubrique.Rubrique',
      familyGreek: 'selection_de_la_variete.Famille.Famille',
      familyEnglish: 'selection_de_la_variete.Famille.Famille',
      speciesGreek: 'selection_de_la_variete.Espece.Espece',
      speciesEnglish: 'selection_de_la_variete.Espece.Espece',
      variety: 'selection_de_la_variete.Nom',
      description: 'selection_de_la_variete.Description',
      grower: 'producteur.nom_producteur',
      farm: 'producteur.collectif',
      year: 'annee_lot',
      photo: 'selection_de_la_variete.image_1',
      online: 'lot_msp',
      categoryColor: 'selection_de_la_variete.Rubrique.couleur_rubrique',
    },
    languages: ['el', 'en'],
    defaultLanguage: 'en',
    onlyOnline: true,
    onlineField: 'lot_msp',
    onlineValue: 'true',
    categoryColors: true,
  },
};
