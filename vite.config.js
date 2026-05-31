import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist'
  },
  server: {
    proxy: {
      '/api/v1': {
        target: 'https://lendit_backend.regulacion.cc',
        changeOrigin: true,
        secure: true
      }
    },
    allowedHosts: [
      'localhost',
      'lendit.regulacion.cc'
    ]
  }
})
