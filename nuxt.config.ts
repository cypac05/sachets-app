// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },
  ssr: false, // Désactiver SSR pour éviter les problèmes d'hydratation avec localStorage
  modules: ['nuxt-directus', '@nuxtjs/tailwindcss'],
  directus: {
    autoFetch: false,
    autoRefresh: false,
  },
  runtimeConfig: {
    public: { directus: { url: 'https://gdm.farmingsoul.org' } },
  },
  app: {
    head: {
      link: [
        {
          rel: 'stylesheet',
          href: 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
        },
      ],
    },
  },
});
