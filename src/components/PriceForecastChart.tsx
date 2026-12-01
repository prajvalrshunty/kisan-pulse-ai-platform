import { useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TranslationStrings } from '../i18n/translations';
import type { ForecastResult, MarketObservation } from '../types/market';

type DateRangeFilter = '7d' | '15d' | '30d' | 'next5d' | 'all';

interface ChartDatum {
  date: string;
  label: string;
  actualModal: number | null;
  actualMin: number | null;
  actualMax: number | null;
  forecastModal: number | null;
  forecastRange: [number, number] | null;
  kind: 'ACTUAL MARKET DATA' | 'AI FORECAST';
}

interface PriceForecastChartProps {
  observations: MarketObservation[];
  forecast: ForecastResult;
  t: TranslationStrings;
  isDark?: boolean;
}

function formatShortDate(iso: string): string {
  const [, m, d] = iso.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${Number(d)} ${months[Number(m) - 1] || m}`;
}

export function PriceForecastChart({
  observations,
  forecast,
  t,
  isDark = false,
}: PriceForecastChartProps) {
  const [range, setRange] = useState<DateRangeFilter>('30d');

  const chartData = useMemo(() => {
    const sorted = [...observations].sort((a, b) => a.arrivalDate.localeCompare(b.arrivalDate));
    let histSlice = sorted;
    if (range === '7d') histSlice = sorted.slice(-7);
    else if (range === '15d') histSlice = sorted.slice(-15);
    else if (range === '30d') histSlice = sorted.slice(-30);
    else if (range === 'next5d') histSlice = sorted.slice(-1);

    const rows: ChartDatum[] = histSlice.map((o) => ({
      date: o.arrivalDate,
      label: formatShortDate(o.arrivalDate),
      actualModal: o.modalPrice,
      actualMin: o.minPrice,
      actualMax: o.maxPrice,
      forecastModal: null,
      forecastRange: null,
      kind: 'ACTUAL MARKET DATA',
    }));

    if (forecast.status === 'ready' && forecast.days.length > 0 && rows.length > 0) {
      const last = rows[rows.length - 1];
      last.forecastModal = last.actualModal;
      last.forecastRange =
        last.actualModal !== null ? [last.actualModal, last.actualModal] : null;

      for (const d of forecast.days) {
        rows.push({
          date: d.date,
          label: formatShortDate(d.date),
          actualModal: null,
          actualMin: null,
          actualMax: null,
          forecastModal: d.predictedModal,
          forecastRange: [d.lowerBound, d.upperBound],
          kind: 'AI FORECAST',
        });
      }
    }

    return rows;
  }, [observations, forecast, range]);

  const latestObsDate = observations.length > 0 ? observations[observations.length - 1].arrivalDate : null;

  const filterButtons: Array<{ id: DateRangeFilter; label: string }> = [
    { id: '7d', label: t.chart.range7d },
    { id: '15d', label: t.chart.range15d },
    { id: '30d', label: t.chart.range30d },
    { id: 'next5d', label: t.chart.rangeNext5d },
    { id: 'all', label: t.chart.rangeAll },
  ];

  return (
    <div className="card-hover rounded-2xl border border-[#DCE5DE] bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#113825]">{t.chart.title}</h3>
          <p className="text-xs text-[#5F6E64]">
            {forecast.variety} / {forecast.grade} • {t.chart.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F1F5F2] p-1">
          {filterButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setRange(btn.id)}
              className={`nav-pill-hover rounded-lg px-2.5 py-1 text-xs font-medium ${
                range === btn.id
                  ? 'bg-[#113825] text-white shadow-xs'
                  : 'text-[#4A5A50] hover:bg-white/70 hover:text-[#113825]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="flex h-72 items-center justify-center rounded-xl border border-dashed border-[#D4DDD6] bg-[#FAFBF9] text-sm text-[#6B7A70]">
          {t.chart.noData}
        </div>
      ) : (
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 12, right: 18, left: 4, bottom: 4 }}>
              <defs>
                <linearGradient id="uncertaintyFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={isDark ? '#FFFFFF' : '#2E8B57'} stopOpacity={0.22} />
                  <stop offset="95%" stopColor={isDark ? '#FFFFFF' : '#2E8B57'} stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={isDark ? '#262626' : '#E8EEE9'}
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: isDark ? '#A3A3A3' : '#5F6E64' }}
                tickLine={false}
                axisLine={{ stroke: isDark ? '#333333' : '#D4DDD6' }}
                minTickGap={16}
              />
              <YAxis
                tick={{ fontSize: 11, fill: isDark ? '#A3A3A3' : '#5F6E64' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `₹${v}`}
                width={62}
                domain={['auto', 'auto']}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const row = payload[0].payload as ChartDatum;
                  const isForecast = row.actualModal === null && row.forecastModal !== null;
                  return (
                    <div className="rounded-xl border border-[#D4DDD6] bg-white/95 p-3 text-xs shadow-lg backdrop-blur-xs dark:border-neutral-700 dark:bg-neutral-950/95">
                      <div className="mb-1.5 flex items-center justify-between gap-4">
                        <span className="font-mono-num font-semibold text-[#113825]">{row.date}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            isForecast
                              ? 'bg-amber-100 text-amber-800 dark:bg-neutral-800 dark:text-neutral-200'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-white dark:text-black'
                          }`}
                        >
                          {isForecast ? t.split.forecastBadge : t.split.actualDataBadge}
                        </span>
                      </div>
                      {row.actualModal !== null && (
                        <div className="space-y-0.5 text-[#1A201C]">
                          <div className="flex justify-between gap-4">
                            <span className="text-[#5F6E64]">{t.split.verifiedModalPrice}:</span>
                            <span className="font-mono-num font-semibold">₹{row.actualModal}/qtl</span>
                          </div>
                          {row.actualMin !== null && row.actualMax !== null && (
                            <div className="flex justify-between gap-4">
                              <span className="text-[#5F6E64]">{t.compare.minMax}:</span>
                              <span className="font-mono-num">
                                ₹{row.actualMin} – ₹{row.actualMax}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                      {isForecast && row.forecastModal !== null && (
                        <div className="space-y-0.5 text-[#1A201C]">
                          <div className="flex justify-between gap-4">
                            <span className="text-[#5F6E64]">{t.split.predModalCol}:</span>
                            <span className="font-mono-num font-semibold text-[#1E6B43]">
                              ₹{row.forecastModal}/qtl
                            </span>
                          </div>
                          {row.forecastRange && (
                            <div className="flex justify-between gap-4">
                              <span className="text-[#5F6E64]">{t.split.bandLabel}:</span>
                              <span className="font-mono-num">
                                ₹{row.forecastRange[0]} – ₹{row.forecastRange[1]}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                }}
              />

              {latestObsDate && (
                <ReferenceLine
                  x={formatShortDate(latestObsDate)}
                  stroke={isDark ? '#FFFFFF' : '#0D2C1D'}
                  strokeDasharray="4 4"
                  label={{
                    value: t.chart.latestVerified,
                    position: 'top',
                    fill: isDark ? '#FFFFFF' : '#113825',
                    fontSize: 10,
                    fontWeight: 600,
                  }}
                />
              )}

              <Area
                type="monotone"
                dataKey="forecastRange"
                stroke="none"
                fill="url(#uncertaintyFill)"
                name={t.chart.uncertaintyBand}
                isAnimationActive={false}
              />

              <Line
                type="monotone"
                dataKey="actualModal"
                stroke={isDark ? '#FFFFFF' : '#113825'}
                strokeWidth={2.5}
                dot={{ r: 2.5, fill: isDark ? '#FFFFFF' : '#113825', strokeWidth: 0 }}
                activeDot={{ r: 5 }}
                name={t.chart.actualModal}
                connectNulls={false}
                isAnimationActive={false}
              />

              <Line
                type="monotone"
                dataKey="forecastModal"
                stroke={isDark ? '#D4D4D4' : '#1E6B43'}
                strokeWidth={2.5}
                strokeDasharray="6 4"
                dot={{
                  r: 3.5,
                  fill: isDark ? '#0A0A0A' : '#FFFFFF',
                  stroke: isDark ? '#FFFFFF' : '#1E6B43',
                  strokeWidth: 2,
                }}
                activeDot={{ r: 5 }}
                name={t.chart.aiForecastModal}
                connectNulls={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[#EDF2EE] pt-3 text-[11px] text-[#5F6E64]">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-5 bg-[#113825]" />
          {t.chart.actualModal}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-5 border-t-2 border-dashed border-[#1E6B43]" />
          {t.chart.aiForecastModal}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-4 rounded-xs bg-[#2E8B57]/20" />
          {t.chart.uncertaintyBand}
        </span>
      </div>
    </div>
  );
}
