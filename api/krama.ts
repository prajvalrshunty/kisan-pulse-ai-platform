import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fetchKramaCatalog, fetchKramaMonthData, type KramaPriceRecord } from './_lib/kramaClient.js';

function getRecentYearMonths(count: number): Array<{ year: number; month: number }> {
  const now = new Date();
  const res: Array<{ year: number; month: number }> = [];
  let y = now.getFullYear();
  let m = now.getMonth() + 1;
  for (let i = 0; i < count; i++) {
    res.push({ year: y, month: m });
    m -= 1;
    if (m === 0) {
      m = 12;
      y -= 1;
    }
  }
  return res;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=1800');
  try {
    const action = String(req.query.action || 'history');

    if (action === 'catalog') {
      const catalog = await fetchKramaCatalog();
      return res.status(200).json({ ok: true, ...catalog });
    }

    const commodityCode = String(req.query.commodityCode || '78');
    const commodityName = req.query.commodityName ? String(req.query.commodityName) : undefined;
    const marketCode = String(req.query.marketCode || 'AllMarkets');
    const months = Math.min(Math.max(Number(req.query.months || 4), 1), 12);

    const targets = getRecentYearMonths(months);
    const settled = await Promise.allSettled(
      targets.map(({ year, month }) =>
        fetchKramaMonthData({
          commodityCode,
          commodityName,
          marketCode,
          month,
          year,
        })
      )
    );

    const allRecords: KramaPriceRecord[] = [];
    const errors: string[] = [];
    for (const item of settled) {
      if (item.status === 'fulfilled') {
        allRecords.push(...item.value.records);
      } else {
        errors.push(item.reason instanceof Error ? item.reason.message : String(item.reason));
      }
    }

    if (allRecords.length === 0 && errors.length === targets.length) {
      return res.status(502).json({
        ok: false,
        error: `Failed to retrieve KRAMA records: ${errors[0]}`,
      });
    }

    // Deduplicate by market|commodity|variety|grade|arrivalDate
    const dedup = new Map<string, KramaPriceRecord>();
    for (const rec of allRecords) {
      const key = `${rec.market.toUpperCase()}|${rec.commodityCode}|${rec.variety.toUpperCase()}|${rec.grade.toUpperCase()}|${rec.arrivalDate}`;
      dedup.set(key, rec);
    }

    const sorted = [...dedup.values()].sort((a, b) => a.arrivalDate.localeCompare(b.arrivalDate));
    return res.status(200).json({
      ok: true,
      commodityCode,
      marketCode,
      monthsQueried: targets.length,
      recordCount: sorted.length,
      latestObservationDate: sorted.length > 0 ? sorted[sorted.length - 1].arrivalDate : null,
      fetchedAt: new Date().toISOString(),
      warnings: errors,
      records: sorted,
    });
  } catch (err) {
    const cause = err instanceof Error && 'cause' in err ? (err as Error & { cause?: unknown }).cause : undefined;
    const causeStr = cause instanceof Error ? ` (${cause.message})` : cause ? ` (${String(cause)})` : '';
    return res.status(500).json({
      ok: false,
      error: `${err instanceof Error ? err.message : 'Unknown KRAMA proxy error'}${causeStr}`,
    });
  }
}
