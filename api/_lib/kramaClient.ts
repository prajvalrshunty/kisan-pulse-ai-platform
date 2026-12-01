/**
 * Shared client for official Government of Karnataka KRAMA / Krishimaratavahini
 * (Department of Agricultural Marketing) public price & arrival endpoints.
 */

export interface KramaCatalog {
  commodities: Array<{ code: string; name: string }>;
  markets: Array<{ code: string; name: string }>;
  years: string[];
  fetchedAt: string;
}

export interface KramaPriceRecord {
  state: 'Karnataka';
  district: string;
  market: string;
  marketCode?: string;
  commodity: string;
  commodityCode: string;
  variety: string;
  grade: string;
  arrivalDate: string; // YYYY-MM-DD
  minPrice: number; // normalized INR/quintal
  maxPrice: number; // normalized INR/quintal
  modalPrice: number; // normalized INR/quintal
  arrivalQty: number | null;
  unitOriginal: string;
  priceUnitNormalized: 'INR/quintal';
  source: string;
  sourceUrl: string;
}

const KRAMA_DWR_URL = 'https://krama.karnataka.gov.in/reports/DateWiseReport';

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseDmyToIso(dmy: string): string | null {
  const m = dmy.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  return `${yyyy}-${mm}-${dd}`;
}

export function normalizePriceToQuintal(value: number, unit: string): number {
  const u = unit.trim().toLowerCase();
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (u === 'kg' || u === 'kilogram' || u === 'kgs') return Math.round(value * 100);
  if (u === 'ton' || u === 'tonne' || u === 'metric ton' || u === 'mt') return Math.round(value / 10);
  if (u === 'number' || u === 'nos' || u === 'bundle') return value; // non-weight unit kept as-is with unit label
  return Math.round(value); // Quintal / 100 Kg
}

function extractHiddenFields(html: string): Record<string, string> {
  const hidden: Record<string, string> = {};
  for (const m of html.matchAll(/<input[^>]+type=["']?hidden["']?[^>]*>/gi)) {
    const name = m[0].match(/name="([^"]+)"/)?.[1];
    const val = m[0].match(/value="([^"]*)"/)?.[1] ?? '';
    if (name) hidden[name] = val;
  }
  return hidden;
}

function extractSelectOptions(html: string, idSuffix: string): Array<{ code: string; name: string }> {
  const regex = new RegExp(`<select[^>]*id="[^"]*${idSuffix}"[^>]*>([\\s\\S]*?)<\\/select>`, 'i');
  const match = html.match(regex);
  if (!match) return [];
  const opts: Array<{ code: string; name: string }> = [];
  for (const m of match[1].matchAll(/<option[^>]*value="([^"]*)"[^>]*>([^<]*)<\/option>/gi)) {
    const code = m[1].trim();
    const name = decodeHtmlEntities(m[2]);
    if (code && name && !/^allmarkets$/i.test(code) && !/^--select/i.test(name)) {
      opts.push({ code, name });
    }
  }
  return opts;
}

async function initKramaFormSession(): Promise<{
  cookieHeader: string;
  hidden: Record<string, string>;
  html: string;
}> {
  const res = await fetch(KRAMA_DWR_URL, {
    headers: {
      'User-Agent': 'KisanPulseAI/1.0 (+https://krama.karnataka.gov.in)',
      Accept: 'text/html,application/xhtml+xml',
    },
  });
  if (!res.ok) {
    throw new Error(`KRAMA DateWiseReport form returned HTTP ${res.status}`);
  }
  const html = await res.text();
  const setCookie = (res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie?.() || [];
  const rawCookie = setCookie.length > 0 ? setCookie.map((c) => c.split(';')[0]).join('; ') : res.headers.get('set-cookie')?.split(',')[0]?.split(';')[0] || '';
  return {
    cookieHeader: rawCookie,
    hidden: extractHiddenFields(html),
    html,
  };
}

export async function fetchKramaCatalog(): Promise<KramaCatalog> {
  const { html } = await initKramaFormSession();
  const commodities = extractSelectOptions(html, 'ddlcommodity');
  const markets = extractSelectOptions(html, 'ddlmarket');
  const years = extractSelectOptions(html, 'ddlyear').map((y) => y.code);
  return {
    commodities,
    markets,
    years,
    fetchedAt: new Date().toISOString(),
  };
}

export function parseKramaDateWiseTable(
  html: string,
  commodityCode: string,
  commodityName: string,
  marketCodeMap?: Map<string, string>
): KramaPriceRecord[] {
  const rows: KramaPriceRecord[] = [];
  let currentMarket = '';

  const trMatches = html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
  for (const tr of trMatches) {
    const cells = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) =>
      decodeHtmlEntities(c[1].replace(/<[^>]+>/g, ' '))
    );
    if (cells.length < 10) continue;

    const dateIso = parseDmyToIso(cells[1]);
    if (!dateIso) continue; // skips header and Grand Total rows

    if (cells[0]) {
      currentMarket = cells[0].trim();
    }
    const marketName = currentMarket;
    if (!marketName) continue;

    const variety = cells[2] || commodityName;
    const grade = cells[3] || 'FAQ';
    const arrivalRaw = Number(cells[4].replace(/,/g, ''));
    const unit = cells[5] || 'Quintal';
    const minRaw = Number(cells[6].replace(/,/g, ''));
    const maxRaw = Number(cells[7].replace(/,/g, ''));
    const modalRaw = Number(cells[8].replace(/,/g, ''));
    const district = cells[9] || '';

    const minPrice = normalizePriceToQuintal(minRaw, unit);
    const maxPrice = normalizePriceToQuintal(maxRaw, unit);
    const modalPrice = normalizePriceToQuintal(modalRaw, unit);

    if (!Number.isFinite(modalPrice) || modalPrice <= 0) continue;
    const safeMin = minPrice > 0 && minPrice <= modalPrice ? minPrice : modalPrice;
    const safeMax = maxPrice >= modalPrice ? maxPrice : modalPrice;

    rows.push({
      state: 'Karnataka',
      district: district || marketName,
      market: marketName,
      marketCode: marketCodeMap?.get(marketName.toUpperCase()),
      commodity: commodityName,
      commodityCode,
      variety,
      grade,
      arrivalDate: dateIso,
      minPrice: safeMin,
      maxPrice: safeMax,
      modalPrice,
      arrivalQty: Number.isFinite(arrivalRaw) && arrivalRaw >= 0 ? arrivalRaw : null,
      unitOriginal: unit,
      priceUnitNormalized: 'INR/quintal',
      source: 'KRAMA (Dept. of Agricultural Marketing, Govt. of Karnataka)',
      sourceUrl: KRAMA_DWR_URL,
    });
  }

  return rows;
}

export async function fetchKramaMonthData(params: {
  commodityCode: string;
  commodityName?: string;
  marketCode?: string; // 'AllMarkets' or numeric market code
  month: number; // 1..12
  year: number;
}): Promise<{ records: KramaPriceRecord[]; fetchedAt: string }> {
  const { cookieHeader, hidden, html } = await initKramaFormSession();
  const commodities = extractSelectOptions(html, 'ddlcommodity');
  const markets = extractSelectOptions(html, 'ddlmarket');
  const marketCodeMap = new Map(markets.map((m) => [m.name.toUpperCase(), m.code]));
  const resolvedCommodityName =
    params.commodityName ||
    commodities.find((c) => c.code === String(params.commodityCode))?.name ||
    `Commodity #${params.commodityCode}`;

  const body = new URLSearchParams({
    ...hidden,
    '_ctl0:MainContent:ddlmonth': String(params.month),
    '_ctl0:MainContent:ddlyear': String(params.year),
    '_ctl0:MainContent:ddlcommodity': String(params.commodityCode),
    '_ctl0:MainContent:ddlmarket': params.marketCode || 'AllMarkets',
    '_ctl0:MainContent:viewreport': 'View Report',
  });

  const res = await fetch(KRAMA_DWR_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Cookie: cookieHeader,
      Referer: KRAMA_DWR_URL,
      'User-Agent': 'KisanPulseAI/1.0 (+https://krama.karnataka.gov.in)',
    },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error(`KRAMA DateWiseReport POST returned HTTP ${res.status}`);
  }

  const outHtml = await res.text();
  const records = parseKramaDateWiseTable(
    outHtml,
    String(params.commodityCode),
    resolvedCommodityName,
    marketCodeMap
  );

  return {
    records,
    fetchedAt: new Date().toISOString(),
  };
}
