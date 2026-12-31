<template>
  <main class="mx-auto max-w-6xl p-4 text-slate-800">
    <NuxtLink to="/" class="text-emerald-700">← Accueil</NuxtLink>
    <h1 class="my-4 text-3xl font-bold">Gestion des catalogues</h1>
    <p v-if="adminError" class="text-red-700">Impossible de vérifier vos droits.</p>
    <p v-else-if="!admin?.admin" class="text-red-700">Accès réservé aux responsables.</p>
    <template v-else>
      <p class="mb-4">Les catalogues GDM, Volos et Rodopis restent gérés séparément.</p>
      <section class="rounded border p-4">
        <h2 class="text-xl font-semibold">Choisir un catalogue</h2>
        <p v-if="listError" class="text-red-700">Impossible de charger les catalogues.</p>
        <template v-else>
          <label class="block my-3">Catalogue
            <select v-model="selectedSlug" class="field">
              <option value="">Choisir un catalogue</option>
              <option v-for="item in allCatalogues" :key="item.slug" :value="item.slug">{{ item.title }}</option>
            </select>
          </label>
          <div v-if="selectedCatalogue" class="my-3 flex flex-wrap items-center gap-3">
            <NuxtLink :to="`/catalogue/${selectedCatalogue.slug}`" class="rounded border px-3 py-1 text-emerald-700">Consulter</NuxtLink>
            <template v-if="selectedEditable">
              <button type="button" :disabled="busy" class="rounded border px-3 py-1" @click="edit(selectedEditable)">Modifier</button>
              <button type="button" :disabled="busy" class="rounded border px-3 py-1 text-red-700" @click="remove(selectedEditable)">Supprimer</button>
            </template>
            <span v-else class="text-sm">Ce catalogue est géré séparément.</span>
          </div>
        </template>
        <button type="button" class="mt-3 rounded bg-emerald-700 px-3 py-2 text-white" @click="reset">Nouveau catalogue</button>
      </section>

      <form class="mt-4 space-y-4" @submit.prevent="save">
        <section class="space-y-4 rounded border bg-emerald-50 p-4">
        <h2 class="text-xl font-semibold">{{ editing ? 'Modifier le catalogue' : 'Créer un catalogue' }}</h2>
        <div class="grid gap-3 md:grid-cols-2">
          <label>Titre<input v-model.trim="form.title" class="field" required></label>
          <label>Identifiant dans l’adresse<input v-model.trim="form.slug" class="field" :disabled="editing" required pattern="[a-z0-9]+(-[a-z0-9]+)*"><small>Lettres minuscules, chiffres et tirets.</small></label>
          <label>Adresse HTTPS Directus<input v-model.trim="form.api" class="field" type="url" required></label>
          <label>Collection<input v-model.trim="form.collection" class="field" required></label>
          <label class="md:col-span-2">Jeton Directus<input v-model="form.token" class="field" type="password" autocomplete="off"><small>{{ editing ? 'Laisser vide pour conserver le jeton enregistré. Saisir un nouveau jeton pour le remplacer.' : 'Facultatif si Directus est public ; il ne sera pas réaffiché.' }}</small></label>
        </div>
        <button type="button" :disabled="busy" class="rounded border px-3 py-2 disabled:opacity-50" @click="loadSample">{{ loadingSample ? 'Chargement en cours…' : 'Charger un échantillon Directus' }}</button>
        <p class="text-sm">Pour charger un échantillon privé lors d’une modification, ressaisissez le jeton ou importez un JSON.</p>
        <p v-if="sampleMessage" role="status" aria-live="polite" :class="sampleError ? 'text-red-700' : 'text-emerald-700'">{{ sampleMessage }}</p>
        <label class="block">Ou coller un échantillon JSON<textarea v-model="jsonInput" class="field" rows="3" placeholder='{"data": [...]}'></textarea></label>
        <button type="button" class="rounded border px-3 py-2" @click="loadJson">Analyser le JSON</button>
        <label class="block">Ou importer un fichier JSON<input class="field" type="file" accept=".json,application/json" @change="loadFile"></label>
        <p v-if="sample.length">{{ sample.length }} lignes chargées. Vérifiez les correspondances proposées.</p>
        </section>

        <section class="space-y-4 rounded border bg-sky-50 p-4">
        <h2 class="text-xl font-semibold">Correspondance des champs</h2>
        <p class="text-sm">Choisir les champs détectés ou saisir un chemin Directus, par exemple variété.nom.</p>
        <div class="grid gap-3 md:grid-cols-2">
          <label v-for="definition in definitions" :key="definition.key">{{ definition.label }}
            <input v-model.trim="form.map[definition.key]" class="field" list="available-paths" :required="definition.key === 'id' || definition.key === 'variety'">
          </label>
        </div>
        <datalist id="available-paths"><option v-for="path in paths" :key="path" :value="path" /></datalist>
        </section>

        <section class="space-y-4 rounded border bg-amber-50 p-4">
        <h2 class="text-xl font-semibold">Options du catalogue</h2>
        <div class="flex flex-wrap gap-4">
          <label><input v-model="form.onlyOnline" type="checkbox"> Uniquement les lots visibles en ligne</label>
          <label><input v-model="form.excludeArchived" type="checkbox"> Exclure les lots archivés</label>
          <label><input v-model="form.categoryColors" type="checkbox"> Couleurs des catégories</label>
          <label><input v-model="form.producerFilter" type="checkbox"> Filtre producteur-rice</label>
          <label><input v-model="form.singleProducer" type="checkbox"> Un·e seul·e producteur-rice</label>
        </div>
        <div class="grid gap-3 md:grid-cols-2">
          <label v-if="form.onlyOnline">Valeur « visible en ligne »<input v-model="form.onlineValue" class="field"></label>
          <div v-if="form.singleProducer">
            <label>Producteur-rice
              <select v-model="form.producerValue" class="field" required>
                <option value="" disabled>Choisir dans la liste</option>
                <option v-for="name in producerOptions" :key="name" :value="name">{{ name }}</option>
              </select>
            </label>
            <small role="status">{{ producerStatus }}</small>
          </div>
          <label>Langue initiale<select v-model="form.defaultLanguage" class="field"><option value="el">Grec</option><option value="en">Anglais</option></select></label>
          <div><p>Langues affichées</p><label><input v-model="form.languages" type="checkbox" value="el"> Grec</label> <label><input v-model="form.languages" type="checkbox" value="en"> Anglais</label></div>
        </div>
        </section>

        <section v-if="sample.length" class="overflow-auto rounded border p-4">
          <h2 class="text-xl font-semibold">Aperçu de l’échantillon brut</h2>
          <table class="text-sm"><thead><tr><th v-for="definition in mapped" :key="definition.key" class="border p-2">{{ definition.label }}</th></tr></thead>
            <tbody>
              <tr v-for="(row, index) in sample.slice(0, 10)" :key="index">
                <td v-for="definition in mapped" :key="definition.key" class="border p-2">
                  <template v-if="definition.key === 'photo' && photoId(row)">
                    <img v-if="thumbnails[photoId(row)]" :src="thumbnails[photoId(row)]" alt="Miniature" class="h-20 w-20 max-w-none object-cover">
                    <span v-else>{{ thumbnails[photoId(row)] === '' ? 'Image inaccessible' : 'Chargement…' }}</span>
                  </template>
                  <template v-else>{{ preview(row, form.map[definition.key]) }}</template>
                </td>
              </tr>
            </tbody>
          </table>
          <p class="text-sm">Cet aperçu est brut : les filtres sont appliqués au catalogue enregistré.</p>
        </section>
        <p v-if="message" role="status" :class="error ? 'text-red-700' : 'text-emerald-700'">{{ message }}</p>
        <button type="submit" :disabled="busy" class="rounded bg-emerald-700 px-4 py-2 text-white">Enregistrer</button>
      </form>
    </template>
  </main>
</template>

<script setup lang="ts">
import { catalogues as fixedCatalogues, type CatalogueConfig } from '../../config/catalogues';

type MappingKey = 'id' | 'doi' | 'categoryGreek' | 'categoryEnglish' | 'familyGreek' | 'familyEnglish' | 'speciesGreek' | 'speciesEnglish' | 'variety' | 'description' | 'grower' | 'growerFirstName' | 'farm' | 'year' | 'photo' | 'archived' | 'online' | 'categoryColor';
type Form = Omit<CatalogueConfig, 'map' | 'onlineField'> & { map: Record<MappingKey, string>; token: string; excludeArchived: boolean; producerFilter: boolean; singleProducer: boolean; producerValue: string };
const definitions: { key: MappingKey; label: string; hints: string[] }[] = [
  { key: 'id', label: 'Identifiant accession', hints: ['id_accession', 'accession_id', 'id'] },
  { key: 'doi', label: 'DOI', hints: ['zenodo_doi', 'doi'] },
  { key: 'categoryGreek', label: 'Catégorie grec', hints: ['category_greek'] },
  { key: 'categoryEnglish', label: 'Catégorie anglais', hints: ['category_english'] },
  { key: 'familyGreek', label: 'Famille grec', hints: ['family_greek'] },
  { key: 'familyEnglish', label: 'Famille anglais', hints: ['family_english'] },
  { key: 'speciesGreek', label: 'Espèce grec', hints: ['species_greek'] },
  { key: 'speciesEnglish', label: 'Espèce anglais', hints: ['species_english'] },
  { key: 'variety', label: 'Nom de variété', hints: ['var_name', 'variety_name'] },
  { key: 'description', label: 'Description', hints: ['var_description', 'description'] },
  { key: 'grower', label: 'Producteur-rice (nom)', hints: ['act_surname', 'nom_producteur', 'producer_name', 'grower_name'] },
  { key: 'growerFirstName', label: 'Prénom producteur-rice', hints: ['act_first_name', 'act_firstname', 'prenom_producteur', 'producer_first_name'] },
  { key: 'farm', label: 'Ferme / collectif', hints: ['act_farm_name', 'act_city', 'farm'] },
  { key: 'year', label: 'Année de récolte', hints: ['acc_year_of_harvest', 'year_of_harvest', 'harvest_year'] },
  { key: 'photo', label: 'Photo', hints: ['var_image_1', 'image', 'photo'] },
  { key: 'archived', label: 'Archivé', hints: ['archived', 'archived_flag'] },
  { key: 'online', label: 'Visible en ligne', hints: ['acc_viewable_online', 'viewable_online', 'published'] },
  { key: 'categoryColor', label: 'Couleur catégorie', hints: ['category_color', 'color_category'] },
];
function emptyForm(): Form {
  return { slug: '', title: '', api: '', collection: 'accessions', token: '', map: Object.fromEntries(definitions.map(d => [d.key, ''])) as Record<MappingKey, string>, languages: ['el', 'en'], defaultLanguage: 'en', onlyOnline: true, onlineValue: 'true', categoryColors: true, excludeArchived: false, producerFilter: true, singleProducer: false, producerValue: '' };
}
const { data: admin, error: adminError } = await useFetch<{ admin: boolean }>('/api/auth/admin');
const requestFetch = useRequestFetch();
const catalogues = ref<CatalogueConfig[]>([]);
const selectedSlug = ref('');
const allCatalogues = computed(() => [...Object.values(fixedCatalogues), ...catalogues.value]
  .sort((a, b) => a.title.localeCompare(b.title)));
const selectedCatalogue = computed(() => allCatalogues.value.find(item => item.slug === selectedSlug.value));
const selectedEditable = computed(() => catalogues.value.find(item => item.slug === selectedSlug.value));
const listError = ref(false);
const form = reactive<Form>(emptyForm());
const editing = ref(false);
const busy = ref(false);
const loadingSample = ref(false);
const sampleMessage = ref('');
const sampleError = ref(false);
const message = ref('');
const error = ref(false);
const sample = ref<Record<string, unknown>[]>([]);
const paths = ref<string[]>([]);
const jsonInput = ref('');
const mapped = computed(() => definitions.filter(d => form.map[d.key]));

async function reload() {
  try { catalogues.value = await requestFetch<CatalogueConfig[]>('/api/admin/catalogues'); listError.value = false; }
  catch { listError.value = true; }
}
if (admin.value?.admin) await reload();
function reset() {
  Object.assign(form, emptyForm());
  editing.value = false; sample.value = []; paths.value = []; jsonInput.value = ''; message.value = ''; sampleMessage.value = '';
}
function edit(item: CatalogueConfig) {
  reset();
  Object.assign(form, item, { map: { ...emptyForm().map, ...item.map }, token: '' });
  editing.value = true;
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}
function setSample(input: unknown) {
  const rows = Array.isArray(input) ? input : (input && typeof input === 'object' && 'data' in input ? input.data : null);
  if (!Array.isArray(rows) || !rows.length || rows.some(row => !row || typeof row !== 'object' || Array.isArray(row))) throw new Error('Le JSON doit contenir un tableau non vide d’objets.');
  sample.value = rows.slice(0, 100);
  const found = new Set<string>();
  const walk = (value: unknown, path = '', depth = 0) => {
    if (depth > 7) return;
    if (Array.isArray(value)) { if (value.length) walk(value[0], path, depth + 1); return; }
    if (value && typeof value === 'object') {
      if (path) found.add(path);
      for (const [key, child] of Object.entries(value)) walk(child, path ? `${path}.${key}` : key, depth + 1);
    } else if (path) found.add(path);
  };
  sample.value.slice(0, 30).forEach(row => walk(row));
  paths.value = [...found].sort();
  for (const def of definitions) {
    if (!form.map[def.key]) {
      const match = def.hints.map(hint => paths.value.find(path => path.split('.').at(-1)?.toLowerCase() === hint)).find(Boolean);
      if (match) form.map[def.key] = match;
    }
  }
}
function loadJson() {
  try { setSample(JSON.parse(jsonInput.value)); sampleMessage.value = 'Échantillon chargé.'; sampleError.value = false; }
  catch (e) { sampleMessage.value = e instanceof Error ? e.message : 'JSON invalide.'; sampleError.value = true; }
}
async function loadFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  try {
    if (file.size > 2 * 1024 * 1024) throw new Error('Fichier trop volumineux (2 Mo maximum).');
    jsonInput.value = await file.text();
    loadJson();
  } catch (e) { sampleMessage.value = e instanceof Error ? e.message : 'Lecture impossible.'; sampleError.value = true; }
}
async function loadSample() {
  busy.value = true; loadingSample.value = true; sampleMessage.value = 'Chargement de l’échantillon…'; sampleError.value = false;
  try {
    const data = await $fetch('/api/admin/catalogues/sample', { method: 'POST', body: { api: form.api, collection: form.collection, token: form.token } });
    setSample(data); sampleMessage.value = `Échantillon chargé : ${sample.value.length} lignes. Vérifiez les champs ci-dessous.`;
  } catch (e) {
    const data = e && typeof e === 'object' && 'data' in e ? e.data : undefined;
    const detail = data && typeof data === 'object' && 'statusMessage' in data && typeof data.statusMessage === 'string'
      ? data.statusMessage : e instanceof Error && !('data' in e) ? e.message : '';
    sampleMessage.value = `Chargement impossible.${detail ? ` ${detail}` : ' Vérifiez la connexion et les droits Directus.'}`;
    sampleError.value = true;
  } finally { loadingSample.value = false; busy.value = false; }
}
function pathValue(row: Record<string, unknown>, path: string): unknown {
  let value: unknown = row;
  for (const part of path.split('.')) {
    if (Array.isArray(value)) value = value[0];
    if (!value || typeof value !== 'object') return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}
function preview(row: Record<string, unknown>, path: string): string {
  const value = pathValue(row, path);
  const full = value == null ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (path !== form.map.description || full.length <= 60) return full;
  return `${full.slice(0, 60).replace(/\s+\S*$/, '')}...`;
}
const producers = ref<string[]>([]);
const producerStatus = ref('');
// Keep the saved name selectable even when the list cannot be loaded.
const producerOptions = computed(() => form.producerValue && !producers.value.includes(form.producerValue)
  ? [form.producerValue, ...producers.value] : producers.value);
let producerRun = 0;
let producerTimer: ReturnType<typeof setTimeout> | undefined;
watch(() => [form.singleProducer, form.map.grower, form.map.growerFirstName, form.api, form.collection, form.token], () => {
  clearTimeout(producerTimer);
  const run = ++producerRun;
  producers.value = [];
  producerStatus.value = '';
  if (!form.singleProducer) return;
  if (!form.map.grower || !form.api || !form.collection) {
    producerStatus.value = 'Renseignez d’abord la source Directus et le champ Producteur-rice.';
    return;
  }
  producerStatus.value = 'Chargement de la liste…';
  producerTimer = setTimeout(async () => {
    try {
      const names = await $fetch<string[]>('/api/admin/catalogues/producers', { method: 'POST', body: {
        api: form.api, collection: form.collection, token: form.token, path: form.map.grower,
        firstNamePath: form.map.growerFirstName, slug: editing.value ? form.slug : undefined,
      } });
      if (run !== producerRun) return;
      producers.value = names;
      // A name saved before the first name was mapped must be chosen again.
      if (names.length && !names.includes(form.producerValue)) form.producerValue = '';
      producerStatus.value = names.length ? `${names.length} nom(s) trouvé(s).` : 'Aucun nom trouvé : vérifiez le champ Producteur-rice.';
    } catch {
      if (run === producerRun) producerStatus.value = 'Liste indisponible : vérifiez le jeton et le champ Producteur-rice.';
    }
  }, 600);
});
onBeforeUnmount(() => clearTimeout(producerTimer));
function photoId(row: Record<string, unknown>): string {
  let value = pathValue(row, form.map.photo);
  if (Array.isArray(value)) value = value[0];
  if (value && typeof value === 'object') {
    const file = value as Record<string, unknown>;
    value = file.id || file.uuid || file.filename_disk;
  }
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}
// Object URL of each photo; an empty string marks a failed download.
const thumbnails = ref<Record<string, string>>({});
let thumbnailRun = 0;
function clearThumbnails() {
  thumbnailRun++;
  Object.values(thumbnails.value).forEach(url => url && URL.revokeObjectURL(url));
  thumbnails.value = {};
}
watch([sample, () => form.map.photo], async () => {
  clearThumbnails();
  if (!form.map.photo) return;
  const run = thumbnailRun;
  const { api, token } = form;
  for (const id of new Set(sample.value.slice(0, 10).map(photoId).filter(Boolean))) {
    let url = '';
    try {
      url = URL.createObjectURL(await $fetch<Blob>('/api/admin/catalogues/thumbnail', { method: 'POST', body: { api, token, id }, responseType: 'blob' }));
    } catch { /* shown as inaccessible */ }
    if (run !== thumbnailRun) { if (url) URL.revokeObjectURL(url); return; }
    thumbnails.value[id] = url;
  }
});
onBeforeUnmount(clearThumbnails);
async function save() {
  busy.value = true; message.value = '';
  try {
    const body = { ...form, token: editing.value && !form.token ? undefined : form.token };
    if (editing.value) await $fetch(`/api/admin/catalogues/${encodeURIComponent(form.slug)}`, { method: 'PUT', body });
    else await $fetch('/api/admin/catalogues', { method: 'POST', body });
    const title = form.title;
    reset(); message.value = `Catalogue « ${title} » enregistré.`; error.value = false;
    await reload();
  } catch (e) { message.value = e instanceof Error ? e.message : 'Enregistrement impossible.'; error.value = true; }
  finally { busy.value = false; }
}
async function remove(item: CatalogueConfig) {
  if (!window.confirm(`Supprimer le catalogue « ${item.title} » et son jeton ?`)) return;
  busy.value = true;
  try {
    await $fetch(`/api/admin/catalogues/${encodeURIComponent(item.slug)}`, { method: 'DELETE' });
    if (editing.value && form.slug === item.slug) reset();
    if (selectedSlug.value === item.slug) selectedSlug.value = '';
    message.value = 'Catalogue supprimé.'; error.value = false;
    await reload();
  } catch (e) { message.value = e instanceof Error ? e.message : 'Suppression impossible.'; error.value = true; }
  finally { busy.value = false; }
}
</script>

<style scoped>
.field { display: block; width: 100%; margin-top: .25rem; padding: .5rem; border: 1px solid #cbd5e1; border-radius: .375rem; background: #fff; }
small { display: block; color: #64748b; }
</style>
