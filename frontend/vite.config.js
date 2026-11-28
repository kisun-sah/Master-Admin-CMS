import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

/**
 * Custom Vite plugin for one-server path dispatch:
 * During development on port 5173:
 * - Rewrites `/admin` and `/admin/*` to `admin.html`
 * - Preserves `/api/*`, `/uploads/*`, `/sitemap.xml`, `/robots.txt` for proxying to Express backend
 * - Serves `index.html` for all public website routes
 */
function adminSpaFallbackPlugin() {
  const middleware = (req, res, next) => {
    const rawUrl = (req.url || '').split('?')[0];
    if (
      (rawUrl === '/admin' || rawUrl.startsWith('/admin/')) &&
      !rawUrl.includes('.') &&
      !rawUrl.startsWith('/api') &&
      !rawUrl.startsWith('/uploads')
    ) {
      req.url = '/admin.html';
    }
    next();
  };

  return {
    name: 'admin-spa-fallback',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig(() => {
  const apiTarget = process.env.VITE_API_TARGET || 'http://localhost:5000';
  return {
    plugins: [react(), adminSpaFallbackPlugin()],
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        },
        '/uploads': {
          target: apiTarget,
          changeOrigin: true,
        },
        '/sitemap.xml': {
          target: apiTarget,
          changeOrigin: true,
        },
        '/robots.txt': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          admin: resolve(__dirname, 'admin.html'),
        },
      },
    },
  };
});
