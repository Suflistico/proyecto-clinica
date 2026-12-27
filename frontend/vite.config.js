import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${process.env.PUERTO || 3000}` },
    // Solo se comparte lo necesario: configuracion/.env queda fuera del alcance.
    fs: { allow: ['.', '../compartido'] },
  },
});
