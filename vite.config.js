import { defineConfig } from 'vite'

// base './' keeps every asset URL relative, so the build works from any
// GitHub Pages subfolder without knowing its name.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
})
