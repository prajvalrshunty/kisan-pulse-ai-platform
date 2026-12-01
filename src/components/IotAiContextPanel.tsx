import { AlertTriangle, Cpu, Droplets, Radio, ShieldAlert, ShieldCheck, Thermometer, WifiOff } from 'lucide-react';
import type { IotMonitorState } from '../hooks/useIotMonitor';
import { buildAiIotAdvisory } from '../services/cropStorageConfig';
import type { ForecastResult } from '../types/market';

interface IotAiContextPanelProps {
  iot: IotMonitorState;
  marketCommodity: string;
  forecast: ForecastResult;
  compact?: boolean;
}

export function IotAiContextPanel({
  iot,
  marketCommodity,
  forecast,
  compact = false,
}: IotAiContextPanelProps) {
  const { connectionState, sensor, storageEvaluation } = iot;
  const monitoredCrop = sensor?.crop || 'Not synced';
  const advisory = buildAiIotAdvisory(storageEvaluation, monitoredCrop, marketCommodity, forecast);

  const isConnected = connectionState === 'connected' && sensor?.hwOnline && sensor.temp !== null && sensor.hum !== null;
  const isConnecting = connectionState === 'connecting';

  const statusTone =
    storageEvaluation.condition === 'CRITICAL'
      ? 'border-red-300 bg-red-50/90 text-red-950 dark:border-red-800/70 dark:bg-red-950/50 dark:text-red-100'
      : storageEvaluation.condition === 'WARNING'
      ? 'border-amber-300 bg-amber-50/90 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-100'
      : storageEvaluation.condition === 'OPTIMAL'
      ? 'border-emerald-300 bg-emerald-50/80 text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-100'
      : 'border-slate-300 bg-slate-50 text-slate-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200';

  const hwBadge = isConnected
    ? {
        text: 'Connected',
        cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200',
        dot: 'bg-emerald-500',
      }
    : isConnecting
    ? {
        text: 'Connecting',
        cls: 'bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-200',
        dot: 'bg-amber-500',
      }
    : {
        text: 'Disconnected',
        cls: 'bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-200',
        dot: 'bg-red-500',
      };

  return (
    <section
      aria-label="Live IoT Post-Harvest Context for AI Predictor"
      className="card-hover rounded-2xl border-2 border-[#DCE5DE] bg-white p-5 shadow-xs dark:border-neutral-800"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#113825] text-white">
            <Radio className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#113825] sm:text-base">
              Live IoT Storage Context & Post-Harvest Risk Analysis
            </h3>
            <p className="text-[11px] text-[#5F6E64]">
              Arduino DHT11 telemetry paired with APMC price forecast for post-harvest quality & selling decisions
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${hwBadge.cls}`}>
            <span className={`h-2 w-2 rounded-full ${hwBadge.dot} ${isConnected ? 'animate-pulse' : ''}`} />
            Hardware: {hwBadge.text}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase ${statusTone}`}
          >
            {storageEvaluation.condition === 'CRITICAL' ? (
              <ShieldAlert className="h-3.5 w-3.5" />
            ) : storageEvaluation.condition === 'WARNING' ? (
              <AlertTriangle className="h-3.5 w-3.5" />
            ) : storageEvaluation.condition === 'OPTIMAL' ? (
              <ShieldCheck className="h-3.5 w-3.5" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" />
            )}
            {storageEvaluation.label}
          </span>
        </div>
      </div>

      {/* Key Live Telemetry Summary Strip */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-[#DCE5DE] bg-[#FAFBF9] p-3 dark:border-neutral-800">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
            Selected Crop
          </div>
          <div className="mt-1 truncate text-sm font-bold text-[#113825]">{monitoredCrop}</div>
        </div>

        <div className="rounded-xl border border-[#DCE5DE] bg-[#FAFBF9] p-3 dark:border-neutral-800">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
            <span>Temperature</span>
            <Thermometer className="h-3.5 w-3.5 text-[#1E6B43]" />
          </div>
          <div className="font-mono-num mt-1 text-sm font-bold text-[#113825]">
            {isConnected ? `${sensor.temp!.toFixed(1)}°C` : 'Offline'}
          </div>
          <div className="font-mono-num text-[10px] text-[#5F6E64]">
            Limit: {sensor ? `${sensor.tempMin}–${sensor.tempMax}°C` : '—'}
          </div>
        </div>

        <div className="rounded-xl border border-[#DCE5DE] bg-[#FAFBF9] p-3 dark:border-neutral-800">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
            <span>Humidity</span>
            <Droplets className="h-3.5 w-3.5 text-[#1E6B43]" />
          </div>
          <div className="font-mono-num mt-1 text-sm font-bold text-[#113825]">
            {isConnected ? `${sensor.hum!.toFixed(1)}%` : 'Offline'}
          </div>
          <div className="font-mono-num text-[10px] text-[#5F6E64]">
            Limit: {sensor ? `${sensor.humMin}–${sensor.humMax}%` : '—'}
          </div>
        </div>

        <div className="rounded-xl border border-[#DCE5DE] bg-[#FAFBF9] p-3 dark:border-neutral-800">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
            Storage Status
          </div>
          <div className="mt-1 text-sm font-bold text-[#113825]">{storageEvaluation.label}</div>
          <div className="text-[10px] text-[#5F6E64]">
            Spoilage Risk: {isConnected ? (storageEvaluation.spoilageRisk ? 'YES' : 'LOW') : 'Unverified'}
          </div>
        </div>

        <div className="rounded-xl border border-[#DCE5DE] bg-[#FAFBF9] p-3 dark:border-neutral-800">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
            <span>APMC Trend</span>
            <Cpu className="h-3.5 w-3.5 text-[#1E6B43]" />
          </div>
          <div className="mt-1 text-sm font-bold text-[#113825]">
            {forecast.status === 'ready'
              ? `${forecast.trend} (${forecast.expectedChangePct !== null && forecast.expectedChangePct >= 0 ? '+' : ''}${forecast.expectedChangePct ?? 0}%)`
              : forecast.statusLabel}
          </div>
          <div className="truncate text-[10px] text-[#5F6E64]">{marketCommodity}</div>
        </div>
      </div>

      {/* Storage Suitability & Selling Decision Insight */}
      <div className={`mt-4 rounded-xl border p-3.5 text-xs ${statusTone}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
          <span>{advisory.suitabilityBadge}</span>
          {sensor?.lastUpdated && (
            <span className="font-mono-num text-[11px] font-medium opacity-85">
              Sensor Update: {isConnected ? sensor.lastUpdated : 'Offline'}
            </span>
          )}
        </div>

        {storageEvaluation.violations.length > 0 && (
          <ul className="mt-2 space-y-1 font-semibold">
            {storageEvaluation.violations.map((v) => (
              <li key={v}>• Threshold Crossed: {v}</li>
            ))}
          </ul>
        )}

        {storageEvaluation.warnings.length > 0 && (
          <ul className="mt-2 space-y-1 font-semibold">
            {storageEvaluation.warnings.map((w) => (
              <li key={w}>• Boundary Warning: {w}</li>
            ))}
          </ul>
        )}

        <p className="mt-2 leading-relaxed">{advisory.sellingGuidance}</p>

        {!compact && (
          <p className="mt-2 border-t border-current/15 pt-2 text-[11px] opacity-90">
            <strong>Post-Harvest Quality Note:</strong> {storageEvaluation.qualityAdvice}
          </p>
        )}

        {advisory.cropMismatchNote && (
          <p className="mt-1.5 text-[11px] font-medium opacity-90">{advisory.cropMismatchNote}</p>
        )}

        <p className="mt-2 text-[10px] opacity-75">
          Model Separation Guarantee: APMC price forecasts are computed exclusively from verified KRAMA/SUJALA-III mandi price series and district weather; DHT11 warehouse readings inform post-harvest storage suitability and holding-risk decisions without altering market price regression weights.
        </p>
      </div>
    </section>
  );
}
