import { copyFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function githubPagesFallback() {
  return {
    name: 'github-pages-fallback',
    closeBundle() {
      copyFileSync('dist/index.html', 'dist/404.html')
    },
  }
}

export default defineConfig({
  plugins: [react(), githubPagesFallback()],
  base: '/Fall2026-CS499-Project/',
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
