<template>
  <div class="print-page">
    <!-- Aperçu d'impression -->
    <div v-if="!isLoading && foundBag" class="print-preview">
      <!-- Barre d'outils -->
      <div class="toolbar print:hidden">
        <h3 class="toolbar-title">Aperçu d'impression - Lot #{{ route.query.bagId }}</h3>
        <div class="toolbar-buttons">
          <button @click="handlePrint" class="btn btn-primary">
            🖨️ Imprimer PDF
          </button>
          <button @click="closeWindow" class="btn btn-secondary">
            ✕ Fermer
          </button>
        </div>
      </div>

      <!-- Aperçu du sachet -->
      <div class="preview-container">
        <PrintableBag
          ref="printableBagRef"
          :bag="foundBag"
          :get-variete-name="getVarieteName"
          :get-poids-par-sachet="getPoidsParSachet"
          :get-description="getDescription"
          :get-producteur-name="getProducteurName"
          :get-producteur-certification="getProducteurCertification"
          :get-famille-name="getFamilleName"
          :get-producteur-logo="getProducteurLogo"
          :get-espece-name="getEspeceName"
        />
      </div>
    </div>

    <!-- Loading -->
    <div v-else-if="isLoading" class="loading-container">
      <div class="loading-spinner"></div>
      <p>Chargement de l'aperçu...</p>
    </div>

    <!-- Error -->
    <div v-else class="error-container">
      <p>Erreur : Impossible de charger le sachet</p>
      <button @click="closeWindow" class="btn btn-secondary">← Retour</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import PrintableBag from '~/components/PrintableBag.vue';

// Authentification transparente via token
definePageMeta({
  middleware: ['auth-with-token'],
  ssr: false
});

const route = useRoute();
const router = useRouter();
const { getItems } = useDirectusItems();
const { getUsers } = useDirectusUsers();
const config = useRuntimeConfig();
const directusUrl = config.public.directus.url;

const isLoading = ref(true);
const foundBag = ref(null);
const printableBagRef = ref(null);

// Data stores
const producteurs = ref<Record<string, any>>({});
const varietes = ref<Record<string, any>>({});
const users = ref<Record<string, any>>({});
const familles = ref<Record<string, any>>({});
const especes = ref<Record<string, any>>({});
const donneesSachet = ref<{ bas_sachet_essai?: string }>({});

// Debug
watch([isLoading, foundBag], ([loading, bag]) => {
  console.log('📊 État:', { loading, hasBag: !!bag, bagId: route.query.bagId });
});

// Fetch functions
const fetchUser = async (userId: string) => {
  if (users.value[userId]) return;
  try {
    const result = await getUsers({
      params: {
        filter: { id: { _eq: userId } },
        limit: 1,
      },
    });
    if (Array.isArray(result)) {
      users.value[userId] = result[0];
    }
  } catch (error) {
    console.error('Error fetching user:', error);
  }
};

const fetchProducteur = async (producteurId: string) => {
  if (producteurs.value[producteurId]) return;
  try {
    const result = await getItems({
      collection: 'Producteurs',
      params: {
        filter: { id: { _eq: producteurId } },
        limit: 1,
        fields: ['id', 'producteur', 'certification_producteur', 'logo_pour_sachet'],
      },
    });
    if (result && Array.isArray(result) && result[0]) {
      producteurs.value[producteurId] = result[0];
      if (result[0].producteur) {
        await fetchUser(result[0].producteur);
      }
    }
  } catch (error) {
    console.error('Error fetching producteur:', error);
  }
};

const fetchVariete = async (varieteId: string) => {
  if (varietes.value[varieteId]) return;
  try {
    const result = await getItems({
      collection: 'Variete',
      params: {
        filter: { id: { _eq: varieteId } },
        limit: 1,
        fields: ['id', 'Nom', 'Famille', 'Poids_par_sachet', 'Description', 'Espece'],
      },
    });
    if (result && Array.isArray(result) && result[0]) {
      varietes.value[varieteId] = result[0];
      if (result[0].Famille) {
        await fetchFamille(result[0].Famille);
      }
      if (result[0].Espece) {
        await fetchEspece(result[0].Espece);
      }
    }
  } catch (error) {
    console.error('Error fetching variete:', error);
  }
};

const fetchFamille = async (familleId: string) => {
  if (!familleId || familles.value[familleId]) return;
  try {
    const result = await getItems({
      collection: 'Famille',
      params: {
        filter: { id: { _eq: familleId } },
        limit: 1,
        fields: ['id', 'Famille'],
      },
    });
    if (result && Array.isArray(result) && result[0]) {
      familles.value[familleId] = result[0];
    }
  } catch (error) {
    console.error('Error fetching famille:', error);
  }
};

const fetchEspece = async (especeId: string) => {
  if (!especeId || especes.value[especeId]) return;
  try {
    const result = await getItems({
      collection: 'Espece',
      params: {
        filter: { id: { _eq: especeId } },
        limit: 1,
        fields: ['id', 'Espece'],
      },
    });
    if (result && Array.isArray(result) && result[0]) {
      especes.value[especeId] = result[0];
    }
  } catch (error) {
    console.error('Error fetching espece:', error);
  }
};

const fetchDonneesSachet = async () => {
  try {
    const result = await getItems({
      collection: 'donnees_sachet',
      params: {
        limit: 1,
        fields: ['bas_sachet_essai'],
      },
    });
    if (result && Array.isArray(result) && result[0]) {
      donneesSachet.value = result[0];
    }
  } catch (error) {
    console.error('Erreur lors de la récupération de bas_sachet_essai:', error);
  }
};

// Computed functions
const getProducteurName = computed(() => (producteurId: string) => {
  const producteur = producteurs.value[producteurId];
  if (!producteur) return 'Chargement...';
  const userId = producteur.producteur;
  if (!userId) return 'No user ID';
  const user = users.value[userId];
  if (!user) return 'Chargement...';
  return `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'No name';
});

const getProducteurCertification = computed(() => (producteurId: string) => {
  if (!producteurId) return 'Producteur inconnue';
  const producteur = producteurs.value[producteurId];
  if (!producteur) return 'Chargement...';
  return producteur['certification_producteur'];
});

const getVarieteName = computed(() => (varieteId: string) => {
  if (!varieteId) return 'Variété inconnue';
  const variete = varietes.value[varieteId];
  if (!variete) return 'Chargement...';
  return variete.Nom || 'Nom non disponible';
});

const getFamilleName = computed(() => (varieteId: string) => {
  if (!varieteId) return 'Variété inconnue';
  const variete = varietes.value[varieteId];
  if (!variete) return 'Chargement...';
  const familleId = variete.Famille;
  if (!familleId) return 'Pas de famille';
  const famille = familles.value[familleId];
  if (!famille) return 'Chargement...';
  return famille.Famille || 'Nom non disponible';
});

const getPoidsParSachet = computed(() => (varieteId: string) => {
  if (!varieteId) return 'Variété inconnue';
  const variete = varietes.value[varieteId];
  if (!variete) return 'Chargement...';
  return variete['Poids_par_sachet'];
});

const getDescription = computed(() => (varieteId: string) => {
  if (!varieteId) return 'Variété inconnue';
  const variete = varietes.value[varieteId];
  if (!variete) return 'Chargement...';
  return variete['Description'];
});

const getProducteurLogo = computed(() => (producteurId: string): string => {
  if (!producteurId) return '/logo.png';
  const producteur = producteurs.value[producteurId];
  if (!producteur?.logo_pour_sachet) return '/logo.png';
  
  return `${directusUrl}/assets/${producteur.logo_pour_sachet}`;
});

const getEspeceName = computed(() => (varieteId: string) => {
  if (!varieteId) return 'Espèce inconnue';
  const variete = varietes.value[varieteId];
  if (!variete) return 'Chargement...';
  const especeId = variete.Espece;
  if (!especeId) return "Pas d'espèce";
  const espece = especes.value[especeId];
  if (!espece) return 'Chargement...';
  return espece.Espece || 'Nom non disponible';
});

// Actions
const closeWindow = () => {
  if (window.opener) {
    window.close();
  } else {
    router.push('/sachets');
  }
};

const handlePrint = async () => {
  const printElement = printableBagRef.value?.printContent;
  if (!printElement) {
    console.error('Element to print not found');
    return;
  }

  try {
    // Import dynamique côté client uniquement
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf')
    ]);

    const canvas = await html2canvas(printElement, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      imageTimeout: 15000,
      logging: false,
    });

    const imgData = canvas.toDataURL('image/jpeg', 1.0);
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [84, 145], // Format correspondant au composant
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    // Ajouter l'image avec les dimensions exactes de la page
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`sachet-${route.query.bagId}.pdf`);
  } catch (error) {
    console.error('Print failed:', error);
    alert("Une erreur est survenue lors de l'impression");
  }
};

// Load data on mount
onMounted(async () => {
  const bagId = route.query.bagId;
  console.log('🚀 Chargement du sachet:', bagId);
  
  if (!bagId) {
    console.error('❌ Pas de bagId');
    closeWindow();
    return;
  }

  try {
    console.log('📡 Récupération du lot...');
    const result = await getItems({
      collection: 'Lots',
      params: {
        filter: { id: { _eq: bagId } },
        limit: 1,
        fields: ['id', 'date_test', 'selection_de_la_variete', 'producteur', 'annee_lot', 'TG'],
      },
    });

    console.log('📦 Résultat:', result);

    if (result && Array.isArray(result) && result[0]) {
      const bag = result[0];
      console.log('✅ Lot trouvé:', bag);
      
      console.log('📡 Chargement des données liées...');
      await Promise.all([
        fetchDonneesSachet(),
        bag.producteur ? fetchProducteur(bag.producteur) : Promise.resolve(),
        bag.selection_de_la_variete ? fetchVariete(bag.selection_de_la_variete) : Promise.resolve(),
      ]);

      // Merge with bas_sachet_essai
      foundBag.value = {
        ...bag,
        bas_sachet_essai: donneesSachet.value?.bas_sachet_essai
      };
      console.log('✅ Tout chargé, foundBag défini');
    } else {
      console.error('❌ Lot not found, result:', result);
    }
  } catch (error) {
    console.error('❌ Error loading bag:', error);
  } finally {
    isLoading.value = false;
    console.log('🏁 Chargement terminé, isLoading:', isLoading.value);
  }
});
</script>

<style scoped>
.print-page {
  min-height: 100vh;
  background: #f5f5f5;
}

.toolbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  background: #2c3e50;
  color: white;
  padding: 1rem 1.5rem;
  z-index: 1000;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 3px solid #3498db;
}

.toolbar-title {
  font-size: 1.1rem;
  font-weight: 600;
  margin: 0;
}

.toolbar-buttons {
  display: flex;
  gap: 0.75rem;
}

.preview-container {
  padding-top: 80px;
  padding-bottom: 20px;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: calc(100vh - 80px);
}

.loading-container, .error-container {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  gap: 1rem;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.btn {
  padding: 0.75rem 1.5rem;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s;
}

.btn-primary {
  background: #3498db;
  color: white;
}

.btn-primary:hover {
  background: #2980b9;
}

.btn-secondary {
  background: #95a5a6;
  color: white;
}

.btn-secondary:hover {
  background: #7f8c8d;
}

@media print {
  .toolbar {
    display: none !important;
  }
  
  .preview-container {
    padding-top: 0;
  }
}
</style>
