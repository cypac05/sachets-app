// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },
  modules: ['nuxt-directus', '@nuxtjs/tailwindcss'],
  runtimeConfig: {
    public: { directus: { url: process.env.NUXT_PUBLIC_DIRECTUS_URL || 'https://gdm.farmingsoul.org' }, },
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
  // Configuration pour permettre l'intégration iframe
  ssr: true,
  nitro: {
    routeRules: {
      '/embedded/**': { 
        headers: { 
          'X-Frame-Options': 'SAMEORIGIN',
          'Content-Security-Policy': "frame-ancestors 'self' https://gdm.farmingsoul.org"
        } 
      }
    }
  },
  vite: {
    optimizeDeps: {
      include: ['jspdf', 'html2canvas'],
    },
  },
});
