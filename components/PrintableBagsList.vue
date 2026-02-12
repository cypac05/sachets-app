<template>
  <div class="min-h-screen bg-amber-50 p-8">
    <h2
      class="relative mb-10 text-center text-3xl font-semibold text-gray-800 after:absolute after:bottom-[-10px] after:left-1/2 after:h-1 after:w-16 after:-translate-x-1/2 after:rounded after:bg-orange-400 print:mb-8 print:text-2xl"
    >
      Liste des sachets à imprimer
    </h2>

    <!-- Filtres - toujours affichés en premier -->
    <div class="mb-8 print:hidden">
      <div class="bg-white rounded-xl shadow-md p-6">
        <h3 class="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
          </svg>
          Filtres
        </h3>
        
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <!-- Filtre par producteur -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Producteur
            </label>
            <select 
              v-model="selectedProducteur"
              :disabled="isLoadingProducteurs"
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
            >
              <option value="">
                {{ isLoadingProducteurs ? 'Chargement...' : 'Tous les producteurs' }}
              </option>
              <option 
                v-for="producteur in uniqueProducteurs" 
                :key="producteur.id" 
                :value="producteur.id"
              >
                {{ producteur.name }}
              </option>
            </select>
          </div>

          <!-- Filtre par taux de germination minimum -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Taux de germination minimum: {{ minGerminationRate }}%
            </label>
            <input 
              v-model.number="minGerminationRate"
              type="range"
              min="0"
              max="100"
              step="5"
              class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
            />
            <div class="flex justify-between text-xs text-gray-500 mt-1">
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>

          <!-- Compteur de résultats -->
          <div class="flex items-end">
            <div class="w-full px-4 py-2 bg-orange-50 rounded-lg border border-orange-200">
              <div class="text-sm text-gray-600">Résultats</div>
              <div class="text-2xl font-bold text-orange-600">
                {{ filteredLots.length }}
              </div>
              <div class="text-xs text-gray-500">
                sur {{ lots.length }} sachets
              </div>
            </div>
          </div>
        </div>

        <!-- Boutons d'action -->
        <div class="mt-4 flex justify-between items-center">
          <button
            @click="resetFilters"
            class="px-4 py-2 text-sm text-gray-600 hover:text-orange-600 transition-colors flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Réinitialiser les filtres
          </button>
          
          <button
            v-if="!dataLoaded"
            @click="loadFilteredData"
            :disabled="filteredLots.length === 0"
            class="px-6 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed font-medium flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Charger les données ({{ filteredLots.length }} sachets)
          </button>
          
          <div v-else-if="filtersChanged">
            <button
              @click="loadFilteredData"
              :disabled="filteredLots.length === 0"
              class="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed font-medium flex items-center gap-2 animate-pulse"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Appliquer les nouveaux filtres ({{ filteredLots.length }} sachets)
            </button>
          </div>
          
          <div v-else class="text-sm text-gray-500 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {{ filteredLotsData.length }} sachet(s) chargé(s)
          </div>
        </div>
      </div>
    </div>

    <!-- Message d'attente -->
    <div
      v-if="!dataLoaded"
      class="flex flex-col items-center justify-center gap-6 p-12 text-center text-gray-600"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
      </svg>
      <div>
        <p class="text-lg font-medium text-gray-800">Sélectionnez vos filtres</p>
        <p class="text-sm text-gray-500 mt-2">Puis cliquez sur "Charger les données" pour afficher les sachets</p>
      </div>
    </div>

    <!-- État de chargement -->
    <div
      v-else-if="isLoading || !isAllDataLoaded"
      class="flex flex-col items-center justify-center gap-6 p-12 text-lg text-gray-800"
    >
      <div
        class="h-12 w-12 animate-spin rounded-full border-4 border-amber-50 border-t-orange-400"
      ></div>
      <div class="text-center">
        <p class="text-gray-800 font-medium">Chargement des données...</p>
        <div class="mt-4 text-sm text-gray-600 space-y-1">
          <p>✓ Variétés : {{ Object.keys(varietes).length }} / {{ uniqueVarieteIds.length }}</p>
          <p>✓ Producteurs : {{ Object.keys(producteurs).length }} / {{ uniqueProducteurIds.length }}</p>
          <p>✓ Familles : {{ Object.keys(familles).length }} chargées</p>
        </div>
        <div class="mt-4 w-64 bg-gray-200 rounded-full h-2 mx-auto">
          <div 
            class="bg-orange-400 h-2 rounded-full transition-all duration-300"
            :style="{ width: `${loadingProgress}%` }"
          ></div>
        </div>
        <p class="mt-2 text-xs text-gray-500">{{ Math.round(loadingProgress) }}%</p>
      </div>
    </div>

    <!-- Erreur -->
    <div
      v-else-if="fetchError"
      class="mx-auto max-w-2xl rounded-2xl bg-red-50 p-6 text-center text-red-600 shadow-sm"
    >
      Une erreur est survenue: {{ fetchError }}
    </div>

    <!-- Grille des sachets -->
    <template v-else>
      <div class="grid grid-cols-1 gap-8 p-4 md:grid-cols-2 lg:grid-cols-3"
    >
      <div
        v-for="bag in filteredLots"
        :key="bag.id"
        class="group relative overflow-hidden rounded-2xl bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
      >
        <button
          @click="handlePrint(bag.id)"
          class="absolute right-4 top-4 z-10 flex items-center gap-1 rounded-lg bg-white/90 px-3 py-2 text-sm text-gray-700 shadow-sm transition-all hover:bg-white hover:text-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 print:hidden"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
            />
          </svg>
          Imprimer
        </button>

        <div class="relative bg-gray-800 p-6 text-white">
          <h3 class="text-xl font-semibold leading-snug">
            {{ getVarieteName(bag.selection_de_la_variete) }}
          </h3>
          <span
            class="mt-3 inline-block rounded-full bg-white/10 px-3 py-1 text-sm text-white/90"
          >
            Lot n° {{ bag.id }}
          </span>
        </div>

        <div class="p-6">
          <div class="mb-6 rounded-xl bg-gray-50 p-5">
            <h4
              class="mb-4 flex items-center gap-2 text-lg font-semibold text-orange-500"
            >
              Informations variété
            </h4>
            <div class="space-y-3">
              <div
                class="flex items-center justify-between border-b border-dashed border-gray-200 pb-2"
              >
                <span class="text-gray-600">Famille :</span>
                <span
                  class="rounded-lg bg-white px-3 py-1 font-medium text-gray-800 shadow-sm"
                >
                  {{
                    familles[getFamilleId(bag.selection_de_la_variete)]?.Famille
                  }}
                </span>
              </div>
              <div
                class="flex items-center justify-between border-b border-dashed border-gray-200 pb-2"
              >
                <span class="text-gray-600">Poids par sachet :</span>
                <span
                  class="rounded-lg bg-white px-3 py-1 font-medium text-gray-800 shadow-sm"
                >
                  {{
                    getPoidsParSachet(bag.selection_de_la_variete.toString())
                  }}
                  g
                </span>
              </div>
            </div>
          </div>

          <div class="mb-6 rounded-xl bg-gray-50 p-5">
            <h4 class="mb-4 text-lg font-semibold text-orange-500">
              Informations lot
            </h4>
            <div class="space-y-3">
              <div
                class="flex items-center justify-between border-b border-dashed border-gray-200 pb-2"
              >
                <span class="text-gray-600">Année de récolte :</span>
                <span
                  class="rounded-lg bg-white px-3 py-1 font-medium text-gray-800 shadow-sm"
                >
                  {{ bag.annee_lot || 'Non spécifiée' }}
                </span>
              </div>
              <div
                class="flex items-center justify-between border-b border-dashed border-gray-200 pb-2"
              >
                <span class="text-gray-600">Date de test :</span>
                <span
                  class="rounded-lg bg-white px-3 py-1 font-medium text-gray-800 shadow-sm"
                >
                  {{ bag.date_test || 'Non testé' }}
                </span>
              </div>
              <div v-if="bag.TG" class="flex items-center justify-between pb-2">
                <span class="text-gray-600">Taux de germination :</span>
                <span
                  class="rounded-lg bg-white px-3 py-1 font-medium text-gray-800 shadow-sm"
                >
                  {{ bag.TG }}%
                </span>
              </div>
            </div>
          </div>

          <div v-if="bag.producteur" class="mb-6 rounded-xl bg-gray-50 p-5">
            <h4 class="mb-4 text-lg font-semibold text-orange-500">
              Producteur
            </h4>
            <div class="space-y-3">
              <div
                class="flex items-center justify-between border-b border-dashed border-gray-200 pb-2"
              >
                <span class="text-gray-600">Nom :</span>
                <span
                  class="rounded-lg bg-white px-3 py-1 font-medium text-gray-800 shadow-sm"
                >
                  {{ getProducteurName(bag.producteur) }}
                </span>
              </div>
              <div
                v-if="getProducteurCertification(bag.producteur)"
                class="flex items-center justify-between pb-2"
              >
                <span class="text-gray-600">Certification :</span>
                <span
                  class="rounded-lg bg-white px-3 py-1 font-medium text-gray-800 shadow-sm"
                >
                  {{ getProducteurCertification(bag.producteur) }}
                </span>
              </div>
            </div>
          </div>

          <div
            v-if="getDescription(bag.selection_de_la_variete)"
            class="rounded-xl bg-orange-50 p-5"
          >
            <h4 class="mb-3 text-lg font-semibold text-orange-500">
              Description
            </h4>
            <p class="text-gray-800 leading-relaxed">
              {{ getDescription(bag.selection_de_la_variete) }}
            </p>
          </div>
        </div>
      </div>
    </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick, onMounted } from 'vue';

const props = defineProps({
  lots: {
    type: Array as PropType<any[]>,
    required: true,
  },
});

const { getItems } = useDirectusItems();
const { getUsers } = useDirectusUsers();

const isLoading = ref(false);
const fetchError = ref<string | null>(null);
const dataLoaded = ref(false);
const filtersChanged = ref(false);

// Filtres
const selectedProducteur = ref<string>('');
const minGerminationRate = ref<number>(0);
const lastAppliedFilters = ref<{ producteur: string, tg: number }>({ producteur: '', tg: 0 });

const producteurs = ref<Record<string, any>>({});
const pendingProducteurs = ref(new Set<string>());
const varietes = ref<Record<string, any>>({});
const pendingVarietes = ref(new Set<string>());
const allProducteurs = ref<any[]>([]);

const users = ref<Record<string, any>>({});
const filteredLotsData = ref<any[]>([]);
const isLoadingProducteurs = ref(true);
const pendingUsers = ref(new Set<string>());

const familles = ref<Record<string, any>>({});

// Computed pour obtenir les IDs uniques des lots filtrés chargés
const uniqueVarieteIds = computed(() => {
  if (!dataLoaded.value || !filteredLotsData.value) return [];
  return [...new Set(filteredLotsData.value.map(bag => bag.selection_de_la_variete).filter(Boolean))];
});

const uniqueProducteurIds = computed(() => {
  if (!dataLoaded.value || !filteredLotsData.value) return [];
  return [...new Set(filteredLotsData.value.map(bag => bag.producteur).filter(Boolean))];
});

// Progression du chargement
const loadingProgress = computed(() => {
  const totalVarietes = uniqueVarieteIds.value.length;
  const totalProducteurs = uniqueProducteurIds.value.length;
  const totalItems = totalVarietes + totalProducteurs;
  
  if (totalItems === 0) return 100;
  
  const loadedVarietes = uniqueVarieteIds.value.filter(id => varietes.value[id]).length;
  const loadedProducteurs = uniqueProducteurIds.value.filter(id => {
    const prod = producteurs.value[id];
    return prod && prod.producteur && users.value[prod.producteur];
  }).length;
  
  return ((loadedVarietes + loadedProducteurs) / totalItems) * 100;
});

// Liste des producteurs pour le filtre (chargés au démarrage)
const uniqueProducteurs = computed(() => {
  return allProducteurs.value
    .filter(prod => prod.producteur) // Filtre les producteurs qui ont un user associé
    .map(prod => {
      const user = users.value[prod.producteur];
      const name = user 
        ? `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Sans nom'
        : `Producteur ${prod.id}`;
      return {
        id: prod.id,
        name: name
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
});

// Filtrage des lots (utilise filteredLotsData après chargement)
const filteredLots = computed(() => {
  if (dataLoaded.value) {
    return filteredLotsData.value;
  }
  // Avant chargement, filtre juste pour le compteur
  if (!props.lots) return [];
  
  return props.lots.filter(bag => {
    // Filtre par producteur
    if (selectedProducteur.value && bag.producteur !== selectedProducteur.value) {
      return false;
    }
    
    // Filtre par taux de germination
    if (bag.TG !== null && bag.TG !== undefined) {
      if (bag.TG < minGerminationRate.value) {
        return false;
      }
    } else if (minGerminationRate.value > 0) {
      return false;
    }
    
    return true;
  });
});

// Fonction pour réinitialiser les filtres
const resetFilters = () => {
  selectedProducteur.value = '';
  minGerminationRate.value = 0;
  filtersChanged.value = false;
  dataLoaded.value = false;
  filteredLotsData.value = [];
};

// Watch sur les filtres pour détecter les changements
watch([selectedProducteur, minGerminationRate], () => {
  if (dataLoaded.value) {
    // Si les données ont déjà été chargées, marquer que les filtres ont changé
    const currentFilters = {
      producteur: selectedProducteur.value,
      tg: minGerminationRate.value
    };
    
    filtersChanged.value = (
      currentFilters.producteur !== lastAppliedFilters.value.producteur ||
      currentFilters.tg !== lastAppliedFilters.value.tg
    );
  }
});

// Fonction pour charger les données filtrées
const loadFilteredData = async () => {
  isLoading.value = true;
  dataLoaded.value = true;
  filtersChanged.value = false;
  
  // Sauvegarder les filtres appliqués
  lastAppliedFilters.value = {
    producteur: selectedProducteur.value,
    tg: minGerminationRate.value
  };
  
  try {
    // Construire le filtre pour Directus
    const filter: any = {
      lot_msp: { _eq: true }
    };
    
    // Filtre par producteur
    if (selectedProducteur.value) {
      filter.producteur = { _eq: selectedProducteur.value };
    }
    
    // Filtre par taux de germination
    if (minGerminationRate.value > 0) {
      filter.TG = { _gte: minGerminationRate.value };
    }
    
    // Charger les lots filtrés depuis Directus
    const result = await getItems({
      collection: 'Lots',
      params: {
        filter,
        fields: [
          'id',
          'date_test',
          'selection_de_la_variete',
          'producteur',
          'annee_lot',
          'TG',
          'date_test',
        ],
      },
    });
    
    filteredLotsData.value = Array.isArray(result) ? result : [];
    
    // Charger les données des variétés pour ces lots
    for (const bag of filteredLotsData.value) {
      if (bag.producteur && !producteurs.value[bag.producteur]) {
        await fetchProducteur(bag.producteur);
      }
      if (
        bag.selection_de_la_variete &&
        !varietes.value[bag.selection_de_la_variete]
      ) {
        await fetchVariete(bag.selection_de_la_variete);
      }
    }
  } catch (error) {
    console.error('Error loading filtered data:', error);
    fetchError.value =
      'Une erreur est survenue lors du chargement des données';
  } finally {
    isLoading.value = false;
  }
};

const fetchUser = async (userId: string) => {
  if (pendingUsers.value.has(userId)) return;

  pendingUsers.value.add(userId);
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
  } finally {
    pendingUsers.value.delete(userId);
  }
};

const fetchProducteur = async (producteurId: string) => {
  if (pendingProducteurs.value.has(producteurId)) return;

  pendingProducteurs.value.add(producteurId);
  try {
    const result = await getItems({
      collection: 'Producteurs',
      params: {
        filter: { id: { _eq: producteurId } },
        limit: 1,
      },
    });

    if (result && Array.isArray(result)) {
      producteurs.value[producteurId] = result[0];
      if (result[0]?.producteur) {
        await fetchUser(result[0].producteur);
      }
    }
  } catch (error) {
    console.error('Error fetching producteur:', error);
  } finally {
    pendingProducteurs.value.delete(producteurId);
  }
};

const fetchFamille = async (familleId: string) => {
  if (!familleId) return;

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

const fetchVariete = async (varieteId: string) => {
  if (pendingVarietes.value.has(varieteId)) return;

  pendingVarietes.value.add(varieteId);

  try {
    const result = await getItems({
      collection: 'Variete',
      params: {
        filter: { id: { _eq: varieteId } },
        limit: 1,
        fields: ['id', 'Nom', 'Famille', 'Poids_par_sachet', 'Description'],
      },
    });

    if (result && Array.isArray(result) && result[0]) {
      varietes.value[varieteId] = result[0];
      // Fetch famille data if available
      if (result[0].Famille) {
        await fetchFamille(result[0].Famille);
      }
    } else {
      console.warn(`No variete found for ID: ${varieteId}`);
    }
  } catch (error) {
    console.error('Error fetching variete:', error);
  } finally {
    pendingVarietes.value.delete(varieteId);
  }
};

// Charger tous les producteurs au démarrage
const loadAllProducteurs = async () => {
  isLoadingProducteurs.value = true;
  try {
    const result = await getItems({
      collection: 'Producteurs',
      params: {
        fields: ['id', 'producteur'],
        limit: -1, // Charger tous les producteurs
      },
    });
    
    if (result && Array.isArray(result)) {
      allProducteurs.value = result;
      
      // Charger les infos des utilisateurs pour chaque producteur
      for (const prod of result) {
        if (prod.producteur && !users.value[prod.producteur]) {
          await fetchUser(prod.producteur);
        }
      }
    }
  } catch (error) {
    console.error('Error loading producteurs:', error);
  } finally {
    isLoadingProducteurs.value = false;
  }
};

// Charger les producteurs au montage du composant
onMounted(() => {
  loadAllProducteurs();
});

watch(
  () => props.lots,
  async (newLots) => {
    if (!newLots || !dataLoaded.value) return;

    try {
      for (const bag of filteredLots.value) {
        if (bag.producteur && !producteurs.value[bag.producteur]) {
          await fetchProducteur(bag.producteur);
        }
        if (
          bag.selection_de_la_variete &&
          !varietes.value[bag.selection_de_la_variete]
        ) {
          await fetchVariete(bag.selection_de_la_variete);
        }
      }
    } catch (error) {
      console.error('Error in watch:', error);
      fetchError.value =
        'Une erreur est survenue lors du chargement des données';
    }
  },
  { immediate: false }
);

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

const getFamilleId = computed(() => (varieteId: string) => {
  if (!varieteId) return 'Variété inconnue';

  const variete = varietes.value[varieteId];
  if (!variete) return 'Chargement...';

  return variete.Famille;
});
const getFamilleName = computed(() => (varieteId: string) => {
  if (!varieteId) return 'Variété inconnue';

  const variete = varietes.value[varieteId];
  console.log('Variété:', variete);
  if (!variete) return 'Chargement...';

  const familleId = variete.Famille;
  console.log('FamilleId:', familleId);
  if (!familleId) return 'Pas de famille';

  const famille = familles.value[familleId];
  console.log('Famille:', famille);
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

const isAllDataLoaded = computed(() => {
  if (!dataLoaded.value || !filteredLotsData.value || filteredLotsData.value.length === 0) return false;

  const allProducteursLoaded = filteredLotsData.value.every((bag) => {
    if (!bag.producteur) return true;
    const producteur = producteurs.value[bag.producteur];
    if (!producteur?.producteur) return false;
    return !!users.value[producteur.producteur];
  });

  const allVarietesAndFamillesLoaded = filteredLotsData.value.every((bag) => {
    if (!bag.selection_de_la_variete) return true;
    const variete = varietes.value[bag.selection_de_la_variete];
    if (!variete) return false;
    if (variete.Famille) {
      return !!familles.value[variete.Famille];
    }
    return true;
  });

  return allProducteursLoaded && allVarietesAndFamillesLoaded;
});

const handlePrint = async (bagId: number) => {
  if (!isAllDataLoaded.value) {
    alert(
      "Veuillez attendre que toutes les données soient chargées avant d'imprimer"
    );
    return;
  }

  // Ouvrir la page d'impression dans une nouvelle fenêtre
  window.open(`/print?bagId=${bagId}`, '_blank', 'width=900,height=800');
};
</script>
