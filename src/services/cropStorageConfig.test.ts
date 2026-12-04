import { describe, expect, it } from 'vitest';
import {
  buildAiIotAdvisory,
  CROP_STORAGE_REFERENCES,
  CUSTOM_VEGETABLE_ID,
  evaluateStorageCondition,
  matchKramaCommodity,
  validateStorageThresholds,
} from './cropStorageConfig';
import { normalizeSensorPayload } from './iotService';
import type { ForecastResult } from '../types/market';

const MOCK_READY_FORECAST: ForecastResult = {
  status: 'ready',
  statusLabel: 'AI FORECAST',
  commodity: 'TOMATO',
  market: 'DAVANAGERE',
  district: 'Davangere',
  variety: 'Local',
  grade: 'FAQ',
  unit: 'INR/quintal',
  modelType: 'Ridge-ARX',
  modelVersion: 'test',
  latestTrainingDate: '2026-11-30',
  latestObservedModal: 2400,
  observationCount: 30,
  historySpanDays: 45,
  arrivalCoveragePct: 90,
  weatherUsed: false,
  days: [],
  trend: 'Increasing',
  expectedChangePct: 6.5,
  trendExplanation: 'Upward trend',
  allowRecommendation: true,
  recommendationText: 'Favorable outlook',
  selectedMetrics: null,
  allCandidateMetrics: [],
  backtestPoints: [],
  reliability: {
    level: 'High',
    score: 82,
    validationScore: 85,
    historyCountScore: 80,
    freshnessScore: 85,
    volatilityScore: 78,
    reasons: [],
  },
  generatedAt: '2026-12-01T00:00:00Z',
};

describe('cropStorageConfig & IoT risk engine', () => {
  it('provides all 13 required vegetables with distinct reference thresholds', () => {
    const expected = [
      'Tomato',
      'Potato',
      'Onion (dry bulb)',
      'Carrot',
      'Cabbage',
      'Cauliflower',
      'Green Chilli',
      'Brinjal',
      'Cucumber',
      'Beans (green/snap)',
      'Spinach',
      'Capsicum',
      CUSTOM_VEGETABLE_ID,
    ];
    expect(CROP_STORAGE_REFERENCES.map((c) => c.name)).toEqual(expected);

    const tomato = CROP_STORAGE_REFERENCES.find((c) => c.name === 'Tomato')!;
    expect([tomato.tempMin, tomato.tempMax, tomato.humMin, tomato.humMax]).toEqual([10, 13, 85, 90]);
    const onion = CROP_STORAGE_REFERENCES.find((c) => c.name === 'Onion (dry bulb)')!;
    expect([onion.tempMin, onion.tempMax, onion.humMin, onion.humMax]).toEqual([0, 2, 65, 70]);
  });

  it('validates that min limits are strictly lower than max limits and custom vegetable requires a name', () => {
    expect(
      validateStorageThresholds({
        selectedOption: 'Tomato',
        customCropName: '',
        tempMin: '25',
        tempMax: '20',
        humMin: '40',
        humMax: '85',
      }).valid
    ).toBe(false);

    expect(
      validateStorageThresholds({
        selectedOption: 'Potato',
        customCropName: '',
        tempMin: '4',
        tempMax: '10',
        humMin: '90',
        humMax: '85',
      }).valid
    ).toBe(false);

    expect(
      validateStorageThresholds({
        selectedOption: CUSTOM_VEGETABLE_ID,
        customCropName: '   ',
        tempMin: '10',
        tempMax: '20',
        humMin: '50',
        humMax: '80',
      }).valid
    ).toBe(false);

    const okCustom = validateStorageThresholds({
      selectedOption: CUSTOM_VEGETABLE_ID,
      customCropName: 'Okra',
      tempMin: '8',
      tempMax: '12',
      humMin: '85',
      humMax: '95',
    });
    expect(okCustom.valid).toBe(true);
    expect(okCustom.resolvedCrop).toBe('Okra');
  });

  it('detects OPTIMAL, WARNING, CRITICAL / SPOILAGE RISK, and OFFLINE conditions accurately', () => {
    const optimal = evaluateStorageCondition({
      hwOnline: true,
      temp: 16.5,
      hum: 87.5,
      crop: 'Tomato',
      tempMin: 13,
      tempMax: 21,
      humMin: 85,
      humMax: 90,
    });
    expect(optimal.condition).toBe('OPTIMAL');
    expect(optimal.spoilageRisk).toBe(false);

    const warning = evaluateStorageCondition({
      hwOnline: true,
      temp: 20.5,
      hum: 87.5,
      crop: 'Tomato',
      tempMin: 13,
      tempMax: 21,
      humMin: 85,
      humMax: 90,
    });
    expect(warning.condition).toBe('WARNING');
    expect(warning.warnings.length).toBeGreaterThan(0);

    const critical = evaluateStorageCondition({
      hwOnline: true,
      temp: 29.5,
      hum: 55.0,
      crop: 'Tomato',
      tempMin: 13,
      tempMax: 21,
      humMin: 85,
      humMax: 90,
    });
    expect(critical.condition).toBe('CRITICAL');
    expect(critical.spoilageRisk).toBe(true);
    expect(critical.violations.length).toBe(2);

    const offline = evaluateStorageCondition({
      hwOnline: false,
      temp: null,
      hum: null,
      crop: 'Tomato',
      tempMin: 13,
      tempMax: 21,
      humMin: 85,
      humMax: 90,
    });
    expect(offline.condition).toBe('OFFLINE');
    expect(offline.label).toBe('HARDWARE OFFLINE');

    const staleBackendFlagButInRange = evaluateStorageCondition({
      hwOnline: true,
      temp: 26.6,
      hum: 59.6,
      crop: 'Pumpkin',
      tempMin: 10,
      tempMax: 35,
      humMin: 40,
      humMax: 85,
      backendSpoilRisk: true,
      backendStatus: 'CRITICAL / SPOILAGE RISK',
    });
    expect(staleBackendFlagButInRange.condition).toBe('OPTIMAL');
    expect(staleBackendFlagButInRange.spoilageRisk).toBe(false);
  });

  it('never exposes fake numeric readings when hw_online is false', () => {
    const normalized = normalizeSensorPayload({
      hw_online: false,
      temp: 29.5,
      hum: 55.0,
      crop: 'Tomato',
      temp_min: 13,
      temp_max: 21,
      hum_min: 85,
      hum_max: 90,
      last_updated: 'Serial Disconnected (COM4)',
      spoil_risk: false,
      status: 'OFFLINE',
    });
    expect(normalized.hwOnline).toBe(false);
    expect(normalized.temp).toBeNull();
    expect(normalized.hum).toBeNull();
  });

  it('combines critical spoilage risk with rising APMC forecast without conflating the models', () => {
    const critical = evaluateStorageCondition({
      hwOnline: true,
      temp: 32.0,
      hum: 50.0,
      crop: 'Tomato',
      tempMin: 13,
      tempMax: 21,
      humMin: 85,
      humMax: 90,
    });
    const advisory = buildAiIotAdvisory(critical, 'Tomato', 'TOMATO', MOCK_READY_FORECAST);
    expect(advisory.suitabilityBadge).toContain('Unsuitable');
    expect(advisory.sellingGuidance).toContain('upward trend');
    expect(advisory.sellingGuidance).toContain('stabilize cooling');
    expect(advisory.cropMismatchNote).toBeNull();
  });

  it('matches preset and custom vegetable names to KRAMA market commodities without false substring hits', () => {
    const sampleCatalog = [
      { code: '78', name: 'TOMATO' },
      { code: '2', name: 'ONION' },
      { code: '169', name: 'RADISH' },
      { code: '154', name: 'BEANS' },
      { code: '153', name: 'BHINDI' },
      { code: '999', name: 'MASH' },
    ];
    expect(matchKramaCommodity('Onion (dry bulb)', sampleCatalog)?.code).toBe('2');
    expect(matchKramaCommodity('Beans (green/snap)', sampleCatalog)?.code).toBe('154');
    expect(matchKramaCommodity('radish', sampleCatalog)?.code).toBe('169');
    expect(matchKramaCommodity('Okra', sampleCatalog)?.code).toBe('153');
    expect(matchKramaCommodity('mashroom', sampleCatalog)).toBeUndefined();
  });
});
