<template>
  <ClientOnly>
    <div class="min-h-screen bg-gray-50">
      <!-- Content Section -->
      <div class="mx-auto">
      <!-- Loading State -->
      <div
        v-if="pending"
        class="flex items-center justify-center p-12 bg-white rounded-lg shadow-md"
      >
        <div class="flex items-center gap-3">
          <!-- <ArrowPathIcon class="w-6 h-6 text-gray-600 animate-spin" /> -->
          <div class="w-6 h-6 border-2 border-gray-600 border-t-transparent rounded-full animate-spin"></div>
          <span class="text-gray-600">Chargement des données...</span>
        </div>
      </div>

      <!-- Error State -->
      <div
        v-else-if="error"
        class="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-center gap-2"
      >
        <!-- <ExclamationTriangleIcon class="w-5 h-5" /> -->
        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
        </svg>
        Une erreur est survenue: {{ error }}
      </div>

      <!-- Content -->
      <div v-else class="bg-white rounded-lg shadow-md">
        <PrintableBagsList :lots="lots" />
      </div>
    </div>
  </div>
  </ClientOnly>
</template>

<script setup lang="ts">
import PrintableBagsList from '~/components/PrintableBagsList.vue';
import { useDirectusItems } from '#imports';

// Ajout du middleware d'authentification
// Auth with token support pour connexion transparente depuis Directus
definePageMeta({
  middleware: ['auth-with-token'],
  ssr: false
});

const { getItems } = useDirectusItems();

const {
  data: lots,
  pending,
  error,
} = await useAsyncData('lots', () =>
  getItems({
    collection: 'Lots',
    params: {
      filter: {
        _and: [
          {
            lot_msp: {
              _eq: true,
            },
          },
          {
            TG: {
              _gte: 80,
            },
          },
        ],
      },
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
  })
);



const { logout } = useDirectusAuth();
const onSubmit = async () => {
  logout();
};
</script>