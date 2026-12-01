export interface DailyWeatherPoint {
  date: string; // YYYY-MM-DD
  tempMax: number;
  tempMin: number;
  precipMm: number;
}

const KARNATAKA_DISTRICT_COORDS: Record<string, [number, number]> = {
  davangere: [14.4644, 75.9218],
  davanagere: [14.4644, 75.9218],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  'bengaluru urban': [12.9716, 77.5946],
  'bengaluru rural': [13.2846, 77.6078],
  mysuru: [12.2958, 76.6394],
  mysore: [12.2958, 76.6394],
  hubballi: [15.3647, 75.124],
  dharwad: [15.4589, 75.0078],
  shivamogga: [13.9299, 75.5681],
  shimoga: [13.9299, 75.5681],
  chitradurga: [14.2251, 76.398],
  haveri: [14.7951, 75.3991],
  belagavi: [15.8497, 74.4977],
  belgaum: [15.8497, 74.4977],
  gadag: [15.4315, 75.6355],
  ballari: [15.1394, 76.9214],
  bellary: [15.1394, 76.9214],
  vijayanagara: [15.2689, 76.3909],
  kolar: [13.1362, 78.1292],
  hassan: [13.0033, 76.1004],
  tumakuru: [13.3379, 77.1173],
  tumkur: [13.3379, 77.1173],
  kalaburagi: [17.3297, 76.8343],
  gulbarga: [17.3297, 76.8343],
  vijayapura: [16.8302, 75.71],
  bijapur: [16.8302, 75.71],
  bagalkot: [16.1691, 75.6615],
  bidar: [17.9104, 77.5199],
  raichur: [16.212, 77.3439],
  koppal: [15.3505, 76.1548],
  mandya: [12.5218, 76.8951],
  chamarajanagar: [11.9261, 76.9437],
  chamrajnagar: [11.9261, 76.9437],
  chikkamagaluru: [13.3161, 75.772],
  chikmagalur: [13.3161, 75.772],
  chikkaballapur: [13.4355, 77.7315],
  ramanagara: [12.715, 77.2813],
  yadgir: [16.77, 77.1376],
  udupi: [13.3409, 74.7421],
  'dakshina kannada': [12.9141, 74.856],
  mangaluru: [12.9141, 74.856],
  'uttara kannada': [14.8136, 74.1297],
  karwar: [14.8136, 74.1297],
  kodagu: [12.3375, 75.8069],
};

export function resolveDistrictCoords(district: string): [number, number] {
  const key = district.trim().toLowerCase();
  if (KARNATAKA_DISTRICT_COORDS[key]) return KARNATAKA_DISTRICT_COORDS[key];
  for (const [k, coords] of Object.entries(KARNATAKA_DISTRICT_COORDS)) {
    if (key.includes(k) || k.includes(key)) return coords;
  }
  return [14.4644, 75.9218]; // Central Karnataka (Davangere)
}

export async function fetchDistrictWeatherSeries(
  district: string,
  startDate: string,
  endDate: string
): Promise<Map<string, DailyWeatherPoint>> {
  const [lat, lon] = resolveDistrictCoords(district);
  const map = new Map<string, DailyWeatherPoint>();

  try {
    // Use Open-Meteo Forecast API with past_days=92 and forecast_days=7 for seamless history + 5-day forecast
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&past_days=92&forecast_days=7&timezone=Asia%2FKolkata`;
    const res = await fetch(url);
    if (!res.ok) return map;
    const json = (await res.json()) as {
      daily?: {
        time?: string[];
        temperature_2m_max?: Array<number | null>;
        temperature_2m_min?: Array<number | null>;
        precipitation_sum?: Array<number | null>;
      };
    };

    const times = json.daily?.time || [];
    const tmax = json.daily?.temperature_2m_max || [];
    const tmin = json.daily?.temperature_2m_min || [];
    const prcp = json.daily?.precipitation_sum || [];

    for (let i = 0; i < times.length; i++) {
      const d = times[i];
      if (d < startDate && d > endDate) continue;
      const hi = tmax[i];
      const lo = tmin[i];
      const rain = prcp[i];
      if (hi != null && lo != null) {
        map.set(d, {
          date: d,
          tempMax: hi,
          tempMin: lo,
          precipMm: rain ?? 0,
        });
      }
    }
  } catch {
    // Weather is strictly optional; fail silently without disrupting market forecasting
  }

  return map;
}
