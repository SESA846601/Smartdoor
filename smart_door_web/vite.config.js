import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite dev server config. `host: true` lets you open the dev server from
// your phone's browser over your LAN (needed to test the Door Device role
// on a real phone camera) — visit http://<your-computer-ip>:5173 from the phone.
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
});
