import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: process.env.API_PROXY_TARGET || 'http://127.0.0.1:5000',
        configure(proxy) {
          proxy.on('error', (error, _request, response) => {
            console.error(`[vite] VivaMate API connection failed: ${error?.code || error?.message || 'unknown proxy error'}`);
            if (!response) return;
            if (response.destroyed || response.headersSent) {
              response.destroy();
              return;
            }
            response.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
            response.end(JSON.stringify({ message: 'The VivaMate backend connection was interrupted. Restart the project and try again.' }));
          });
        },
      },
    },
  },
})
