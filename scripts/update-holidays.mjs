#!/usr/bin/env node
/**
 * Updates static offline fallback data from Nager.Date + Calendarios Nacionales (official BOE/CCAA/Locales).
 * Saves:
 *  - public/data/festivos_es.json (countries, Nager.Date ES holidays, and top Spanish cities' local holidays)
 *  - public/data/es_cities.json (compact index of all 8,132 Spanish municipalities)
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const festivosPath = path.join(rootDir, 'public', 'data', 'festivos_es.json');
const citiesPath = path.join(rootDir, 'public', 'data', 'es_cities.json');

const NAGER_BASE_URL = 'https://date.nager.at/api/v3';
const CN_BASE_URL = 'https://calendariosnacionales.com/es/v1';
const FESTIVOS_IO_BASE_URL = 'https://festivos.io/v1';

const CN_TO_ISO_REGION = {
  AND: 'ES-AN',
  ARA: 'ES-AR',
  AST: 'ES-AS',
  BAL: 'ES-IB',
  CAN: 'ES-CN',
  CAT: 'ES-CT',
  CEU: 'ES-CE',
  CLM: 'ES-CM',
  CNT: 'ES-CB',
  CYL: 'ES-CL',
  EUS: 'ES-PV',
  EXT: 'ES-EX',
  GAL: 'ES-GA',
  MAD: 'ES-MD',
  MEL: 'ES-ML',
  MUR: 'ES-MC',
  NAV: 'ES-NC',
  RIO: 'ES-RI',
  VAL: 'ES-VC',
};

const TOP_CITY_SLUGS = new Set([
  'madrid',
  'barcelona',
  'valencia',
  'sevilla',
  'zaragoza',
  'malaga',
  'murcia',
  'palma',
  'las-palmas-de-gran-canaria',
  'bilbao',
  'alicante',
  'cordoba',
  'valladolid',
  'vigo',
  'gijon',
  'vitoria-gasteiz',
  'a-coruna',
  'granada',
  'oviedo',
  'santa-cruz-de-tenerife',
  'pamplona',
  'santander',
  'toledo',
  'logrono',
  'ceuta',
  'melilla',
]);

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'Festivos-by-XivIoT/1.0',
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.json();
}

async function main() {
  const currentYear = new Date().getFullYear();
  const years = [currentYear - 1, currentYear, currentYear + 1, currentYear + 2];

  console.log(`Fetching Nager.Date countries and ES holidays for ${years.join(', ')}...`);
  const countries = await fetchJson(`${NAGER_BASE_URL}/AvailableCountries`);
  const holidaysByYear = {};

  for (const year of years) {
    try {
      const data = await fetchJson(`${NAGER_BASE_URL}/PublicHolidays/${year}/ES`);
      holidaysByYear[String(year)] = data;
      console.log(`  - Nager ES ${year}: ${data.length} festivos`);
    } catch (err) {
      console.warn(`  ! Failed Nager ES ${year}: ${err.message}`);
    }
  }

  // Fetch Calendarios Nacionales todo.json for available years to extract 8,132 municipalities + INE codes
  const topCitiesHolidays = {};
  const topCityMeta = [];
  let citiesIndexPayload = null;

  for (const year of [currentYear - 1, currentYear, currentYear + 1]) {
    try {
      console.log(`Fetching Calendarios Nacionales ${year} todo.json...`);
      const todo = await fetchJson(`${CN_BASE_URL}/${year}/todo.json`);
      const yearLocals = {};

      if (!citiesIndexPayload && Array.isArray(todo.regions)) {
        const regions = [];
        const provinces = [];
        const cities = [];

        for (const r of todo.regions) {
          const regionIdx = regions.length;
          const isoRegion = CN_TO_ISO_REGION[r.code] || `ES-${r.code}`;
          regions.push({
            code: r.code,
            iso: isoRegion,
            slug: r.slug,
            name: r.name,
          });

          for (const p of r.provinces || []) {
            const provIdx = provinces.length;
            provinces.push({
              slug: p.slug,
              name: p.name,
              r: regionIdx,
            });

            for (const m of p.municipalities || []) {
              cities.push([m.name, m.slug, provIdx, m.ine || '']);
              if (TOP_CITY_SLUGS.has(m.slug) && m.ine) {
                topCityMeta.push({
                  key: `${r.slug}/${p.slug}/${m.slug}`,
                  ine: m.ine,
                });
              }
            }
          }
        }

        citiesIndexPayload = {
          regions,
          provinces,
          cities,
        };
        console.log(`  - Indexed ${cities.length} Spanish municipalities across ${provinces.length} provinces.`);
      }

      for (const r of todo.regions || []) {
        for (const p of r.provinces || []) {
          for (const m of p.municipalities || []) {
            if (TOP_CITY_SLUGS.has(m.slug)) {
              const key = `${r.slug}/${p.slug}/${m.slug}`;
              let festivosIoHolidays = null;

              if (m.ine) {
                try {
                  const fio = await fetchJson(`${FESTIVOS_IO_BASE_URL}/${year}/municipio/${m.ine}.json`);
                  if (Array.isArray(fio.holidays)) {
                    festivosIoHolidays = fio.holidays.map((h) => ({
                      date: h.date,
                      name: h.name?.es || Object.values(h.name || {})[0] || 'Festivo',
                      level: h.level,
                    }));
                  }
                } catch {
                  // Fallback to todo.json data
                }
              }

              yearLocals[key] = {
                ine: m.ine || '',
                festivosIo: festivosIoHolidays,
                regional: r.holidays || [],
                provincial: p.holidays || [],
                local: m.holidays || [],
              };
            }
          }
        }
      }

      topCitiesHolidays[String(year)] = yearLocals;
      console.log(`  - Saved top cities backup for ${year}: ${Object.keys(yearLocals).length} ciudades`);
    } catch (err) {
      console.warn(`  ! Failed Calendarios Nacionales ${year}: ${err.message}`);
    }
  }

  // Ensure currentYear + 1 also tries festivos.io directly if todo.json wasn't published yet
  if (topCityMeta.length > 0 && !topCitiesHolidays[String(currentYear + 1)]) {
    const nextYear = String(currentYear + 1);
    const nextLocals = {};
    for (const meta of topCityMeta) {
      try {
        const fio = await fetchJson(`${FESTIVOS_IO_BASE_URL}/${nextYear}/municipio/${meta.ine}.json`);
        if (Array.isArray(fio.holidays)) {
          nextLocals[meta.key] = {
            ine: meta.ine,
            festivosIo: fio.holidays.map((h) => ({
              date: h.date,
              name: h.name?.es || Object.values(h.name || {})[0] || 'Festivo',
              level: h.level,
            })),
          };
        }
      } catch {
        // Ignore if year not available yet
      }
    }
    if (Object.keys(nextLocals).length > 0) {
      topCitiesHolidays[nextYear] = nextLocals;
      console.log(`  - Saved festivos.io top cities backup for ${nextYear}: ${Object.keys(nextLocals).length} ciudades`);
    }
  }

  fs.mkdirSync(path.dirname(festivosPath), {recursive: true});

  fs.writeFileSync(
    festivosPath,
    JSON.stringify(
      {
        source: 'festivos.io (CC BY 4.0) + Nager.Date + Calendarios Nacionales',
        updatedAt: new Date().toISOString(),
        defaultCountry: 'ES',
        countries,
        holidaysByYear,
        topCitiesHolidays,
      },
      null,
      2,
    ),
    'utf-8',
  );
  console.log(`Saved static fallback to ${festivosPath}`);

  if (citiesIndexPayload) {
    fs.writeFileSync(citiesPath, JSON.stringify(citiesIndexPayload), 'utf-8');
    const sizeKb = (fs.statSync(citiesPath).size / 1024).toFixed(1);
    console.log(`Saved compact Spanish cities index (${sizeKb} KB) to ${citiesPath}`);
  }
}

main().catch((err) => {
  console.error('Error updating holidays:', err);
  process.exit(1);
});
