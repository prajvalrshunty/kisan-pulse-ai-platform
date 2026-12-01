import { CheckCircle2, ExternalLink, KeyRound, Lock, ShieldAlert } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type { SourceStatus } from '../types/market';

interface AboutSourcesViewProps {
  sources: SourceStatus[];
  t: TranslationStrings;
}

export function AboutSourcesView({ sources, t }: AboutSourcesViewProps) {
  return (
    <div className="space-y-5">
      <div className="card-hover rounded-2xl border border-[#DCE5DE] bg-white p-6 shadow-xs">
        <h2 className="font-serif-display text-2xl text-[#113825]">{t.about.title}</h2>
        <p className="mt-2 text-xs leading-relaxed text-[#4A5A50]">{t.about.intro}</p>
      </div>

      {/* Live Source Connection Status */}
      <div className="card-hover rounded-2xl border border-[#DCE5DE] bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-sm font-semibold text-[#113825]">{t.about.matrixTitle}</h3>
        <div className="space-y-3">
          {sources.map((src) => {
            const Icon =
              src.status === 'connected'
                ? CheckCircle2
                : src.status === 'needs_api_key'
                ? KeyRound
                : src.status === 'captcha_gated'
                ? Lock
                : ShieldAlert;

            const badgeColor =
              src.status === 'connected'
                ? 'bg-emerald-100 text-emerald-800'
                : src.status === 'needs_api_key'
                ? 'bg-amber-100 text-amber-900'
                : src.status === 'captcha_gated'
                ? 'bg-slate-100 text-slate-700'
                : 'bg-red-100 text-red-800';

            return (
              <div
                key={src.id}
                className="tile-hover flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#E2E8E3] bg-[#FAFBF9] p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Icon className="h-4 w-4 text-[#1E6B43]" />
                    <span className="text-sm font-semibold text-[#113825]">{src.name}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${badgeColor}`}>
                      {src.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#4A5A50]">{src.detail}</p>
                  <div className="mt-1.5 flex flex-wrap gap-4 text-[11px] text-[#6B7A70]">
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#1E6B43] hover:underline"
                    >
                      {t.about.officialPortal} <ExternalLink className="h-3 w-3" />
                    </a>
                    {src.lastFetchedAt && (
                      <span className="font-mono-num">
                        {t.split.lastFetchTime}: {new Date(src.lastFetchedAt).toLocaleString('en-IN')}
                      </span>
                    )}
                    {src.latestObservationDate && (
                      <span className="font-mono-num">
                        {t.latestObs}: {src.latestObservationDate}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Technical Documentation Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="card-hover rounded-2xl border border-[#DCE5DE] bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-[#113825]">{t.about.findingsTitle}</h3>
          <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#4A5A50]">
            <li>
              <strong>KRAMA (krama.karnataka.gov.in):</strong> Official Karnataka State Agricultural Marketing Board portal. Serves live & 25-year historical daily APMC observations across 174 markets and 271 commodities with District, Variety, Grade, Arrivals, Unit, Min, Max, and Modal prices. Accessed via minimal serverless proxy (`/api/krama`) to handle IIS CORS headers.
            </li>
            <li>
              <strong>SUJALA-III LRI / KAPC (sujala3lri.karnataka.gov.in):</strong> Public Karnataka Watershed Dept. `LRI_WebService.asmx` returning live KAPC quotes across active APMCs (`GetAPMCMasters` & `GetMarketPriceFromKAPC`).
            </li>
            <li>
              <strong>AGMARKNET 2.0 (agmarknet.gov.in):</strong> Public filter endpoint provides authoritative 32 Karnataka districts & 167 APMC market mappings. Report endpoints return `TOKEN_OR_CAPTCHA_REQUIRED` and are never bypassed.
            </li>
            <li>
              <strong>data.gov.in (Resource 9ef84268-d588-465a-a308-a864a43d0070):</strong> Requires individual OGD `DATA_GOV_API_KEY`. Supported via secure server-side `/api/agmarknet` proxy when configured.
            </li>
          </ul>
        </div>

        <div className="card-hover rounded-2xl border border-[#DCE5DE] bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-[#113825]">{t.about.principlesTitle}</h3>
          <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#4A5A50]">
            <li>
              <strong>Zero Synthetic Data:</strong> Never trains on single-point observations or creates artificial history. Requires at least 14 dated observations of a consistent Variety & Grade.
            </li>
            <li>
              <strong>Walk-Forward Validation:</strong> Evaluates Holt Damped Exponential Smoothing, Ridge-ARX (with lags, MAs, momentum, volatility, arrivals, seasonality & Open-Meteo weather), Gradient Boosted Regression Trees (GBRT), and Differenced AR(3) strictly out-of-sample.
            </li>
            <li>
              <strong>Calibrated Uncertainty:</strong> Prediction bands reflect actual walk-forward horizon RMSE rather than arbitrary percentages.
            </li>
            <li>
              <strong>Strict Labeling:</strong> Every figure carries an explicit `ACTUAL MARKET DATA`, `AI FORECAST`, `STALE DATA`, or `INSUFFICIENT DATA` badge.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
