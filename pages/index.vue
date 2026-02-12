<template>
  <main class="min-h-screen bg-gradient-to-b from-green-50 to-white">
    <!-- Hero Section -->
    <section class="relative overflow-hidden h-screen">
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
      <div
        class="relative h-full flex items-center justify-center z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16 sm:pt-24 sm:pb-20"
      >
        <div class="text-center">
          <h1
            class="text-4xl sm:text-6xl font-bold text-gray-900 tracking-tight mb-8"
          >
            <span class="block">Gestion des Sachets</span>
            <span class="block text-green-600">Graines des Montagnes</span>
          </h1>
          <p class="max-w-2xl mx-auto text-xl text-gray-600 mb-10">
            Simplifiez la gestion de vos sachets de semences avec notre solution
            intuitive et écologique.
          </p>
          <div class="flex justify-center gap-4">
            <NuxtLink
              to="/login"
              class="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-lg text-white bg-green-600 hover:bg-green-700 transition-all duration-200 transform hover:scale-105 hover:shadow-lg"
            >
              <i class="fas fa-sign-in-alt mr-2"></i>
              Connexion
            </NuxtLink>
            <a
              href="https://www.grainedesmontagnes.org/"
              target="_blank"
              class="inline-flex items-center px-6 py-3 border border-green-600 text-base font-medium rounded-lg text-green-600 hover:bg-green-50 transition-all duration-200 transform hover:scale-105"
            >
              <i class="fas fa-external-link-alt mr-2"></i>
              En savoir plus
            </a>
          </div>
        </div>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
// No additional logic needed for now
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
