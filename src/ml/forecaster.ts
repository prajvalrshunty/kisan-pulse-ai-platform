import type { DailyWeatherPoint } from '../services/weatherService';
import type {
  BacktestPoint,
  ForecastDayPrediction,
  ForecastReliability,
  ForecastResult,
  MarketObservation,
  ModelValidationMetrics,
  PriceTrendDirection,
} from '../types/market';

export const MODEL_VERSION = 'kisan-pulse-ml-v2.1.0';
export const MIN_OBSERVATIONS_FOR_FORECAST = 14;

interface AlignedPoint {
  date: string;
  modal: number;
  min: number;
  max: number;
  arrivals: number | null;
  isObserved: boolean;
  weather?: DailyWeatherPoint;
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function diffDays(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function stdDev(arr: number[]): number {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return Math.sqrt(arr.reduce((s, v) => s + (v - m) ** 2, 0) / (arr.length - 1));
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/**
 * Selects the most consistent (variety, grade) series for a given market & commodity.
 * Ensures we never mix incompatible varieties or grades inside one training series.
 */
export function selectConsistentSeries(
  observations: MarketObservation[],
  preferredVariety?: string,
  preferredGrade?: string
): {
  series: MarketObservation[];
  variety: string;
  grade: string;
} {
  if (observations.length === 0) {
    return { series: [], variety: 'Standard', grade: 'FAQ' };
  }

  const groups = new Map<string, MarketObservation[]>();
  for (const obs of observations) {
    const key = `${obs.variety}||${obs.grade}`;
    const list = groups.get(key) || [];
    list.push(obs);
    groups.set(key, list);
  }

  if (preferredVariety && preferredGrade) {
    const exact = groups.get(`${preferredVariety}||${preferredGrade}`);
    if (exact && exact.length > 0) {
      return {
        series: deduplicateByDate(exact),
        variety: preferredVariety,
        grade: preferredGrade,
      };
    }
  }

  // Pick the group with highest observation count (tie-broken by latest arrivalDate)
  let bestKey = '';
  let bestScore = -1;
  for (const [key, list] of groups.entries()) {
    const unique = deduplicateByDate(list);
    const latest = unique[unique.length - 1]?.arrivalDate || '';
    const recencyBonus = latest >= addDays(new Date().toISOString().slice(0, 10), -14) ? 5 : 0;
    const score = unique.length + recencyBonus;
    if (score > bestScore) {
      bestScore = score;
      bestKey = key;
    }
  }

  const chosen = deduplicateByDate(groups.get(bestKey) || observations);
  return {
    series: chosen,
    variety: chosen[0]?.variety || 'Standard',
    grade: chosen[0]?.grade || 'FAQ',
  };
}

function deduplicateByDate(list: MarketObservation[]): MarketObservation[] {
  const byDate = new Map<string, MarketObservation>();
  for (const obs of list) {
    byDate.set(obs.arrivalDate, obs);
  }
  return [...byDate.values()].sort((a, b) => a.arrivalDate.localeCompare(b.arrivalDate));
}

/**
 * Aligns observed market trading days onto a calendar grid using causal last-observation
 * carry-forward ONLY for non-trading gaps (Sundays/holidays), marking `isObserved=false`
 * so walk-forward metrics are computed strictly against genuine market observations.
 */
function buildCalendarSeries(
  obs: MarketObservation[],
  weatherMap?: Map<string, DailyWeatherPoint>
): AlignedPoint[] {
  if (obs.length === 0) return [];
  const byDate = new Map(obs.map((o) => [o.arrivalDate, o]));
  const start = obs[0].arrivalDate;
  const end = obs[obs.length - 1].arrivalDate;
  const totalDays = Math.min(diffDays(start, end), 365);

  const out: AlignedPoint[] = [];
  let lastValid = obs[0];
  for (let i = 0; i <= totalDays; i++) {
    const date = addDays(start, i);
    const exact = byDate.get(date);
    if (exact) {
      lastValid = exact;
      out.push({
        date,
        modal: exact.modalPrice,
        min: exact.minPrice,
        max: exact.maxPrice,
        arrivals: exact.arrivalQty,
        isObserved: true,
        weather: weatherMap?.get(date),
      });
    } else {
      out.push({
        date,
        modal: lastValid.modalPrice,
        min: lastValid.minPrice,
        max: lastValid.maxPrice,
        arrivals: lastValid.arrivalQty,
        isObserved: false,
        weather: weatherMap?.get(date),
      });
    }
  }
  return out;
}

// ============================================================================
// MODEL 1: Holt's Damped Double Exponential Smoothing
// ============================================================================
function runHoltDamped(
  values: number[],
  alpha: number,
  beta: number,
  phi: number,
  horizon: number
): number[] {
  if (values.length === 0) return Array(horizon).fill(0);
  if (values.length === 1) return Array(horizon).fill(values[0]);

  let level = values[0];
  let trend = (values[Math.min(3, values.length - 1)] - values[0]) / Math.min(3, values.length - 1);

  for (let i = 1; i < values.length; i++) {
    const prevLevel = level;
    level = alpha * values[i] + (1 - alpha) * (level + phi * trend);
    trend = beta * (level - prevLevel) + (1 - beta) * phi * trend;
  }

  const preds: number[] = [];
  let phiSum = 0;
  for (let h = 1; h <= horizon; h++) {
    phiSum += phi ** h;
    preds.push(Math.max(1, level + phiSum * trend));
  }
  return preds;
}

function fitAndForecastHoltDamped(values: number[], horizon: number): number[] {
  const alphas = [0.25, 0.45, 0.65, 0.8];
  const betas = [0.05, 0.15, 0.3];
  const phis = [0.75, 0.88, 0.96];

  let bestParams = { alpha: 0.45, beta: 0.15, phi: 0.88 };
  let bestSse = Infinity;

  if (values.length >= 10) {
    const evalStart = Math.max(4, Math.floor(values.length * 0.5));
    for (const alpha of alphas) {
      for (const beta of betas) {
        for (const phi of phis) {
          let sse = 0;
          for (let t = evalStart; t < values.length; t++) {
            const p = runHoltDamped(values.slice(0, t), alpha, beta, phi, 1)[0];
            sse += (values[t] - p) ** 2;
          }
          if (sse < bestSse) {
            bestSse = sse;
            bestParams = { alpha, beta, phi };
          }
        }
      }
    }
  }

  return runHoltDamped(values, bestParams.alpha, bestParams.beta, bestParams.phi, horizon);
}

// ============================================================================
// Causal Feature Matrix Builder (strictly backward-looking)
// ============================================================================
function buildFeatureVector(
  series: AlignedPoint[],
  idx: number,
  useArrivals: boolean,
  useWeather: boolean,
  targetWeather?: DailyWeatherPoint
): number[] {
  const curr = series[idx];
  const getModal = (lag: number) => series[Math.max(0, idx - lag)].modal;

  const p0 = getModal(0);
  const p1 = getModal(1);
  const p2 = getModal(2);
  const p3 = getModal(3);
  const p7 = getModal(7);

  const win5 = series.slice(Math.max(0, idx - 4), idx + 1).map((x) => x.modal);
  const win14 = series.slice(Math.max(0, idx - 13), idx + 1).map((x) => x.modal);
  const ma5 = mean(win5);
  const ma14 = mean(win14);
  const vol7 = stdDev(series.slice(Math.max(0, idx - 6), idx + 1).map((x) => x.modal)) / Math.max(1, ma5);

  const momentum5 = (ma5 - ma14) / Math.max(1, ma14);
  const ret1 = (p0 - p1) / Math.max(1, p1);
  const ret3 = (p0 - p3) / Math.max(1, p3);
  const spreadRatio = (curr.max - curr.min) / Math.max(1, p0);

  const d = new Date(`${curr.date}T00:00:00Z`);
  const dow = d.getUTCDay();
  const sinDow = Math.sin((2 * Math.PI * dow) / 7);
  const cosDow = Math.cos((2 * Math.PI * dow) / 7);

  const feats = [
    1, // bias
    p0,
    p1,
    p2,
    p7,
    ma5,
    ma14,
    momentum5 * p0,
    ret1 * p0,
    ret3 * p0,
    vol7 * p0,
    spreadRatio * p0,
    sinDow * p0 * 0.05,
    cosDow * p0 * 0.05,
  ];

  if (useArrivals) {
    const arrWin = series
      .slice(Math.max(0, idx - 6), idx + 1)
      .map((x) => x.arrivals)
      .filter((v): v is number => v !== null && v > 0);
    const avgArr = arrWin.length > 0 ? mean(arrWin) : 1;
    const currArr = curr.arrivals && curr.arrivals > 0 ? curr.arrivals : avgArr;
    const arrPressure = Math.log((currArr + 1) / (avgArr + 1));
    feats.push(arrPressure * p0 * 0.1);
  }

  if (useWeather) {
    const w = targetWeather || curr.weather;
    const rain = w ? Math.min(w.precipMm, 80) / 80 : 0;
    const tempAvg = w ? (w.tempMax + w.tempMin) / 2 - 25 : 0;
    feats.push(rain * p0 * 0.05, (tempAvg / 15) * p0 * 0.05);
  }

  return feats;
}

// Solve linear system A * x = b via Gaussian elimination with partial pivoting
function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = A.length;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[maxRow][col])) maxRow = r;
    }
    [M[col], M[maxRow]] = [M[maxRow], M[col]];
    if (Math.abs(M[col][col]) < 1e-10) return null;

    const pivot = M[col][col];
    for (let j = col; j <= n; j++) M[col][j] /= pivot;

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let j = col; j <= n; j++) {
        M[r][j] -= factor * M[col][j];
      }
    }
  }

  return M.map((row) => row[n]);
}

// ============================================================================
// MODEL 2: Ridge Autoregressive Multi-Feature Regression (Ridge-ARX)
// ============================================================================
function fitAndForecastRidgeARX(
  series: AlignedPoint[],
  horizon: number,
  useArrivals: boolean,
  useWeather: boolean,
  futureWeather?: Map<string, DailyWeatherPoint>
): number[] {
  const lastIdx = series.length - 1;
  const minTrainIdx = Math.min(7, Math.max(2, Math.floor(series.length * 0.2)));
  const preds: number[] = [];
  const lastModal = series[lastIdx].modal;

  for (let h = 1; h <= horizon; h++) {
    const X: number[][] = [];
    const y: number[] = [];

    for (let t = minTrainIdx; t + h < series.length; t++) {
      if (!series[t + h].isObserved && series.length > 20) continue;
      const fw = useWeather ? series[t + h].weather : undefined;
      X.push(buildFeatureVector(series, t, useArrivals, useWeather, fw));
      // Predict delta from t to t+h for numerical stability
      y.push(series[t + h].modal - series[t].modal);
    }

    if (X.length < 6) {
      preds.push(lastModal);
      continue;
    }

    const d = X[0].length;
    // Scale features by sample std to apply uniform Ridge regularization
    const colScales = Array.from({ length: d }, (_, j) => {
      if (j === 0) return 1;
      const col = X.map((row) => row[j]);
      return Math.max(1e-6, stdDev(col));
    });

    const Xs = X.map((row) => row.map((v, j) => (j === 0 ? 1 : v / colScales[j])));
    const XtX: number[][] = Array.from({ length: d }, () => Array(d).fill(0));
    const Xty: number[] = Array(d).fill(0);
    const lambda = 6.0;

    for (let i = 0; i < Xs.length; i++) {
      for (let j = 0; j < d; j++) {
        Xty[j] += Xs[i][j] * y[i];
        for (let k = j; k < d; k++) {
          XtX[j][k] += Xs[i][j] * Xs[i][k];
        }
      }
    }
    for (let j = 0; j < d; j++) {
      for (let k = 0; k < j; k++) XtX[j][k] = XtX[k][j];
      if (j > 0) XtX[j][j] += lambda;
    }

    const w = solveLinearSystem(XtX, Xty);
    if (!w) {
      preds.push(lastModal);
      continue;
    }

    const targetDate = addDays(series[lastIdx].date, h);
    const featLast = buildFeatureVector(
      series,
      lastIdx,
      useArrivals,
      useWeather,
      futureWeather?.get(targetDate)
    );
    const scaledLast = featLast.map((v, j) => (j === 0 ? 1 : v / colScales[j]));
    const predDelta = scaledLast.reduce((s, v, j) => s + v * w[j], 0);
    // Bound extreme extrapolation to +/- 35% of recent price
    const rawPred = lastModal + predDelta;
    preds.push(Math.max(1, clamp(rawPred, lastModal * 0.65, lastModal * 1.35)));
  }

  return preds;
}

// ============================================================================
// MODEL 3: Gradient Boosted Regression Trees (GBRT)
// ============================================================================
interface DecisionStump {
  featureIdx: number;
  threshold: number;
  leftVal: number;
  rightVal: number;
}

function fitStump(X: number[][], residuals: number[]): DecisionStump {
  const n = X.length;
  const d = X[0].length;
  let bestFeature = 1;
  let bestThreshold = 0;
  let bestLeft = mean(residuals);
  let bestRight = bestLeft;
  let bestLoss = Infinity;

  for (let f = 1; f < d; f++) {
    const vals = [...new Set(X.map((row) => row[f]))].sort((a, b) => a - b);
    if (vals.length < 2) continue;
    // Evaluate up to 12 quantile candidate splits per feature
    const step = Math.max(1, Math.floor(vals.length / 12));
    for (let idx = 0; idx < vals.length - 1; idx += step) {
      const thresh = (vals[idx] + vals[idx + 1]) / 2;
      let lSum = 0;
      let lCnt = 0;
      let rSum = 0;
      let rCnt = 0;
      for (let i = 0; i < n; i++) {
        if (X[i][f] <= thresh) {
          lSum += residuals[i];
          lCnt++;
        } else {
          rSum += residuals[i];
          rCnt++;
        }
      }
      if (lCnt < 2 || rCnt < 2) continue;
      const lMean = lSum / lCnt;
      const rMean = rSum / rCnt;
      let loss = 0;
      for (let i = 0; i < n; i++) {
        const pred = X[i][f] <= thresh ? lMean : rMean;
        loss += (residuals[i] - pred) ** 2;
      }
      if (loss < bestLoss) {
        bestLoss = loss;
        bestFeature = f;
        bestThreshold = thresh;
        bestLeft = lMean;
        bestRight = rMean;
      }
    }
  }

  return {
    featureIdx: bestFeature,
    threshold: bestThreshold,
    leftVal: bestLeft,
    rightVal: bestRight,
  };
}

function fitAndForecastGBRT(
  series: AlignedPoint[],
  horizon: number,
  useArrivals: boolean,
  useWeather: boolean,
  futureWeather?: Map<string, DailyWeatherPoint>
): number[] {
  const lastIdx = series.length - 1;
  const minTrainIdx = Math.min(7, Math.max(2, Math.floor(series.length * 0.2)));
  const lastModal = series[lastIdx].modal;
  const preds: number[] = [];

  for (let h = 1; h <= horizon; h++) {
    const X: number[][] = [];
    const y: number[] = [];

    for (let t = minTrainIdx; t + h < series.length; t++) {
      if (!series[t + h].isObserved && series.length > 20) continue;
      const fw = useWeather ? series[t + h].weather : undefined;
      X.push(buildFeatureVector(series, t, useArrivals, useWeather, fw));
      y.push(series[t + h].modal - series[t].modal);
    }

    if (X.length < 8) {
      preds.push(lastModal);
      continue;
    }

    const base = mean(y);
    const currentPreds = Array(y.length).fill(base);
    const stumps: DecisionStump[] = [];
    const lr = 0.08;
    const nTrees = 30;

    for (let iter = 0; iter < nTrees; iter++) {
      const residuals = y.map((val, i) => val - currentPreds[i]);
      const stump = fitStump(X, residuals);
      stumps.push(stump);
      for (let i = 0; i < X.length; i++) {
        const delta = X[i][stump.featureIdx] <= stump.threshold ? stump.leftVal : stump.rightVal;
        currentPreds[i] += lr * delta;
      }
    }

    const targetDate = addDays(series[lastIdx].date, h);
    const featLast = buildFeatureVector(
      series,
      lastIdx,
      useArrivals,
      useWeather,
      futureWeather?.get(targetDate)
    );
    let predDelta = base;
    for (const stump of stumps) {
      predDelta +=
        lr * (featLast[stump.featureIdx] <= stump.threshold ? stump.leftVal : stump.rightVal);
    }

    const rawPred = lastModal + predDelta;
    preds.push(Math.max(1, clamp(rawPred, lastModal * 0.65, lastModal * 1.35)));
  }

  return preds;
}

// ============================================================================
// MODEL 4: Differenced Autoregressive AR(3) with Mean-Reverting Anchor
// ============================================================================
function fitAndForecastARDiff(values: number[], horizon: number): number[] {
  if (values.length < 6) return Array(horizon).fill(values[values.length - 1] || 0);
  const diffs: number[] = [];
  for (let i = 1; i < values.length; i++) {
    diffs.push(values[i] - values[i - 1]);
  }

  const X: number[][] = [];
  const y: number[] = [];
  for (let t = 3; t < diffs.length; t++) {
    X.push([1, diffs[t - 1], diffs[t - 2], diffs[t - 3]]);
    y.push(diffs[t]);
  }

  let w = [0, 0.25, -0.1, -0.05];
  if (X.length >= 6) {
    const d = 4;
    const XtX: number[][] = Array.from({ length: d }, () => Array(d).fill(0));
    const Xty: number[] = Array(d).fill(0);
    for (let i = 0; i < X.length; i++) {
      for (let j = 0; j < d; j++) {
        Xty[j] += X[i][j] * y[i];
        for (let k = j; k < d; k++) XtX[j][k] += X[i][j] * X[i][k];
      }
    }
    for (let j = 0; j < d; j++) {
      for (let k = 0; k < j; k++) XtX[j][k] = XtX[k][j];
      if (j > 0) XtX[j][j] += 4.0;
    }
    const solved = solveLinearSystem(XtX, Xty);
    if (solved) w = solved;
  }

  const histDiffs = [...diffs];
  const anchor = mean(values.slice(-Math.min(14, values.length)));
  let curr = values[values.length - 1];
  const preds: number[] = [];

  for (let h = 1; h <= horizon; h++) {
    const n = histDiffs.length;
    const rawDiff =
      w[0] +
      w[1] * (histDiffs[n - 1] ?? 0) +
      w[2] * (histDiffs[n - 2] ?? 0) +
      w[3] * (histDiffs[n - 3] ?? 0);
    // Slight mean-reversion pull toward 14-day equilibrium
    const reversion = 0.06 * (anchor - curr);
    const dampedDiff = clamp(rawDiff * 0.85 + reversion, -curr * 0.12, curr * 0.12);
    curr = Math.max(1, curr + dampedDiff);
    histDiffs.push(dampedDiff);
    preds.push(curr);
  }

  return preds;
}

// ============================================================================
// Chronological Walk-Forward Validation & Main Forecasting Pipeline
// ============================================================================
function computeErrorMetrics(actuals: number[], preds: number[]): Omit<ModelValidationMetrics, 'modelId' | 'modelLabel' | 'foldCount'> {
  const n = actuals.length;
  if (n === 0) return { mae: 0, rmse: 0, mape: 0, smape: 0, wape: 0 };

  let absErr = 0;
  let sqErr = 0;
  let pctErr = 0;
  let smapeSum = 0;
  let sumActual = 0;

  for (let i = 0; i < n; i++) {
    const a = actuals[i];
    const p = preds[i];
    const err = Math.abs(a - p);
    absErr += err;
    sqErr += err * err;
    sumActual += a;
    if (a > 0) pctErr += err / a;
    const denom = (Math.abs(a) + Math.abs(p)) / 2;
    if (denom > 0) smapeSum += err / denom;
  }

  return {
    mae: Math.round((absErr / n) * 10) / 10,
    rmse: Math.round(Math.sqrt(sqErr / n) * 10) / 10,
    mape: Math.round((pctErr / n) * 1000) / 10,
    smape: Math.round((smapeSum / n) * 1000) / 10,
    wape: sumActual > 0 ? Math.round((absErr / sumActual) * 1000) / 10 : 0,
  };
}

export function generateCropPriceForecast(params: {
  observations: MarketObservation[];
  commodity: string;
  market: string;
  district: string;
  preferredVariety?: string;
  preferredGrade?: string;
  weatherMap?: Map<string, DailyWeatherPoint>;
}): ForecastResult {
  const generatedAt = new Date().toISOString();
  const { series: rawSeries, variety, grade } = selectConsistentSeries(
    params.observations,
    params.preferredVariety,
    params.preferredGrade
  );

  const obsCount = rawSeries.length;
  const latestObs = rawSeries[obsCount - 1] || null;
  const historySpanDays =
    obsCount >= 2 ? diffDays(rawSeries[0].arrivalDate, rawSeries[obsCount - 1].arrivalDate) : 0;

  if (obsCount < MIN_OBSERVATIONS_FOR_FORECAST) {
    return {
      status: 'insufficient_data',
      statusLabel: 'INSUFFICIENT DATA',
      reason: `Only ${obsCount} verified dated observation(s) found for ${params.commodity} (${variety} / ${grade}) at ${params.market}. At least ${MIN_OBSERVATIONS_FOR_FORECAST} distinct historical market observations are required to run chronological walk-forward validation without fabricating prices.`,
      commodity: params.commodity,
      market: params.market,
      district: params.district,
      variety,
      grade,
      unit: 'INR/quintal',
      modelType: 'Unavailable (Insufficient History)',
      modelVersion: MODEL_VERSION,
      latestTrainingDate: latestObs?.arrivalDate || null,
      latestObservedModal: latestObs?.modalPrice || null,
      observationCount: obsCount,
      historySpanDays,
      arrivalCoveragePct: 0,
      weatherUsed: false,
      days: [],
      trend: 'Stable',
      expectedChangePct: null,
      trendExplanation: 'Forecast unavailable due to insufficient historical market observations.',
      allowRecommendation: false,
      recommendationText: 'No sell/hold guidance issued when historical data is insufficient.',
      selectedMetrics: null,
      allCandidateMetrics: [],
      backtestPoints: [],
      reliability: {
        level: 'Unreliable',
        score: 0,
        validationScore: 0,
        historyCountScore: Math.round((obsCount / MIN_OBSERVATIONS_FOR_FORECAST) * 25),
        freshnessScore: 0,
        volatilityScore: 0,
        reasons: [`Insufficient observations (${obsCount}/${MIN_OBSERVATIONS_FOR_FORECAST} minimum)`],
      },
      generatedAt,
    };
  }

  const aligned = buildCalendarSeries(rawSeries, params.weatherMap);
  const arrivalObsCount = rawSeries.filter((r) => r.arrivalQty !== null && r.arrivalQty > 0).length;
  const arrivalCoveragePct = Math.round((arrivalObsCount / obsCount) * 100);
  const useArrivals = arrivalCoveragePct >= 50;

  const weatherCoverageCount = aligned.filter((p) => p.weather !== undefined).length;
  const useWeather = aligned.length > 0 && weatherCoverageCount / aligned.length >= 0.8;

  // Determine chronological walk-forward origins (last ~30% of observed days, min 5 origins, max 12)
  const observedIndices = aligned
    .map((pt, i) => (pt.isObserved ? i : -1))
    .filter((i) => i >= Math.max(10, Math.floor(aligned.length * 0.55)));

  const maxOrigins = Math.min(12, Math.max(4, observedIndices.length - 1));
  const step = Math.max(1, Math.floor(observedIndices.length / maxOrigins));
  const origins: number[] = [];
  for (let i = 0; i < observedIndices.length - 1 && origins.length < maxOrigins; i += step) {
    origins.push(observedIndices[i]);
  }

  type ModelId = ModelValidationMetrics['modelId'];
  const modelCatalog: Array<{ id: ModelId; label: string }> = [
    { id: 'Holt-Damped-ES', label: 'Holt Damped Exponential Smoothing' },
    { id: 'Ridge-ARX', label: 'Ridge Autoregressive (ARX)' },
    { id: 'Gradient-Boosting-Trees', label: 'Gradient Boosted Trees (GBRT)' },
    { id: 'AR-Diff', label: 'Differenced AR(3) Time-Series' },
  ];

  const evalStore = new Map<
    ModelId,
    { actuals: number[]; preds: number[]; horizonErrors: number[][]; backtest: BacktestPoint[] }
  >();
  for (const m of modelCatalog) {
    evalStore.set(m.id, {
      actuals: [],
      preds: [],
      horizonErrors: [[], [], [], [], []],
      backtest: [],
    });
  }

  for (const originIdx of origins) {
    const trainAligned = aligned.slice(0, originIdx + 1);
    const trainValues = trainAligned.map((p) => p.modal);

    const maxH = Math.min(5, aligned.length - 1 - originIdx);
    if (maxH < 1) continue;

    const forecastsByModel: Record<ModelId, number[]> = {
      'Holt-Damped-ES': fitAndForecastHoltDamped(trainValues, maxH),
      'Ridge-ARX': fitAndForecastRidgeARX(trainAligned, maxH, useArrivals, useWeather, params.weatherMap),
      'Gradient-Boosting-Trees': fitAndForecastGBRT(
        trainAligned,
        maxH,
        useArrivals,
        useWeather,
        params.weatherMap
      ),
      'AR-Diff': fitAndForecastARDiff(trainValues, maxH),
    };

    for (let h = 1; h <= maxH; h++) {
      const targetPt = aligned[originIdx + h];
      if (!targetPt.isObserved) continue;

      for (const m of modelCatalog) {
        const pred = forecastsByModel[m.id][h - 1];
        const store = evalStore.get(m.id)!;
        store.actuals.push(targetPt.modal);
        store.preds.push(pred);
        store.horizonErrors[h - 1].push(Math.abs(targetPt.modal - pred));
        if (h === 1 || !store.backtest.some((b) => b.date === targetPt.date)) {
          store.backtest.push({
            date: targetPt.date,
            actualModal: targetPt.modal,
            predictedModal: Math.round(pred),
          });
        }
      }
    }
  }

  const allMetrics: ModelValidationMetrics[] = modelCatalog
    .map((m) => {
      const store = evalStore.get(m.id)!;
      const stats = computeErrorMetrics(store.actuals, store.preds);
      return {
        modelId: m.id,
        modelLabel: m.label,
        ...stats,
        foldCount: store.actuals.length,
      };
    })
    .filter((m) => m.foldCount > 0)
    .sort((a, b) => a.rmse - b.rmse || a.smape - b.smape);

  const winning = allMetrics[0] || {
    modelId: 'Holt-Damped-ES' as ModelId,
    modelLabel: 'Holt Damped Exponential Smoothing',
    mae: 0,
    rmse: 0,
    mape: 0,
    smape: 0,
    wape: 0,
    foldCount: 0,
  };

  // Retrain winning model on ALL verified observations up to latest date
  const fullValues = aligned.map((p) => p.modal);
  let futureModals: number[];
  switch (winning.modelId) {
    case 'Ridge-ARX':
      futureModals = fitAndForecastRidgeARX(aligned, 5, useArrivals, useWeather, params.weatherMap);
      break;
    case 'Gradient-Boosting-Trees':
      futureModals = fitAndForecastGBRT(aligned, 5, useArrivals, useWeather, params.weatherMap);
      break;
    case 'AR-Diff':
      futureModals = fitAndForecastARDiff(fullValues, 5);
      break;
    case 'Holt-Damped-ES':
    default:
      futureModals = fitAndForecastHoltDamped(fullValues, 5);
      break;
  }

  // Empirical min/max spread ratios from recent 14 observed days
  const recentObs = rawSeries.slice(-Math.min(14, rawSeries.length));
  const minRatio = clamp(mean(recentObs.map((r) => r.minPrice / Math.max(1, r.modalPrice))), 0.25, 1.0);
  const maxRatio = clamp(mean(recentObs.map((r) => r.maxPrice / Math.max(1, r.modalPrice))), 1.0, 2.5);

  const winningStore = evalStore.get(winning.modelId);
  const baseRmse = winning.rmse > 0 ? winning.rmse : Math.max(50, stdDev(recentObs.map((r) => r.modalPrice)));
  const anchorDate = rawSeries[rawSeries.length - 1].arrivalDate;

  const days: ForecastDayPrediction[] = futureModals.map((rawModal, idx) => {
    const horizon = (idx + 1) as 1 | 2 | 3 | 4 | 5;
    const modal = Math.max(1, Math.round(rawModal));
    const minVal = Math.max(1, Math.min(modal, Math.round(modal * minRatio)));
    const maxVal = Math.max(modal, Math.round(modal * maxRatio));

    const hErrors = winningStore?.horizonErrors[idx] || [];
    const hRmse =
      hErrors.length >= 2
        ? Math.sqrt(mean(hErrors.map((e) => e * e)))
        : baseRmse * Math.sqrt(horizon * 0.75);
    const interval = Math.max(25, Math.round(1.28 * hRmse)); // ~80% empirical prediction band

    return {
      horizon,
      date: addDays(anchorDate, horizon),
      predictedMin: minVal,
      predictedModal: modal,
      predictedMax: maxVal,
      lowerBound: Math.max(1, modal - interval),
      upperBound: modal + interval,
      label: 'AI FORECAST',
    };
  });

  const latestModal = rawSeries[rawSeries.length - 1].modalPrice;
  const day5Modal = days[4].predictedModal;
  const expectedChangePct = Math.round(((day5Modal - latestModal) / Math.max(1, latestModal)) * 1000) / 10;

  let trend: PriceTrendDirection = 'Stable';
  if (expectedChangePct > 1.5) trend = 'Increasing';
  else if (expectedChangePct < -1.5) trend = 'Decreasing';

  // Transparent Reliability Scoring (no fabricated confidence numbers)
  const ageDays = Math.max(0, diffDays(anchorDate, new Date().toISOString().slice(0, 10)));
  const cv = stdDev(recentObs.map((r) => r.modalPrice)) / Math.max(1, mean(recentObs.map((r) => r.modalPrice)));

  const validationScore = Math.round(clamp(100 - winning.smape * 2.5, 0, 100));
  const historyCountScore = Math.round(clamp((obsCount / 60) * 100, 15, 100));
  const freshnessScore = Math.round(clamp(100 - ageDays * 10, 0, 100));
  const volatilityScore = Math.round(clamp(100 - cv * 180, 10, 100));

  const overallScore = Math.round(
    0.45 * validationScore + 0.25 * historyCountScore + 0.15 * freshnessScore + 0.15 * volatilityScore
  );

  let level: ForecastReliability = 'Moderate';
  if (winning.smape > 28 || ageDays > 10 || obsCount < 14) {
    level = 'Unreliable';
  } else if (overallScore >= 75 && winning.smape <= 12 && obsCount >= 35) {
    level = 'High';
  } else if (overallScore >= 52 && winning.smape <= 20) {
    level = 'Moderate';
  } else {
    level = 'Low';
  }

  const reasons: string[] = [
    `Walk-forward sMAPE: ${winning.smape}% across ${winning.foldCount} out-of-sample evaluations`,
    `Training series: ${obsCount} verified observations (${historySpanDays} days span)`,
    `Data freshness: latest verified market quote ${ageDays === 0 ? 'today' : `${ageDays} day(s) ago`} (${anchorDate})`,
    `Recent price volatility (CV): ${Math.round(cv * 100)}%`,
  ];

  const allowRecommendation = level === 'High' || level === 'Moderate';
  let trendExplanation = '';
  let recommendationText = '';

  if (trend === 'Increasing') {
    trendExplanation = `${winning.modelLabel} projects modal prices rising by +${expectedChangePct}% from ₹${latestModal}/qtl to ₹${day5Modal}/qtl over 5 days, supported by recent price momentum and walk-forward validation (sMAPE ${winning.smape}%).`;
    recommendationText = allowRecommendation
      ? 'Gradual upward price trend indicated; staggered selling over the next 3–5 days may capture higher realizations if storage permits.'
      : 'Forecast uncertainty is too elevated to issue a reliable hold/sell recommendation.';
  } else if (trend === 'Decreasing') {
    trendExplanation = `${winning.modelLabel} projects modal prices softening by ${expectedChangePct}% from ₹${latestModal}/qtl to ₹${day5Modal}/qtl over 5 days based on recent market pressure and historical error-calibrated dynamics.`;
    recommendationText = allowRecommendation
      ? 'Downward price pressure detected; selling ready lots promptly at verified modal rates may reduce downside exposure.'
      : 'Forecast uncertainty is too elevated to issue a reliable sell/hold recommendation.';
  } else {
    trendExplanation = `${winning.modelLabel} projects relatively range-bound modal prices (${expectedChangePct >= 0 ? '+' : ''}${expectedChangePct}%) around ₹${day5Modal}/qtl over the next 5 days.`;
    recommendationText = allowRecommendation
      ? 'Prices are expected to remain stable near current modal levels; sell according to normal market logistics.'
      : 'Forecast uncertainty is too elevated to issue a reliable directional recommendation.';
  }

  const backtestPoints = (winningStore?.backtest || [])
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    status: 'ready',
    statusLabel: 'AI FORECAST',
    commodity: params.commodity,
    market: params.market,
    district: params.district,
    variety,
    grade,
    unit: 'INR/quintal',
    modelType: winning.modelLabel,
    modelVersion: MODEL_VERSION,
    latestTrainingDate: anchorDate,
    latestObservedModal: latestModal,
    observationCount: obsCount,
    historySpanDays,
    arrivalCoveragePct,
    weatherUsed: useWeather,
    days,
    trend,
    expectedChangePct,
    trendExplanation,
    allowRecommendation,
    recommendationText,
    selectedMetrics: winning,
    allCandidateMetrics: allMetrics,
    backtestPoints,
    reliability: {
      level,
      score: overallScore,
      validationScore,
      historyCountScore,
      freshnessScore,
      volatilityScore,
      reasons,
    },
    generatedAt,
  };
}
