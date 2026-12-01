import { Activity, Droplets, Thermometer } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { HardwareConnectionState, IotHistoryPoint } from '../hooks/useIotMonitor';
import type { NormalizedSensorReading } from '../services/iotService';

interface IotSensorChartsProps {
  history: IotHistoryPoint[];
  sensor: NormalizedSensorReading | null;
  connectionState: HardwareConnectionState;
  isDark?: boolean;
}

export function IotSensorCharts({
  history,
  sensor,
  connectionState,
  isDark = false,
}: IotSensorChartsProps) {
  const tempMin = sensor?.tempMin ?? 13;
  const tempMax = sensor?.tempMax ?? 21;
  const humMin = sensor?.humMin ?? 85;
  const humMax = sensor?.humMax ?? 90;

  const gridColor = isDark ? '#262626' : '#E5ECE6';
  const axisColor = isDark ? '#A3A3A3' : '#5F6E64';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0A0A0A' : '#FFFFFF',
    borderColor: isDark ? '#333333' : '#D4DDD6',
    borderRadius: '0.75rem',
    fontSize: '12px',
  };

  if (history.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#D4DDD6] bg-[#FAFBF9] p-6 text-center dark:border-neutral-800 dark:bg-neutral-950">
        <Activity className="mx-auto h-6 w-6 text-[#5F6E64]" />
        <p className="mt-2 text-xs font-semibold text-[#113825]">
          {connectionState === 'disconnected'
            ? 'Live Telemetry Charts Paused — Hardware Disconnected'
            : 'Waiting for Live Arduino DHT11 Readings...'}
        </p>
        <p className="mt-1 text-[11px] text-[#5F6E64]">
          Up to 60 real-time temperature and humidity readings will plot here as soon as COM4 serial telemetry arrives. No simulated readings are generated.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Temperature History Chart */}
      <div className="rounded-xl border border-[#DCE5DE] bg-[#FAFBF9] p-4 dark:border-neutral-800">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Thermometer className="h-4 w-4 text-[#1E6B43]" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#113825]">
              Temperature History (°C)
            </h3>
          </div>
          <span className="font-mono-num text-[11px] text-[#5F6E64]">
            {history.length}/60 pts • Safe: {tempMin}°C – {tempMax}°C
          </span>
        </div>

        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={history} margin={{ top: 8, right: 12, left: -12, bottom: 2 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis
                dataKey="timeLabel"
                tick={{ fontSize: 10, fill: axisColor }}
                minTickGap={22}
              />
              <YAxis
                tick={{ fontSize: 10, fill: axisColor }}
                domain={['auto', 'auto']}
                tickFormatter={(v: number) => `${v}°`}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(val: number) => [`${val.toFixed(1)} °C`, 'Temperature']}
              />
              <ReferenceLine
                y={tempMax}
                stroke="#DC2626"
                strokeDasharray="4 4"
                label={{ value: `Max ${tempMax}°C`, position: 'insideTopRight', fontSize: 10, fill: '#DC2626' }}
              />
              <ReferenceLine
                y={tempMin}
                stroke="#2563EB"
                strokeDasharray="4 4"
                label={{ value: `Min ${tempMin}°C`, position: 'insideBottomRight', fontSize: 10, fill: '#2563EB' }}
              />
              <Line
                type="monotone"
                dataKey="temp"
                stroke={isDark ? '#34D399' : '#113825'}
                strokeWidth={2.2}
                dot={{ r: 2 }}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Humidity History Chart */}
      <div className="rounded-xl border border-[#DCE5DE] bg-[#FAFBF9] p-4 dark:border-neutral-800">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Droplets className="h-4 w-4 text-[#1E6B43]" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#113825]">
              Relative Humidity History (%)
            </h3>
          </div>
          <span className="font-mono-num text-[11px] text-[#5F6E64]">
            {history.length}/60 pts • Safe: {humMin}% – {humMax}%
          </span>
        </div>

        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={history} margin={{ top: 8, right: 12, left: -12, bottom: 2 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis
                dataKey="timeLabel"
                tick={{ fontSize: 10, fill: axisColor }}
                minTickGap={22}
              />
              <YAxis
                tick={{ fontSize: 10, fill: axisColor }}
                domain={[0, 100]}
                tickFormatter={(v: number) => `${v}%`}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(val: number) => [`${val.toFixed(1)} %`, 'Humidity']}
              />
              <ReferenceLine
                y={humMax}
                stroke="#DC2626"
                strokeDasharray="4 4"
                label={{ value: `Max ${humMax}%`, position: 'insideTopRight', fontSize: 10, fill: '#DC2626' }}
              />
              <ReferenceLine
                y={humMin}
                stroke="#2563EB"
                strokeDasharray="4 4"
                label={{ value: `Min ${humMin}%`, position: 'insideBottomRight', fontSize: 10, fill: '#2563EB' }}
              />
              <Line
                type="monotone"
                dataKey="hum"
                stroke={isDark ? '#60A5FA' : '#0284C7'}
                strokeWidth={2.2}
                dot={{ r: 2 }}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
