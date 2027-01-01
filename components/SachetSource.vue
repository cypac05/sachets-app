<template>
  <section class="space-y-3 rounded border bg-amber-50 p-4">
    <h2 class="text-xl font-semibold">Données Directus</h2>
    <p v-if="listError" class="text-red-700">Impossible de charger les connexions.</p>
    <label v-else class="block">Connexion enregistrée
      <select :value="editingId" class="field" :disabled="busy" @change="select">
        <option value="">Nouvelle connexion</option>
        <option v-for="item in sources" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select>
    </label>
    <form class="grid gap-3 md:grid-cols-2" @submit.prevent="scan">
      <label>Nom de la connexion<input v-model="form.name" class="field" maxlength="100"></label>
      <label>Adresse HTTPS Directus<input v-model.trim="form.api" class="field" type="url" required></label>
      <label>Table des lots à scanner<input v-model.trim="form.collection" class="field" required></label>
      <label>Jeton Directus
        <input v-model="token" class="field" type="password" autocomplete="off">
        <small>{{ hasSavedToken ? 'Laisser vide pour utiliser le jeton enregistré.' : 'Il ne sera plus affiché après enregistrement.' }}</small>
      </label>
      <div class="flex flex-wrap gap-2 md:col-span-2">
        <button type="submit" :disabled="busy" class="rounded bg-emerald-700 px-4 py-2 text-white">Scanner la table</button>
        <button type="button" :disabled="busy" class="rounded border bg-white px-3 py-2" @click="save">Enregistrer la connexion</button>
        <button v-if="editingId" type="button" :disabled="busy" class="rounded border bg-white px-3 py-2 text-red-700" @click="remove">Supprimer la connexion</button>
      </div>
    </form>
    <p v-if="message" role="status" :class="error ? 'text-red-700' : 'text-emerald-700'">{{ message }}</p>

    <template v-if="rows.length">
      <label class="block">Lot affiché dans l’aperçu
        <select v-model.number="selected" class="field">
          <option v-for="(row, index) in rows" :key="index" :value="index">{{ lotLabel(row, index) }}</option>
        </select>
      </label>
      <h3 class="font-semibold">Correspondance des champs</h3>
      <div class="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        <div v-for="field in sachetFields" :key="field.key" class="rounded border bg-white p-2">
          <label class="block text-sm font-semibold">{{ field.label }} <code v-if="field.key !== 'logo' && field.key !== 'producteur_prenom'">{{ '{' + field.key + '}' }}</code>
            <select v-model="form.map[field.key]" class="field font-normal">
              <option :value="undefined">Non utilisé</option>
              <option v-if="form.map[field.key] && !paths.includes(form.map[field.key]!)" :value="form.map[field.key]">{{ form.map[field.key] }}</option>
              <option v-for="path in paths" :key="path" :value="path">{{ path }}</option>
            </select>
          </label>
          <p class="break-words text-sm">{{ status(field.key) }}</p>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { fieldPaths, fileId, guessPath, lotData, pathValue, sachetFields, type SachetSource, type StoredSachetSource } from '../config/sachetSources';

// undefined tant qu'aucun lot réel n'est chargé.
const emit = defineEmits<{ lot: [{ data: Record<string, string>; logo: string } | undefined] }>();

const emptyForm = (): SachetSource => ({ name: '', api: '', collection: '', map: {} });
const requestFetch = useRequestFetch();
const sources = ref<StoredSachetSource[]>([]);
const listError = ref(false);
const form = ref<SachetSource>(emptyForm());
const token = ref('');
const editingId = ref('');
const rows = ref<Record<string, unknown>[]>([]);
const paths = ref<string[]>([]);
const selected = ref(0);
const busy = ref(false);
const message = ref('');
const error = ref(false);

const saved = computed(() => sources.value.find(item => item.id === editingId.value));
const hasSavedToken = computed(() => !!saved.value?.hasToken && saved.value.api === form.value.api.replace(/\/+$/, ''));
const connection = () => ({ id: editingId.value, api: form.value.api, collection: form.value.collection, token: token.value });

async function reload() {
  try { sources.value = await requestFetch<StoredSachetSource[]>('/api/admin/sachet-sources'); listError.value = false; }
  catch { listError.value = true; }
}
await reload();

function report(text: string, failed = false) { message.value = text; error.value = failed; }
function reason(e: unknown, fallback: string): string {
  return (e as { data?: { statusMessage?: string } })?.data?.statusMessage || fallback;
}

// Des données scannées ne restent pas affichées pour une autre source.
watch(() => [form.value.api, form.value.collection, token.value], () => { rows.value = []; paths.value = []; });

async function select(event: Event) {
  const found = sources.value.find(item => item.id === (event.target as HTMLSelectElement).value);
  editingId.value = found?.id || '';
  token.value = '';
  form.value = found ? { name: found.name, api: found.api, collection: found.collection, map: { ...found.map } } : emptyForm();
  rows.value = []; paths.value = []; report('');
  if (found) { await nextTick(); await scan(); }
}

async function scan() {
  busy.value = true; report('Lecture de la table…');
  rows.value = [];
  try {
    const result = await $fetch<Record<string, unknown>[]>('/api/admin/sachet-sources/scan', { method: 'POST', body: connection() });
    paths.value = fieldPaths(result);
    if (!Object.keys(form.value.map).length) {
      for (const field of sachetFields) {
        const path = guessPath(paths.value, field.hints);
        if (path) form.value.map[field.key] = path;
      }
    }
    selected.value = 0;
    rows.value = result;
    report(result.length ? `${result.length} lot(s) lus. Vérifiez les correspondances.` : 'La table ne contient aucune ligne lisible.', !result.length);
  } catch (e) {
    report(`Lecture impossible. ${reason(e, '')} Vérifiez le nom de la table, le jeton et ses droits de lecture.`, true);
  } finally { busy.value = false; }
}

function lotLabel(row: Record<string, unknown>, index: number): string {
  const data = lotData(row, form.value.map);
  return [data.lot, data.variete].filter(Boolean).join(' – ') || `Ligne ${index + 1}`;
}

const row = computed(() => rows.value[selected.value]);
const logoFile = computed(() => row.value && form.value.map.logo ? fileId(pathValue(row.value, form.value.map.logo)) : '');
const logo = ref('');
const logoFailed = ref(false);
let logoRun = 0;
function clearLogo() {
  logoRun++;
  if (logo.value) URL.revokeObjectURL(logo.value);
  logo.value = ''; logoFailed.value = false;
}
watch(logoFile, async (file) => {
  clearLogo();
  if (!file) return;
  const run = logoRun;
  try {
    const blob = await $fetch<Blob>('/api/admin/sachet-sources/image', { method: 'POST', body: { ...connection(), file }, responseType: 'blob' });
    if (run === logoRun) logo.value = URL.createObjectURL(blob);
  } catch { if (run === logoRun) logoFailed.value = true; }
});
onBeforeUnmount(clearLogo);

watch([row, () => form.value.map, logo], () => {
  emit('lot', row.value ? { data: lotData(row.value, form.value.map), logo: logo.value } : undefined);
}, { deep: true });

function status(key: string): string {
  const path = form.value.map[key];
  if (!path) return '— non utilisé';
  if (!paths.value.includes(path)) return '❌ introuvable ou non autorisé';
  if (key === 'logo') {
    if (!logoFile.value) return '⚠️ pas de logo pour ce lot';
    if (logoFailed.value) return '❌ image inaccessible (droits sur directus_files ?) ou format non pris en charge';
    return logo.value ? '✅ logo chargé' : 'Chargement du logo…';
  }
  const value = lotData(row.value!, { [key]: path });
  const shown = key === 'producteur' ? value.producteur : key === 'producteur_prenom' ? lotData(row.value!, { producteur: path }).producteur : value[key];
  if (!shown) return '⚠️ vide pour ce lot (ou ce n’est pas un texte)';
  if (['variete', 'espece', 'famille'].includes(key) && /^\d+$/.test(shown)) {
    return `⚠️ seulement le numéro ${shown} : choisissez le champ du nom, ou autorisez la table liée`;
  }
  return `✅ ${shown.length > 50 ? `${shown.slice(0, 50)}...` : shown}`;
}

async function save() {
  if (!form.value.name.trim()) return report('Donnez un nom à la connexion.', true);
  busy.value = true;
  try {
    const id = editingId.value;
    const result = await $fetch<StoredSachetSource>(id ? `/api/admin/sachet-sources/${id}` : '/api/admin/sachet-sources', {
      method: id ? 'PUT' : 'POST', body: { ...form.value, token: token.value },
    });
    await reload();
    editingId.value = result.id;
    // Le jeton est conservé par le serveur ; les lots affichés restent valables.
    const kept = rows.value, keptPaths = paths.value;
    token.value = '';
    await nextTick();
    rows.value = kept; paths.value = keptPaths;
    report(`Connexion « ${result.name} » enregistrée.`);
  } catch (e) { report(reason(e, 'Enregistrement impossible.'), true); }
  finally { busy.value = false; }
}

async function remove() {
  if (!window.confirm(`Supprimer la connexion « ${saved.value?.name} » et son jeton ?`)) return;
  busy.value = true;
  try {
    await $fetch(`/api/admin/sachet-sources/${editingId.value}`, { method: 'DELETE' });
    editingId.value = ''; token.value = ''; form.value = emptyForm(); rows.value = []; paths.value = [];
    await reload();
    report('Connexion supprimée.');
  } catch (e) { report(reason(e, 'Suppression impossible.'), true); }
  finally { busy.value = false; }
}
</script>

<style scoped>
.field { display: block; width: 100%; margin-top: .25rem; padding: .5rem; border: 1px solid #cbd5e1; border-radius: .375rem; background: #fff; }
small { display: block; color: #64748b; }
</style>
