/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Backend address for the dev proxy. Override if the API runs on another port: $env:API_URL="http://localhost:4000"
const apiUrl = process.env.API_URL ?? 'http://localhost:3000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // In dev, forward /api calls to the Express backend so we don't need CORS.
  server: { proxy: { '/api': apiUrl } },
  test: { environment: 'jsdom', setupFiles: './src/test-setup.ts', globals: true },
})
