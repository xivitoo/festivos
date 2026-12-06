import 'dotenv/config';
import express from 'express';
import type {Request, Response} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const NAGER_BASE_URL = 'https://date.nager.at/api/v3';
const CN_BASE_URL = 'https://calendariosnacionales.com/es/v1';
const FESTIVOS_IO_BASE_URL = 'https://festivos.io/v1';
const OPEN_HOLIDAYS_BASE_URL = 'https://openholidaysapi.org';

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 1000 * 60 * 60; // 1 hour

async function proxyJson(url: string, res: Response, cacheKey = url) {
  const now = Date.now();
  const cached = memoryCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json(cached.data);
    return;
  }

  try {
    const upstream = await fetch(url, {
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
    memoryCache.set(cacheKey, {data, expiresAt: now + CACHE_TTL_MS});
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json(data);
  } catch (err) {
    console.error('Holiday proxy error:', err);
    res.status(502).json({error: 'Unable to fetch holiday data'});
  }
}

function validateYear(yearRaw: string): number | null {
  if (!/^\d{4}$/.test(yearRaw)) return null;
  const num = Number(yearRaw);
  if (num < 1970 || num > 2100) return null;
  return num;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/holidays/AvailableCountries', async (_req: Request, res: Response) => {
    await proxyJson(`${NAGER_BASE_URL}/AvailableCountries`, res);
  });

  app.get('/api/holidays/PublicHolidays/:year/:countryCode', async (req: Request, res: Response) => {
    const yearNum = validateYear(String(req.params.year || '').trim());
    const countryRaw = String(req.params.countryCode || '').trim().toUpperCase();

    if (!yearNum) {
      res.status(400).json({error: 'Invalid year'});
      return;
    }
    if (!/^[A-Z]{2}$/.test(countryRaw)) {
      res.status(400).json({error: 'Invalid country code'});
      return;
    }

    await proxyJson(`${NAGER_BASE_URL}/PublicHolidays/${yearNum}/${countryRaw}`, res);
  });

  // Spanish municipality holidays proxy (festivos.io — primary)
  app.get('/api/festivosio/:year/municipio/:ine', async (req: Request, res: Response) => {
    const yearNum = validateYear(String(req.params.year || '').trim());
    const ine = String(req.params.ine || '').trim();
    if (!yearNum || !/^\d{5}$/.test(ine)) {
      res.status(400).json({error: 'Invalid municipality INE parameters'});
      return;
    }

    await proxyJson(`${FESTIVOS_IO_BASE_URL}/${yearNum}/municipio/${ine}.json`, res);
  });

  // Spanish municipality holidays proxy (Calendarios Nacionales — fallback)
  app.get(
    '/api/cn/:year/localidades/:regionSlug/:provinceSlug/:citySlug',
    async (req: Request, res: Response) => {
      const yearNum = validateYear(String(req.params.year || '').trim());
      const regionSlug = String(req.params.regionSlug || '').trim().toLowerCase();
      const provinceSlug = String(req.params.provinceSlug || '').trim().toLowerCase();
      const citySlug = String(req.params.citySlug || '').trim().toLowerCase();
      const slugRe = /^[a-z0-9-]+$/;

      if (!yearNum || !slugRe.test(regionSlug) || !slugRe.test(provinceSlug) || !slugRe.test(citySlug)) {
        res.status(400).json({error: 'Invalid municipality parameters'});
        return;
      }

      await proxyJson(
        `${CN_BASE_URL}/${yearNum}/localidades/${regionSlug}/${provinceSlug}/${citySlug}.json`,
        res,
      );
    },
  );

  // OpenHolidays subdivisions & holidays proxy (international cities/regions)
  app.get('/api/openholidays/Subdivisions/:countryCode', async (req: Request, res: Response) => {
    const countryRaw = String(req.params.countryCode || '').trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(countryRaw)) {
      res.status(400).json({error: 'Invalid country code'});
      return;
    }
    await proxyJson(
      `${OPEN_HOLIDAYS_BASE_URL}/Subdivisions?countryIsoCode=${countryRaw}&languageIsoCode=ES`,
      res,
    );
  });

  app.get('/api/openholidays/PublicHolidays/:year/:countryCode', async (req: Request, res: Response) => {
    const yearNum = validateYear(String(req.params.year || '').trim());
    const countryRaw = String(req.params.countryCode || '').trim().toUpperCase();
    if (!yearNum || !/^[A-Z]{2}$/.test(countryRaw)) {
      res.status(400).json({error: 'Invalid parameters'});
      return;
    }
    await proxyJson(
      `${OPEN_HOLIDAYS_BASE_URL}/PublicHolidays?countryIsoCode=${countryRaw}&validFrom=${yearNum}-01-01&validTo=${yearNum}-12-31&languageIsoCode=ES`,
      res,
    );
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
