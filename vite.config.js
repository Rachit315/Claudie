import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev only: serve public/<dir>/index.html for /<dir>/ (the GIF share pages at
// /g/<id>/), the way static hosting does in production, instead of the app.
const publicDirIndex = () => ({
  name: 'public-dir-index',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const path = req.url?.split('?')[0] ?? '';
      if (path.endsWith('/') && path !== '/' && existsSync(join(server.config.publicDir, path, 'index.html'))) {
        req.url = `${path}index.html`;
      }
      next();
    });
  },
});

export default defineConfig({
  plugins: [react(), publicDirIndex()],
  server: { port: 3000, strictPort: true, host: 'localhost' },
});
