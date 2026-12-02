import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  Droplets,
  MonitorCheck,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
  Thermometer,
  Trash2,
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
  onIoTCropChange?: (cropName: string) => void;
  t: TranslationStrings;
  isDark?: boolean;
}

const CUSTOM_CROPS_STORAGE_KEY = 'kisan-pulse-custom-crops';

interface CustomCropRow {
  name: string;
  tempMin: number;
  tempMax: number;
  humMin: number;
  humMax: number;
}

export function WarehouseIotCard({
  iot,
  marketCropName,
  onIoTCropChange,
  t,
  isDark = false,
}: WarehouseIotCardProps) {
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

  // Saved custom vegetable rows + inline custom table row inputs
  const [customRows, setCustomRows] = useState<CustomCropRow[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(CUSTOM_CROPS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as CustomCropRow[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [tableCustomName, setTableCustomName] = useState<string>('');
  const [tableCustomTMin, setTableCustomTMin] = useState<string>('10');
  const [tableCustomTMax, setTableCustomTMax] = useState<string>('35');
  const [tableCustomHMin, setTableCustomHMin] = useState<string>('40');
  const [tableCustomHMax, setTableCustomHMax] = useState<string>('85');
  const [customFeedback, setCustomFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const persistCustomRows = (rows: CustomCropRow[]) => {
    setCustomRows(rows);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CUSTOM_CROPS_STORAGE_KEY, JSON.stringify(rows));
    }
  };

  // Initialize form from backend state on first successful response
  useEffect(() => {
    if (!sensor || initializedFromServer.current) return;
    const matched = findCropPreset(sensor.crop);
    if (matched && matched.id !== CUSTOM_VEGETABLE_ID) {
      setSelectedCropOption(matched.id);
      setCustomCropName('');
      setTempMin(String(matched.tempMin));
      setTempMax(String(matched.tempMax));
      setHumMin(String(matched.humMin));
      setHumMax(String(matched.humMax));
    } else if (sensor.crop) {
      const hydrated: CustomCropRow = {
        name: sensor.crop,
        tempMin: sensor.tempMin,
        tempMax: sensor.tempMax,
        humMin: sensor.humMin,
        humMax: sensor.humMax,
      };
      const filtered = customRows.filter((r) => r.name.toLowerCase() !== sensor.crop.toLowerCase());
      persistCustomRows([...filtered, hydrated]);
      setSelectedCropOption(sensor.crop);
      setCustomCropName(sensor.crop);
      setTempMin(String(sensor.tempMin));
      setTempMax(String(sensor.tempMax));
      setHumMin(String(sensor.humMin));
      setHumMax(String(sensor.humMax));
    }
    initializedFromServer.current = true;
  }, [sensor, customRows]);

  const applyAndSyncThresholds = async (
    cropName: string,
    tMinNum: number,
    tMaxNum: number,
    hMinNum: number,
    hMaxNum: number
  ): Promise<{ ok: boolean; message: string }> => {
    onIoTCropChange?.(cropName);
    setSyncing(true);
    const result = await saveThresholds({
      crop: cropName,
      temp_min: tMinNum,
      temp_max: tMaxNum,
      hum_min: hMinNum,
      hum_max: hMaxNum,
    });
    setSyncing(false);

    const feedback = result.ok
      ? {
          ok: true,
          message: result.syncLcd
            ? `Applied ${cropName} (${tMinNum}–${tMaxNum}°C, ${hMinNum}–${hMaxNum}%) & synced Arduino LCD.`
            : `Applied ${cropName} (${tMinNum}–${tMaxNum}°C, ${hMinNum}–${hMaxNum}%) to Flask backend.`,
        }
      : {
          ok: false,
          message: result.error || 'Failed to synchronize configuration with Flask backend.',
        };
    setSyncFeedback(feedback);
    return feedback;
  };

  const handleVegetableChange = (nextOption: string) => {
    if (syncing) return;
    setSelectedCropOption(nextOption);
    setSyncFeedback(null);
    setCustomFeedback(null);

    const savedCustom = customRows.find((r) => r.name.toLowerCase() === nextOption.toLowerCase());
    if (savedCustom) {
      setCustomCropName(savedCustom.name);
      setTempMin(String(savedCustom.tempMin));
      setTempMax(String(savedCustom.tempMax));
      setHumMin(String(savedCustom.humMin));
      setHumMax(String(savedCustom.humMax));
      void applyAndSyncThresholds(
        savedCustom.name,
        savedCustom.tempMin,
        savedCustom.tempMax,
        savedCustom.humMin,
        savedCustom.humMax
      ).then((fb) => setCustomFeedback(fb));
      return;
    }

    const preset = findCropPreset(nextOption);
    if (preset && nextOption !== CUSTOM_VEGETABLE_ID) {
      setTempMin(String(preset.tempMin));
      setTempMax(String(preset.tempMax));
      setHumMin(String(preset.humMin));
      setHumMax(String(preset.humMax));
      setCustomCropName('');
      void applyAndSyncThresholds(
        preset.name,
        preset.tempMin,
        preset.tempMax,
        preset.humMin,
        preset.humMax
      );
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

    if (!isStandardPreset) {
      const updatedRow: CustomCropRow = {
        name: validation.resolvedCrop,
        tempMin: validation.tempMin,
        tempMax: validation.tempMax,
        humMin: validation.humMin,
        humMax: validation.humMax,
      };
      const filtered = customRows.filter((r) => r.name.toLowerCase() !== updatedRow.name.toLowerCase());
      persistCustomRows([...filtered, updatedRow]);
      setSelectedCropOption(updatedRow.name);
      setCustomCropName(updatedRow.name);
    }

    await applyAndSyncThresholds(
      validation.resolvedCrop,
      validation.tempMin,
      validation.tempMax,
      validation.humMin,
      validation.humMax
    );
  };

  const handleAddCustomTableRow = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (syncing) return;
    setSyncFeedback(null);
    setCustomFeedback(null);

    const validation = validateStorageThresholds({
      selectedOption: CUSTOM_VEGETABLE_ID,
      customCropName: tableCustomName,
      tempMin: tableCustomTMin,
      tempMax: tableCustomTMax,
      humMin: tableCustomHMin,
      humMax: tableCustomHMax,
    });

    if (!validation.valid) {
      const errMsg = validation.error || 'Invalid custom vegetable threshold values.';
      setCustomFeedback({ ok: false, message: errMsg });
      setSyncFeedback({ ok: false, message: errMsg });
      return;
    }

    const newRow: CustomCropRow = {
      name: validation.resolvedCrop,
      tempMin: validation.tempMin,
      tempMax: validation.tempMax,
      humMin: validation.humMin,
      humMax: validation.humMax,
    };

    const filtered = customRows.filter((r) => r.name.toLowerCase() !== newRow.name.toLowerCase());
    persistCustomRows([...filtered, newRow]);

    setSelectedCropOption(newRow.name);
    setCustomCropName(newRow.name);
    setTempMin(String(newRow.tempMin));
    setTempMax(String(newRow.tempMax));
    setHumMin(String(newRow.humMin));
    setHumMax(String(newRow.humMax));
    setTableCustomName('');

    const fb = await applyAndSyncThresholds(
      newRow.name,
      newRow.tempMin,
      newRow.tempMax,
      newRow.humMin,
      newRow.humMax
    );
    if (fb.ok) {
      setCustomFeedback(fb);
    } else {
      setCustomFeedback({
        ok: true,
        message: `Saved "${newRow.name}" to custom table. Backend sync pending (${fb.message}).`,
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
  const isStandardPreset = Boolean(activePreset && activePreset.id !== CUSTOM_VEGETABLE_ID);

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
              ? `Live DHT11 • Limit: ${sensor.tempMin}°C – ${sensor.tempMax}°C`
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
              ? `Live DHT11 • Limit: ${sensor.humMin}% – ${sensor.humMax}%`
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
      <div className="space-y-4 rounded-xl border border-[#DCE5DE] bg-[#F6F8F5] p-4 dark:border-neutral-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#1E6B43]" />
            <h3 className="text-sm font-bold text-[#113825]">Crop Storage Configuration & Arduino LCD Sync</h3>
          </div>
          <span className="rounded-full border border-[#DCE5DE] bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#5F6E64] dark:border-neutral-700 dark:bg-neutral-900">
            Select Vegetable to Auto-Fill & Sync • Custom Table at Bottom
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
                {CROP_STORAGE_REFERENCES.filter((c) => c.id !== CUSTOM_VEGETABLE_ID).map((crop) => (
                  <option key={crop.id} value={crop.id}>
                    {crop.name} ({crop.tempMin}–{crop.tempMax}°C, {crop.humMin}–{crop.humMax}%)
                  </option>
                ))}
                {customRows.map((c) => (
                  <option key={`custom-${c.name}`} value={c.name}>
                    {c.name} (Custom: {c.tempMin}–{c.tempMax}°C, {c.humMin}–{c.humMax}%)
                  </option>
                ))}
                <option value={CUSTOM_VEGETABLE_ID}>{CUSTOM_VEGETABLE_ID}</option>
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
                readOnly={isStandardPreset}
                value={tempMin}
                onChange={(e) => setTempMin(e.target.value)}
                className={`font-mono-num w-full rounded-lg border border-[#D4DDD6] px-2.5 py-2 text-xs font-semibold text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:text-white ${
                  isStandardPreset
                    ? 'cursor-not-allowed bg-[#EEF3EF] dark:bg-neutral-900'
                    : 'bg-white dark:bg-black'
                }`}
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
                readOnly={isStandardPreset}
                value={tempMax}
                onChange={(e) => setTempMax(e.target.value)}
                className={`font-mono-num w-full rounded-lg border border-[#D4DDD6] px-2.5 py-2 text-xs font-semibold text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:text-white ${
                  isStandardPreset
                    ? 'cursor-not-allowed bg-[#EEF3EF] dark:bg-neutral-900'
                    : 'bg-white dark:bg-black'
                }`}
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
                readOnly={isStandardPreset}
                value={humMin}
                onChange={(e) => setHumMin(e.target.value)}
                className={`font-mono-num w-full rounded-lg border border-[#D4DDD6] px-2.5 py-2 text-xs font-semibold text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:text-white ${
                  isStandardPreset
                    ? 'cursor-not-allowed bg-[#EEF3EF] dark:bg-neutral-900'
                    : 'bg-white dark:bg-black'
                }`}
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
                readOnly={isStandardPreset}
                value={humMax}
                onChange={(e) => setHumMax(e.target.value)}
                className={`font-mono-num w-full rounded-lg border border-[#D4DDD6] px-2.5 py-2 text-xs font-semibold text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:text-white ${
                  isStandardPreset
                    ? 'cursor-not-allowed bg-[#EEF3EF] dark:bg-neutral-900'
                    : 'bg-white dark:bg-black'
                }`}
              />
            </div>
          </div>

          {activePreset && (
            <p className="text-[11px] text-[#5F6E64]">
              <strong>Agricultural Reference Note ({activePreset.name}):</strong> {activePreset.referenceNote}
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
                  Choosing a preset automatically populates and syncs thresholds to <code className="font-mono">POST /api/thresholds</code> & Arduino LCD.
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

        {/* 12-Vegetable Storage Reference Table */}
        <div className="overflow-hidden rounded-xl border border-[#DCE5DE] bg-white dark:border-neutral-800">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF2EE] bg-[#FAFBF9] px-4 py-2.5 dark:border-neutral-800">
            <span className="text-xs font-bold text-[#113825]">
              Vegetable Storage Limits Reference Table (12 Presets)
            </span>
            <span className="text-[11px] text-[#5F6E64]">
              Click any vegetable row to auto-load & sync to Arduino LCD
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F8F5] text-[10px] font-bold uppercase tracking-wider text-[#5F6E64]">
                <tr>
                  <th className="px-3.5 py-2.5">Vegetable</th>
                  <th className="px-3.5 py-2.5">Min Temp (°C)</th>
                  <th className="px-3.5 py-2.5">Max Temp (°C)</th>
                  <th className="px-3.5 py-2.5">Min Humidity (%)</th>
                  <th className="px-3.5 py-2.5">Max Humidity (%)</th>
                  <th className="px-3.5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EE]">
                {CROP_STORAGE_REFERENCES.filter((c) => c.id !== CUSTOM_VEGETABLE_ID).map((preset) => {
                  const isActive =
                    (sensor?.crop || selectedCropOption).toLowerCase() === preset.name.toLowerCase();
                  return (
                    <tr
                      key={preset.id}
                      onClick={() => handleVegetableChange(preset.id)}
                      className={`row-hover cursor-pointer ${
                        isActive ? 'bg-emerald-50/80 dark:bg-neutral-900' : ''
                      }`}
                    >
                      <td className="px-3.5 py-2 font-semibold text-[#113825]">{preset.name}</td>
                      <td className="font-mono-num px-3.5 py-2">{preset.tempMin}</td>
                      <td className="font-mono-num px-3.5 py-2">{preset.tempMax}</td>
                      <td className="font-mono-num px-3.5 py-2">{preset.humMin}</td>
                      <td className="font-mono-num px-3.5 py-2">{preset.humMax}</td>
                      <td className="px-3.5 py-2 text-right">
                        <button
                          type="button"
                          disabled={syncing}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleVegetableChange(preset.id);
                          }}
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase disabled:opacity-60 ${
                            isActive
                              ? 'bg-[#113825] text-white'
                              : 'border border-[#D4DDD6] bg-[#F8FAF8] text-[#4A5A50] hover:border-[#1E6B43]'
                          }`}
                        >
                          {isActive ? 'Active' : 'Select'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Dedicated Custom Vegetable Table at the End */}
        <div className="overflow-hidden rounded-xl border border-[#DCE5DE] bg-white dark:border-neutral-800">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF2EE] bg-[#FAFBF9] px-4 py-2.5 dark:border-neutral-800">
            <span className="text-xs font-bold text-[#113825]">Custom Vegetable Table</span>
            <span className="text-[11px] text-[#5F6E64]">
              Add custom vegetables & thresholds manually, then apply to Arduino LCD
            </span>
          </div>

          <form onSubmit={(e) => void handleAddCustomTableRow(e)} className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F8F5] text-[10px] font-bold uppercase tracking-wider text-[#5F6E64]">
                <tr>
                  <th className="px-3.5 py-2.5">Custom Vegetable</th>
                  <th className="px-3.5 py-2.5">Min Temp (°C)</th>
                  <th className="px-3.5 py-2.5">Max Temp (°C)</th>
                  <th className="px-3.5 py-2.5">Min Humidity (%)</th>
                  <th className="px-3.5 py-2.5">Max Humidity (%)</th>
                  <th className="px-3.5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EE]">
                {customRows.map((row) => {
                  const isActive =
                    (sensor?.crop || selectedCropOption).toLowerCase() === row.name.toLowerCase();
                  return (
                    <tr
                      key={`custom-row-${row.name}`}
                      onClick={() => handleVegetableChange(row.name)}
                      className={`row-hover cursor-pointer ${
                        isActive ? 'bg-emerald-50/80 dark:bg-neutral-900' : ''
                      }`}
                    >
                      <td className="px-3.5 py-2 font-semibold text-[#113825]">
                        {row.name}{' '}
                        <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-900">
                          CUSTOM
                        </span>
                      </td>
                      <td className="font-mono-num px-3.5 py-2">{row.tempMin}</td>
                      <td className="font-mono-num px-3.5 py-2">{row.tempMax}</td>
                      <td className="font-mono-num px-3.5 py-2">{row.humMin}</td>
                      <td className="font-mono-num px-3.5 py-2">{row.humMax}</td>
                      <td className="px-3.5 py-2 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={syncing}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleVegetableChange(row.name);
                            }}
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase disabled:opacity-60 ${
                              isActive
                                ? 'bg-[#113825] text-white'
                                : 'border border-[#D4DDD6] bg-[#F8FAF8] text-[#4A5A50] hover:border-[#1E6B43]'
                            }`}
                          >
                            {isActive ? 'Active' : 'Apply'}
                          </button>
                          <button
                            type="button"
                            title="Remove custom row"
                            onClick={(e) => {
                              e.stopPropagation();
                              persistCustomRows(customRows.filter((r) => r.name !== row.name));
                              setCustomFeedback({
                                ok: true,
                                message: `Removed "${row.name}" from custom table.`,
                              });
                            }}
                            className="rounded p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                <tr className="bg-[#FAFBF9] dark:bg-neutral-950">
                  <td className="px-3.5 py-2.5">
                    <input
                      type="text"
                      value={tableCustomName}
                      onChange={(e) => setTableCustomName(e.target.value)}
                      placeholder="e.g. Okra / Radish"
                      aria-label="Custom Vegetable Name"
                      className="w-full min-w-[140px] rounded-md border border-[#D4DDD6] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:bg-black dark:text-white"
                    />
                  </td>
                  <td className="px-3.5 py-2.5">
                    <input
                      type="number"
                      step="0.5"
                      required
                      value={tableCustomTMin}
                      onChange={(e) => setTableCustomTMin(e.target.value)}
                      aria-label="Custom Min Temp"
                      className="font-mono-num w-20 rounded-md border border-[#D4DDD6] bg-white px-2 py-1.5 text-xs font-semibold text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:bg-black dark:text-white"
                    />
                  </td>
                  <td className="px-3.5 py-2.5">
                    <input
                      type="number"
                      step="0.5"
                      required
                      value={tableCustomTMax}
                      onChange={(e) => setTableCustomTMax(e.target.value)}
                      aria-label="Custom Max Temp"
                      className="font-mono-num w-20 rounded-md border border-[#D4DDD6] bg-white px-2 py-1.5 text-xs font-semibold text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:bg-black dark:text-white"
                    />
                  </td>
                  <td className="px-3.5 py-2.5">
                    <input
                      type="number"
                      step="0.5"
                      required
                      value={tableCustomHMin}
                      onChange={(e) => setTableCustomHMin(e.target.value)}
                      aria-label="Custom Min Humidity"
                      className="font-mono-num w-20 rounded-md border border-[#D4DDD6] bg-white px-2 py-1.5 text-xs font-semibold text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:bg-black dark:text-white"
                    />
                  </td>
                  <td className="px-3.5 py-2.5">
                    <input
                      type="number"
                      step="0.5"
                      required
                      value={tableCustomHMax}
                      onChange={(e) => setTableCustomHMax(e.target.value)}
                      aria-label="Custom Max Humidity"
                      className="font-mono-num w-20 rounded-md border border-[#D4DDD6] bg-white px-2 py-1.5 text-xs font-semibold text-[#1A201C] focus:border-[#1E6B43] focus:outline-none dark:border-neutral-700 dark:bg-black dark:text-white"
                    />
                  </td>
                  <td className="px-3.5 py-2.5 text-right">
                    <button
                      type="submit"
                      disabled={syncing}
                      className="btn-hover inline-flex items-center gap-1 rounded-lg bg-[#113825] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#1E6B43] disabled:opacity-60 dark:bg-white dark:text-black"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {syncing ? 'Adding...' : 'Add & Apply'}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>

            {customFeedback && (
              <div
                className={`flex items-center gap-2 border-t px-4 py-2.5 text-xs font-semibold ${
                  customFeedback.ok
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200'
                    : 'border-red-200 bg-red-50/70 text-red-800 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-200'
                }`}
              >
                {customFeedback.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                )}
                <span>{customFeedback.message}</span>
              </div>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
