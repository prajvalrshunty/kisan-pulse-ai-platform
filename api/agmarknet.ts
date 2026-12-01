import type { VercelRequest, VercelResponse } from '@vercel/node';

const DEFAULT_RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';
const AGMARKNET_FILTERS_URL =
  'https://api.agmarknet.gov.in/v1/dashboard-filters/?dashboard_name=marketwise_price_arrival';

interface AgmarknetFilterResponse {
  status: boolean;
  data?: {
    state_data?: Array<{ state_id: number; state_name: string }>;
    district_data?: Array<{ id: number; state_id: number; district_name: string }>;
    market_data?: Array<{ id: number; mkt_name: string; state_id: number; district_id: number }>;
    cmdt_data?: Array<{ cmdt_id: number; cmdt_name: string }>;
  };
}

function parseDmyOrIso(raw: string): string {
  const s = (raw || '').trim();
  const dmy = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  return s;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=1800');
  const action = String(req.query.action || 'records');

  if (action === 'karnataka-metadata') {
    try {
      const r = await fetch(AGMARKNET_FILTERS_URL, {
        headers: {
          'User-Agent': 'KisanPulseAI/1.0 (+https://agmarknet.gov.in)',
          Accept: 'application/json',
        },
      });
      if (!r.ok) {
        return res.status(502).json({ ok: false, error: `AGMARKNET filters HTTP ${r.status}` });
      }
      const json = (await r.json()) as AgmarknetFilterResponse;
      const kaDistricts = (json.data?.district_data || []).filter((d) => d.state_id === 16);
      const distMap = new Map(kaDistricts.map((d) => [d.id, d.district_name]));
      const kaMarkets = (json.data?.market_data || [])
        .filter((m) => m.state_id === 16)
        .map((m) => ({
          id: m.id,
          market: m.mkt_name,
          districtId: m.district_id,
          district: distMap.get(m.district_id) || 'Karnataka',
        }));

      return res.status(200).json({
        ok: true,
        source: 'AGMARKNET 2.0 Public Metadata API',
        districts: kaDistricts.map((d) => ({ id: d.id, name: d.district_name })),
        markets: kaMarkets,
        fetchedAt: new Date().toISOString(),
      });
    } catch (err) {
      return res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'AGMARKNET metadata request failed',
      });
    }
  }

  // Official data.gov.in AGMARKNET daily resource proxy (requires server-side DATA_GOV_API_KEY)
  const apiKey = process.env.DATA_GOV_API_KEY?.trim();
  const resourceId = process.env.DATA_GOV_RESOURCE_ID?.trim() || DEFAULT_RESOURCE_ID;

  if (!apiKey) {
    return res.status(200).json({
      ok: false,
      status: 'needs_api_key',
      resourceId,
      message:
        'DATA_GOV_API_KEY is not configured in server environment variables. Configure DATA_GOV_API_KEY to enable direct data.gov.in AGMARKNET cross-verification.',
      records: [],
      fetchedAt: new Date().toISOString(),
    });
  }

  try {
    const commodity = req.query.commodity ? String(req.query.commodity) : '';
    const market = req.query.market ? String(req.query.market) : '';
    const limit = Math.min(Math.max(Number(req.query.limit || 200), 1), 1000);
    const offset = Math.max(Number(req.query.offset || 0), 0);

    const params = new URLSearchParams({
      'api-key': apiKey,
      format: 'json',
      limit: String(limit),
      offset: String(offset),
      'filters[state]': 'Karnataka',
    });
    if (commodity) params.set('filters[commodity]', commodity);
    if (market) params.set('filters[market]', market);

    const url = `https://api.data.gov.in/resource/${resourceId}?${params.toString()}`;
    const r = await fetch(url);
    if (!r.ok) {
      const errText = await r.text();
      return res.status(r.status).json({
        ok: false,
        status: r.status === 401 || r.status === 403 ? 'invalid_api_key' : 'upstream_error',
        error: `data.gov.in returned HTTP ${r.status}: ${errText.slice(0, 200)}`,
        records: [],
      });
    }

    const payload = (await r.json()) as {
      total?: number;
      count?: number;
      updated_date?: string;
      records?: Array<Record<string, string>>;
    };

    const records = (payload.records || [])
      .map((rec) => {
        const minP = Number(rec.min_price);
        const maxP = Number(rec.max_price);
        const modalP = Number(rec.modal_price);
        if (!Number.isFinite(modalP) || modalP <= 0) return null;
        return {
          state: 'Karnataka' as const,
          district: rec.district || '',
          market: rec.market || '',
          commodity: rec.commodity || '',
          variety: rec.variety || 'Standard',
          grade: rec.grade || 'FAQ',
          arrivalDate: parseDmyOrIso(rec.arrival_date || ''),
          minPrice: Number.isFinite(minP) && minP > 0 ? minP : modalP,
          maxPrice: Number.isFinite(maxP) && maxP >= modalP ? maxP : modalP,
          modalPrice: modalP,
          arrivalQty: null,
          unitOriginal: 'Quintal',
          priceUnitNormalized: 'INR/quintal' as const,
          source: `AGMARKNET / data.gov.in (${resourceId})`,
          sourceUrl: `https://data.gov.in/resources/current-daily-price-various-commodities-various-markets-mandi/api`,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return res.status(200).json({
      ok: true,
      status: 'connected',
      resourceId,
      totalAvailable: payload.total ?? records.length,
      updatedDate: payload.updated_date || null,
      fetchedAt: new Date().toISOString(),
      records,
    });
  } catch (err) {
    return res.status(502).json({
      ok: false,
      status: 'network_error',
      error: err instanceof Error ? err.message : 'Failed to connect to data.gov.in',
      records: [],
    });
  }
}
