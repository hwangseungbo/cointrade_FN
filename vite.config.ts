import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

// Deployed to GitHub Pages at https://hwangseungbo.github.io/cointrade_FN/
// so all asset URLs must be prefixed with the repo name.
export default defineConfig({
  base: '/cointrade_FN/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
