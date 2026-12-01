import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  Droplets,
  MonitorCheck,
  Radio,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
  Thermometer,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { IotMonitorState } from '../hooks/useIotMonitor';
import type { TranslationStrings } from '../i18n/translations';
import {
  CROP_STORAGE_REFERENCES,
  CUSTOM_VEGETABLE_ID,
  findCropPreset,
  validateStorageThresholds,
} from '../services/cropStorageConfig';
import { IotSensorCharts } from './IotSensorCharts';

interface WarehouseIotCardProps {
  iot: IotMonitorState;
  marketCropName?: string;
  t: TranslationStrings;
  isDark?: boolean;
}

export function WarehouseIotCard({ iot, marketCropName, t, isDark = false }: WarehouseIotCardProps) {
  const {
    apiBaseUrl,
    setApiBaseUrl,
    resetApiBaseUrl,
    connectionState,
    sensor,
    history,
    error: sensorError,
    storageEvaluation,
    saveThresholds,
    refreshNow,
  } = iot;

  const [editingUrl, setEditingUrl] = useState(false);
  const [urlDraft, setUrlDraft] = useState(apiBaseUrl);

  // Crop Storage Configuration form state (default: Tomato reference)
  const defaultTomato = CROP_STORAGE_REFERENCES[0];
  const [selectedCropOption, setSelectedCropOption] = useState<string>(defaultTomato.id);
  const [customCropName, setCustomCropName] = useState<string>('');
  const [tempMin, setTempMin] = useState<string>(String(defaultTomato.tempMin));
  const [tempMax, setTempMax] = useState<string>(String(defaultTomato.tempMax));
  const [humMin, setHumMin] = useState<string>(String(defaultTomato.humMin));
  const [humMax, setHumMax] = useState<string>(String(defaultTomato.humMax));

  const initializedFromServer = useRef(false);
  const [syncing, setSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Initialize form from backend state on first successful response
  useEffect(() => {
    if (!sensor || initializedFromServer.current) return;
    const matched = findCropPreset(sensor.crop);
    if (matched && matched.id !== CUSTOM_VEGETABLE_ID) {
      setSelectedCropOption(matched.id);
      setCustomCropName('');
    } else if (sensor.crop) {
      setSelectedCropOption(CUSTOM_VEGETABLE_ID);
      setCustomCropName(sensor.crop);
    }
    setTempMin(String(sensor.tempMin));
    setTempMax(String(sensor.tempMax));
    setHumMin(String(sensor.humMin));
    setHumMax(String(sensor.humMax));
    initializedFromServer.current = true;
  }, [sensor]);

  const handleVegetableChange = (nextOption: string) => {
    setSelectedCropOption(nextOption);
    setSyncFeedback(null);

    const preset = findCropPreset(nextOption);
    if (preset && nextOption !== CUSTOM_VEGETABLE_ID) {
      setTempMin(String(preset.tempMin));
      setTempMax(String(preset.tempMax));
      setHumMin(String(preset.humMin));
      setHumMax(String(preset.humMax));
      setCustomCropName('');
    }
  };

  const handleSaveConfiguration = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncFeedback(null);

    const validation = validateStorageThresholds({
      selectedOption: selectedCropOption,
      customCropName,
      tempMin,
      tempMax,
      humMin,
      humMax,
    });

    if (!validation.valid) {
      setSyncFeedback({
        ok: false,
        message: validation.error || 'Invalid threshold configuration.',
      });
      return;
    }

    setSyncing(true);
    const result = await saveThresholds({
      crop: validation.resolvedCrop,
      temp_min: validation.tempMin,
      temp_max: validation.tempMax,
      hum_min: validation.humMin,
      hum_max: validation.humMax,
    });
    setSyncing(false);

    if (result.ok) {
      setSyncFeedback({
        ok: true,
        message: result.syncLcd
          ? `Saved ${validation.resolvedCrop} thresholds & synchronized Arduino LCD.`
          : `Saved ${validation.resolvedCrop} thresholds to Flask backend (Arduino LCD will sync once serial connects).`,
      });
    } else {
      setSyncFeedback({
        ok: false,
        message: result.error || 'Failed to synchronize configuration with Flask backend.',
      });
    }
  };

  const isConnected =
    connectionState === 'connected' &&
    Boolean(sensor?.hwOnline) &&
    sensor?.temp !== null &&
    sensor?.hum !== null;
  const isConnecting = connectionState === 'connecting';

  const activePreset = findCropPreset(selectedCropOption);

  const connectionBadge = isConnected
    ? {
        label: 'Connected',
        cls: 'border-emerald-300 bg-emerald-100 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-200',
        dot: 'bg-emerald-500 animate-pulse',
        Icon: Wifi,
      }
    : isConnecting
    ? {
        label: 'Connecting',
        cls: 'border-amber-300 bg-amber-100 text-amber-900 dark:border-amber-700 dark:bg-amber-950/80 dark:text-amber-200',
        dot: 'bg-amber-500 animate-pulse',
        Icon: RefreshCw,
      }
    : {
        label: 'Disconnected',
        cls: 'border-red-300 bg-red-100 text-red-900 dark:border-red-700 dark:bg-red-950/80 dark:text-red-200',
        dot: 'bg-red-500',
        Icon: WifiOff,
      };

  const conditionStyle =
    storageEvaluation.condition === 'CRITICAL'
      ? 'border-red-300 bg-red-100 text-red-950 dark:border-red-700 dark:bg-red-950/80 dark:text-red-100'
      : storageEvaluation.condition === 'WARNING'
      ? 'border-amber-300 bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-950/80 dark:text-amber-100'
      : storageEvaluation.condition === 'OPTIMAL'
      ? 'border-emerald-300 bg-emerald-100 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-100'
      : 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200';

  const ConnIcon = connectionBadge.Icon;

  return (
    <section
      aria-label="Live IoT Cold Storage Monitoring and Crop Configuration"
      className="card-hover space-y-5 rounded-2xl border-2 border-[#DCE5DE] bg-white p-5 shadow-xs dark:border-neutral-800"
    >
      {/* Top Industrial IoT Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF2EE] pb-4 dark:border-neutral-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#113825] px-2.5 py-1 text-[10px] font-bold tracking-wider text-white uppercase">
              <Radio className="h-3 w-3 animate-pulse" />
              ARDUINO DHT11 • {sensor?.serialPort || 'COM4'}
            </span>
            <h2 className="text-base font-bold text-[#113825] sm:text-lg">{t.iot.title}</h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${connectionBadge.cls}`}
            >
              <span className={`h-2 w-2 rounded-full ${connectionBadge.dot}`} />
              <ConnIcon className={`h-3 w-3 ${isConnecting ? 'animate-spin' : ''}`} />
              {connectionBadge.label}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#5F6E64]">
            Live USB serial telemetry ({sensor?.baudRate || 9600} baud) • Polled every 2.5s from{' '}
            <span className="font-mono text-[#1A201C]">{apiBaseUrl}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase ${conditionStyle}`}
          >
            {storageEvaluation.condition === 'CRITICAL' ? (
              <ShieldAlert className="h-3.5 w-3.5" />
            ) : storageEvaluation.condition === 'WARNING' ? (
              <AlertTriangle className="h-3.5 w-3.5" />
            ) : storageEvaluation.condition === 'OPTIMAL' ? (
              <ShieldCheck className="h-3.5 w-3.5" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" />
            )}
            {storageEvaluation.label}
          </span>

          {sensor?.alertSent && isConnected && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200">
              <BellRing className="h-3 w-3" />
              Telegram Alert Sent
            </span>
          )}

          <button
            type="button"
            onClick={() => void refreshNow()}
            title="Refresh IoT telemetry now"
            className="btn-hover inline-flex items-center gap-1 rounded-lg border border-[#D4DDD6] bg-[#F8FAF8] px-2.5 py-1 text-[11px] font-medium text-[#4A5A50] hover:border-[#1E6B43] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Poll
          </button>

          <button
            type="button"
            onClick={() => {
              setUrlDraft(apiBaseUrl);
              setEditingUrl((v) => !v);
            }}
            title="Configure Flask IoT API Base URL"
            className="btn-hover inline-flex items-center gap-1 rounded-lg border border-[#D4DDD6] bg-[#F8FAF8] px-2.5 py-1 text-[11px] font-medium text-[#4A5A50] hover:border-[#1E6B43] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
          >
            <Settings2 className="h-3.5 w-3.5" />
            API URL
          </button>
        </div>
      </div>

      {/* Configurable IoT API URL Drawer */}
      {editingUrl && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#DCE5DE] bg-[#F6F8F5] p-3 text-xs dark:border-neutral-800 dark:bg-neutral-900">
          <span className="font-semibold text-[#5F6E64]">Flask IoT Base URL:</span>
          <input
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="http://localhost:5000"
            className="min-w-[240px] flex-1 rounded-lg border border-[#D4DDD6] bg-white px-2.5 py-1.5 font-mono text-xs text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:bg-black dark:text-white"
          />
          <button
            type="button"
            onClick={() => {
              setApiBaseUrl(urlDraft);
              initializedFromServer.current = false;
              setEditingUrl(false);
            }}
            className="btn-hover rounded-lg bg-[#113825] px-3 py-1.5 font-semibold text-white"
          >
            Apply URL
          </button>
          <button
            type="button"
            onClick={() => {
              resetApiBaseUrl();
              setUrlDraft('http://localhost:5000');
              initializedFromServer.current = false;
              setEditingUrl(false);
            }}
            className="btn-hover inline-flex items-center gap-1 rounded-lg border border-[#D4DDD6] bg-white px-2.5 py-1.5 font-medium text-[#4A5A50] dark:border-neutral-700 dark:bg-black dark:text-neutral-300"
          >
            <RotateCcw className="h-3 w-3" />
            localhost:5000
          </button>
        </div>
      )}

      {/* Offline / Serial Error Warning (never displays fake sensor readings) */}
      {(!isConnected || sensorError) && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-950 dark:border-red-800/70 dark:bg-red-950/50 dark:text-red-100">
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-300" />
          <div className="min-w-0 space-y-0.5 break-words">
            <div className="font-bold uppercase tracking-wide">
              {isConnecting ? 'Connecting to IoT Hardware Bridge...' : 'Hardware Sensor Offline — Live Readings Disabled'}
            </div>
            <p className="font-mono text-[11px]">
              {sensorError ||
                'Arduino Uno USB serial disconnected. Reconnect COM4 or start the Python Flask backend (`python app.py`).'}
            </p>
          </div>
        </div>
      )}

      {/* A. 6 LIVE SENSOR CARDS */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {/* 1. Real-time Temperature */}
        <div className="tile-hover rounded-xl border border-[#DCE5DE] bg-[#FAFBF9] p-3.5 dark:border-neutral-800">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
            <span>{t.iot.temperature}</span>
            <Thermometer className="h-4 w-4 text-[#1E6B43]" />
          </div>
          <div className="font-mono-num mt-2 text-2xl font-bold text-[#113825]">
            {isConnected ? `${sensor!.temp!.toFixed(1)} °C` : '—'}
          </div>
          <div className="font-mono-num mt-1 text-[10px] text-[#5F6E64]">
            {isConnected && sensor
              ? `Allowed: ${sensor.tempMin}°C – ${sensor.tempMax}°C`
              : 'Sensor offline'}
          </div>
        </div>

        {/* 2. Real-time Humidity */}
        <div className="tile-hover rounded-xl border border-[#DCE5DE] bg-[#FAFBF9] p-3.5 dark:border-neutral-800">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
            <span>{t.iot.humidity}</span>
            <Droplets className="h-4 w-4 text-[#1E6B43]" />
          </div>
          <div className="font-mono-num mt-2 text-2xl font-bold text-[#113825]">
            {isConnected ? `${sensor!.hum!.toFixed(1)} %` : '—'}
          </div>
          <div className="font-mono-num mt-1 text-[10px] text-[#5F6E64]">
            {isConnected && sensor
              ? `Allowed: ${sensor.humMin}% – ${sensor.humMax}%`
              : 'Sensor offline'}
          </div>
        </div>

        {/* 3. Hardware Connection Status */}
        <div className="tile-hover rounded-xl border border-[#DCE5DE] bg-[#FAFBF9] p-3.5 dark:border-neutral-800">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
            <span>Hardware</span>
            <ConnIcon className="h-4 w-4 text-[#1E6B43]" />
          </div>
          <div className="mt-2 flex items-center gap-2 text-sm font-bold text-[#113825]">
            <span className={`h-2.5 w-2.5 rounded-full ${connectionBadge.dot}`} />
            <span>{connectionBadge.label}</span>
          </div>
          <div className="font-mono-num mt-1 truncate text-[10px] text-[#5F6E64]">
            {sensor?.serialPort || 'COM4'} @ {sensor?.baudRate || 9600}
          </div>
        </div>

        {/* 4. Last Sensor Update Time */}
        <div className="tile-hover rounded-xl border border-[#DCE5DE] bg-[#FAFBF9] p-3.5 dark:border-neutral-800">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
            <span>Last Update</span>
            <Clock className="h-4 w-4 text-[#1E6B43]" />
          </div>
          <div
            title={sensor?.lastUpdated || ''}
            className="font-mono-num mt-2 truncate text-base font-bold text-[#113825]"
          >
            {isConnected ? sensor!.lastUpdated : 'Offline'}
          </div>
          <div className="mt-1 truncate text-[10px] text-[#5F6E64]">
            LCD Sync: {sensor?.syncLcd ? 'Synced' : 'Pending'}
          </div>
        </div>

        {/* 5. Current Selected Vegetable */}
        <div className="tile-hover rounded-xl border border-[#DCE5DE] bg-[#FAFBF9] p-3.5 dark:border-neutral-800">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
            <span>Selected Crop</span>
            <Sprout className="h-4 w-4 text-[#1E6B43]" />
          </div>
          <div className="mt-2 truncate text-base font-bold text-[#113825]">
            {sensor?.crop || (selectedCropOption === CUSTOM_VEGETABLE_ID ? customCropName || 'Custom' : selectedCropOption)}
          </div>
          <div className="mt-1 truncate text-[10px] text-[#5F6E64]">
            {marketCropName ? `Market view: ${marketCropName}` : 'Active LCD profile'}
          </div>
        </div>

        {/* 6. Current Storage Condition */}
        <div className="tile-hover rounded-xl border border-[#DCE5DE] bg-[#FAFBF9] p-3.5 dark:border-neutral-800">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
            <span>Condition</span>
            <ShieldCheck className="h-4 w-4 text-[#1E6B43]" />
          </div>
          <div
            className={`mt-2 text-xs font-extrabold uppercase ${
              storageEvaluation.condition === 'CRITICAL'
                ? 'text-red-700 dark:text-red-300'
                : storageEvaluation.condition === 'WARNING'
                ? 'text-amber-700 dark:text-amber-300'
                : storageEvaluation.condition === 'OPTIMAL'
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-red-700 dark:text-red-300'
            }`}
          >
            {storageEvaluation.label}
          </div>
          <div className="mt-1 truncate text-[10px] text-[#5F6E64]">
            {storageEvaluation.violations.length > 0
              ? `${storageEvaluation.violations.length} threshold crossed`
              : storageEvaluation.warnings.length > 0
              ? `${storageEvaluation.warnings.length} boundary warning`
              : isConnected
              ? 'All limits safe'
              : 'Awaiting telemetry'}
          </div>
        </div>
      </div>

      {/* D. STORAGE CONDITION EXPLANATION */}
      <div className={`rounded-xl border px-4 py-3 text-xs ${conditionStyle}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
          <span>Storage Evaluation: {storageEvaluation.label}</span>
          {isConnected && sensor && (
            <span className="font-mono-num text-[11px]">
              Live {sensor.temp!.toFixed(1)}°C / {sensor.hum!.toFixed(1)}% vs [{sensor.tempMin}–{sensor.tempMax}°C,{' '}
              {sensor.humMin}–{sensor.humMax}%]
            </span>
          )}
        </div>
        <p className="mt-1">{storageEvaluation.summary}</p>
        {storageEvaluation.violations.length > 0 && (
          <ul className="mt-1.5 space-y-0.5 font-semibold">
            {storageEvaluation.violations.map((v) => (
              <li key={v}>• {v}</li>
            ))}
          </ul>
        )}
        {storageEvaluation.warnings.length > 0 && (
          <ul className="mt-1.5 space-y-0.5 font-semibold">
            {storageEvaluation.warnings.map((w) => (
              <li key={w}>• {w}</li>
            ))}
          </ul>
        )}
      </div>

      {/* C. LIVE SENSOR CHARTS (30–60 readings in memory) */}
      <IotSensorCharts history={history} sensor={sensor} connectionState={connectionState} isDark={isDark} />

      {/* 4. DEDICATED CROP STORAGE CONFIGURATION SECTION */}
      <div className="rounded-xl border border-[#DCE5DE] bg-[#F6F8F5] p-4 dark:border-neutral-800">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#1E6B43]" />
            <h3 className="text-sm font-bold text-[#113825]">Crop Storage Configuration & Arduino LCD Sync</h3>
          </div>
          <span className="rounded-full border border-[#DCE5DE] bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#5F6E64] dark:border-neutral-700 dark:bg-neutral-900">
            Reference Values Loaded • All 4 Limits Editable
          </span>
        </div>

        <form onSubmit={handleSaveConfiguration} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {/* Vegetable Dropdown */}
            <div className={selectedCropOption === CUSTOM_VEGETABLE_ID ? 'lg:col-span-1' : 'lg:col-span-2'}>
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
                Select Vegetable
              </label>
              <select
                value={selectedCropOption}
                onChange={(e) => handleVegetableChange(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD6] bg-white px-2.5 py-2 text-xs font-semibold text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:bg-black dark:text-white"
              >
                {CROP_STORAGE_REFERENCES.map((crop) => (
                  <option key={crop.id} value={crop.id}>
                    {crop.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Custom Vegetable Name */}
            {selectedCropOption === CUSTOM_VEGETABLE_ID && (
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
                  Custom Vegetable Name
                </label>
                <input
                  type="text"
                  required
                  value={customCropName}
                  onChange={(e) => setCustomCropName(e.target.value)}
                  placeholder="e.g. Okra / Coriander"
                  className="w-full rounded-lg border border-[#D4DDD6] bg-white px-2.5 py-2 text-xs font-semibold text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:bg-black dark:text-white"
                />
              </div>
            )}

            {/* Min Temp */}
            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
                {t.iot.minTemp}
              </label>
              <input
                type="number"
                step="0.5"
                required
                value={tempMin}
                onChange={(e) => setTempMin(e.target.value)}
                className="font-mono-num w-full rounded-lg border border-[#D4DDD6] bg-white px-2.5 py-2 text-xs font-semibold text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:bg-black dark:text-white"
              />
            </div>

            {/* Max Temp */}
            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
                {t.iot.maxTemp}
              </label>
              <input
                type="number"
                step="0.5"
                required
                value={tempMax}
                onChange={(e) => setTempMax(e.target.value)}
                className="font-mono-num w-full rounded-lg border border-[#D4DDD6] bg-white px-2.5 py-2 text-xs font-semibold text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:bg-black dark:text-white"
              />
            </div>

            {/* Min Humidity */}
            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
                {t.iot.minHum}
              </label>
              <input
                type="number"
                step="0.5"
                required
                value={humMin}
                onChange={(e) => setHumMin(e.target.value)}
                className="font-mono-num w-full rounded-lg border border-[#D4DDD6] bg-white px-2.5 py-2 text-xs font-semibold text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:bg-black dark:text-white"
              />
            </div>

            {/* Max Humidity */}
            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#5F6E64]">
                {t.iot.maxHum}
              </label>
              <input
                type="number"
                step="0.5"
                required
                value={humMax}
                onChange={(e) => setHumMax(e.target.value)}
                className="font-mono-num w-full rounded-lg border border-[#D4DDD6] bg-white px-2.5 py-2 text-xs font-semibold text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:bg-black dark:text-white"
              />
            </div>
          </div>

          {activePreset && (
            <p className="text-[11px] text-[#5F6E64]">
              <strong>Agricultural Reference Note ({activePreset.name}):</strong> {activePreset.referenceNote} These reference values can be adjusted manually for your cold room or ambient storage.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8E3] pt-3 dark:border-neutral-800">
            <div className="min-w-[200px] flex-1 text-xs">
              {syncFeedback ? (
                <span
                  className={`inline-flex items-center gap-1.5 font-semibold ${
                    syncFeedback.ok
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-red-700 dark:text-red-300'
                  }`}
                >
                  {syncFeedback.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                  )}
                  {syncFeedback.message}
                </span>
              ) : (
                <span className="text-[#5F6E64]">
                  Saving pushes new limits to <code className="font-mono">POST /api/thresholds</code> and updates the Arduino LCD.
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={syncing}
              className="btn-hover inline-flex items-center gap-1.5 rounded-lg bg-[#113825] px-4 py-2 text-xs font-bold uppercase tracking-wide text-white hover:bg-[#1E6B43] disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              <MonitorCheck className="h-4 w-4" />
              {syncing ? 'Saving & Syncing LCD...' : 'SAVE CONFIGURATION'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
