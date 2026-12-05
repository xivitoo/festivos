import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import type {Plugin} from 'vite';
import {defineConfig} from 'vite';

function normalizeBasePath(raw?: string): string {
  if (!raw || raw.trim() === '') return '/';
  let normalized = raw.trim();
  if (!normalized.startsWith('/')) normalized = `/${normalized}`;
  if (!normalized.endsWith('/')) normalized = `${normalized}/`;
  return normalized;
}

function buildManifestJson(basePath: string) {
  return JSON.stringify(
    {
      id: basePath,
      name: 'Festivos by XivIoT',
      short_name: 'Festivos by XivIoT',
      description:
        'Calendario laboral minimalista para consultar de un vistazo festivos nacionales, autonómicos, locales y puentes del año. Funciona 100% offline.',
      lang: 'es-ES',
      dir: 'ltr',
      start_url: basePath,
      scope: basePath,
      display: 'standalone',
      orientation: 'portrait-primary',
      theme_color: '#000000',
      background_color: '#000000',
      categories: ['productivity', 'utilities'],
      icons: [
        {
          src: `${basePath}icons/pwa-192x192.png`,
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: `${basePath}icons/pwa-512x512.png`,
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: `${basePath}icons/pwa-maskable-512x512.png`,
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
    },
    null,
    2,
  );
}

function collectPrecacheUrls(distDir: string, basePath: string): string[] {
  const urls = new Set<string>([basePath, `${basePath}index.html`, `${basePath}manifest.webmanifest`]);
  const allowedExt = new Set(['.html', '.js', '.css', '.json', '.png', '.jpg', '.jpeg', '.svg', '.webp', '.woff2', '.webmanifest']);

  function walk(dir: string) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else {
        const rel = path.relative(distDir, fullPath).split(path.sep).join('/');
        if (rel === 'sw.js' || rel.endsWith('.map')) continue;
        const ext = path.extname(entry.name).toLowerCase();
        if (allowedExt.has(ext)) {
          urls.add(`${basePath}${rel}`);
        }
      }
    }
  }

  walk(distDir);
  return Array.from(urls);
}

function festivosPwaPlugin(basePath: string): Plugin {
  const buildVersion = `festivos-xiviot-${Date.now().toString(36)}`;

  return {
    name: 'festivos-xiviot-pwa',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const urlPath = (req.url || '').split('?')[0];
        if (urlPath === `${basePath}manifest.webmanifest` || urlPath === '/manifest.webmanifest') {
          res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
          res.end(buildManifestJson(basePath));
          return;
        }
        if (urlPath === `${basePath}sw.js` || urlPath === '/sw.js') {
          const swPath = path.resolve(__dirname, 'public/sw.js');
          if (fs.existsSync(swPath)) {
            let swCode = fs.readFileSync(swPath, 'utf-8');
            swCode = swCode
              .replace(/__BASE_PATH__/g, basePath)
              .replace(/__BUILD_VERSION__/g, `dev-${Date.now()}`)
              .replace(
                /__PRECACHE_URLS__/g,
                JSON.stringify([
                  basePath,
                  `${basePath}manifest.webmanifest`,
                  `${basePath}data/festivos_es.json`,
                  `${basePath}data/es_cities.json`,
                  `${basePath}icons/pwa-192x192.png`,
                  `${basePath}icons/pwa-512x512.png`,
                  `${basePath}assets/aistudio/Gemini_Generated_Image_ssq0z7ssq0z7ssq0_72493fff.jpg`,
                ]),
              );
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            res.setHeader('Service-Worker-Allowed', basePath);
            res.end(swCode);
            return;
          }
        }
        next();
      });
    },
    transformIndexHtml(html) {
      return html.replace(/href="\.?\/manifest\.webmanifest"/g, `href="${basePath}manifest.webmanifest"`);
    },
    closeBundle(error?: Error) {
      if (error) return;
      const distDir = path.resolve(__dirname, 'dist');
      if (!fs.existsSync(distDir)) return;

      // Write dynamic manifest.webmanifest
      const manifestPath = path.join(distDir, 'manifest.webmanifest');
      fs.writeFileSync(manifestPath, buildManifestJson(basePath), 'utf-8');

      // Inject precache URLs and base path into dist/sw.js
      const distSwPath = path.join(distDir, 'sw.js');
      if (fs.existsSync(distSwPath)) {
        const precacheUrls = collectPrecacheUrls(distDir, basePath);
        let swCode = fs.readFileSync(distSwPath, 'utf-8');
        swCode = swCode
          .replace(/__BASE_PATH__/g, basePath)
          .replace(/__BUILD_VERSION__/g, buildVersion)
          .replace(/__PRECACHE_URLS__/g, JSON.stringify(precacheUrls));
        fs.writeFileSync(distSwPath, swCode, 'utf-8');
      }
    },
  };
}

export default defineConfig(() => {
  const basePath = normalizeBasePath(process.env.VITE_BASE_PATH);

  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      festivosPwaPlugin(basePath),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
