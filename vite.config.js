import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';
export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['icons/logo-rimtrack.png', 'images/banner-rimtrack.jpg'],
            manifest: false,
            workbox: {
                // Force le nouveau SW à s'activer et contrôler les onglets ouverts
                skipWaiting: true,
                clientsClaim: true,
                cleanupOutdatedCaches: true,
                // Pré-cache uniquement les assets essentiels
                globPatterns: ['**/*.{js,css,html,ico,png,jpg,svg}'],
                // Exclut les gros GeoJSON du pré-cache (seront mis en cache à la demande)
                globIgnores: ['**/data/**'],
                // Autorise des fichiers jusqu'à 6 Mo (sécurité pour les images/JS)
                maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
                runtimeCaching: [
                    {
                        urlPattern: /\/data\/.*\.geojson$/,
                        handler: 'CacheFirst',
                        options: {
                            cacheName: 'rimtrack-geo',
                            expiration: { maxAgeSeconds: 60 * 60 * 24 * 30, maxEntries: 50 }
                        }
                    },
                    {
                        urlPattern: /\/api\/.*/,
                        handler: 'NetworkFirst',
                        options: {
                            cacheName: 'rimtrack-api',
                            networkTimeoutSeconds: 5
                        }
                    }
                ]
            }
        })
    ],
    resolve: {
        alias: { '@': path.resolve(__dirname, './src') }
    },
    server: {
        proxy: { '/api': 'http://localhost:4000' }
    }
});
