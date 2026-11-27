import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [{name:'local-development-csp',apply:'serve',transformIndexHtml(html){return html.replace("script-src 'self' 'wasm-unsafe-eval'", "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'").replace("connect-src 'self' https://world.openfoodfacts.org", "connect-src 'self' ws: https://world.openfoodfacts.org");}},react(), VitePWA({
    registerType: 'prompt', includeAssets: ['icons/*.png', 'images/*'],
    manifest: {name:'Monster Collection',short_name:'Collection',description:'Твоя личная коллекция Monster. Только на твоём устройстве.',lang:'ru',theme_color:'#10110f',background_color:'#10110f',display:'standalone',start_url:'.',scope:'.',icons:[{src:'icons/icon-192.png',sizes:'192x192',type:'image/png'},{src:'icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'icons/maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]},
    workbox: {globPatterns:['**/*.{js,css,html,svg,png,jpg,webp,woff2,json,wasm,gz}'], maximumFileSizeToCacheInBytes: 16000000, clientsClaim:true, cleanupOutdatedCaches:true, navigateFallback:'index.html',globIgnores:['**/tesseract-core.wasm*','**/tesseract-core-simd.wasm*']}
  })], build: {chunkSizeWarningLimit:700}
});
