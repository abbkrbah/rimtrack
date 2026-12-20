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
                globPatterns: ['**/*.{js,css,html,ico,png,jpg,svg}'],
                maximumFileSizeToCacheInBytes: 6 * 1024 * 1024, // 6 Mo
                runtimeCaching: [
                    {
                        urlPattern: /\/data\/.*\.geojson$/,
                        handler: 'CacheFirst',
                        options: { cacheName: 'rimtrack-geo', expiration: { maxAgeSeconds: 60 * 60 * 24 * 30 } }
                    },
                    {
                        urlPattern: /\/api\/.*/,
                        handler: 'NetworkFirst',
                        options: { cacheName: 'rimtrack-api', networkTimeoutSeconds: 5 }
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
