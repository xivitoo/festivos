#!/usr/bin/env node
/**
 * Updates static offline fallback data from Nager.Date public API (no API key required).
 * Saves to public/data/festivos_es.json
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outputPath = path.join(rootDir, 'public', 'data', 'festivos_es.json');

const BASE_URL = 'https://date.nager.at/api/v3';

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

  console.log(`Fetching Nager.Date countries and Spain (ES) holidays for years: ${years.join(', ')}...`);

  const countries = await fetchJson(`${BASE_URL}/AvailableCountries`);
  const holidaysByYear = {};

  for (const year of years) {
    try {
      const data = await fetchJson(`${BASE_URL}/PublicHolidays/${year}/ES`);
      holidaysByYear[String(year)] = data;
      console.log(`  - ES ${year}: ${data.length} festivos`);
    } catch (err) {
      console.warn(`  ! Failed ES ${year}: ${err.message}`);
    }
  }

  const payload = {
    source: 'Nager.Date',
    updatedAt: new Date().toISOString(),
    defaultCountry: 'ES',
    countries,
    holidaysByYear,
  };

  fs.mkdirSync(path.dirname(outputPath), {recursive: true});
  fs.writeFileSync(outputPath, JSON.stringify(payload, null, 2), 'utf-8');
  console.log(`Saved static fallback to ${outputPath}`);
}

main().catch((err) => {
  console.error('Error updating holidays:', err);
  process.exit(1);
});
