export type DataFreshnessStatus =
  | 'ACTUAL MARKET DATA'
  | 'STALE DATA'
  | 'CACHED DATA'
  | 'INSUFFICIENT DATA'
  | 'FORECAST UNAVAILABLE';

export type PriceTrendDirection = 'Increasing' | 'Decreasing' | 'Stable';

export type ForecastReliability = 'High' | 'Moderate' | 'Low' | 'Unreliable';

export interface MarketObservation {
  id: string; // deterministic key: market|commodityCode|variety|grade|arrivalDate
  state: 'Karnataka';
  district: string;
  market: string;
  marketCode?: string;
  commodity: string;
  commodityCode: string;
  variety: string;
  grade: string;
  arrivalDate: string; // YYYY-MM-DD
  minPrice: number; // INR/quintal
  maxPrice: number; // INR/quintal
  modalPrice: number; // INR/quintal
  arrivalQty: number | null;
  unitOriginal: string;
  priceUnitNormalized: 'INR/quintal';
  source: string;
  sourceUrl: string;
  fetchedAt: string; // ISO timestamp
}

export interface SujalaLiveQuote {
  marketCode: string;
  market: string;
  commodityCode: string;
  commodity: string;
  varietyCode: string;
  variety: string;
  gradeCode: string;
  grade: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  arrivalQty: number | null;
  source: string;
  fetchedAt: string;
}

export interface CommodityOption {
  code: string;
  name: string;
}

export interface MarketOption {
  code: string;
  name: string;
  district: string;
}

export interface DistrictSummary {
  name: string;
  marketCount: number;
}

export interface SourceStatus {
  id: 'krama' | 'sujala' | 'agmarknet-meta' | 'data-gov' | 'open-meteo';
  name: string;
  url: string;
  status: 'connected' | 'needs_api_key' | 'captcha_gated' | 'error' | 'idle';
  lastFetchedAt: string | null;
  latestObservationDate: string | null;
  recordCount: number;
  detail: string;
}

export interface ForecastDayPrediction {
  horizon: 1 | 2 | 3 | 4 | 5;
  date: string; // YYYY-MM-DD
  predictedMin: number;
  predictedModal: number;
  predictedMax: number;
  lowerBound: number; // empirical uncertainty interval lower bound (modal)
  upperBound: number; // empirical uncertainty interval upper bound (modal)
  label: 'AI FORECAST';
}

export interface ModelValidationMetrics {
  modelId: 'Holt-Damped-ES' | 'Ridge-ARX' | 'Gradient-Boosting-Trees' | 'AR-Diff';
  modelLabel: string;
  mae: number;
  rmse: number;
  mape: number;
  smape: number;
  wape: number;
  foldCount: number;
}

export interface BacktestPoint {
  date: string;
  actualModal: number;
  predictedModal: number;
}

export interface ReliabilityBreakdown {
  level: ForecastReliability;
  score: number; // 0..100 computed transparently from validation & data metrics
  validationScore: number;
  historyCountScore: number;
  freshnessScore: number;
  volatilityScore: number;
  reasons: string[];
}

export interface ForecastResult {
  status: 'ready' | 'insufficient_data' | 'forecast_unavailable';
  statusLabel: 'AI FORECAST' | 'INSUFFICIENT DATA' | 'FORECAST UNAVAILABLE';
  reason?: string;
  commodity: string;
  market: string;
  district: string;
  variety: string;
  grade: string;
  unit: 'INR/quintal';
  modelType: string;
  modelVersion: string;
  latestTrainingDate: string | null;
  latestObservedModal: number | null;
  observationCount: number;
  historySpanDays: number;
  arrivalCoveragePct: number;
  weatherUsed: boolean;
  days: ForecastDayPrediction[];
  trend: PriceTrendDirection;
  expectedChangePct: number | null;
  trendExplanation: string;
  allowRecommendation: boolean;
  recommendationText: string;
  selectedMetrics: ModelValidationMetrics | null;
  allCandidateMetrics: ModelValidationMetrics[];
  backtestPoints: BacktestPoint[];
  reliability: ReliabilityBreakdown;
  generatedAt: string;
}

export interface ApmcComparisonRow {
  market: string;
  district: string;
  variety: string;
  grade: string;
  observationDate: string;
  originalMin: number;
  originalMax: number;
  originalModal: number;
  arrivalQty: number | null;
  source: string;
  day5PredictedModal: number | null;
  expectedChangePct: number | null;
  trend: PriceTrendDirection | null;
  reliability: ForecastReliability | null;
  historyCount: number;
}
