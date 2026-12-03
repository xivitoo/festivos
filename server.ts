import 'dotenv/config';
import express from 'express';
import type {Request, Response} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const NAGER_BASE_URL = 'https://date.nager.at/api/v3';

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 1000 * 60 * 60; // 1 hour

async function proxyNager(endpoint: string, res: Response) {
  const now = Date.now();
  const cached = memoryCache.get(endpoint);
  if (cached && cached.expiresAt > now) {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json(cached.data);
    return;
  }

  try {
    const upstream = await fetch(`${NAGER_BASE_URL}${endpoint}`, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Festivos-by-XivIoT/1.0',
      },
    });

    if (!upstream.ok) {
      res.status(upstream.status).json({error: `Upstream error (${upstream.status})`});
      return;
    }

    const data = await upstream.json();
    memoryCache.set(endpoint, {data, expiresAt: now + CACHE_TTL_MS});
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json(data);
  } catch (err) {
    console.error('Holiday proxy error:', err);
    res.status(502).json({error: 'Unable to fetch holiday data'});
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/holidays/AvailableCountries', async (_req: Request, res: Response) => {
    await proxyNager('/AvailableCountries', res);
  });

  app.get('/api/holidays/PublicHolidays/:year/:countryCode', async (req: Request, res: Response) => {
    const yearRaw = String(req.params.year || '').trim();
    const countryRaw = String(req.params.countryCode || '').trim().toUpperCase();

    if (!/^\d{4}$/.test(yearRaw)) {
      res.status(400).json({error: 'Invalid year'});
      return;
    }
    const yearNum = Number(yearRaw);
    if (yearNum < 1970 || yearNum > 2100) {
      res.status(400).json({error: 'Year out of range'});
      return;
    }
    if (!/^[A-Z]{2}$/.test(countryRaw)) {
      res.status(400).json({error: 'Invalid country code'});
      return;
    }

    await proxyNager(`/PublicHolidays/${yearNum}/${countryRaw}`, res);
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Festivos by XivIoT server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
