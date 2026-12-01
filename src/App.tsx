import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Clock,
  Cpu,
  Database,
  Globe,
  Info,
  LayoutDashboard,
  Moon,
  RefreshCw,
  Scale,
  Sprout,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { AboutSourcesView } from './components/AboutSourcesView';
import { ComparisonView } from './components/ComparisonView';
import { MarketLedgerView } from './components/MarketLedgerView';
import { ModelDiagnosticsView } from './components/ModelDiagnosticsView';
import { OriginalVsForecastSplit } from './components/OriginalVsForecastSplit';
import { PriceForecastChart } from './components/PriceForecastChart';
import { SearchableSelect, type SelectOption } from './components/SearchableSelect';
import { WarehouseIotCard } from './components/WarehouseIotCard';
import { useIotMonitor } from './hooks/useIotMonitor';
import { TRANSLATIONS, type Language } from './i18n/translations';
import { generateCropPriceForecast, MIN_OBSERVATIONS_FOR_FORECAST } from './ml/forecaster';
import { matchKramaCommodity } from './services/cropStorageConfig';
import {
  fetchCommodityHistory,
  isObservationStale,
  loadInitialCatalogAndLive,
  normalizeDistrictName,
  normalizeMarketKey,
} from './services/marketApi';
import { fetchDistrictWeatherSeries, type DailyWeatherPoint } from './services/weatherService';
import type {
  CommodityOption,
  MarketObservation,
  MarketOption,
  SourceStatus,
  SujalaLiveQuote,
} from './types/market';

type NavTab = 'dashboard' | 'predictor' | 'prices' | 'forecast' | 'compare' | 'about';

// Verified Karnataka KRAMA commodity codes with >=14 dated observations in >=1 APMC
const VERIFIED_FORECAST_READY_CODES = new Set([
  '281', '166', '17', '140', '83', '91', '28', '19', '90', '94', '157', '263',
  '6', '81', '264', '8', '82', '35', '224', '154', '164', '153', '34', '169',
  '295', '71', '88', '37', '129', '108', '15', '92', '89', '159', '168', '132',
  '278', '25', '27', '22', '165', '87', '103', '265', '50', '9', '10', '268',
  '185', '114', '151', '5', '187', '177', '155', '180', '280', '4', '47', '77',
  '121', '23', '18', '2', '72', '174', '38', '21', '190', '24', '161', '30',
  '3', '160', '59', '176', '201', '11', '156', '13', '14', '178', '152', '173',
  '261', '200', '170', '162', '78', '275', '260', '73', '1', '158',
]);

const PRIORITY_DISTRICTS = [
  'Davangere',
  'Bengaluru',
  'Mysuru',
  'Dharwad',
  'Shivamogga',
  'Chitradurga',
  'Haveri',
  'Belagavi',
  'Gadag',
  'Ballari',
  'Kolar',
  'Hassan',
  'Tumakuru',
  'Kalaburagi',
  'Vijayapura',
];

const LANG_OPTIONS: Array<{ code: Language; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'हिन्दी' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [lang, setLang] = useState<Language>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('kisan-pulse-lang') : null;
    return saved === 'kn' || saved === 'hi' ? saved : 'en';
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = window.localStorage.getItem('kisan-pulse-theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('kisan-pulse-lang', lang);
    }
  }, [lang]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('kisan-pulse-theme', theme);
    }
  }, [theme]);

  const isDark = theme === 'dark';

  const t = TRANSLATIONS[lang];
  const iot = useIotMonitor();

  // Master catalogs & live feeds
  const [commodities, setCommodities] = useState<CommodityOption[]>([]);
  const [markets, setMarkets] = useState<MarketOption[]>([]);
  const [sujalaQuotes, setSujalaQuotes] = useState<SujalaLiveQuote[]>([]);
  const [sources, setSources] = useState<SourceStatus[]>([]);

  // Active selections (Default: Tomato in Davangere APMC)
  const [selectedCommodityCode, setSelectedCommodityCode] = useState<string>('78');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('Davangere');
  const [selectedMarketName, setSelectedMarketName] = useState<string>('DAVANAGERE');
  const [selectedVarietyGrade, setSelectedVarietyGrade] = useState<string>('');

  // Historical observations & weather
  const [observations, setObservations] = useState<MarketObservation[]>([]);
  const [weatherMap, setWeatherMap] = useState<Map<string, DailyWeatherPoint>>(new Map());

  // Status & freshness metadata
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [historyLoading, setHistoryLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [autoSwitchNotice, setAutoSwitchNotice] = useState<string | null>(null);
  const [forecastReadyOnly, setForecastReadyOnly] = useState<boolean>(true);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);
  const [latestObsDate, setLatestObsDate] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState<boolean>(false);
  const [refreshSchedule, setRefreshSchedule] = useState<'manual' | '6h' | 'daily'>('daily');

  const selectedCommodity = useMemo(
    () =>
      commodities.find((c) => c.code === selectedCommodityCode) || {
        code: selectedCommodityCode,
        name: selectedCommodityCode === '78' ? 'TOMATO' : `Commodity #${selectedCommodityCode}`,
      },
    [commodities, selectedCommodityCode]
  );

  const verifiedMarkets = useMemo<MarketOption[]>(() => {
    const byKey = new Map<string, MarketOption>();
    for (const m of markets) {
      byKey.set(m.name.toUpperCase(), m);
    }
    for (const obs of observations) {
      const key = obs.market.toUpperCase();
      const existing = byKey.get(key);
      if (existing) {
        if (obs.district) existing.district = normalizeDistrictName(obs.district);
      } else {
        byKey.set(key, {
          code: obs.marketCode || obs.market,
          name: obs.market,
          district: normalizeDistrictName(obs.district || obs.market),
        });
      }
    }
    return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [markets, observations]);

  const marketSeriesDepth = useMemo(() => {
    const byMktSeries = new Map<string, Map<string, Set<string>>>();
    const distByMkt = new Map<string, string>();
    for (const o of observations) {
      const mKey = o.market.toUpperCase();
      distByMkt.set(mKey, normalizeDistrictName(o.district || o.market));
      const sKey = `${o.variety}||${o.grade}`;
      let seriesMap = byMktSeries.get(mKey);
      if (!seriesMap) {
        seriesMap = new Map();
        byMktSeries.set(mKey, seriesMap);
      }
      let dates = seriesMap.get(sKey);
      if (!dates) {
        dates = new Set();
        seriesMap.set(sKey, dates);
      }
      dates.add(o.arrivalDate);
    }
    const maxCountByMkt = new Map<string, number>();
    for (const [mKey, seriesMap] of byMktSeries.entries()) {
      let best = 0;
      for (const dates of seriesMap.values()) {
        if (dates.size > best) best = dates.size;
      }
      maxCountByMkt.set(mKey, best);
    }
    return { maxCountByMkt, distByMkt };
  }, [observations]);

  const hasAnyReadyMarket = useMemo(() => {
    for (const cnt of marketSeriesDepth.maxCountByMkt.values()) {
      if (cnt >= MIN_OBSERVATIONS_FOR_FORECAST) return true;
    }
    return false;
  }, [marketSeriesDepth]);

  const districtOptions = useMemo<SelectOption[]>(() => {
    const counts = new Map<string, number>();
    const obsCountByDist = new Map<string, number>();
    for (const m of verifiedMarkets) {
      const mDepth = marketSeriesDepth.maxCountByMkt.get(m.name.toUpperCase()) || 0;
      if (forecastReadyOnly && observations.length > 0) {
        if (hasAnyReadyMarket ? mDepth < MIN_OBSERVATIONS_FOR_FORECAST : mDepth === 0) {
          continue;
        }
      }
      const d = normalizeDistrictName(m.district);
      counts.set(d, (counts.get(d) || 0) + 1);
    }
    for (const o of observations) {
      const mDepth = marketSeriesDepth.maxCountByMkt.get(o.market.toUpperCase()) || 0;
      if (forecastReadyOnly && hasAnyReadyMarket && mDepth < MIN_OBSERVATIONS_FOR_FORECAST) continue;
      const d = normalizeDistrictName(o.district);
      obsCountByDist.set(d, (obsCountByDist.get(d) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => {
        const aPri = PRIORITY_DISTRICTS.indexOf(a[0]);
        const bPri = PRIORITY_DISTRICTS.indexOf(b[0]);
        if (aPri !== -1 && bPri !== -1) return aPri - bPri;
        if (aPri !== -1) return -1;
        if (bPri !== -1) return 1;
        return a[0].localeCompare(b[0]);
      })
      .map(([name, mCount]) => ({
        value: name,
        label: name,
        sublabel: `${mCount} APMC(s)${
          obsCountByDist.get(name) ? ` • ${obsCountByDist.get(name)} obs` : ''
        }`,
      }));
  }, [verifiedMarkets, observations, marketSeriesDepth, forecastReadyOnly, hasAnyReadyMarket]);

  const marketOptions = useMemo<SelectOption[]>(() => {
    const distMarkets = verifiedMarkets.filter((m) => {
      if (normalizeDistrictName(m.district).toLowerCase() !== selectedDistrict.toLowerCase()) {
        return false;
      }
      if (forecastReadyOnly && observations.length > 0) {
        const mDepth = marketSeriesDepth.maxCountByMkt.get(m.name.toUpperCase()) || 0;
        return hasAnyReadyMarket ? mDepth >= MIN_OBSERVATIONS_FOR_FORECAST : mDepth > 0;
      }
      return true;
    });

    return distMarkets
      .sort((a, b) => {
        const ca = marketSeriesDepth.maxCountByMkt.get(a.name.toUpperCase()) || 0;
        const cb = marketSeriesDepth.maxCountByMkt.get(b.name.toUpperCase()) || 0;
        if (cb !== ca) return cb - ca;
        return a.name.localeCompare(b.name);
      })
      .map((m) => {
        const cnt = marketSeriesDepth.maxCountByMkt.get(m.name.toUpperCase()) || 0;
        return {
          value: m.name,
          label: m.name,
          sublabel:
            cnt >= MIN_OBSERVATIONS_FOR_FORECAST
              ? `${cnt} obs • Forecast Ready`
              : cnt > 0
              ? `${cnt} obs (<${MIN_OBSERVATIONS_FOR_FORECAST} min)`
              : 'No recent arrivals for crop',
        };
      });
  }, [verifiedMarkets, selectedDistrict, observations.length, marketSeriesDepth, forecastReadyOnly, hasAnyReadyMarket]);

  const commodityOptions = useMemo<SelectOption[]>(() => {
    const priority = ['TOMATO', 'ONION', 'POTATO', 'MAIZE', 'PADDY', 'ARECANUT', 'RAGI', 'TUR', 'GROUNDNUT', 'COTTON'];
    const filtered = forecastReadyOnly
      ? commodities.filter((c) => VERIFIED_FORECAST_READY_CODES.has(c.code))
      : commodities;
    const list = filtered.length > 0 ? filtered : commodities;

    return [...list]
      .sort((a, b) => {
        const ia = priority.indexOf(a.name.toUpperCase());
        const ib = priority.indexOf(b.name.toUpperCase());
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.name.localeCompare(b.name);
      })
      .map((c) => ({
        value: c.code,
        label: c.name,
        sublabel: VERIFIED_FORECAST_READY_CODES.has(c.code)
          ? `Forecast-Ready • KRAMA #${c.code}`
          : `KRAMA #${c.code}`,
      }));
  }, [commodities, forecastReadyOnly]);

  const bootstrap = useCallback(async () => {
    setCatalogLoading(true);
    setErrorMsg(null);
    try {
      const res = await loadInitialCatalogAndLive();
      setCommodities(res.commodities);
      setMarkets(res.markets);
      setSujalaQuotes(res.sujalaQuotes);
      setSources(res.sources);
      setFromCache(res.fromCache);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to initialize market catalog');
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const loadHistoryForCommodity = useCallback(
    async (commodityCode: string, commodityName: string) => {
      setHistoryLoading(true);
      setErrorMsg(null);
      setAutoSwitchNotice(null);
      const res = await fetchCommodityHistory(commodityCode, commodityName, 5);
      setObservations(res.records);
      setLastFetchedAt(res.fetchedAt);
      setLatestObsDate(res.latestObservationDate);
      setFromCache(res.fromCache);
      if (res.error) {
        setErrorMsg(
          `Upstream API warning: ${res.error}. ${
            res.records.length > 0
              ? 'Displaying last verified observations from IndexedDB cache.'
              : ''
          }`
        );
      }
      setHistoryLoading(false);
    },
    []
  );

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    void loadHistoryForCommodity(selectedCommodityCode, selectedCommodity.name);
  }, [selectedCommodityCode, selectedCommodity.name, loadHistoryForCommodity]);

  useEffect(() => {
    let active = true;
    const end = new Date().toISOString().slice(0, 10);
    const start = new Date(Date.now() - 90 * 86_400_000).toISOString().slice(0, 10);
    fetchDistrictWeatherSeries(selectedDistrict, start, end).then((wMap) => {
      if (active) setWeatherMap(wMap);
    });
    return () => {
      active = false;
    };
  }, [selectedDistrict]);

  useEffect(() => {
    if (refreshSchedule === 'manual') return;
    const ms = refreshSchedule === '6h' ? 6 * 3_600_000 : 24 * 3_600_000;
    const timer = setInterval(() => {
      void bootstrap();
      void loadHistoryForCommodity(selectedCommodityCode, selectedCommodity.name);
    }, ms);
    return () => clearInterval(timer);
  }, [refreshSchedule, bootstrap, loadHistoryForCommodity, selectedCommodityCode, selectedCommodity.name]);

  useEffect(() => {
    if (historyLoading || observations.length === 0) return;
    const currentDepth = marketSeriesDepth.maxCountByMkt.get(selectedMarketName.toUpperCase()) || 0;
    const minRequired = hasAnyReadyMarket ? MIN_OBSERVATIONS_FOR_FORECAST : 1;

    if (currentDepth >= minRequired) return;

    let bestInDistrict: { market: string; district: string; count: number } | null = null;
    let bestStatewide: { market: string; district: string; count: number } | null = null;

    for (const [mktUpper, cnt] of marketSeriesDepth.maxCountByMkt.entries()) {
      if (cnt < minRequired) continue;
      const dist = marketSeriesDepth.distByMkt.get(mktUpper) || selectedDistrict;
      const originalMktName =
        observations.find((o) => o.market.toUpperCase() === mktUpper)?.market || mktUpper;
      if (dist.toLowerCase() === selectedDistrict.toLowerCase()) {
        if (!bestInDistrict || cnt > bestInDistrict.count) {
          bestInDistrict = { market: originalMktName, district: dist, count: cnt };
        }
      }
      if (!bestStatewide || cnt > bestStatewide.count) {
        bestStatewide = { market: originalMktName, district: dist, count: cnt };
      }
    }

    const chosen = bestInDistrict || bestStatewide;
    if (chosen && chosen.market.toUpperCase() !== selectedMarketName.toUpperCase()) {
      setSelectedDistrict(chosen.district);
      setSelectedMarketName(chosen.market);
      setSelectedVarietyGrade('');
      setAutoSwitchNotice(
        `${chosen.market} (${chosen.district}) — ${chosen.count} ${selectedCommodity.name} ${t.split.verifiedObsLabel}`
      );
    }
  }, [
    historyLoading,
    observations,
    marketSeriesDepth,
    hasAnyReadyMarket,
    selectedMarketName,
    selectedDistrict,
    selectedCommodity.name,
    t.split.verifiedObsLabel,
  ]);

  useEffect(() => {
    if (districtOptions.length > 0 && !districtOptions.some((d) => d.value === selectedDistrict)) {
      setSelectedDistrict(districtOptions[0].value);
    }
  }, [districtOptions, selectedDistrict]);

  useEffect(() => {
    if (marketOptions.length === 0) return;
    const exists = marketOptions.some((m) => m.value.toUpperCase() === selectedMarketName.toUpperCase());
    if (!exists) {
      setSelectedMarketName(marketOptions[0].value);
    }
  }, [marketOptions, selectedMarketName]);

  const marketObservations = useMemo(() => {
    const targetKey = normalizeMarketKey(selectedMarketName);
    return observations.filter(
      (o) =>
        o.market.toUpperCase() === selectedMarketName.toUpperCase() ||
        normalizeMarketKey(o.market) === targetKey
    );
  }, [observations, selectedMarketName]);

  const varietiesAvailable = useMemo(() => {
    const counts = new Map<string, { variety: string; grade: string; count: number }>();
    for (const o of marketObservations) {
      const k = `${o.variety}||${o.grade}`;
      const cur = counts.get(k);
      if (cur) cur.count++;
      else counts.set(k, { variety: o.variety, grade: o.grade, count: 1 });
    }
    return [...counts.values()].sort((a, b) => b.count - a.count);
  }, [marketObservations]);

  const activeVarietyGradeKey = useMemo(() => {
    if (
      selectedVarietyGrade &&
      varietiesAvailable.some((v) => `${v.variety}||${v.grade}` === selectedVarietyGrade)
    ) {
      return selectedVarietyGrade;
    }
    return varietiesAvailable[0]
      ? `${varietiesAvailable[0].variety}||${varietiesAvailable[0].grade}`
      : '';
  }, [selectedVarietyGrade, varietiesAvailable]);

  const [prefVariety, prefGrade] = activeVarietyGradeKey
    ? activeVarietyGradeKey.split('||')
    : [undefined, undefined];

  const forecast = useMemo(
    () =>
      generateCropPriceForecast({
        observations: marketObservations,
        commodity: selectedCommodity.name,
        market: selectedMarketName,
        district: selectedDistrict,
        preferredVariety: prefVariety,
        preferredGrade: prefGrade,
        weatherMap,
      }),
    [
      marketObservations,
      selectedCommodity.name,
      selectedMarketName,
      selectedDistrict,
      prefVariety,
      prefGrade,
      weatherMap,
    ]
  );

  const consistentChartObs = useMemo(() => {
    if (!prefVariety || !prefGrade) return marketObservations;
    return marketObservations.filter(
      (o) => o.variety === prefVariety && o.grade === prefGrade
    );
  }, [marketObservations, prefVariety, prefGrade]);

  const latestMarketObs = useMemo(
    () => (consistentChartObs.length > 0 ? consistentChartObs[consistentChartObs.length - 1] : null),
    [consistentChartObs]
  );

  const matchingSujala = useMemo(() => {
    const mKey = normalizeMarketKey(selectedMarketName);
    const cName = selectedCommodity.name.toLowerCase();
    return (
      sujalaQuotes.find(
        (q) =>
          normalizeMarketKey(q.market) === mKey &&
          q.commodity.toLowerCase() === cName
      ) || null
    );
  }, [sujalaQuotes, selectedMarketName, selectedCommodity.name]);

  const staleFlag = isObservationStale(latestMarketObs?.arrivalDate || latestObsDate);

  const handleManualRefresh = () => {
    void bootstrap();
    void loadHistoryForCommodity(selectedCommodityCode, selectedCommodity.name);
  };

  const handleIoTCropChange = useCallback(
    (cropName: string) => {
      const matched = matchKramaCommodity(cropName, commodities);
      if (matched && matched.code !== selectedCommodityCode) {
        if (!VERIFIED_FORECAST_READY_CODES.has(matched.code)) {
          setForecastReadyOnly(false);
        }
        setSelectedCommodityCode(matched.code);
        setSelectedVarietyGrade('');
      }
    },
    [commodities, selectedCommodityCode]
  );

  const navItems: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'predictor', label: t.nav.predictor, icon: Cpu },
    { id: 'prices', label: t.nav.prices, icon: Database },
    { id: 'forecast', label: t.nav.forecast, icon: TrendingUp },
    { id: 'compare', label: t.nav.compare, icon: Scale },
    { id: 'about', label: t.nav.about, icon: Info },
  ];

  return (
    <div className="min-h-screen bg-[#F6F8F5] text-[#1A201C] transition-colors duration-200 dark:bg-black dark:text-white">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#D9E2DB] bg-[#0D2C1D] text-white shadow-sm dark:border-neutral-800 dark:bg-black">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="btn-hover flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E8B57] text-white shadow-inner dark:bg-white dark:text-black">
                <Sprout className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-serif-display text-xl tracking-wide text-white sm:text-2xl">
                    KISAN PULSE AI
                  </h1>
                  <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 ring-1 ring-emerald-400/30 dark:bg-neutral-900 dark:text-neutral-200 dark:ring-neutral-700">
                    {t.karnatakaBadge}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-100/80 dark:text-neutral-400">{t.tagline}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Light / Dark Mode Toggle */}
              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                aria-label={isDark ? t.lightMode : t.darkMode}
                className="btn-hover inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-100 hover:bg-white/20 hover:text-white dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:bg-neutral-800"
              >
                {isDark ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-white" />
                    <span>{t.lightMode}</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-emerald-200" />
                    <span>{t.darkMode}</span>
                  </>
                )}
              </button>

              {/* Multilanguage Switcher */}
              <div
                role="group"
                aria-label="Language selector"
                className="flex items-center gap-0.5 rounded-lg border border-white/20 bg-white/10 p-0.5 dark:border-neutral-700 dark:bg-neutral-900"
              >
                <Globe className="mx-1.5 h-3.5 w-3.5 text-emerald-200 dark:text-neutral-300" />
                {LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLang(opt.code)}
                    className={`nav-pill-hover rounded-md px-2 py-1 text-[11px] font-semibold ${
                      lang === opt.code
                        ? 'bg-white text-[#0D2C1D] shadow-xs dark:!bg-white dark:!text-black'
                        : 'text-emerald-100 hover:bg-white/15 hover:text-white dark:text-neutral-300 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="hidden items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-[11px] text-emerald-100 lg:flex dark:border dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                <Clock className="h-3.5 w-3.5 text-emerald-300 dark:text-white" />
                <span>
                  {t.latestObs}:{' '}
                  <strong className="font-mono-num text-white">
                    {latestMarketObs?.arrivalDate || latestObsDate || '...'}
                  </strong>
                </span>
                <span className="text-white/30">|</span>
                <span>
                  {t.fetched}:{' '}
                  <strong className="font-mono-num text-white">
                    {lastFetchedAt
                      ? new Date(lastFetchedAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '—'}
                  </strong>
                </span>
              </div>

              <select
                value={refreshSchedule}
                onChange={(e) => setRefreshSchedule(e.target.value as 'manual' | '6h' | 'daily')}
                aria-label="Refresh schedule"
                className="btn-hover rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs text-white hover:bg-white/15 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:hover:bg-neutral-800"
              >
                <option value="daily" className="text-[#1A201C] dark:bg-neutral-900 dark:text-white">
                  {t.autoDaily}
                </option>
                <option value="6h" className="text-[#1A201C] dark:bg-neutral-900 dark:text-white">
                  {t.auto6h}
                </option>
                <option value="manual" className="text-[#1A201C] dark:bg-neutral-900 dark:text-white">
                  {t.manualRefresh}
                </option>
              </select>

              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={historyLoading || catalogLoading}
                className="btn-hover inline-flex items-center gap-1.5 rounded-lg bg-[#2E8B57] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#369E63] disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${historyLoading || catalogLoading ? 'animate-spin' : ''}`}
                />
                {historyLoading ? t.syncing : t.refreshData}
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="mt-3 flex gap-1 overflow-x-auto pb-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`nav-pill-hover inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                    isActive
                      ? 'bg-white text-[#0D2C1D] shadow-xs font-semibold dark:!bg-white dark:!text-black'
                      : 'text-emerald-100/85 hover:bg-white/15 hover:text-white dark:text-neutral-300 dark:hover:bg-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        {errorMsg && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={handleManualRefresh}
              className="btn-hover rounded-lg bg-amber-900 px-3 py-1 font-semibold text-white hover:bg-amber-800"
            >
              Retry Sync
            </button>
          </div>
        )}

        {/* Global Karnataka Selector Bar */}
        {activeTab !== 'about' && (
          <section
            aria-label="Karnataka Crop and Market Selector"
            className="card-hover rounded-2xl border border-[#DCE5DE] bg-white p-4 shadow-xs sm:p-5"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#5F6E64]">
                  {t.selector.state}
                </label>
                <div className="flex items-center justify-between rounded-lg border border-[#D4DDD6] bg-[#F6F8F5] px-3.5 py-2.5 text-sm font-semibold text-[#113825]">
                  <span>{t.selector.karnataka}</span>
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    {t.selector.verified}
                  </span>
                </div>
              </div>

              <SearchableSelect
                label={t.selector.crop}
                value={selectedCommodityCode}
                options={commodityOptions}
                placeholder={catalogLoading ? t.selector.loadingCrops : t.selector.selectCrop}
                searchPlaceholder={`${t.selector.searchPrefix} ${t.selector.crop}...`}
                emptyText={t.selector.noMatches}
                disabled={catalogLoading && commodityOptions.length === 0}
                onChange={(code) => {
                  setSelectedCommodityCode(code);
                  setSelectedVarietyGrade('');
                }}
              />

              <SearchableSelect
                label={t.selector.district}
                value={selectedDistrict}
                options={districtOptions}
                placeholder={t.selector.selectDistrict}
                searchPlaceholder={`${t.selector.searchPrefix} ${t.selector.district}...`}
                emptyText={t.selector.noMatches}
                disabled={districtOptions.length === 0}
                onChange={(dist) => setSelectedDistrict(dist)}
              />

              <SearchableSelect
                label={t.selector.market}
                value={selectedMarketName}
                options={marketOptions}
                placeholder={t.selector.selectMarket}
                searchPlaceholder={`${t.selector.searchPrefix} ${t.selector.market}...`}
                emptyText={t.selector.noMatches}
                disabled={marketOptions.length === 0}
                onChange={(mkt) => {
                  setSelectedMarketName(mkt);
                  setSelectedVarietyGrade('');
                }}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF2EE] pt-3 text-[11px] text-[#5F6E64]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#113825]">
                  <BarChart3 className="h-3.5 w-3.5 text-[#1E6B43]" />
                  {commodityOptions.length}{' '}
                  {forecastReadyOnly ? t.selector.forecastReadyCrops : t.selector.verifiedCrops} •{' '}
                  {districtOptions.length} {t.selector.activeDistricts}
                </span>
                <span>•</span>
                <span>
                  {t.selector.loadedFor} {selectedCommodity.name}:{' '}
                  <strong className="font-mono-num text-[#1A201C]">{observations.length}</strong>{' '}
                  {t.selector.statewideObs}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setForecastReadyOnly((v) => !v)}
                  className={`btn-hover rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    forecastReadyOnly
                      ? 'bg-[#113825] text-white'
                      : 'border border-[#D4DDD6] bg-[#F8FAF8] text-[#4A5A50]'
                  }`}
                >
                  {forecastReadyOnly ? t.selector.filterOn : t.selector.filterOff}
                </button>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    staleFlag
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {staleFlag ? t.selector.staleBadge : t.selector.freshBadge}
                </span>
                <span className="text-[11px]">
                  {t.selector.sourcePrefix}: <strong>KRAMA</strong> + <strong>SUJALA-III</strong>
                </span>
              </div>
            </div>

            {autoSwitchNotice && (
              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-[11px] text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200">
                <span>{autoSwitchNotice}</span>
                <button
                  type="button"
                  onClick={() => setAutoSwitchNotice(null)}
                  className="font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                >
                  {t.selector.dismiss}
                </button>
              </div>
            )}
          </section>
        )}

        {/* Loading indicator */}
        {historyLoading && observations.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#DCE5DE] bg-white py-16 text-center shadow-xs">
            <RefreshCw className="h-8 w-8 animate-spin text-[#1E6B43]" />
            <p className="mt-3 text-sm font-semibold text-[#113825]">
              {t.selector.loadingTitle} {selectedCommodity.name}...
            </p>
            <p className="mt-1 text-xs text-[#5F6E64]">{t.selector.loadingSubtitle}</p>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <div className="space-y-5">
                <WarehouseIotCard
                  iot={iot}
                  marketCropName={selectedCommodity.name}
                  onIoTCropChange={handleIoTCropChange}
                  t={t}
                  isDark={isDark}
                />
                <OriginalVsForecastSplit
                  latestObservation={latestMarketObs}
                  sujalaQuote={matchingSujala}
                  forecast={forecast}
                  isStale={staleFlag}
                  fromCache={fromCache}
                  fetchedAt={lastFetchedAt}
                  commodityName={selectedCommodity.name}
                  marketName={selectedMarketName}
                  districtName={selectedDistrict}
                  iot={iot}
                  showIotContext={true}
                  t={t}
                />
                <PriceForecastChart
                  observations={consistentChartObs}
                  forecast={forecast}
                  t={t}
                  isDark={isDark}
                />
                <ComparisonView
                  commodityName={selectedCommodity.name}
                  observations={observations}
                  onSelectMarket={(mkt, dist) => {
                    setSelectedDistrict(dist);
                    setSelectedMarketName(mkt);
                    setSelectedVarietyGrade('');
                  }}
                  t={t}
                />
              </div>
            )}

            {activeTab === 'predictor' && (
              <div className="space-y-5">
                <ModelDiagnosticsView
                  forecast={forecast}
                  varietiesAvailable={varietiesAvailable}
                  selectedVarietyGrade={activeVarietyGradeKey}
                  onSelectVarietyGrade={setSelectedVarietyGrade}
                  iot={iot}
                  t={t}
                  isDark={isDark}
                />
                <PriceForecastChart
                  observations={consistentChartObs}
                  forecast={forecast}
                  t={t}
                  isDark={isDark}
                />
              </div>
            )}

            {activeTab === 'prices' && (
              <MarketLedgerView
                commodityName={selectedCommodity.name}
                observations={observations}
                sujalaQuotes={sujalaQuotes}
                t={t}
              />
            )}

            {activeTab === 'forecast' && (
              <div className="space-y-5">
                <OriginalVsForecastSplit
                  latestObservation={latestMarketObs}
                  sujalaQuote={matchingSujala}
                  forecast={forecast}
                  isStale={staleFlag}
                  fromCache={fromCache}
                  fetchedAt={lastFetchedAt}
                  commodityName={selectedCommodity.name}
                  marketName={selectedMarketName}
                  districtName={selectedDistrict}
                  iot={iot}
                  showIotContext={true}
                  t={t}
                />
                <PriceForecastChart
                  observations={consistentChartObs}
                  forecast={forecast}
                  t={t}
                  isDark={isDark}
                />
              </div>
            )}

            {activeTab === 'compare' && (
              <ComparisonView
                commodityName={selectedCommodity.name}
                observations={observations}
                onSelectMarket={(mkt, dist) => {
                  setSelectedDistrict(dist);
                  setSelectedMarketName(mkt);
                  setSelectedVarietyGrade('');
                  setActiveTab('dashboard');
                }}
                t={t}
              />
            )}

            {activeTab === 'about' && <AboutSourcesView sources={sources} t={t} />}
          </>
        )}
      </main>
    </div>
  );
}
