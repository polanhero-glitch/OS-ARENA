import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// PWA online-first: o service worker precacheia apenas o shell da aplicação.
// Nenhum dado ou foto é armazenado em cache (docs/07 e docs/09).
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      // Os ícones já entram pelo globPatterns; evita entradas duplicadas no precache.
      includeManifestIcons: false,
      manifest: {
        name: 'OS ARENA — Ordens de serviço',
        id: '/',
        short_name: 'OS ARENA',
        description: 'Abertura, distribuição por setor e execução de ordens de serviço da manutenção.',
        lang: 'pt-BR',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#E8ECEF',
        theme_color: '#0B6E4F',
        categories: ['productivity', 'business'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Só o shell estático. O subconjunto vietnamita da fonte não é usado em pt-BR.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['**/*vietnamese*'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [],
      },
    }),
  ],
})
