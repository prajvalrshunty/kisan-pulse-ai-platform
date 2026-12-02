import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { evaluateStorageCondition, type StorageEvaluation } from '../services/cropStorageConfig';
import {
  fetchIotSensors,
  getDefaultIotApiUrl,
  IOT_API_URL_STORAGE_KEY,
  normalizeBaseUrl,
  postIotThresholds,
  type NormalizedSensorReading,
  type ThresholdUpdatePayload,
  type ThresholdUpdateResult,
} from '../services/iotService';

export type HardwareConnectionState = 'connecting' | 'connected' | 'disconnected';

export interface IotHistoryPoint {
  id: number;
  timeLabel: string;
  temp: number;
  hum: number;
}

const MAX_HISTORY_POINTS = 60;
const POLL_INTERVAL_MS = 2500;

export interface IotMonitorState {
  apiBaseUrl: string;
  setApiBaseUrl: (url: string) => void;
  resetApiBaseUrl: () => void;
  connectionState: HardwareConnectionState;
  sensor: NormalizedSensorReading | null;
  history: IotHistoryPoint[];
  error: string | null;
  storageEvaluation: StorageEvaluation;
  lastPollAt: string | null;
  saveThresholds: (payload: ThresholdUpdatePayload) => Promise<ThresholdUpdateResult>;
  refreshNow: () => Promise<void>;
}

export function useIotMonitor(): IotMonitorState {
  const [apiBaseUrl, setApiBaseUrlState] = useState<string>(() => {
    if (typeof window === 'undefined') return getDefaultIotApiUrl();
    const stored = window.localStorage.getItem(IOT_API_URL_STORAGE_KEY);
    return stored ? normalizeBaseUrl(stored) : getDefaultIotApiUrl();
  });

  const [connectionState, setConnectionState] = useState<HardwareConnectionState>('connecting');
  const [sensor, setSensor] = useState<NormalizedSensorReading | null>(null);
  const [history, setHistory] = useState<IotHistoryPoint[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [lastPollAt, setLastPollAt] = useState<string | null>(null);

  const sampleCounterRef = useRef<number>(0);
  const pollSeqRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);

  const setApiBaseUrl = useCallback((url: string) => {
    const cleaned = normalizeBaseUrl(url);
    setApiBaseUrlState(cleaned);
    setConnectionState('connecting');
    setError(null);
    setSensor(null);
    setHistory([]);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(IOT_API_URL_STORAGE_KEY, cleaned);
    }
  }, []);

  const resetApiBaseUrl = useCallback(() => {
    const def = getDefaultIotApiUrl();
    setApiBaseUrlState(def);
    setConnectionState('connecting');
    setError(null);
    setSensor(null);
    setHistory([]);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(IOT_API_URL_STORAGE_KEY);
    }
  }, []);

  const pollOnce = useCallback(async () => {
    const seq = ++pollSeqRef.current;
    try {
      const reading = await fetchIotSensors(apiBaseUrl);
      if (!isMountedRef.current || seq !== pollSeqRef.current) return;

      setLastPollAt(
        new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );

      setSensor(reading);

      if (reading.hwOnline && reading.temp !== null && reading.hum !== null) {
        setConnectionState('connected');
        setError(null);

        const timeLabel =
          reading.lastUpdated && !/offline|error|wait/i.test(reading.lastUpdated)
            ? reading.lastUpdated
            : new Date().toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              });

        const nextId = ++sampleCounterRef.current;
        const nextTemp = reading.temp;
        const nextHum = reading.hum;

        setHistory((prev) => {
          const next = [...prev, { id: nextId, timeLabel, temp: nextTemp, hum: nextHum }];
          return next.length > MAX_HISTORY_POINTS ? next.slice(next.length - MAX_HISTORY_POINTS) : next;
        });
      } else {
        // Arduino disconnected or serial port offline: never show fake live values
        setConnectionState('disconnected');
        setError(reading.lastUpdated || 'Arduino hardware is disconnected.');
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      setConnectionState('disconnected');
      setSensor(null);
      setError(err instanceof Error ? err.message : 'Unable to reach IoT backend');
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    isMountedRef.current = true;
    setConnectionState('connecting');
    void pollOnce();

    const timer = setInterval(() => {
      void pollOnce();
    }, POLL_INTERVAL_MS);

    return () => {
      isMountedRef.current = false;
      clearInterval(timer);
    };
  }, [pollOnce]);

  const saveThresholds = useCallback(
    async (payload: ThresholdUpdatePayload): Promise<ThresholdUpdateResult> => {
      // Invalidate any in-flight poll so stale thresholds cannot overwrite fresh saves
      pollSeqRef.current += 1;
      const result = await postIotThresholds(apiBaseUrl, payload);
      if (result.ok) {
        if (result.sensor) {
          setSensor(result.sensor);
        } else {
          setSensor((prev) =>
            prev
              ? {
                  ...prev,
                  crop: payload.crop,
                  tempMin: payload.temp_min,
                  tempMax: payload.temp_max,
                  humMin: payload.hum_min,
                  humMax: payload.hum_max,
                  syncLcd: result.syncLcd,
                }
              : null
          );
        }
        // Immediately re-poll so storage risk & LCD status stay synchronized
        await pollOnce();
      }
      return result;
    },
    [apiBaseUrl, pollOnce]
  );

  const storageEvaluation = useMemo<StorageEvaluation>(() => {
    if (!sensor) {
      return evaluateStorageCondition(null);
    }
    return evaluateStorageCondition({
      hwOnline: sensor.hwOnline,
      temp: sensor.temp,
      hum: sensor.hum,
      crop: sensor.crop,
      tempMin: sensor.tempMin,
      tempMax: sensor.tempMax,
      humMin: sensor.humMin,
      humMax: sensor.humMax,
      backendStatus: sensor.status,
      backendSpoilRisk: sensor.spoilRisk,
    });
  }, [sensor]);

  return {
    apiBaseUrl,
    setApiBaseUrl,
    resetApiBaseUrl,
    connectionState,
    sensor,
    history,
    error,
    storageEvaluation,
    lastPollAt,
    saveThresholds,
    refreshNow: pollOnce,
  };
}
