import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

// Builds web/preview: the public pages on sample data. Not part of the live site.
export default defineConfig({
  root: 'web/preview',
  base: './',
  publicDir: '../public',
  plugins: [vue(), tailwindcss()],
  build: { outDir: '../../dist-preview', emptyOutDir: true },
})
