import type {BridgeOpportunity, UnifiedHoliday} from '../types/holidays';
import {
  addDaysIso,
  diffDaysIso,
  formatDateRangeEs,
  formatDateShortEs,
  formatWeekdayEs,
  isWeekendIso,
} from './dateUtils';

function getContinuousNonWorkingBlock(
  seedIso: string,
  holidayMap: Map<string, UnifiedHoliday[]>,
): {start: string; end: string; holidays: UnifiedHoliday[]} {
  let start = seedIso;
  let end = seedIso;

  while (isWeekendIso(addDaysIso(start, -1)) || holidayMap.has(addDaysIso(start, -1))) {
    start = addDaysIso(start, -1);
  }
  while (isWeekendIso(addDaysIso(end, 1)) || holidayMap.has(addDaysIso(end, 1))) {
    end = addDaysIso(end, 1);
  }

  const holidays: UnifiedHoliday[] = [];
  let cursor = start;
  while (cursor <= end) {
    const hs = holidayMap.get(cursor);
    if (hs) holidays.push(...hs);
    cursor = addDaysIso(cursor, 1);
  }

  return {start, end, holidays};
}

/**
 * Automatic bridge & long-weekend detector.
 * Scans the target year (plus early days of year+1 so Dec/Jan bridges are seamless).
 */
export function detectBridges(
  targetYear: number,
  allHolidaysAcrossBoundary: UnifiedHoliday[],
): BridgeOpportunity[] {
  const holidayMap = new Map<string, UnifiedHoliday[]>();
  for (const h of allHolidaysAcrossBoundary) {
    const list = holidayMap.get(h.date) ?? [];
    list.push(h);
    holidayMap.set(h.date, list);
  }

  const isNonWorking = (iso: string) => isWeekendIso(iso) || holidayMap.has(iso);

  const opportunities: BridgeOpportunity[] = [];
  const seenKeys = new Set<string>();

  const scanStart = `${targetYear}-01-01`;
  const scanEnd = `${targetYear}-12-31`;

  // 1. Detect Natural Long Weekends (>= 3 consecutive non-working days containing >= 1 holiday)
  let cursor = scanStart;
  while (cursor <= scanEnd) {
    if (isNonWorking(cursor)) {
      const block = getContinuousNonWorkingBlock(cursor, holidayMap);
      const totalDays = diffDaysIso(block.start, block.end) + 1;
      if (totalDays >= 3 && block.holidays.length > 0 && block.start.startsWith(`${targetYear}-`)) {
        const key = `lw-${block.start}-${block.end}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          const primaryName = block.holidays[0].localName;
          opportunities.push({
            id: key,
            kind: 'long_weekend',
            startDate: block.start,
            endDate: block.end,
            totalDaysOff: totalDays,
            daysToRequest: [],
            anchorHolidays: block.holidays,
            title: `Fin de semana largo · ${primaryName}`,
            description: `${totalDays} días libres seguidos sin pedir días adicionales (${formatDateRangeEs(block.start, block.end)}).`,
          });
        }
      }
      cursor = addDaysIso(block.end, 1);
    } else {
      cursor = addDaysIso(cursor, 1);
    }
  }

  // 2. Detect 1-day Bridges
  cursor = scanStart;
  while (cursor <= scanEnd) {
    if (!isNonWorking(cursor)) {
      const prev = addDaysIso(cursor, -1);
      const next = addDaysIso(cursor, 1);

      if (isNonWorking(prev) && isNonWorking(next)) {
        const leftBlock = getContinuousNonWorkingBlock(prev, holidayMap);
        const rightBlock = getContinuousNonWorkingBlock(next, holidayMap);
        const combinedHolidays = [...leftBlock.holidays, ...rightBlock.holidays];

        if (combinedHolidays.length > 0) {
          const totalDays = diffDaysIso(leftBlock.start, rightBlock.end) + 1;
          const key = `br1-${leftBlock.start}-${rightBlock.end}-${cursor}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            const weekdayName = formatWeekdayEs(cursor).toLowerCase();
            const anchorTitle = combinedHolidays
              .map((h) => h.localName)
              .filter((v, i, a) => a.indexOf(v) === i)
              .slice(0, 2)
              .join(' + ');

            opportunities.push({
              id: key,
              kind: 'bridge',
              startDate: leftBlock.start,
              endDate: rightBlock.end,
              totalDaysOff: totalDays,
              daysToRequest: [cursor],
              anchorHolidays: combinedHolidays,
              title: `Puente · ${anchorTitle}`,
              description: `Pidiendo el ${weekdayName} ${formatDateShortEs(cursor)} disfrutas de ${totalDays} días libres seguidos (${formatDateRangeEs(leftBlock.start, rightBlock.end)}).`,
            });
          }
        }
      }
    }
    cursor = addDaysIso(cursor, 1);
  }

  // 3. Detect 2-day Bridges strictly between two holiday blocks
  cursor = scanStart;
  while (cursor <= scanEnd) {
    const d1 = cursor;
    const d2 = addDaysIso(cursor, 1);
    const prev = addDaysIso(cursor, -1);
    const next = addDaysIso(cursor, 2);

    if (!isNonWorking(d1) && !isNonWorking(d2) && isNonWorking(prev) && isNonWorking(next)) {
      const leftBlock = getContinuousNonWorkingBlock(prev, holidayMap);
      const rightBlock = getContinuousNonWorkingBlock(next, holidayMap);

      if (leftBlock.holidays.length > 0 && rightBlock.holidays.length > 0) {
        const combinedHolidays = [...leftBlock.holidays, ...rightBlock.holidays];
        const totalDays = diffDaysIso(leftBlock.start, rightBlock.end) + 1;
        const key = `br2-${leftBlock.start}-${rightBlock.end}-${d1}-${d2}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          const anchorTitle = combinedHolidays
            .map((h) => h.localName)
            .filter((v, i, a) => a.indexOf(v) === i)
            .slice(0, 2)
            .join(' + ');
          opportunities.push({
            id: key,
            kind: 'bridge',
            startDate: leftBlock.start,
            endDate: rightBlock.end,
            totalDaysOff: totalDays,
            daysToRequest: [d1, d2],
            anchorHolidays: combinedHolidays,
            title: `Acueducto · ${anchorTitle}`,
            description: `Pidiendo ${formatDateShortEs(d1)} y ${formatDateShortEs(d2)} consigues ${totalDays} días libres seguidos (${formatDateRangeEs(leftBlock.start, rightBlock.end)}).`,
          });
        }
      }
    }
    cursor = addDaysIso(cursor, 1);
  }

  opportunities.sort((a, b) => {
    const dCmp = a.startDate.localeCompare(b.startDate);
    if (dCmp !== 0) return dCmp;
    return a.daysToRequest.length - b.daysToRequest.length;
  });

  return opportunities;
}
