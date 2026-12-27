import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

// The CSP is injected only for production builds: the dev server needs inline scripts for HMR.
const cspPlugin = () => ({
  name: 'aether-csp',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      injectTo: 'head-prepend',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
    },
  ],
});

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  test: {
    environment: 'jsdom',
    setupFiles: ['fake-indexeddb/auto'],
    include: ['tests/unit/**/*.test.js'],
    maxWorkers: 2,
    testTimeout: 10000,
    hookTimeout: 10000,
  },
  build: { modulePreload: { polyfill: false }, target: ['es2020', 'safari14', 'chrome87'] },
  plugins: [
    react(),
    cspPlugin(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      injectManifest: {
        globPatterns: ['**/*.{html,js,css,svg,png,webmanifest}'],
        globIgnores: ['404.html'],
      },
      manifest: {
        id: './',
        name: 'Aether Vox: 1974 Field Unit',
        short_name: 'Aether Vox',
        description:
          'A pretend 1970s ghost-hunting kit: EMF meter, tape recorder, Spirit Box, case files and The Hunt. Works offline.',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait', // the meter invites waving the phone about: the screen must not turn with it
        background_color: '#120c08',
        theme_color: '#120c08',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
    }),
  ],
});
