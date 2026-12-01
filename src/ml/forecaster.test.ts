import { describe, expect, it } from 'vitest';
import { generateCropPriceForecast, selectConsistentSeries } from './forecaster';
import { parseKramaDateWiseTable } from '../../api/_lib/kramaClient';
import type { MarketObservation } from '../types/market';

function makeSeries(count: number, startModal = 1500, step = 15): MarketObservation[] {
  const out: MarketObservation[] = [];
  const base = new Date('2026-10-15T00:00:00Z');
  for (let i = 0; i < count; i++) {
    const d = new Date(base.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    const modal = Math.round(startModal + i * step + Math.sin(i / 2) * 40);
    out.push({
      id: `DAVANAGERE|78|TOMATO|AVERAGE|${d}`,
      state: 'Karnataka',
      district: 'Davangere',
      market: 'DAVANAGERE',
      marketCode: '10',
      commodity: 'TOMATO',
      commodityCode: '78',
      variety: 'TOMATO',
      grade: 'AVERAGE',
      arrivalDate: d,
      minPrice: modal - 300,
      maxPrice: modal + 500,
      modalPrice: modal,
      arrivalQty: 40 + (i % 5) * 5,
      unitOriginal: 'Quintal',
      priceUnitNormalized: 'INR/quintal',
      source: 'KRAMA',
      sourceUrl: 'https://krama.karnataka.gov.in/reports/DateWiseReport',
      fetchedAt: '2026-12-01T02:30:00Z',
    });
  }
  return out;
}

describe('generateCropPriceForecast', () => {
  it('returns INSUFFICIENT DATA when fewer than 14 observations exist', () => {
    const res = generateCropPriceForecast({
      observations: makeSeries(8),
      commodity: 'TOMATO',
      market: 'DAVANAGERE',
      district: 'Davangere',
    });
    expect(res.status).toBe('insufficient_data');
    expect(res.statusLabel).toBe('INSUFFICIENT DATA');
    expect(res.days).toHaveLength(0);
    expect(res.allowRecommendation).toBe(false);
  });

  it('produces 5-day forecast with min <= modal <= max and real validation metrics', () => {
    const res = generateCropPriceForecast({
      observations: makeSeries(42, 1400, 12),
      commodity: 'TOMATO',
      market: 'DAVANAGERE',
      district: 'Davangere',
    });
    expect(res.status).toBe('ready');
    expect(res.statusLabel).toBe('AI FORECAST');
    expect(res.days).toHaveLength(5);
    for (const day of res.days) {
      expect(day.predictedMin).toBeLessThanOrEqual(day.predictedModal);
      expect(day.predictedModal).toBeLessThanOrEqual(day.predictedMax);
      expect(day.lowerBound).toBeLessThanOrEqual(day.predictedModal);
      expect(day.upperBound).toBeGreaterThanOrEqual(day.predictedModal);
      expect(day.label).toBe('AI FORECAST');
    }
    expect(res.allCandidateMetrics.length).toBe(4);
    expect(res.selectedMetrics).not.toBeNull();
    expect(res.selectedMetrics!.foldCount).toBeGreaterThan(0);
    expect(res.backtestPoints.length).toBeGreaterThan(0);
  });

  it('keeps incompatible varieties/grades separated when building training series', () => {
    const a = makeSeries(20, 1500, 10);
    const b = makeSeries(5, 3200, 0).map((x) => ({ ...x, variety: 'HYBRID', grade: 'LARGE' }));
    const { series, variety, grade } = selectConsistentSeries([...a, ...b]);
    expect(variety).toBe('TOMATO');
    expect(grade).toBe('AVERAGE');
    expect(series.length).toBe(20);
  });
});

describe('parseKramaDateWiseTable', () => {
  it('parses KRAMA HTML table rows and normalizes market carry-over and units', () => {
    const sampleHtml = `
      <table>
        <tr><th>Market</th><th>Date</th><th>Variety</th><th>Grade</th><th>Arrivals</th><th>Unit</th><th>Min</th><th>Max</th><th>Modal</th><th>District</th></tr>
        <tr><td>DAVANAGERE</td><td>01/12/2026</td><td>TOMATO</td><td>AVERAGE</td><td>40</td><td>Quintal</td><td>1000</td><td>3000</td><td>1500</td><td>Davanagere</td></tr>
        <tr><td></td><td>30/11/2026</td><td>TOMATO</td><td>AVERAGE</td><td>35</td><td>Quintal</td><td>900</td><td>2800</td><td>1400</td><td>Davanagere</td></tr>
      </table>
    `;
    const rows = parseKramaDateWiseTable(sampleHtml, '78', 'TOMATO');
    expect(rows).toHaveLength(2);
    expect(rows[0].market).toBe('DAVANAGERE');
    expect(rows[0].arrivalDate).toBe('2026-12-01');
    expect(rows[0].modalPrice).toBe(1500);
    expect(rows[1].market).toBe('DAVANAGERE');
    expect(rows[1].arrivalDate).toBe('2026-11-30');
  });
});
