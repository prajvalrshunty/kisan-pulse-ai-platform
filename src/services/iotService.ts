export interface RawSensorApiResponse {
  alert_sent?: boolean;
  breach_reasons?: string[];
  crop?: string;
  hum?: number | null;
  hum_max?: number;
  hum_min?: number;
  hw_online?: boolean;
  last_updated?: string;
  serial_port?: string;
  baud_rate?: number;
  spoil_risk?: boolean;
  status?: string;
  sync_lcd?: boolean;
  temp?: number | null;
  temp_max?: number;
  temp_min?: number;
}

export interface NormalizedSensorReading {
  temp: number | null;
  hum: number | null;
  crop: string;
  tempMin: number;
  tempMax: number;
  humMin: number;
  humMax: number;
  spoilRisk: boolean;
  status: string;
  lastUpdated: string;
  hwOnline: boolean;
  alertSent: boolean;
  syncLcd: boolean;
  breachReasons: string[];
  serialPort: string;
  baudRate: number;
}

export interface ThresholdUpdatePayload {
  crop: string;
  temp_min: number;
  temp_max: number;
  hum_min: number;
  hum_max: number;
}

export interface ThresholdUpdateResult {
  ok: boolean;
  syncLcd: boolean;
  sensor: NormalizedSensorReading | null;
  error?: string;
}

export const IOT_API_URL_STORAGE_KEY = 'kisan-pulse-iot-api-url';

export function getDefaultIotApiUrl(): string {
  const envUrl = import.meta.env.VITE_IOT_API_URL as string | undefined;
  const cleaned = (envUrl || 'http://localhost:5000').trim().replace(/\/+$/, '');
  return cleaned || 'http://localhost:5000';
}

export function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  return trimmed || getDefaultIotApiUrl();
}

function isPlausibleNumber(v: unknown, min: number, max: number): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
}

export function normalizeSensorPayload(data: RawSensorApiResponse): NormalizedSensorReading {
  const lastUpdated = typeof data.last_updated === 'string' ? data.last_updated : '—';
  const serialErrorInTimestamp = /offline|disconnected|serial.*error|failed|timeout/i.test(lastUpdated);

  const hasValidTemp = isPlausibleNumber(data.temp, -20, 80);
  const hasValidHum = isPlausibleNumber(data.hum, 0, 100);
  const reportedOnline = data.hw_online !== false && !serialErrorInTimestamp;

  // Never treat missing/invalid/stale readings as valid live sensor telemetry
  const hwOnline = Boolean(reportedOnline && hasValidTemp && hasValidHum);

  const tempMin = isPlausibleNumber(data.temp_min, -30, 80) ? data.temp_min : 13;
  const tempMax = isPlausibleNumber(data.temp_max, -30, 80) ? data.temp_max : 21;
  const humMin = isPlausibleNumber(data.hum_min, 0, 100) ? data.hum_min : 85;
  const humMax = isPlausibleNumber(data.hum_max, 0, 100) ? data.hum_max : 90;

  // Validate if backend claims online but sent corrupt values
  if (reportedOnline && (!hasValidTemp || !hasValidHum)) {
    throw new Error('Invalid or out-of-range DHT11 sensor values received from backend.');
  }

  return {
    temp: hwOnline ? (data.temp as number) : null,
    hum: hwOnline ? (data.hum as number) : null,
    crop: typeof data.crop === 'string' && data.crop.trim() ? data.crop.trim() : 'Tomato',
    tempMin,
    tempMax,
    humMin,
    humMax,
    spoilRisk: hwOnline ? Boolean(data.spoil_risk) : false,
    status: hwOnline ? (data.status || 'OPTIMAL') : 'HARDWARE OFFLINE',
    lastUpdated,
    hwOnline,
    alertSent: Boolean(data.alert_sent),
    syncLcd: Boolean(data.sync_lcd),
    breachReasons: Array.isArray(data.breach_reasons) ? data.breach_reasons.map(String) : [],
    serialPort: typeof data.serial_port === 'string' ? data.serial_port : 'COM4',
    baudRate: typeof data.baud_rate === 'number' ? data.baud_rate : 9600,
  };
}

export async function fetchIotSensors(
  baseUrl: string,
  timeoutMs = 3500
): Promise<NormalizedSensorReading> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${normalizeBaseUrl(baseUrl)}/api/sensors`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Pinggy-No-Screen': 'true',
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`IoT backend returned HTTP ${res.status}`);
    }

    const raw = (await res.json()) as RawSensorApiResponse;
    if (!raw || typeof raw !== 'object') {
      throw new Error('Malformed JSON payload from /api/sensors');
    }

    return normalizeSensorPayload(raw);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(`Request timeout after ${Math.round(timeoutMs / 1000)}s contacting ${baseUrl}`);
    }
    if (err instanceof TypeError) {
      throw new Error(`Backend unavailable at ${baseUrl} (network/CORS unreachable)`);
    }
    throw err instanceof Error ? err : new Error('Failed to fetch IoT sensor data');
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function postIotThresholds(
  baseUrl: string,
  payload: ThresholdUpdatePayload,
  timeoutMs = 5000
): Promise<ThresholdUpdateResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${normalizeBaseUrl(baseUrl)}/api/thresholds`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Pinggy-No-Screen': 'true',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const text = await res.text();
    let parsed: (RawSensorApiResponse & { ok?: boolean; error?: string }) | null = null;
    try {
      parsed = text ? (JSON.parse(text) as RawSensorApiResponse & { ok?: boolean; error?: string }) : null;
    } catch {
      parsed = null;
    }

    if (!res.ok) {
      const msg = parsed?.error || text.slice(0, 140) || `HTTP ${res.status}`;
      throw new Error(msg);
    }

    const sensor = parsed && typeof parsed === 'object' && 'crop' in parsed ? normalizeSensorPayload(parsed) : null;
    return {
      ok: true,
      syncLcd: parsed?.sync_lcd !== false,
      sensor,
    };
  } catch (err) {
    const message =
      err instanceof DOMException && err.name === 'AbortError'
        ? `Threshold sync timed out after ${Math.round(timeoutMs / 1000)}s`
        : err instanceof TypeError
        ? `Cannot reach Flask backend at ${baseUrl}`
        : err instanceof Error
        ? err.message
        : 'Failed to save thresholds';

    return {
      ok: false,
      syncLcd: false,
      sensor: null,
      error: message,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
