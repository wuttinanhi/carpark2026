import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Keep readable output and sourcemaps so browser stack traces point to exact source lines.
    minify: false,
    sourcemap: true,
  },
  resolve: {
    // Force a single React/Emotion instance across hoisted monorepo dependencies
    // (mobile-app pins React 19.1 while admin-web uses 19.3, causing nested copies).
    dedupe: ['react', 'react-dom', '@emotion/react', '@emotion/styled'],
  }
})
