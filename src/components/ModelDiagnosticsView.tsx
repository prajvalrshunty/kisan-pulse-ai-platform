import { Activity, Award, CloudRain, Cpu, ShieldCheck } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { IotMonitorState } from '../hooks/useIotMonitor';
import type { TranslationStrings } from '../i18n/translations';
import type { ForecastResult } from '../types/market';
import { IotAiContextPanel } from './IotAiContextPanel';

interface ModelDiagnosticsViewProps {
  forecast: ForecastResult;
  varietiesAvailable: Array<{ variety: string; grade: string; count: number }>;
  selectedVarietyGrade: string;
  onSelectVarietyGrade: (val: string) => void;
  iot?: IotMonitorState;
  t: TranslationStrings;
  isDark?: boolean;
}

export function ModelDiagnosticsView({
  forecast,
  varietiesAvailable,
  selectedVarietyGrade,
  onSelectVarietyGrade,
  iot,
  t,
  isDark = false,
}: ModelDiagnosticsViewProps) {
  return (
    <div className="space-y-5">
      {iot && (
        <IotAiContextPanel
          iot={iot}
          marketCommodity={forecast.commodity}
          forecast={forecast}
        />
      )}
      <div className="card-hover flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DCE5DE] bg-white p-5 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-[#1E6B43]" />
            <h2 className="text-lg font-bold text-[#113825]">{t.diagnostics.title}</h2>
          </div>
          <p className="mt-0.5 text-xs text-[#5F6E64]">
            {t.diagnostics.subtitle} • {forecast.modelVersion}
          </p>
        </div>

        {varietiesAvailable.length > 0 && (
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
              {t.diagnostics.seriesLabel}
            </label>
            <select
              value={selectedVarietyGrade}
              onChange={(e) => onSelectVarietyGrade(e.target.value)}
              className="btn-hover rounded-lg border border-[#D4DDD6] bg-[#F8FAF8] px-3 py-1.5 text-xs font-medium text-[#1A201C] hover:border-[#1E6B43] focus:border-[#1E6B43] focus:outline-none"
            >
              {varietiesAvailable.map((v) => {
                const key = `${v.variety}||${v.grade}`;
                return (
                  <option key={key} value={key}>
                    {v.variety} • {v.grade} ({v.count} obs)
                  </option>
                );
              })}
            </select>
          </div>
        )}
      </div>

      {/* Selected Model Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-hover rounded-2xl border border-[#DCE5DE] bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5F6E64]">
            <Award className="h-4 w-4 text-[#1E6B43]" />
            {t.diagnostics.selectedModel}
          </div>
          <div className="mt-2 text-base font-bold text-[#113825]">{forecast.modelType}</div>
          <div className="font-mono-num mt-1 text-[11px] text-[#5F6E64]">
            {forecast.observationCount} obs ({forecast.historySpanDays} days)
          </div>
        </div>

        <div className="card-hover rounded-2xl border border-[#DCE5DE] bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5F6E64]">
            <Activity className="h-4 w-4 text-[#1E6B43]" />
            {t.diagnostics.outOfSample}
          </div>
          <div className="font-mono-num mt-2 text-xl font-bold text-[#113825]">
            {forecast.selectedMetrics
              ? `₹${forecast.selectedMetrics.rmse} / ₹${forecast.selectedMetrics.mae}`
              : 'N/A'}
          </div>
          <div className="font-mono-num mt-1 text-[11px] text-[#5F6E64]">
            {forecast.selectedMetrics
              ? `sMAPE: ${forecast.selectedMetrics.smape}% • WAPE: ${forecast.selectedMetrics.wape}%`
              : t.compare.insufficient}
          </div>
        </div>

        <div className="card-hover rounded-2xl border border-[#DCE5DE] bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5F6E64]">
            <ShieldCheck className="h-4 w-4 text-[#1E6B43]" />
            {t.diagnostics.reliabilityIndex}
          </div>
          <div className="font-mono-num mt-2 text-xl font-bold text-[#113825]">
            {forecast.reliability.level} ({forecast.reliability.score}/100)
          </div>
          <div className="mt-1 text-[11px] text-[#5F6E64]">
            sMAPE, history, freshness & volatility
          </div>
        </div>

        <div className="card-hover rounded-2xl border border-[#DCE5DE] bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5F6E64]">
            <CloudRain className="h-4 w-4 text-[#1E6B43]" />
            {t.diagnostics.exogenousFeatures}
          </div>
          <div className="font-mono-num mt-2 text-base font-bold text-[#113825]">
            {t.split.arrivals}: {forecast.arrivalCoveragePct}%
          </div>
          <div className="mt-1 text-[11px] text-[#5F6E64]">
            Open-Meteo Weather: {forecast.weatherUsed ? 'Active (>=80% cov.)' : 'Excluded'}
          </div>
        </div>
      </div>

      {/* Backtest Chart */}
      {forecast.backtestPoints.length > 0 && (
        <div className="card-hover rounded-2xl border border-[#DCE5DE] bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-[#113825]">{t.diagnostics.backtestTitle}</h3>
          <p className="mb-4 text-xs text-[#5F6E64]">{t.diagnostics.backtestSubtitle}</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={forecast.backtestPoints} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? '#262626' : '#E8EEE9'}
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: isDark ? '#A3A3A3' : '#5F6E64' }}
                  minTickGap={20}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: isDark ? '#A3A3A3' : '#5F6E64' }}
                  tickFormatter={(v: number) => `₹${v}`}
                  width={58}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0A0A0A' : '#ffffff',
                    borderColor: isDark ? '#333333' : '#D4DDD6',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                  formatter={(value: number, name: string) => [`₹${value}/qtl`, name]}
                />
                <Line
                  type="monotone"
                  dataKey="actualModal"
                  stroke={isDark ? '#FFFFFF' : '#113825'}
                  strokeWidth={2.2}
                  dot={{ r: 3 }}
                  name={t.chart.actualModal}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="predictedModal"
                  stroke={isDark ? '#A3A3A3' : '#D97706'}
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={{ r: 2.5 }}
                  name="Walk-Forward Prediction"
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Candidate Model Leaderboard */}
      {forecast.allCandidateMetrics.length > 0 && (
        <div className="card-hover overflow-hidden rounded-2xl border border-[#DCE5DE] bg-white shadow-xs">
          <div className="border-b border-[#EDF2EE] px-5 py-3.5">
            <h3 className="text-sm font-semibold text-[#113825]">{t.diagnostics.leaderboardTitle}</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F8F5] text-[11px] font-semibold uppercase tracking-wider text-[#5F6E64]">
                <tr>
                  <th className="px-4 py-3">{t.split.modelLabel}</th>
                  <th className="px-4 py-3">Eval Folds</th>
                  <th className="px-4 py-3">MAE (₹/qtl)</th>
                  <th className="px-4 py-3">RMSE (₹/qtl)</th>
                  <th className="px-4 py-3">MAPE</th>
                  <th className="px-4 py-3">sMAPE</th>
                  <th className="px-4 py-3">WAPE</th>
                  <th className="px-4 py-3">Selection</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EE]">
                {forecast.allCandidateMetrics.map((m, idx) => (
                  <tr key={m.modelId} className={`row-hover ${idx === 0 ? 'bg-[#F2F8F4]' : ''}`}>
                    <td className="px-4 py-3 font-semibold text-[#113825]">{m.modelLabel}</td>
                    <td className="font-mono-num px-4 py-3">{m.foldCount}</td>
                    <td className="font-mono-num px-4 py-3">₹{m.mae}</td>
                    <td className="font-mono-num px-4 py-3 font-semibold">₹{m.rmse}</td>
                    <td className="font-mono-num px-4 py-3">{m.mape}%</td>
                    <td className="font-mono-num px-4 py-3">{m.smape}%</td>
                    <td className="font-mono-num px-4 py-3">{m.wape}%</td>
                    <td className="px-4 py-3">
                      {idx === 0 ? (
                        <span className="rounded-full bg-[#113825] px-2.5 py-0.5 text-[10px] font-bold text-white">
                          SELECTED
                        </span>
                      ) : (
                        <span className="text-[#6B7A70]">Candidate</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reliability Breakdown */}
      <div className="card-hover rounded-2xl border border-[#DCE5DE] bg-white p-5 shadow-xs">
        <h3 className="text-sm font-semibold text-[#113825]">
          {t.diagnostics.reliabilityFactorsTitle}
        </h3>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="tile-hover rounded-xl border border-transparent bg-[#F6F8F5] p-3">
            <div className="text-[11px] text-[#5F6E64]">Validation Accuracy</div>
            <div className="font-mono-num text-base font-bold text-[#113825]">
              {forecast.reliability.validationScore}/100
            </div>
          </div>
          <div className="tile-hover rounded-xl border border-transparent bg-[#F6F8F5] p-3">
            <div className="text-[11px] text-[#5F6E64]">History Volume</div>
            <div className="font-mono-num text-base font-bold text-[#113825]">
              {forecast.reliability.historyCountScore}/100
            </div>
          </div>
          <div className="tile-hover rounded-xl border border-transparent bg-[#F6F8F5] p-3">
            <div className="text-[11px] text-[#5F6E64]">Data Freshness</div>
            <div className="font-mono-num text-base font-bold text-[#113825]">
              {forecast.reliability.freshnessScore}/100
            </div>
          </div>
          <div className="tile-hover rounded-xl border border-transparent bg-[#F6F8F5] p-3">
            <div className="text-[11px] text-[#5F6E64]">Market Stability</div>
            <div className="font-mono-num text-base font-bold text-[#113825]">
              {forecast.reliability.volatilityScore}/100
            </div>
          </div>
        </div>
        <ul className="mt-3 space-y-1 text-xs text-[#4A5A50]">
          {forecast.reliability.reasons.map((r) => (
            <li key={r}>• {r}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
