import { useDirectusItems } from '#imports';

interface ProductBag {
  id: number;
  nom_produit: string;
  numero_lot: string;
  date_recolte: string;
}

export const useProductLots = () => {
  const { getItems } = useDirectusItems();

  const fetchPrintableBags = async (): Promise<ProductBag[]> => {
    try {
      const items = await getItems<ProductBag>({
        collection: 'Lots',
        params: {
          fields: [
            'id',
            'nom',
            'prenom',
            'espece',
            'selection_de_la_variete',
            'date_test',
          ],
        },
      });
      return items;
    } catch (error) {
      console.error('Erreur lors de la récupération des sachets:', error);
      throw error;
    }
  };

  return {
    fetchPrintableBags,
  };
};
