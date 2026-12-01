import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowDownUp, ArrowUpRight, Minus, Scale } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import { generateCropPriceForecast } from '../ml/forecaster';
import type { ApmcComparisonRow, MarketObservation } from '../types/market';

type SortOption =
  | 'highest_original'
  | 'highest_predicted'
  | 'expected_increase'
  | 'lowest_original';

interface ComparisonViewProps {
  commodityName: string;
  observations: MarketObservation[];
  onSelectMarket: (market: string, district: string) => void;
  t: TranslationStrings;
}

export function ComparisonView({
  commodityName,
  observations,
  onSelectMarket,
  t,
}: ComparisonViewProps) {
  const [sortBy, setSortBy] = useState<SortOption>('highest_original');

  const varieties = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of observations) {
      const key = `${o.variety} (${o.priceUnitNormalized})`;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  }, [observations]);

  const [selectedVarietyUnit, setSelectedVarietyUnit] = useState<string>('');
  const activeVarietyUnit =
    selectedVarietyUnit && varieties.includes(selectedVarietyUnit)
      ? selectedVarietyUnit
      : varieties[0] || '';

  const rows = useMemo<ApmcComparisonRow[]>(() => {
    if (!activeVarietyUnit) return [];
    const filtered = observations.filter(
      (o) => `${o.variety} (${o.priceUnitNormalized})` === activeVarietyUnit
    );

    const byMarket = new Map<string, MarketObservation[]>();
    for (const o of filtered) {
      const list = byMarket.get(o.market) || [];
      list.push(o);
      byMarket.set(o.market, list);
    }

    const out: ApmcComparisonRow[] = [];
    for (const [market, mObs] of byMarket.entries()) {
      const sorted = [...mObs].sort((a, b) => a.arrivalDate.localeCompare(b.arrivalDate));
      const latest = sorted[sorted.length - 1];
      if (!latest) continue;

      const fc = generateCropPriceForecast({
        observations: sorted,
        commodity: commodityName,
        market,
        district: latest.district,
        preferredVariety: latest.variety,
        preferredGrade: latest.grade,
      });

      const day5 = fc.status === 'ready' ? fc.days[4]?.predictedModal ?? null : null;
      out.push({
        market,
        district: latest.district,
        variety: latest.variety,
        grade: latest.grade,
        observationDate: latest.arrivalDate,
        originalMin: latest.minPrice,
        originalMax: latest.maxPrice,
        originalModal: latest.modalPrice,
        arrivalQty: latest.arrivalQty,
        source: latest.source,
        day5PredictedModal: day5,
        expectedChangePct: fc.status === 'ready' ? fc.expectedChangePct : null,
        trend: fc.status === 'ready' ? fc.trend : null,
        reliability: fc.status === 'ready' ? fc.reliability.level : null,
        historyCount: sorted.length,
      });
    }

    return out.sort((a, b) => {
      switch (sortBy) {
        case 'highest_original':
          return b.originalModal - a.originalModal;
        case 'lowest_original':
          return a.originalModal - b.originalModal;
        case 'highest_predicted':
          return (b.day5PredictedModal ?? -1) - (a.day5PredictedModal ?? -1);
        case 'expected_increase':
          return (b.expectedChangePct ?? -999) - (a.expectedChangePct ?? -999);
      }
    });
  }, [observations, activeVarietyUnit, commodityName, sortBy]);

  return (
    <div className="space-y-4">
      <div className="card-hover flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DCE5DE] bg-white p-5 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-[#1E6B43]" />
            <h2 className="text-lg font-bold text-[#113825]">
              {t.compare.title} — {commodityName}
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#5F6E64]">
            {rows.length} APMCs • {t.compare.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {varieties.length > 0 && (
            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
                {t.compare.varietyUnit}
              </label>
              <select
                value={activeVarietyUnit}
                onChange={(e) => setSelectedVarietyUnit(e.target.value)}
                className="btn-hover rounded-lg border border-[#D4DDD6] bg-[#F8FAF8] px-3 py-1.5 text-xs font-medium text-[#1A201C] hover:border-[#1E6B43] focus:border-[#1E6B43] focus:outline-none"
              >
                {varieties.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
              <ArrowDownUp className="h-3 w-3" />
              {t.compare.sortBy}
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="btn-hover rounded-lg border border-[#D4DDD6] bg-[#F8FAF8] px-3 py-1.5 text-xs font-medium text-[#1A201C] hover:border-[#1E6B43] focus:border-[#1E6B43] focus:outline-none"
            >
              <option value="highest_original">{t.compare.highestOriginal}</option>
              <option value="highest_predicted">{t.compare.highestPredicted}</option>
              <option value="expected_increase">{t.compare.expectedIncrease}</option>
              <option value="lowest_original">{t.compare.lowestOriginal}</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card-hover overflow-hidden rounded-2xl border border-[#DCE5DE] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F8F5] text-[11px] font-semibold uppercase tracking-wider text-[#5F6E64]">
              <tr>
                <th className="px-4 py-3">{t.compare.apmcMarket}</th>
                <th className="px-4 py-3">{t.compare.district}</th>
                <th className="px-4 py-3">{t.compare.obsDate}</th>
                <th className="px-4 py-3">{t.compare.originalModal}</th>
                <th className="px-4 py-3">{t.compare.minMax}</th>
                <th className="px-4 py-3">{t.compare.day5Forecast}</th>
                <th className="px-4 py-3">{t.compare.expectedChange}</th>
                <th className="px-4 py-3">{t.compare.history}</th>
                <th className="px-4 py-3">{t.compare.source}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EE]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-[#6B7A70]">
                    {t.compare.empty}
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr
                    key={`${r.market}|${r.variety}|${r.grade}`}
                    onClick={() => onSelectMarket(r.market, r.district)}
                    className="row-hover cursor-pointer"
                  >
                    <td className="px-4 py-3 font-semibold text-[#113825]">
                      <div>{r.market}</div>
                      <div className="text-[10px] font-normal text-[#6B7A70]">
                        {r.variety} • {r.grade}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#1A201C]">{r.district}</td>
                    <td className="font-mono-num px-4 py-3 text-[#4A5A50]">{r.observationDate}</td>
                    <td className="font-mono-num px-4 py-3 font-bold text-[#113825]">
                      ₹{r.originalModal.toLocaleString('en-IN')}
                    </td>
                    <td className="font-mono-num px-4 py-3 text-[#5F6E64]">
                      ₹{r.originalMin.toLocaleString('en-IN')} – ₹
                      {r.originalMax.toLocaleString('en-IN')}
                    </td>
                    <td className="font-mono-num px-4 py-3 font-semibold text-[#1E6B43]">
                      {r.day5PredictedModal !== null ? (
                        `₹${r.day5PredictedModal.toLocaleString('en-IN')}`
                      ) : (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          {t.compare.insufficient}
                        </span>
                      )}
                    </td>
                    <td className="font-mono-num px-4 py-3">
                      {r.expectedChangePct !== null ? (
                        <span
                          className={`inline-flex items-center gap-0.5 font-semibold ${
                            r.trend === 'Increasing'
                              ? 'text-emerald-700'
                              : r.trend === 'Decreasing'
                              ? 'text-red-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {r.trend === 'Increasing' ? (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          ) : r.trend === 'Decreasing' ? (
                            <ArrowDownRight className="h-3.5 w-3.5" />
                          ) : (
                            <Minus className="h-3 w-3" />
                          )}
                          {r.expectedChangePct >= 0 ? '+' : ''}
                          {r.expectedChangePct}%
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="font-mono-num px-4 py-3 text-[#5F6E64]">{r.historyCount} obs</td>
                    <td className="max-w-[180px] truncate px-4 py-3 text-[11px] text-[#5F6E64]">
                      {r.source}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
