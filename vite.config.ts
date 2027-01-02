import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { blogPages } from './build/blogPages.ts'

// https://vite.dev/config/
export default defineConfig({
  // blogPages: each blog post's own page for link previews, and the sitemap.
  plugins: [react(), blogPages()],
})
