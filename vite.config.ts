import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Any request to a URL starting with /api will be proxied
      '/api': {
        target: 'http://127.0.0.1:8080', // The Godot server's address
        changeOrigin: true, // Recommended for virtual hosts
      },
    }
  }
})