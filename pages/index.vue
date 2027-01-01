<template>
  <main class="min-h-screen bg-gradient-to-b from-green-50 to-white">
    <!-- Hero Section -->
    <section class="relative overflow-hidden py-20">
      <!-- Background Patterns -->
      <div class="absolute inset-0 z-0">
        <div
          class="absolute top-0 -left-4 w-72 h-72 bg-green-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob"
        ></div>
        <div
          class="absolute top-0 -right-4 w-72 h-72 bg-lime-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-2000"
        ></div>
        <div
          class="absolute -bottom-8 left-20 w-72 h-72 bg-emerald-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-4000"
        ></div>
      </div>

      <!-- Content -->
      <div class="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center mb-14">
          <h1 class="text-4xl sm:text-6xl font-bold text-gray-900 tracking-tight mb-6">
            <span class="block">Les outils de</span>
            <span class="block text-green-600">Seed Routes</span>
          </h1>
          <p class="max-w-2xl mx-auto text-xl text-gray-600">
            Les outils de Seed Routes, au même endroit.
          </p>
        </div>

        <!-- Outils -->
        <div class="grid gap-6 md:grid-cols-2">
          <!-- Impression des sachets -->
          <NuxtLink
            to="/sachets"
            class="group p-6 bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-200 border border-gray-100 hover:-translate-y-1"
          >
            <div class="text-4xl mb-4">🖨️</div>
            <h2 class="text-lg font-bold text-gray-800 group-hover:text-green-700">
              Impression des sachets
            </h2>
            <p class="text-sm text-gray-500 mt-2">
              Lots à imprimer, filtres, aperçu et PDF.
            </p>
          </NuxtLink>

          <NuxtLink
            v-if="admin?.admin"
            to="/admin/catalogues"
            class="group p-6 bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-200 border border-gray-100 hover:-translate-y-1"
          >
            <div class="text-4xl mb-4">🧩</div>
            <h2 class="text-lg font-bold text-gray-800 group-hover:text-green-700">Gestion des catalogues</h2>
            <p class="text-sm text-gray-500 mt-2">Consulter, créer et gérer les catalogues.</p>
          </NuxtLink>
          <NuxtLink
            v-if="admin?.admin"
            to="/admin/sachets"
            class="group p-6 bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-200 border border-gray-100 hover:-translate-y-1"
          >
            <div class="text-4xl mb-4">📐</div>
            <h2 class="text-lg font-bold text-gray-800 group-hover:text-green-700">Modèles de sachets</h2>
            <p class="text-sm text-gray-500 mt-2">Créer et enregistrer des mises en page.</p>
          </NuxtLink>
          <p v-if="adminError" class="text-red-700">Impossible de vérifier vos droits de responsable.</p>
        </div>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
const { data: admin, error: adminError } = await useFetch<{ admin: boolean }>('/api/auth/admin');
</script>

<style>
/* Animation classes */
@keyframes blob {
  0% {
    transform: translate(0px, 0px) scale(1);
  }
  33% {
    transform: translate(30px, -50px) scale(1.1);
  }
  66% {
    transform: translate(-20px, 20px) scale(0.9);
  }
  100% {
    transform: translate(0px, 0px) scale(1);
  }
}

.animate-blob {
  animation: blob 7s infinite;
}

.animation-delay-2000 {
  animation-delay: 2s;
}

.animation-delay-4000 {
  animation-delay: 4s;
}
</style>