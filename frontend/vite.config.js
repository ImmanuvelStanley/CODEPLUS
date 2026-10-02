import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Exposes on local network for mobile testing
    port: 5173,
    open: false,
    proxy: {
      '/ai': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
        xfwd: true,
      },
      '/health': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
        xfwd: true,
      },
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
        xfwd: true,
      },
    },
  },
});
