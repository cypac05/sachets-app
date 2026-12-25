<template>
  <div class="min-h-screen bg-white p-4">
    <div class="mx-auto max-w-6xl border border-gray-300">
      <!-- En-tête -->
      <header class="border-b border-gray-300 bg-gray-50 p-3 text-center">
        <h1 class="mb-2 text-xl font-semibold text-gray-800">{{ config?.title }}</h1>
        <div class="flex flex-wrap items-center justify-center gap-2">
          <button
            v-for="code in config?.languages || []"
            :key="code"
            @click="lang = code"
            class="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm hover:bg-gray-100"
            :class="{ 'bg-emerald-700 text-white hover:bg-emerald-700': lang === code }"
          >
            {{ code === 'el' ? 'GR' : code.toUpperCase() }}
          </button>
          <select
            v-if="producerOptions.length"
            v-model="producerChoice"
            class="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm"
          >
            <option value="*">{{ labels[lang].allProducers }}</option>
            <option v-for="p in producerOptions" :key="p.key" :value="p.key">{{ p.name }}</option>
          </select>
        </div>
        <p class="mt-2 text-xs text-gray-500">{{ visibleRows.length }} {{ labels[lang].count }}</p>
      </header>

      <!-- Tableau -->
      <div class="overflow-auto">
        <table class="w-full min-w-[950px] border-collapse text-sm">
          <thead>
            <tr>
              <th
                v-for="key in keys"
                :key="key"
                @click="sortBy(key)"
                class="sticky top-0 cursor-pointer whitespace-nowrap border border-gray-200 bg-gray-100 px-2 py-2 text-left"
              >
                {{ labels[lang][key] }}
                <span v-if="sort.key === key">{{ sort.direction === 1 ? '▲' : '▼' }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="error">
              <td :colspan="keys.length" class="p-4 text-center text-red-600">{{ error }}</td>
            </tr>
            <tr v-else-if="isLoading">
              <td :colspan="keys.length" class="p-4 text-center text-gray-500">Loading catalogue…</td>
            </tr>
            <tr v-else-if="!visibleRows.length">
              <td :colspan="keys.length" class="p-4 text-center text-gray-500">{{ labels[lang].noResults }}</td>
            </tr>
            <tr
              v-for="row in visibleRows"
              :key="row.__id"
              :style="rowColor(row) ? { backgroundColor: rowColor(row) } : {}"
            >
              <td v-for="key in keys" :key="key" class="border border-gray-200 px-2 py-1.5 align-middle">
                <img
                  v-if="key === 'photo' && row.__photoUrl"
                  :src="row.__photoUrl"
                  class="h-20 w-20 rounded border border-gray-400 object-cover"
                  loading="lazy"
                />
                <template v-else>{{ displayValue(row, key) }}</template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { catalogues } from '../../config/catalogues';

const route = useRoute();
const slug = route.params.membre as string;
const config = catalogues[slug];

const keys = ['id', 'doi', 'cat', 'fam', 'sp', 'var', 'desc', 'grower', 'farm', 'year', 'photo'] as const;

const labels: Record<string, any> = {
  el: { id: 'Α/Α', doi: 'DOI', cat: 'Κατηγορία', fam: 'Οικογένεια', sp: 'Είδος', var: 'Ποικιλία', desc: 'Περιγραφή', grower: 'Παραγωγός', farm: 'Φάρμα', year: 'Έτος', photo: 'Φωτο', allProducers: 'Όλοι οι παραγωγοί', count: 'accessions', noResults: 'Δεν βρέθηκαν αποτελέσματα.' },
  en: { id: 'ID', doi: 'DOI', cat: 'Category', fam: 'Family', sp: 'Species', var: 'Variety', desc: 'Description', grower: 'Grower', farm: 'Farm', year: 'Year', photo: 'Photo', allProducers: 'All producers', count: 'accessions', noResults: 'No results.' },
};

const lang = ref(config?.defaultLanguage || 'en');
const allRows = ref<any[]>([]);
const isLoading = ref(true);
const error = ref<string | null>(null);
const producerChoice = ref('*');
const sort = ref<{ key: string, direction: number }>({ key: 'id', direction: 1 });

if (!config) {
  error.value = `Catalogue inconnu : ${slug}`;
  isLoading.value = false;
}

// Lecture d'un chemin "a.b.c" dans un objet, comme getPath du générateur
function getPath(obj: any, path: string | undefined): any {
  if (!path) return null;
  let value = obj;
  for (const part of path.split('.')) {
    if (Array.isArray(value)) value = value[0];
    if (value == null || typeof value !== 'object') return null;
    value = value[part];
  }
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function text(value: any): string {
  if (value == null || value === '') return '—';
  if (typeof value === 'object') return value.title || value.name || value.filename_download || value.id || '—';
  return String(value);
}

function scalar(value: any): string {
  if (value && typeof value === 'object') return value.id || value.uuid || value.filename_disk || '';
  return value == null ? '' : String(value);
}

function isOnline(value: any): boolean {
  const values = Array.isArray(value) ? value : [value];
  return values.some(item => item === true || item === 1 || ['true', 'yes', '1', 'on'].includes(String(item).trim().toLowerCase()));
}

function displayValue(row: any, key: string): string {
  const m = config!.map;
  if (key === 'id') return text(getPath(row, m.id));
  if (key === 'doi') return text(getPath(row, m.doi));
  if (key === 'cat') return text(getPath(row, lang.value === 'en' ? m.categoryEnglish : m.categoryGreek) || getPath(row, lang.value === 'en' ? m.categoryGreek : m.categoryEnglish));
  if (key === 'fam') return text(getPath(row, lang.value === 'en' ? m.familyEnglish : m.familyGreek) || getPath(row, lang.value === 'en' ? m.familyGreek : m.familyEnglish));
  if (key === 'sp') return text(getPath(row, lang.value === 'en' ? m.speciesEnglish : m.speciesGreek) || getPath(row, lang.value === 'en' ? m.speciesGreek : m.speciesEnglish));
  if (key === 'var') return text(getPath(row, m.variety));
  if (key === 'desc') return text(getPath(row, m.description));
  if (key === 'grower') return text(getPath(row, m.grower));
  if (key === 'farm') return text(getPath(row, m.farm));
  if (key === 'year') return text(getPath(row, m.year));
  return '';
}

function rowColor(row: any): string {
  if (!config!.categoryColors) return '';
  const raw = text(getPath(row, config!.map.categoryColor));
  return /^#[0-9a-f]{3,8}$/i.test(raw) ? raw : '';
}

const producerOptions = computed(() => {
  const unique = new Map<string, string>();
  for (const row of allRows.value) {
    const key = scalar(getPath(row, config?.map.grower));
    const name = text(getPath(row, config?.map.grower));
    if (key && name !== '—' && !unique.has(key)) unique.set(key, name);
  }
  return [...unique.entries()]
    .map(([key, name]) => ({ key, name }))
    .sort((a, b) => a.name.localeCompare(b.name, lang.value));
});

const visibleRows = computed(() => {
  let rows = allRows.value;
  if (producerChoice.value !== '*') {
    rows = rows.filter(row => scalar(getPath(row, config?.map.grower)) === producerChoice.value);
  }
  return [...rows].sort((a, b) =>
    displayValue(a, sort.value.key).localeCompare(displayValue(b, sort.value.key), lang.value, { numeric: true }) * sort.value.direction
  );
});

function sortBy(key: string) {
  if (sort.value.key === key) sort.value.direction *= -1;
  else sort.value = { key, direction: 1 };
}

onMounted(async () => {
  if (!config) return;
  try {
    const result: any = await $fetch(`/api/catalogue/${slug}`);
    const rows: any[] = Array.isArray(result?.rows) ? result.rows : [];
    for (const row of rows) {
      const photoId = scalar(getPath(row, config.map.photo));
      row.__id = scalar(getPath(row, config.map.id));
      row.__photoUrl = photoId ? `/api/assets/${slug}/${encodeURIComponent(photoId)}` : null;
    }
    allRows.value = rows;
  } catch (e: any) {
    error.value = `Catalogue load failed: ${e.message}`;
  } finally {
    isLoading.value = false;
  }
});
</script>