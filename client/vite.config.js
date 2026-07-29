import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site under /<repo>/, so the asset base needs
// that prefix there. Vercel (and local dev) serve from /. Vercel sets
// VERCEL=1 in its build env. The base can be overridden at build time via
// VITE_BASE (the Pages workflow sets it to the repo path automatically).
const isVercel = process.env.VERCEL === '1';
let base = process.env.VITE_BASE || (isVercel ? '/' : '/Campus-Guard/');
// Vite requires the base to start and end with '/'.
if (!base.startsWith('/')) base = `/${base}`;
if (!base.endsWith('/')) base = `${base}/`;

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    port: 5173,
    // Proxy /api requests to the backend so we don't hit CORS in dev
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
