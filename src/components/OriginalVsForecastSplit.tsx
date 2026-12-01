import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Cpu,
  Database,
  MapPin,
  Package,
  ShieldCheck,
} from 'lucide-react';
import type { IotMonitorState } from '../hooks/useIotMonitor';
import type { TranslationStrings } from '../i18n/translations';
import type { ForecastResult, MarketObservation, SujalaLiveQuote } from '../types/market';
import { IotAiContextPanel } from './IotAiContextPanel';

interface OriginalVsForecastSplitProps {
  latestObservation: MarketObservation | null;
  sujalaQuote: SujalaLiveQuote | null;
  forecast: ForecastResult;
  isStale: boolean;
  fromCache: boolean;
  fetchedAt: string | null;
  commodityName: string;
  marketName: string;
  districtName: string;
  iot?: IotMonitorState;
  showIotContext?: boolean;
  t: TranslationStrings;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function OriginalVsForecastSplit({
  latestObservation,
  sujalaQuote,
  forecast,
  isStale,
  fromCache,
  fetchedAt,
  commodityName,
  marketName,
  districtName,
  iot,
  showIotContext = false,
  t,
}: OriginalVsForecastSplitProps) {
  const modalPrice = latestObservation?.modalPrice ?? sujalaQuote?.modalPrice ?? null;
  const minPrice = latestObservation?.minPrice ?? sujalaQuote?.minPrice ?? null;
  const maxPrice = latestObservation?.maxPrice ?? sujalaQuote?.maxPrice ?? null;
  const arrivals = latestObservation?.arrivalQty ?? sujalaQuote?.arrivalQty ?? null;
  const obsDate = latestObservation?.arrivalDate ?? null;
  const sourceName =
    latestObservation?.source ??
    sujalaQuote?.source ??
    'KRAMA (Dept. of Agricultural Marketing, Govt. of Karnataka)';

  const trendBadgeStyles =
    forecast.trend === 'Increasing'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-200'
      : forecast.trend === 'Decreasing'
      ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-800/60 dark:bg-red-950/60 dark:text-red-200'
      : 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200';

  const TrendIcon =
    forecast.trend === 'Increasing'
      ? ArrowUpRight
      : forecast.trend === 'Decreasing'
      ? ArrowDownRight
      : ArrowRight;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* SECTION A: ORIGINAL APMC PRICE */}
        <section
          aria-label="Original APMC Price"
          className="card-hover flex flex-col justify-between rounded-2xl border-2 border-[#113825]/20 bg-white p-5 shadow-xs dark:border-neutral-800 lg:col-span-5"
        >
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#113825] px-2.5 py-1 text-[10px] font-bold tracking-wider text-white uppercase">
                  <Database className="h-3 w-3" />
                  {t.split.actualDataBadge}
                </span>
                {isStale && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold tracking-wider text-amber-900 uppercase">
                    {t.split.staleDataBadge}
                  </span>
                )}
                {fromCache && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 uppercase">
                    {t.split.cachedBadge}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-semibold text-[#5F6E64]">{t.split.sectionA}</span>
            </div>

            <h2 className="text-lg font-bold text-[#113825]">
              {latestObservation?.commodity || commodityName}
            </h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#5F6E64]">
              <MapPin className="h-3.5 w-3.5 text-[#1E6B43]" />
              <span className="font-semibold text-[#1A201C]">{marketName}</span>
              <span>•</span>
              <span>
                {districtName}, {t.selector.karnataka}
              </span>
            </p>

            {modalPrice !== null ? (
              <div className="mt-5 rounded-xl border border-[#E2E8E3] bg-[#F6F8F5] p-4 transition-colors duration-200 hover:border-[#1E6B43]/40 hover:bg-[#F1F6F2]">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#5F6E64]">
                    {t.split.verifiedModalPrice}
                  </span>
                  <span className="text-[11px] font-medium text-[#5F6E64]">
                    {latestObservation?.variety || sujalaQuote?.variety || 'Standard'} •{' '}
                    {latestObservation?.grade || sujalaQuote?.grade || 'FAQ'}
                  </span>
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono-num text-3xl font-bold text-[#113825]">
                    ₹{modalPrice.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-medium text-[#5F6E64]">{t.split.quintalUnit}</span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#DCE5DE] pt-3">
                  <div className="rounded-lg p-1.5 transition hover:bg-white/80">
                    <div className="text-[10px] font-semibold uppercase text-[#6B7A70]">
                      {t.split.minPrice}
                    </div>
                    <div className="font-mono-num text-sm font-semibold text-[#1A201C]">
                      ₹{minPrice?.toLocaleString('en-IN') ?? '—'}
                    </div>
                  </div>
                  <div className="rounded-lg p-1.5 transition hover:bg-white/80">
                    <div className="text-[10px] font-semibold uppercase text-[#6B7A70]">
                      {t.split.maxPrice}
                    </div>
                    <div className="font-mono-num text-sm font-semibold text-[#1A201C]">
                      ₹{maxPrice?.toLocaleString('en-IN') ?? '—'}
                    </div>
                  </div>
                  <div className="rounded-lg p-1.5 transition hover:bg-white/80">
                    <div className="text-[10px] font-semibold uppercase text-[#6B7A70]">
                      {t.split.arrivals}
                    </div>
                    <div className="font-mono-num flex items-center gap-1 text-sm font-semibold text-[#1A201C]">
                      <Package className="h-3.5 w-3.5 text-[#1E6B43]" />
                      {arrivals !== null ? `${arrivals} qtl` : 'N/A'}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 rounded-xl border border-dashed border-amber-300 bg-amber-50/70 p-4 text-xs text-amber-900">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="h-4 w-4" />
                  {t.split.noRecentObs} {commodityName} @ {marketName}.
                </div>
                <p className="mt-1 text-amber-800">{t.split.noRecentObsHint}</p>
              </div>
            )}
          </div>

          <div className="mt-4 space-y-1.5 border-t border-[#EDF2EE] pt-3 text-[11px] text-[#5F6E64]">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-[#1E6B43]" />
                {t.split.marketObsDate}:
              </span>
              <span className="font-mono-num font-semibold text-[#1A201C]">
                {obsDate || (sujalaQuote ? t.split.currentKapkSnapshot : t.split.unavailable)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>{t.split.lastFetchTime}:</span>
              <span className="font-mono-num text-[#1A201C]">
                {formatDateTime(latestObservation?.fetchedAt || fetchedAt)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>{t.split.originalSource}:</span>
              <span className="truncate text-right font-medium text-[#113825]" title={sourceName}>
                {sourceName}
              </span>
            </div>
          </div>
        </section>

        {/* SECTION B: AI-PREDICTED PRICE */}
        <section
          aria-label="AI Predicted Price"
          className="card-hover flex flex-col justify-between rounded-2xl border-2 border-[#1E6B43]/30 bg-white p-5 shadow-xs dark:border-neutral-800 lg:col-span-7"
        >
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase ${
                    forecast.status === 'ready'
                      ? 'bg-[#EAF4EE] text-[#113825] ring-1 ring-[#1E6B43]/30 dark:bg-neutral-900 dark:text-white dark:ring-neutral-700'
                      : 'bg-red-100 text-red-900 dark:bg-red-950/70 dark:text-red-200'
                  }`}
                >
                  <Cpu className="h-3 w-3" />
                  {forecast.statusLabel}
                </span>
                {forecast.status === 'ready' && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${trendBadgeStyles}`}
                  >
                    <TrendIcon className="h-3.5 w-3.5" />
                    {t.trends[forecast.trend]}
                    {forecast.expectedChangePct !== null &&
                      ` (${forecast.expectedChangePct >= 0 ? '+' : ''}${forecast.expectedChangePct}%)`}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-semibold text-[#5F6E64]">{t.split.sectionB}</span>
            </div>

            {forecast.status !== 'ready' ? (
              <div className="rounded-xl border border-dashed border-red-300 bg-red-50/70 p-5 text-sm text-red-950 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-100">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="h-5 w-5 text-red-700 dark:text-red-400" />
                  {forecast.statusLabel}: {t.split.forecastUnavailable}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-red-900 dark:text-red-200">
                  {forecast.reason}
                </p>
                <p className="mt-2 text-[11px] font-medium text-red-800 dark:text-red-300">
                  {t.split.policyNote}
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
                  {forecast.days.map((d) => (
                    <div
                      key={d.horizon}
                      className="tile-hover cursor-default rounded-xl border border-[#DCE5DE] bg-[#FAFBF9] p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#1E6B43]">
                          {t.split.dayLabel} {d.horizon}
                        </span>
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-900">
                          {t.split.forecastBadge}
                        </span>
                      </div>
                      <div className="font-mono-num mt-0.5 text-[11px] text-[#5F6E64]">{d.date}</div>
                      <div className="font-mono-num mt-2 text-lg font-bold text-[#113825]">
                        ₹{d.predictedModal.toLocaleString('en-IN')}
                      </div>
                      <div className="font-mono-num mt-1 text-[10px] text-[#5F6E64]">
                        Min ₹{d.predictedMin.toLocaleString('en-IN')} • Max ₹
                        {d.predictedMax.toLocaleString('en-IN')}
                      </div>
                      <div className="font-mono-num mt-1 border-t border-[#E5ECE6] pt-1 text-[10px] text-[#6B7A70]">
                        {t.split.bandLabel}: ₹{d.lowerBound}–₹{d.upperBound}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-xl border border-[#DCE5DE] bg-[#F6F8F5] p-3.5 text-xs transition-colors duration-200 hover:border-[#1E6B43]/35 hover:bg-[#F2F7F3]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-semibold text-[#113825]">
                      <ShieldCheck className="h-4 w-4 text-[#1E6B43]" />
                      {t.split.reliability}: {forecast.reliability.level} ({forecast.reliability.score}/100)
                    </div>
                    <span className="font-mono-num text-[11px] text-[#5F6E64]">
                      {t.split.modelLabel}: {forecast.modelType} ({forecast.modelVersion})
                    </span>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-[#2C3830]">{forecast.trendExplanation}</p>
                  <p
                    className={`mt-1.5 font-medium ${
                      forecast.allowRecommendation ? 'text-[#113825]' : 'text-amber-800'
                    }`}
                  >
                    {forecast.recommendationText}
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF2EE] pt-3 text-[11px] text-[#5F6E64]">
            <span>
              {t.split.trainingSeries}:{' '}
              <strong className="text-[#1A201C]">
                {forecast.observationCount} {t.split.verifiedObsLabel} ({forecast.variety} /{' '}
                {forecast.grade})
              </strong>
            </span>
            <span>
              {t.split.latestTrainingData}:{' '}
              <strong className="font-mono-num text-[#1A201C]">
                {forecast.latestTrainingDate || '—'}
              </strong>
            </span>
            {forecast.selectedMetrics && (
              <span>
                {t.split.walkForwardRmse}:{' '}
                <strong className="font-mono-num text-[#1A201C]">
                  ₹{forecast.selectedMetrics.rmse} ({forecast.selectedMetrics.smape}% sMAPE)
                </strong>
              </span>
            )}
          </div>
        </section>
      </div>

      {/* Dedicated 5-Day Forecast Table */}
      {showIotContext && iot && (
        <IotAiContextPanel
          iot={iot}
          marketCommodity={commodityName}
          forecast={forecast}
        />
      )}

      {forecast.status === 'ready' && (
        <div className="card-hover overflow-hidden rounded-2xl border border-[#DCE5DE] bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF2EE] px-5 py-3.5">
            <div>
              <h3 className="text-sm font-semibold text-[#113825]">
                {t.split.matrixTitle} — {forecast.commodity} @ {forecast.market}
              </h3>
              <p className="text-xs text-[#5F6E64]">{t.split.matrixSubtitle}</p>
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-900 uppercase">
              {t.split.aiForecastOnly}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F8F5] text-[11px] font-semibold uppercase tracking-wider text-[#5F6E64]">
                <tr>
                  <th className="px-4 py-3">{t.split.horizonCol}</th>
                  <th className="px-4 py-3">{t.split.dateCol}</th>
                  <th className="px-4 py-3">{t.split.predMinCol}</th>
                  <th className="px-4 py-3">{t.split.predModalCol}</th>
                  <th className="px-4 py-3">{t.split.predMaxCol}</th>
                  <th className="px-4 py-3">{t.split.uncertaintyCol}</th>
                  <th className="px-4 py-3">{t.split.vsLatestCol}</th>
                  <th className="px-4 py-3">{t.split.labelCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EE]">
                {forecast.days.map((d) => {
                  const base = forecast.latestObservedModal || d.predictedModal;
                  const diffPct = Math.round(((d.predictedModal - base) / Math.max(1, base)) * 1000) / 10;
                  return (
                    <tr key={d.horizon} className="row-hover">
                      <td className="px-4 py-3 font-semibold text-[#113825]">
                        {t.split.dayLabel} +{d.horizon}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-[#1A201C]">{d.date}</td>
                      <td className="font-mono-num px-4 py-3 text-[#4A5A50]">
                        ₹{d.predictedMin.toLocaleString('en-IN')}
                      </td>
                      <td className="font-mono-num px-4 py-3 font-bold text-[#113825]">
                        ₹{d.predictedModal.toLocaleString('en-IN')}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-[#4A5A50]">
                        ₹{d.predictedMax.toLocaleString('en-IN')}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-[#5F6E64]">
                        ₹{d.lowerBound.toLocaleString('en-IN')} – ₹
                        {d.upperBound.toLocaleString('en-IN')}
                      </td>
                      <td
                        className={`font-mono-num px-4 py-3 font-semibold ${
                          diffPct > 1.5
                            ? 'text-emerald-700'
                            : diffPct < -1.5
                            ? 'text-red-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {diffPct >= 0 ? '+' : ''}
                        {diffPct}%
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          {d.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
