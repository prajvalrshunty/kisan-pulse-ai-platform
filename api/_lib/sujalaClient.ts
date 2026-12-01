export interface SujalaMasterData {
  markets: Array<{ code: string; name: string }>;
  commodities: Array<{ code: string; name: string }>;
  varieties: Array<{ commodityCode: string; code: string; name: string }>;
  grades: Array<{ code: string; name: string }>;
}

export interface SujalaPriceRecord {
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
}

const SUJALA_BASE = 'https://sujala3lri.karnataka.gov.in/LRI_WebService.asmx';

function stripBom(str: string): string {
  return str.replace(/^\uFEFF/, '');
}

async function postSujala<T>(method: string): Promise<T> {
  const res = await fetch(`${SUJALA_BASE}/${method}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: '{}',
  });
  if (!res.ok) {
    throw new Error(`SUJALA-III ${method} returned HTTP ${res.status}`);
  }
  const text = stripBom(await res.text());
  const outer = JSON.parse(text) as { d: string };
  return JSON.parse(stripBom(outer.d)) as T;
}

export async function fetchSujalaSnapshot(): Promise<{
  masters: SujalaMasterData;
  records: SujalaPriceRecord[];
  fetchedAt: string;
}> {
  const [rawMasters, rawPrices] = await Promise.all([
    postSujala<{
      Table?: Array<{ Market_Code: number; Market_Name: string }>;
      Table1?: Array<{ Commodity_Code: number; Commodity_Name: string }>;
      Table2?: Array<{ Commodity_Code: number; Variety_Code: number; Variety_Name: string }>;
      Table3?: Array<{ Grade_Code: number; Grade_Name: string }>;
    }>('GetAPMCMasters'),
    postSujala<{
      'soap:Envelope'?: {
        'soap:Body'?: {
          GetMarketPriceResponse?: {
            GetMarketPriceResult?: {
              'diffgr:diffgram'?: {
                NewDataSet?: {
                  PriceList?: Array<{
                    Market_code: string;
                    Comm_code: string;
                    Variety_code: string;
                    Num_arrivals: string;
                    Min_price: string;
                    Max_price: string;
                    Modal_price: string;
                    Grade_code: string;
                  }>;
                };
              };
            };
          };
        };
      };
    }>('GetMarketPriceFromKAPC'),
  ]);

  const markets = (rawMasters.Table || []).map((m) => ({
    code: String(m.Market_Code),
    name: m.Market_Name.trim(),
  }));
  const commodities = (rawMasters.Table1 || []).map((c) => ({
    code: String(c.Commodity_Code),
    name: c.Commodity_Name.trim(),
  }));
  const varieties = (rawMasters.Table2 || []).map((v) => ({
    commodityCode: String(v.Commodity_Code),
    code: String(v.Variety_Code),
    name: v.Variety_Name.trim(),
  }));
  const grades = (rawMasters.Table3 || []).map((g) => ({
    code: String(g.Grade_Code),
    name: g.Grade_Name.trim(),
  }));

  const mktMap = new Map(markets.map((m) => [m.code, m.name]));
  const cmdMap = new Map(commodities.map((c) => [c.code, c.name]));
  const varMap = new Map(varieties.map((v) => [`${v.commodityCode}:${v.code}`, v.name]));
  const grdMap = new Map(grades.map((g) => [g.code, g.name]));

  const priceList =
    rawPrices['soap:Envelope']?.['soap:Body']?.GetMarketPriceResponse?.GetMarketPriceResult?.[
      'diffgr:diffgram'
    ]?.NewDataSet?.PriceList || [];

  const records: SujalaPriceRecord[] = [];
  for (const item of priceList) {
    const minPrice = Number(item.Min_price);
    const maxPrice = Number(item.Max_price);
    const modalPrice = Number(item.Modal_price);
    const arrivals = Number(item.Num_arrivals);
    if (!Number.isFinite(modalPrice) || modalPrice <= 0) continue;

    records.push({
      marketCode: String(item.Market_code),
      market: mktMap.get(String(item.Market_code)) || `Market #${item.Market_code}`,
      commodityCode: String(item.Comm_code),
      commodity: cmdMap.get(String(item.Comm_code)) || `Commodity #${item.Comm_code}`,
      varietyCode: String(item.Variety_code),
      variety: varMap.get(`${item.Comm_code}:${item.Variety_code}`) || 'Standard',
      gradeCode: String(item.Grade_code),
      grade: grdMap.get(String(item.Grade_code)) || 'FAQ',
      minPrice: Number.isFinite(minPrice) && minPrice > 0 ? minPrice : modalPrice,
      maxPrice: Number.isFinite(maxPrice) && maxPrice >= modalPrice ? maxPrice : modalPrice,
      modalPrice,
      arrivalQty: Number.isFinite(arrivals) && arrivals >= 0 ? arrivals : null,
      source: 'SUJALA-III LRI / KAPC (Govt. of Karnataka)',
    });
  }

  return {
    masters: { markets, commodities, varieties, grades },
    records,
    fetchedAt: new Date().toISOString(),
  };
}
