import type { ForecastResult } from '../types/market';

export const CUSTOM_VEGETABLE_ID = 'Custom Vegetable';

export interface CropStoragePreset {
  id: string;
  name: string;
  tempMin: number;
  tempMax: number;
  humMin: number;
  humMax: number;
  referenceNote: string;
  spoilageRiskNote: string;
}

/**
 * Agricultural post-harvest cold/cool storage reference values (FAO / USDA / ICAR-CIPHET guidelines).
 * Displayed strictly as editable reference starting points — not one-size-fits-all constants.
 */
export const CROP_STORAGE_REFERENCES: CropStoragePreset[] = [
  {
    id: 'Tomato',
    name: 'Tomato',
    tempMin: 10.0,
    tempMax: 13.0,
    humMin: 85.0,
    humMax: 90.0,
    referenceNote: 'Chilling injury below 10°C; rapid ripening & fungal decay above 13°C.',
    spoilageRiskNote: 'High temperatures accelerate softening; excess moisture promotes Botrytis/Alternaria rot.',
  },
  {
    id: 'Potato',
    name: 'Potato',
    tempMin: 4.0,
    tempMax: 8.0,
    humMin: 90.0,
    humMax: 95.0,
    referenceNote: 'Cold-induced sweetening below 4°C; sprouting & weight loss above 8°C.',
    spoilageRiskNote: 'Warm humid storage accelerates sprouting, greening, and bacterial soft rot.',
  },
  {
    id: 'Onion (dry bulb)',
    name: 'Onion (dry bulb)',
    tempMin: 0.0,
    tempMax: 2.0,
    humMin: 65.0,
    humMax: 70.0,
    referenceNote: 'Low relative humidity (65–70%) prevents neck rot and premature rooting.',
    spoilageRiskNote: 'Humidity above 70% triggers root sprouting and black mold/neck rot.',
  },
  {
    id: 'Carrot',
    name: 'Carrot',
    tempMin: 0.0,
    tempMax: 2.0,
    humMin: 95.0,
    humMax: 100.0,
    referenceNote: 'Near-freezing cool, high-humidity storage preserves crispness and prevents wilting.',
    spoilageRiskNote: 'Low humidity causes rubbery wilting; warm temperatures accelerate bitterness and decay.',
  },
  {
    id: 'Cabbage',
    name: 'Cabbage',
    tempMin: 0.0,
    tempMax: 2.0,
    humMin: 98.0,
    humMax: 100.0,
    referenceNote: 'Cool high-humidity environment slows leaf yellowing and transpiration loss.',
    spoilageRiskNote: 'Temperatures above 2–4°C cause rapid outer-leaf yellowing and soft rot.',
  },
  {
    id: 'Cauliflower',
    name: 'Cauliflower',
    tempMin: 0.0,
    tempMax: 2.0,
    humMin: 95.0,
    humMax: 98.0,
    referenceNote: 'Highly perishable curd requiring near-0°C cooling and high RH without condensation.',
    spoilageRiskNote: 'Warmth induces curd browning/fuzziness; condensation causes black spot decay.',
  },
  {
    id: 'Green Chilli',
    name: 'Green Chilli',
    tempMin: 7.0,
    tempMax: 10.0,
    humMin: 90.0,
    humMax: 95.0,
    referenceNote: 'Chilling-sensitive below 7°C; rapid shriveling & color change above 10°C.',
    spoilageRiskNote: 'Low RH causes pod wrinkling; high heat triggers anthocyanin/red turning and decay.',
  },
  {
    id: 'Brinjal',
    name: 'Brinjal',
    tempMin: 10.0,
    tempMax: 12.0,
    humMin: 90.0,
    humMax: 95.0,
    referenceNote: 'Sensitive to chilling pitting below 10°C; rapid calyx browning above 12°C.',
    spoilageRiskNote: 'Surface pitting below 10°C leads to secondary Alternaria rot on warming.',
  },
  {
    id: 'Cucumber',
    name: 'Cucumber',
    tempMin: 10.0,
    tempMax: 13.0,
    humMin: 90.0,
    humMax: 95.0,
    referenceNote: 'Chilling injury (water-soaked spots) below 10°C; yellowing above 13°C.',
    spoilageRiskNote: 'Moisture loss below 90% RH causes flabbiness; heat accelerates yellowing.',
  },
  {
    id: 'Beans (green/snap)',
    name: 'Beans (green/snap)',
    tempMin: 4.0,
    tempMax: 7.0,
    humMin: 95.0,
    humMax: 98.0,
    referenceNote: 'Green/snap beans suffer chilling russeting below 4°C and toughen above 7°C.',
    spoilageRiskNote: 'Rapid respiration at warm temperatures leads to fiber toughening and pod rot.',
  },
  {
    id: 'Spinach',
    name: 'Spinach',
    tempMin: 0.0,
    tempMax: 2.0,
    humMin: 95.0,
    humMax: 100.0,
    referenceNote: 'Leafy greens require near-0°C cooling and very high RH to prevent wilting.',
    spoilageRiskNote: 'Even modest warming (>2–4°C) causes severe wilting, yellowing, and bacterial slime.',
  },
  {
    id: 'Capsicum',
    name: 'Capsicum',
    tempMin: 7.0,
    tempMax: 10.0,
    humMin: 90.0,
    humMax: 95.0,
    referenceNote: 'Bell peppers chill-injure below 7°C and lose firmness rapidly above 10°C.',
    spoilageRiskNote: 'Low humidity causes shriveled walls; high temperature speeds color break and decay.',
  },
  {
    id: CUSTOM_VEGETABLE_ID,
    name: CUSTOM_VEGETABLE_ID,
    tempMin: 10.0,
    tempMax: 25.0,
    humMin: 60.0,
    humMax: 85.0,
    referenceNote: 'Enter your vegetable name and custom storage limits in the custom table row below.',
    spoilageRiskNote: 'Monitoring uses your manually configured temperature and humidity thresholds.',
  },
];

export function findCropPreset(cropName: string): CropStoragePreset | undefined {
  const normalized = cropName.trim().toLowerCase();
  return CROP_STORAGE_REFERENCES.find(
    (c) =>
      c.id.toLowerCase() === normalized ||
      c.name.toLowerCase() === normalized ||
      c.name.toLowerCase().startsWith(`${normalized} (`)
  );
}

const KRAMA_CROP_ALIASES: Record<string, string[]> = {
  'onion (dry bulb)': ['onion'],
  'beans (green/snap)': ['beans', 'french beans', 'cluster beans', 'beans (whole)'],
  'green chilli': ['green chilli', 'chilli', 'green chillies'],
  okra: ['bhindi', 'ladies finger', 'lady finger', 'bhendi'],
  okara: ['bhindi', 'ladies finger', 'lady finger', 'bhendi'],
  bhindi: ['bhindi', 'ladies finger', 'okra'],
  radish: ['radish', 'mooli'],
  spinach: ['spinach', 'palak'],
  capsicum: ['capsicum', 'bell pepper'],
  brinjal: ['brinjal', 'eggplant'],
};

export function matchKramaCommodity<T extends { code: string; name: string }>(
  cropName: string,
  commodities: T[]
): T | undefined {
  const raw = cropName.trim().toLowerCase();
  if (!raw || commodities.length === 0) return undefined;

  const base = raw.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  const candidates = [raw, base, ...(KRAMA_CROP_ALIASES[raw] || []), ...(KRAMA_CROP_ALIASES[base] || [])].filter(
    Boolean
  );

  for (const term of candidates) {
    const exact = commodities.find((c) => c.name.trim().toLowerCase() === term);
    if (exact) return exact;
  }
  for (const term of candidates) {
    const partial = commodities.find(
      (c) => c.name.trim().toLowerCase().includes(term) || term.includes(c.name.trim().toLowerCase())
    );
    if (partial) return partial;
  }
  return undefined;
}

export interface ThresholdValidationInput {
  selectedOption: string;
  customCropName: string;
  tempMin: string | number;
  tempMax: string | number;
  humMin: string | number;
  humMax: string | number;
}

export function validateStorageThresholds(input: ThresholdValidationInput): {
  valid: boolean;
  error: string | null;
  resolvedCrop: string;
  tempMin: number;
  tempMax: number;
  humMin: number;
  humMax: number;
} {
  const resolvedCrop =
    input.selectedOption === CUSTOM_VEGETABLE_ID ? input.customCropName.trim() : input.selectedOption.trim();

  const tempMin = Number(input.tempMin);
  const tempMax = Number(input.tempMax);
  const humMin = Number(input.humMin);
  const humMax = Number(input.humMax);

  if (!resolvedCrop) {
    return {
      valid: false,
      error: 'Please enter a vegetable name for Custom Vegetable.',
      resolvedCrop: '',
      tempMin,
      tempMax,
      humMin,
      humMax,
    };
  }

  if (![tempMin, tempMax, humMin, humMax].every((n) => Number.isFinite(n))) {
    return {
      valid: false,
      error: 'All four temperature and humidity limits must be valid numbers.',
      resolvedCrop,
      tempMin,
      tempMax,
      humMin,
      humMax,
    };
  }

  if (tempMin < -20 || tempMax > 65) {
    return {
      valid: false,
      error: 'Temperature limits must be between -20°C and 65°C.',
      resolvedCrop,
      tempMin,
      tempMax,
      humMin,
      humMax,
    };
  }

  if (tempMin >= tempMax) {
    return {
      valid: false,
      error: 'Minimum temperature must be strictly lower than maximum temperature.',
      resolvedCrop,
      tempMin,
      tempMax,
      humMin,
      humMax,
    };
  }

  if (humMin < 0 || humMax > 100) {
    return {
      valid: false,
      error: 'Humidity limits must be between 0% and 100%.',
      resolvedCrop,
      tempMin,
      tempMax,
      humMin,
      humMax,
    };
  }

  if (humMin >= humMax) {
    return {
      valid: false,
      error: 'Minimum humidity must be strictly lower than maximum humidity.',
      resolvedCrop,
      tempMin,
      tempMax,
      humMin,
      humMax,
    };
  }

  return {
    valid: true,
    error: null,
    resolvedCrop,
    tempMin,
    tempMax,
    humMin,
    humMax,
  };
}

export type StorageConditionCode = 'OFFLINE' | 'OPTIMAL' | 'WARNING' | 'CRITICAL';

export interface StorageEvaluation {
  condition: StorageConditionCode;
  label: 'HARDWARE OFFLINE' | 'OPTIMAL' | 'WARNING' | 'CRITICAL / SPOILAGE RISK';
  spoilageRisk: boolean;
  violations: string[];
  warnings: string[];
  summary: string;
  qualityAdvice: string;
}

export interface StorageEvalSensorInput {
  hwOnline: boolean;
  temp: number | null;
  hum: number | null;
  crop: string;
  tempMin: number;
  tempMax: number;
  humMin: number;
  humMax: number;
  backendStatus?: string;
  backendSpoilRisk?: boolean;
}

export function evaluateStorageCondition(sensor: StorageEvalSensorInput | null): StorageEvaluation {
  if (!sensor || !sensor.hwOnline || sensor.temp === null || sensor.hum === null) {
    return {
      condition: 'OFFLINE',
      label: 'HARDWARE OFFLINE',
      spoilageRisk: false,
      violations: [],
      warnings: [],
      summary: 'Arduino DHT11 hardware is disconnected. Live sensor readings are unavailable.',
      qualityAdvice: 'Connect the Arduino Uno on COM4 and verify the local Flask bridge to assess live storage suitability.',
    };
  }

  const { temp, hum, tempMin, tempMax, humMin, humMax, crop } = sensor;
  const preset = findCropPreset(crop);
  const violations: string[] = [];
  const warnings: string[] = [];

  if (temp < tempMin) {
    violations.push(
      `Temperature ${temp.toFixed(1)}°C is below minimum ${tempMin.toFixed(1)}°C (-${(tempMin - temp).toFixed(1)}°C) — chilling/freeze injury risk`
    );
  } else if (temp > tempMax) {
    violations.push(
      `Temperature ${temp.toFixed(1)}°C exceeds maximum ${tempMax.toFixed(1)}°C (+${(temp - tempMax).toFixed(1)}°C) — accelerated respiration & spoilage risk`
    );
  }

  if (hum < humMin) {
    violations.push(
      `Relative humidity ${hum.toFixed(1)}% is below minimum ${humMin.toFixed(1)}% (-${(humMin - hum).toFixed(1)}%) — moisture loss & shriveling risk`
    );
  } else if (hum > humMax) {
    violations.push(
      `Relative humidity ${hum.toFixed(1)}% exceeds maximum ${humMax.toFixed(1)}% (+${(hum - humMax).toFixed(1)}%) — condensation, mold & rot risk`
    );
  }

  if (violations.length > 0 || sensor.backendSpoilRisk) {
    return {
      condition: 'CRITICAL',
      label: 'CRITICAL / SPOILAGE RISK',
      spoilageRisk: true,
      violations:
        violations.length > 0
          ? violations
          : [`Backend flagged storage risk (${sensor.backendStatus || 'THRESHOLD CROSSED'}).`],
      warnings: [],
      summary: `${crop} storage has crossed safe threshold limits.`,
      qualityAdvice:
        preset?.spoilageRiskNote ||
        'Threshold violation accelerates post-harvest weight loss, softening, or microbial decay. Adjust storage cooling/ventilation immediately.',
    };
  }

  const tempSpan = Math.max(0.5, tempMax - tempMin);
  const humSpan = Math.max(2.0, humMax - humMin);
  const tempBuffer = Math.min(1.5, tempSpan * 0.15);
  const humBuffer = Math.min(4.0, humSpan * 0.15);

  if (temp - tempMin <= tempBuffer) {
    warnings.push(
      `Temperature ${temp.toFixed(1)}°C is within ${ (temp - tempMin).toFixed(1) }°C of minimum limit (${tempMin.toFixed(1)}°C)`
    );
  } else if (tempMax - temp <= tempBuffer) {
    warnings.push(
      `Temperature ${temp.toFixed(1)}°C is within ${(tempMax - temp).toFixed(1)}°C of maximum limit (${tempMax.toFixed(1)}°C)`
    );
  }

  if (hum - humMin <= humBuffer) {
    warnings.push(
      `Humidity ${hum.toFixed(1)}% is within ${(hum - humMin).toFixed(1)}% of minimum limit (${humMin.toFixed(1)}%)`
    );
  } else if (humMax - hum <= humBuffer) {
    warnings.push(
      `Humidity ${hum.toFixed(1)}% is within ${(humMax - hum).toFixed(1)}% of maximum limit (${humMax.toFixed(1)}%)`
    );
  }

  const backendUpper = (sensor.backendStatus || '').toUpperCase();
  if (warnings.length > 0 || backendUpper === 'WARNING') {
    return {
      condition: 'WARNING',
      label: 'WARNING',
      spoilageRisk: false,
      violations: [],
      warnings:
        warnings.length > 0
          ? warnings
          : ['Storage telemetry is near configured boundary limits.'],
      summary: `${crop} storage is currently inside limits but approaching a threshold boundary.`,
      qualityAdvice:
        'Monitor cooling/humidity closely; prolonged drift across this boundary may reduce shelf life and grade quality.',
    };
  }

  return {
    condition: 'OPTIMAL',
    label: 'OPTIMAL',
    spoilageRisk: false,
    violations: [],
    warnings: [],
    summary: `${crop} storage is safely inside configured temperature (${tempMin.toFixed(1)}–${tempMax.toFixed(1)}°C) and humidity (${humMin.toFixed(1)}–${humMax.toFixed(1)}%) limits.`,
    qualityAdvice:
      preset?.referenceNote ||
      'Storage environment is suitable for maintaining post-harvest freshness and market grade.',
  };
}

export interface AiIotAdvisory {
  suitabilityBadge: string;
  sellingGuidance: string;
  cropMismatchNote: string | null;
}

export function buildAiIotAdvisory(
  evaluation: StorageEvaluation,
  monitoredCrop: string,
  marketCommodity: string,
  forecast: ForecastResult
): AiIotAdvisory {
  const normMonitored = monitoredCrop.trim().toLowerCase();
  const normMarket = marketCommodity.trim().toLowerCase();
  const cropMismatchNote =
    normMonitored && normMarket && !normMarket.includes(normMonitored) && !normMonitored.includes(normMarket)
      ? `Note: Hardware sensor thresholds are currently configured for "${monitoredCrop}", while the APMC price predictor is viewing "${marketCommodity}".`
      : null;

  if (evaluation.condition === 'OFFLINE') {
    return {
      suitabilityBadge: 'Hardware Offline — Unverified Storage',
      sellingGuidance:
        'Live Arduino storage telemetry is offline. Market price forecasting remains active from verified APMC records, but post-harvest holding risk cannot be assessed until hardware reconnects.',
      cropMismatchNote,
    };
  }

  const forecastReady = forecast.status === 'ready';
  const trendStr = forecastReady
    ? `${forecast.trend} (${forecast.expectedChangePct !== null && forecast.expectedChangePct >= 0 ? '+' : ''}${forecast.expectedChangePct ?? 0}%)`
    : 'unavailable';

  if (evaluation.condition === 'CRITICAL') {
    if (forecastReady && forecast.trend === 'Increasing') {
      return {
        suitabilityBadge: 'Unsuitable Storage — High Spoilage Risk',
        sellingGuidance: `APMC prices show an upward trend (${trendStr}), BUT live warehouse conditions violate ${monitoredCrop} limits (${evaluation.violations[0] || 'threshold breached'}). Holding stock without correcting storage risks quality downgrade and weight loss that can erase expected price gains—stabilize cooling immediately or sell earlier.`,
        cropMismatchNote,
      };
    }
    return {
      suitabilityBadge: 'Unsuitable Storage — High Spoilage Risk',
      sellingGuidance: `Live storage conditions breach ${monitoredCrop} thresholds while APMC forecast is ${trendStr}. Immediate storage intervention or prompt mandi dispatch is advisable to prevent compounding spoilage and revenue loss.`,
      cropMismatchNote,
    };
  }

  if (evaluation.condition === 'WARNING') {
    return {
      suitabilityBadge: 'Marginal Storage — Approaching Limit',
      sellingGuidance: `Warehouse telemetry is nearing ${monitoredCrop} threshold limits (${evaluation.warnings[0] || 'near boundary'}). Before holding produce to target the 5-day APMC outlook (${trendStr}), verify cooling/ventilation stability to protect grade quality.`,
      cropMismatchNote,
    };
  }

  if (forecastReady && forecast.trend === 'Increasing') {
    return {
      suitabilityBadge: 'Suitable Storage — Optimal Condition',
      sellingGuidance: `Current storage conditions for ${monitoredCrop} are OPTIMAL, supporting short-term holding with low spoilage risk while the APMC 5-day price forecast trends ${trendStr}.`,
      cropMismatchNote,
    };
  }

  return {
    suitabilityBadge: 'Suitable Storage — Optimal Condition',
    sellingGuidance: `Storage environment for ${monitoredCrop} is OPTIMAL with low post-harvest quality risk. Base selling timing on the APMC price outlook (${trendStr}) and local mandi arrivals.`,
    cropMismatchNote,
  };
}
