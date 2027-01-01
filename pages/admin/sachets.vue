<template>
  <main class="mx-auto max-w-6xl p-4 text-slate-800">
    <NuxtLink to="/" class="text-emerald-700">← Accueil</NuxtLink>
    <h1 class="my-4 text-3xl font-bold">Modèles de sachets</h1>
    <p v-if="adminError" class="text-red-700">Impossible de vérifier vos droits.</p>
    <p v-else-if="!admin?.admin" class="text-red-700">Accès réservé aux responsables.</p>
    <template v-else>
      <SachetSource class="mb-4" @lot="lot = $event" />

      <section class="rounded border p-4">
        <p v-if="listError" class="text-red-700">Impossible de charger les modèles.</p>
        <label v-else class="block">Modèle enregistré
          <select :value="editingId" class="field" :disabled="busy" @change="select">
            <option value="">Nouveau modèle</option>
            <option v-for="item in models" :key="item.id" :value="item.id">{{ item.name }}</option>
          </select>
        </label>
      </section>

      <div class="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <form class="space-y-4" @submit.prevent="save(false)">
          <section class="space-y-3 rounded border bg-emerald-50 p-4">
            <h2 class="text-xl font-semibold">Dimensions</h2>
            <label class="block">Nom du modèle<input v-model="form.name" class="field" required maxlength="100"></label>
            <div class="grid grid-cols-2 gap-3">
              <label>Largeur (mm)<input v-model.number="form.width" class="field" type="number" min="20" max="420" step="0.5" required></label>
              <label>Hauteur (mm)<input v-model.number="form.height" class="field" type="number" min="20" max="420" step="0.5" required></label>
              <label v-for="margin in margins" :key="margin.key">{{ margin.label }} (mm)
                <input v-model.number="form.margins[margin.key]" class="field" type="number" min="0" max="50" step="0.5" required>
              </label>
            </div>
          </section>

          <section class="space-y-3 rounded border bg-sky-50 p-4">
            <h2 class="text-xl font-semibold">Éléments du sachet</h2>
            <p class="text-sm">Repères remplacés par les informations du lot : <code v-for="key in keys" :key="key" class="mr-2 inline-block" v-text="'{' + key + '}'"></code></p>
            <p class="text-sm">Une ligne est masquée si l’une de ses informations manque.</p>
            <div v-for="(block, index) in form.blocks" :key="index" class="space-y-2 rounded border bg-white p-3">
              <div class="flex flex-wrap items-center gap-2">
                <label class="mr-auto font-semibold"><input v-model="block.visible" type="checkbox"> {{ block.type === 'image' ? 'Logo' : 'Texte' }} {{ index + 1 }}</label>
                <button type="button" class="rounded border px-2" :disabled="index === 0" aria-label="Monter" @click="move(index, -1)">↑</button>
                <button type="button" class="rounded border px-2" :disabled="index === form.blocks.length - 1" aria-label="Descendre" @click="move(index, 1)">↓</button>
                <button type="button" class="rounded border px-2 text-red-700" @click="form.blocks.splice(index, 1)">Retirer</button>
              </div>
              <template v-if="block.type === 'text'">
                <textarea v-model="block.text" class="field" rows="2" maxlength="1000" aria-label="Texte"></textarea>
                <div class="flex flex-wrap items-center gap-3 text-sm">
                  <label>Taille <input v-model.number="block.size" class="w-16 rounded border p-1" type="number" min="3" max="200" step="0.5" required></label>
                  <select v-model="block.align" class="rounded border p-1" aria-label="Alignement">
                    <option value="left">À gauche</option><option value="center">Centré</option><option value="right">À droite</option><option value="justify">Justifié</option>
                  </select>
                  <label><input v-model="block.bold" type="checkbox"> Gras</label>
                  <label><input v-model="block.italic" type="checkbox"> Italique</label>
                  <label><input v-model="block.uppercase" type="checkbox"> Majuscules</label>
                </div>
              </template>
              <div v-else class="space-y-2 text-sm">
                <select v-model="block.source" class="field" aria-label="Origine du logo">
                  <option value="producer">Logo du producteur-rice</option><option value="fixed">Logo fixe</option>
                </select>
                <label>Hauteur (mm) <input v-model.number="block.size" class="w-16 rounded border p-1" type="number" min="3" max="200" step="0.5" required></label>
                <label class="block">{{ block.source === 'producer' ? 'Image d’exemple, ou de remplacement' : 'Image' }} (PNG, JPEG ou WebP, 250 Ko maximum)
                  <input class="field" type="file" accept="image/png,image/jpeg,image/webp" @change="loadImage($event, block)">
                </label>
              </div>
              <label class="block text-sm"><input v-model="block.bottom" type="checkbox"> Placer en bas du sachet (avec les éléments suivants)</label>
            </div>
            <div class="flex flex-wrap gap-2">
              <button type="button" class="rounded border bg-white px-3 py-1" @click="form.blocks.push(textBlock())">Ajouter un texte</button>
              <button type="button" class="rounded border bg-white px-3 py-1" @click="form.blocks.push(imageBlock())">Ajouter un logo</button>
            </div>
          </section>

          <p v-if="message" role="status" :class="error ? 'text-red-700' : 'text-emerald-700'">{{ message }}</p>
          <div class="flex flex-wrap gap-2">
            <button type="submit" :disabled="busy" class="rounded bg-emerald-700 px-4 py-2 text-white">Enregistrer</button>
            <template v-if="editingId">
              <button type="button" :disabled="busy" class="rounded border px-3 py-2" @click="save(true)">Enregistrer comme copie</button>
              <button type="button" :disabled="busy" class="rounded border px-3 py-2 text-red-700" @click="remove">Supprimer</button>
            </template>
          </div>
        </form>

        <section class="rounded border bg-slate-100 p-4 lg:sticky lg:top-4 lg:max-h-screen lg:overflow-auto">
          <h2 class="mb-2 text-xl font-semibold">Aperçu ({{ lot ? 'lot Directus' : 'données d’exemple' }})</h2>
          <p v-if="overflow" role="alert" class="mb-2 text-red-700">Le contenu dépasse du sachet : réduisez des tailles de texte ou des éléments.</p>
          <div class="overflow-auto">
            <SachetPreview :model="form" :data="lot?.data || sachetExample" :logo="lot?.logo" class="mx-auto border" @overflow="overflow = $event" />
          </div>
          <button type="button" class="mt-3 rounded border bg-white px-3 py-2" @click="printTest">Imprimer un essai</button>
          <p class="text-sm">Dans la fenêtre d’impression : échelle 100 %, sans marges, sans en-têtes.</p>
        </section>
      </div>

      <ClientOnly>
        <Teleport to="body">
          <div class="sachet-print"><SachetPreview :model="form" :data="lot?.data || sachetExample" :logo="lot?.logo" /></div>
        </Teleport>
      </ClientOnly>
    </template>
  </main>
</template>

<script setup lang="ts">
import { defaultSachetModel, imageBlock, sachetExample, textBlock, type SachetBlock, type SachetModel, type StoredSachetModel } from '../../config/sachetModels';

const margins = [
  { key: 'top', label: 'Marge haute' }, { key: 'bottom', label: 'Marge basse' },
  { key: 'left', label: 'Marge gauche' }, { key: 'right', label: 'Marge droite' },
] as const;
const keys = Object.keys(sachetExample);

const { data: admin, error: adminError } = await useFetch<{ admin: boolean }>('/api/auth/admin');
const requestFetch = useRequestFetch();
const models = ref<StoredSachetModel[]>([]);
const listError = ref(false);
const form = ref<SachetModel>(defaultSachetModel());
const editingId = ref('');
const busy = ref(false);
const message = ref('');
const error = ref(false);
const overflow = ref(false);
const lot = ref<{ data: Record<string, string>; logo: string }>();

useHead({ style: [{ innerHTML: computed(() => `@page { size: ${Number(form.value.width)}mm ${Number(form.value.height)}mm; margin: 0; }`) }] });

async function reload() {
  try { models.value = await requestFetch<StoredSachetModel[]>('/api/admin/sachet-models'); listError.value = false; }
  catch { listError.value = true; }
}
if (admin.value?.admin) await reload();

function open(id: string) {
  const found = models.value.find(item => item.id === id);
  editingId.value = found?.id || '';
  if (found) {
    const { id: _, ...model } = found;
    form.value = JSON.parse(JSON.stringify(model));
  } else form.value = defaultSachetModel();
}
function select(event: Event) {
  message.value = '';
  open((event.target as HTMLSelectElement).value);
}
function move(index: number, step: number) {
  const blocks = form.value.blocks;
  blocks.splice(index + step, 0, ...blocks.splice(index, 1));
}
function fail(text: string) { message.value = text; error.value = true; }
function reason(e: unknown, fallback: string): string {
  return (e as { data?: { statusMessage?: string } })?.data?.statusMessage || fallback;
}
function loadImage(event: Event, block: SachetBlock) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 250 * 1024) {
    return fail('Image refusée : PNG, JPEG ou WebP de 250 Ko maximum.');
  }
  const reader = new FileReader();
  reader.onload = () => { block.src = String(reader.result); };
  reader.readAsDataURL(file);
}
async function save(copy: boolean) {
  busy.value = true; message.value = '';
  const id = copy ? '' : editingId.value;
  const name = copy ? `${form.value.name.slice(0, 90)} (copie)` : form.value.name;
  try {
    const saved = await $fetch<StoredSachetModel>(id ? `/api/admin/sachet-models/${id}` : '/api/admin/sachet-models', {
      method: id ? 'PUT' : 'POST', body: { ...form.value, name },
    });
    await reload();
    open(saved.id);
    message.value = `Modèle « ${saved.name} » enregistré.`; error.value = false;
  } catch (e) { fail(reason(e, 'Enregistrement impossible.')); }
  finally { busy.value = false; }
}
async function remove() {
  if (!window.confirm(`Supprimer le modèle « ${form.value.name} » ?`)) return;
  busy.value = true;
  try {
    await $fetch(`/api/admin/sachet-models/${editingId.value}`, { method: 'DELETE' });
    open('');
    message.value = 'Modèle supprimé.'; error.value = false;
    await reload();
  } catch (e) { fail(reason(e, 'Suppression impossible.')); }
  finally { busy.value = false; }
}
function printTest() { window.print(); }
</script>

<style scoped>
.field { display: block; width: 100%; margin-top: .25rem; padding: .5rem; border: 1px solid #cbd5e1; border-radius: .375rem; background: #fff; }
</style>

<style>
.sachet-print { display: none; }
@media print {
  body:has(> .sachet-print) { margin: 0; }
  body:has(> .sachet-print) > :not(.sachet-print) { display: none !important; }
  body > .sachet-print { display: block; }
}
</style>
