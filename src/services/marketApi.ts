import type {
  CommodityOption,
  MarketObservation,
  MarketOption,
  SourceStatus,
  SujalaLiveQuote,
} from '../types/market';
import {
  getAllSourceStatuses,
  getCachedCatalog,
  getObservationsByCommodity,
  saveCatalog,
  saveObservations,
  saveSourceStatus,
} from './cacheDb';

async function fetchJsonWithRetry<T>(url: string, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} from ${url}`);
      }
      return (await res.json()) as T;
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Network request failed');
}

export function normalizeDistrictName(raw: string): string {
  const s = (raw || '').trim();
  const map: Record<string, string> = {
    davanagere: 'Davangere',
    davangere: 'Davangere',
    bangalore: 'Bengaluru',
    'bengaluru urban': 'Bengaluru',
    bellary: 'Ballari',
    belgaum: 'Belagavi',
    bijapur: 'Vijayapura',
    gulbarga: 'Kalaburagi',
    kalburgi: 'Kalaburagi',
    mysore: 'Mysuru',
    shimoga: 'Shivamogga',
    tumkur: 'Tumakuru',
    chamrajnagar: 'Chamarajanagar',
    chikmagalur: 'Chikkamagaluru',
    chikballapur: 'Chikkaballapur',
    chickballapur: 'Chikkaballapur',
    dharwar: 'Dharwad',
  };
  const key = s.toLowerCase();
  if (map[key]) return map[key];
  return s;
}

export function normalizeMarketKey(name: string): string {
  return name
    .toUpperCase()
    .replace(/\bAPMC\b/g, '')
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

export interface BootstrapData {
  commodities: CommodityOption[];
  markets: MarketOption[];
  sujalaQuotes: SujalaLiveQuote[];
  sources: SourceStatus[];
  fromCache: boolean;
}

export async function loadInitialCatalogAndLive(): Promise<BootstrapData> {
  const fetchedAt = new Date().toISOString();
  const sources: SourceStatus[] = [];

  let commodities: CommodityOption[] = [];
  let kramaMarkets: Array<{ code: string; name: string }> = [];
  let agmarknetMetaMarkets: Array<{ id: number; market: string; district: string }> = [];
  let sujalaQuotes: SujalaLiveQuote[] = [];
  let fromCache = false;

  const [kramaCatRes, agMetaRes, sujalaRes, dataGovRes] = await Promise.allSettled([
    fetchJsonWithRetry<{
      ok: boolean;
      commodities: CommodityOption[];
      markets: Array<{ code: string; name: string }>;
      fetchedAt: string;
    }>('/api/krama?action=catalog'),
    fetchJsonWithRetry<{
      ok: boolean;
      districts: Array<{ id: number; name: string }>;
      markets: Array<{ id: number; market: string; district: string }>;
      fetchedAt: string;
    }>('/api/agmarknet?action=karnataka-metadata'),
    fetchJsonWithRetry<{
      ok: boolean;
      records: Array<Omit<SujalaLiveQuote, 'fetchedAt'>>;
      fetchedAt: string;
    }>('/api/sujala'),
    fetchJsonWithRetry<{
      ok: boolean;
      status: string;
      resourceId?: string;
      message?: string;
      records?: MarketObservation[];
      fetchedAt?: string;
    }>('/api/agmarknet?action=records&limit=50'),
  ]);

  if (kramaCatRes.status === 'fulfilled' && kramaCatRes.value.ok) {
    commodities = kramaCatRes.value.commodities;
    kramaMarkets = kramaCatRes.value.markets;
    const status: SourceStatus = {
      id: 'krama',
      name: 'KRAMA (Govt. of Karnataka Dept. of Agricultural Marketing)',
      url: 'https://krama.karnataka.gov.in/reports/DateWiseReport',
      status: 'connected',
      lastFetchedAt: kramaCatRes.value.fetchedAt,
      latestObservationDate: null,
      recordCount: kramaCatRes.value.commodities.length,
      detail: `Connected (${kramaCatRes.value.commodities.length} commodities, ${kramaCatRes.value.markets.length} markets)`,
    };
    sources.push(status);
    await saveSourceStatus(status);
  } else {
    const errMsg =
      kramaCatRes.status === 'rejected'
        ? String(kramaCatRes.reason)
        : 'KRAMA catalog unavailable';
    sources.push({
      id: 'krama',
      name: 'KRAMA (Govt. of Karnataka Dept. of Agricultural Marketing)',
      url: 'https://krama.karnataka.gov.in/reports/DateWiseReport',
      status: 'error',
      lastFetchedAt: null,
      latestObservationDate: null,
      recordCount: 0,
      detail: errMsg,
    });
  }

  if (agMetaRes.status === 'fulfilled' && agMetaRes.value.ok) {
    agmarknetMetaMarkets = agMetaRes.value.markets;
    const status: SourceStatus = {
      id: 'agmarknet-meta',
      name: 'AGMARKNET 2.0 Public Metadata & District Registry',
      url: 'https://agmarknet.gov.in/',
      status: 'connected',
      lastFetchedAt: agMetaRes.value.fetchedAt,
      latestObservationDate: null,
      recordCount: agMetaRes.value.markets.length,
      detail: `32 Karnataka districts & ${agMetaRes.value.markets.length} markets indexed (price reports CAPTCHA-gated)`,
    };
    sources.push(status);
    await saveSourceStatus(status);
  } else {
    sources.push({
      id: 'agmarknet-meta',
      name: 'AGMARKNET 2.0 Public Metadata & District Registry',
      url: 'https://agmarknet.gov.in/',
      status: 'captcha_gated',
      lastFetchedAt: null,
      latestObservationDate: null,
      recordCount: 0,
      detail: 'AGMARKNET 2.0 report endpoints require interactive CAPTCHA.',
    });
  }

  if (sujalaRes.status === 'fulfilled' && sujalaRes.value.ok) {
    sujalaQuotes = sujalaRes.value.records.map((r) => ({
      ...r,
      fetchedAt: sujalaRes.value.fetchedAt,
    }));
    const status: SourceStatus = {
      id: 'sujala',
      name: 'SUJALA-III LRI / KAPC Karnataka Live Feed',
      url: 'https://sujala3lri.karnataka.gov.in/',
      status: 'connected',
      lastFetchedAt: sujalaRes.value.fetchedAt,
      latestObservationDate: new Date().toISOString().slice(0, 10),
      recordCount: sujalaQuotes.length,
      detail: `Connected (${sujalaQuotes.length} live Karnataka quotes across ${new Set(sujalaQuotes.map((q) => q.market)).size} markets)`,
    };
    sources.push(status);
    await saveSourceStatus(status);
  } else {
    sources.push({
      id: 'sujala',
      name: 'SUJALA-III LRI / KAPC Karnataka Live Feed',
      url: 'https://sujala3lri.karnataka.gov.in/',
      status: 'error',
      lastFetchedAt: null,
      latestObservationDate: null,
      recordCount: 0,
      detail: sujalaRes.status === 'rejected' ? String(sujalaRes.reason) : 'SUJALA-III unreachable',
    });
  }

  if (dataGovRes.status === 'fulfilled') {
    const dg = dataGovRes.value;
    const status: SourceStatus = {
      id: 'data-gov',
      name: 'OGD India / data.gov.in (Resource 9ef84268)',
      url: 'https://data.gov.in/resources/current-daily-price-various-commodities-various-markets-mandi/api',
      status: dg.ok ? 'connected' : dg.status === 'needs_api_key' ? 'needs_api_key' : 'error',
      lastFetchedAt: dg.fetchedAt || fetchedAt,
      latestObservationDate: null,
      recordCount: dg.records?.length || 0,
      detail: dg.ok
        ? `Connected (${dg.records?.length || 0} Karnataka AGMARKNET records)`
        : dg.message || 'API key not configured in server environment.',
    };
    sources.push(status);
    await saveSourceStatus(status);
  }

  // Build district-mapped verified markets
  const districtByMktKey = new Map<string, string>();
  for (const m of agmarknetMetaMarkets) {
    districtByMktKey.set(normalizeMarketKey(m.market), normalizeDistrictName(m.district));
  }

  let markets: MarketOption[] = kramaMarkets.map((km) => {
    const normKey = normalizeMarketKey(km.name);
    let dist = districtByMktKey.get(normKey);
    if (!dist) {
      for (const [k, v] of districtByMktKey.entries()) {
        if (k.includes(normKey) || normKey.includes(k)) {
          dist = v;
          break;
        }
      }
    }
    return {
      code: km.code,
      name: km.name,
      district: dist || normalizeDistrictName(km.name),
    };
  });

  if (commodities.length > 0 && markets.length > 0) {
    await saveCatalog(commodities, markets);
  } else {
    const cached = await getCachedCatalog();
    if (cached) {
      commodities = cached.commodities;
      markets = cached.markets;
      fromCache = true;
    }
    const cachedSources = await getAllSourceStatuses();
    if (cachedSources.length > 0 && sources.every((s) => s.status === 'error')) {
      return {
        commodities,
        markets,
        sujalaQuotes,
        sources: cachedSources,
        fromCache: true,
      };
    }
  }

  return {
    commodities,
    markets,
    sujalaQuotes,
    sources,
    fromCache,
  };
}

export async function fetchCommodityHistory(
  commodityCode: string,
  commodityName: string,
  months = 4
): Promise<{
  records: MarketObservation[];
  fetchedAt: string;
  latestObservationDate: string | null;
  fromCache: boolean;
  error?: string;
}> {
  try {
    const data = await fetchJsonWithRetry<{
      ok: boolean;
      fetchedAt: string;
      latestObservationDate: string | null;
      records: Array<Omit<MarketObservation, 'id' | 'fetchedAt'>>;
      error?: string;
    }>(
      `/api/krama?action=history&commodityCode=${encodeURIComponent(commodityCode)}&commodityName=${encodeURIComponent(commodityName)}&marketCode=AllMarkets&months=${months}`,
      2
    );

    if (!data.ok) {
      throw new Error(data.error || 'KRAMA history fetch failed');
    }

    const enriched: MarketObservation[] = data.records.map((r) => ({
      ...r,
      district: normalizeDistrictName(r.district || r.market),
      id: `${r.market.toUpperCase()}|${r.commodityCode}|${r.variety.toUpperCase()}|${r.grade.toUpperCase()}|${r.arrivalDate}`,
      fetchedAt: data.fetchedAt,
    }));

    // Optionally merge data.gov.in if configured
    try {
      const agData = await fetchJsonWithRetry<{
        ok: boolean;
        records?: Array<Omit<MarketObservation, 'id' | 'fetchedAt' | 'commodityCode'>>;
        fetchedAt?: string;
      }>(`/api/agmarknet?action=records&commodity=${encodeURIComponent(commodityName)}&limit=200`, 0);
      if (agData.ok && agData.records && agData.records.length > 0) {
        for (const r of agData.records) {
          const id = `${r.market.toUpperCase()}|${commodityCode}|${r.variety.toUpperCase()}|${r.grade.toUpperCase()}|${r.arrivalDate}`;
          if (!enriched.some((e) => e.id === id)) {
            enriched.push({
              ...r,
              commodityCode,
              district: normalizeDistrictName(r.district || r.market),
              id,
              fetchedAt: agData.fetchedAt || data.fetchedAt,
            });
          }
        }
      }
    } catch {
      // data.gov.in is optional cross-verification
    }

    await saveObservations(enriched);

    // Update KRAMA source log with latest observation date
    await saveSourceStatus({
      id: 'krama',
      name: 'KRAMA (Govt. of Karnataka Dept. of Agricultural Marketing)',
      url: 'https://krama.karnataka.gov.in/reports/DateWiseReport',
      status: 'connected',
      lastFetchedAt: data.fetchedAt,
      latestObservationDate: data.latestObservationDate,
      recordCount: enriched.length,
      detail: `Retrieved ${enriched.length} verified Karnataka observations for ${commodityName}`,
    });

    const merged = await getObservationsByCommodity(commodityCode);
    const latest =
      merged.length > 0 ? merged[merged.length - 1].arrivalDate : data.latestObservationDate;

    return {
      records: merged,
      fetchedAt: data.fetchedAt,
      latestObservationDate: latest,
      fromCache: false,
    };
  } catch (err) {
    const cached = await getObservationsByCommodity(commodityCode);
    const latest = cached.length > 0 ? cached[cached.length - 1].arrivalDate : null;
    const lastFetchedAt = cached.length > 0 ? cached[cached.length - 1].fetchedAt : new Date().toISOString();
    return {
      records: cached,
      fetchedAt: lastFetchedAt,
      latestObservationDate: latest,
      fromCache: true,
      error: err instanceof Error ? err.message : 'Unable to reach KRAMA API',
    };
  }
}

export function isObservationStale(latestDate: string | null): boolean {
  if (!latestDate) return true;
  const obsMs = Date.parse(`${latestDate}T00:00:00Z`);
  if (!Number.isFinite(obsMs)) return true;
  const ageDays = (Date.now() - obsMs) / 86_400_000;
  return ageDays > 3; // APMC markets close Sundays/holidays; >3 days indicates stale market reporting
}
