import { fileURLToPath, URL } from 'node:url'
import { VitePWA } from 'vite-plugin-pwa';

import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import basicSsl from '@vitejs/plugin-basic-ssl'

// https://vite.dev/config/
export default ({ mode }) => {
  // This line loads the variables from your .env.local file
  process.env = {...process.env, ...loadEnv(mode, process.cwd())};

  return defineConfig({
    plugins: [
      vue(),
      vueDevTools(),
      basicSsl(),
      VitePWA({
      registerType: 'autoUpdate',
      // Configure the manifest for the "Add to Home Screen" prompt
      manifest: {
        name: 'University Attendance System',
        short_name: 'Attendance',
        description: 'A web application for tracking student attendance.',
        theme_color: '#3730a3',
        icons: [
          {
            src: 'icons/unitar-favicon.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icons/unitar-favicon.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'icons/unitar-favicon.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          }
        ],
      },
      // Configure the service worker for offline caching
      strategies: 'injectManifest', // 1. Explicitly set the strategy
      srcDir: 'src',                 // 2. The directory where your sw.js is located
      filename: 'sw.js',               // 3. The name of your custom service worker file
    }),

    ],
    define: {
      'import.meta.env.VITE_VAPID_PUBLIC_KEY': JSON.stringify(process.env.VITE_VAPID_PUBLIC_KEY)
    },
    server: {
      proxy: {
        "/api": {
          // This now reads the URL from your .env.local file
          target: process.env.VITE_API_BASE_URL,
          changeOrigin: true,
          secure: false,
        },
        '/socket.io': {
          target: process.env.VITE_API_BASE_URL,
          ws: true, // This enables WebSocket proxying
        }
      }
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      },
    },
  })
}
